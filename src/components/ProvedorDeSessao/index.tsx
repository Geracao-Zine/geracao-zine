"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type JSX,
	type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { toast } from "@/components/Aviso";
import type { PublicUser } from "@/lib/auth/users";
import {
	SESSION_INICIAL,
	buscarConfig,
	aceitarDocumentosLegais,
	buscarSessao,
	entrarComCode,
	mensagemDeErro,
	sair,
	type ConfigPublica,
	type SessionState,
} from "@/lib/auth/client";

export type UseSession = {
	sessao: SessionState;
	config: ConfigPublica;
	entrar: (code: string) => Promise<string | null>;
	desconectar: () => Promise<void>;
	aceitarLegal: () => Promise<string | null>;
	recarregar: () => void;
	revalidar: () => Promise<boolean>;
};

const ModalAceiteLegal = dynamic(() => import("@/components/ModalAceiteLegal"), {
        ssr: false,
});

const Contexto = createContext<UseSession | null>(null);

/**
 * Quantas vezes tentar de novo quando o servidor nao conseguiu dizer quem esta
 * logado. Um unico 500 nao pode rebaixar a interface para visitante: o menu
 * sumiria e so voltaria com um recarregamento manual.
 */
const TENTATIVAS = 3;
const ESPERA_MS = 400;

// O cookie do login pode chegar ao navegador alguns instantes depois do 200.
// Sem estas tentativas, o Safari do celular as vezes confirmava a sessao antes
// de o cookie ficar disponivel e dizia que o navegador nao o guardou.
const TENTATIVAS_LOGIN = 3;
const ESPERA_LOGIN_MS = 150;

async function confirmarSessao(): Promise<SessionState> {
        let estado = await buscarSessao();

        for (let tentativa = 1; tentativa < TENTATIVAS_LOGIN && estado.status === "anonimo"; tentativa += 1) {
                await new Promise((resolver) => setTimeout(resolver, ESPERA_LOGIN_MS));
                estado = await buscarSessao();
        }

        return estado;
}

type Props = { children: ReactNode };

/**
 * Fonte unica da sessao.
 *
 * Antes cada `useSession` era uma ilha: a navbar e o `BotaoEntrar` faziam
 * duas requisicoes a `/api/auth/me` e guardavam dois estados. Quando uma falhava,
 * a navbar dizia "Sair" enquanto outra area ainda mostrava "Entrar". Com um provedor
 * no layout existe um fetch e um estado so.
 */
export function ProvedorDeSessao({ children }: Props): JSX.Element {
	const [sessao, setSessao] = useState<SessionState>(SESSION_INICIAL);
	const [config, setConfig] = useState<ConfigPublica>({ googleClientId: null });
	const montado = useRef(true);
	const [tentativa, setTentativa] = useState(0);

	useEffect(() => {
		montado.current = true;

		return () => {
			montado.current = false;
		};
	}, []);

	useEffect(() => {
		let vivo = true;
		let espera: ReturnType<typeof setTimeout> | undefined;

		const consultar = async (restantes: number): Promise<void> => {
			const estado = await buscarSessao();

			if (!vivo) {
				return;
			}

			if (estado.status === "indisponivel" && restantes > 1) {
				espera = setTimeout(() => {
					void consultar(restantes - 1);
				}, ESPERA_MS);
				return;
			}

			setSessao(estado);
		};

		void consultar(TENTATIVAS);

		return () => {
			vivo = false;
			if (espera !== undefined) {
				clearTimeout(espera);
			}
		};
	}, [tentativa]);

	useEffect(() => {
		void buscarConfig().then((publica) => {
			if (montado.current) {
				setConfig(publica);
			}
		});
	}, []);

	// Devolve a mensagem de erro, ou null quando entrou. Assim o componente que
	// tem o botao decide onde mostrar, sem o hook conhecer a tela.
	const entrar = useCallback(async (code: string): Promise<string | null> => {
		const resultado = await entrarComCode(code);

		if (!resultado.ok) {
			toast.error(resultado.motivo);
			return resultado.motivo;
		}

		// O login pode responder 200 sem o navegador aceitar o cookie (HTTP com
		// `Secure`, cookies bloqueados, proxy que remove `Set-Cookie`). Confirmar a
		// sessao aqui evita dizer "entrou" e derrubar a pessoa no proximo clique.
		const confirmada = await confirmarSessao();

		if (confirmada.status === "anonimo") {
			const motivo = mensagemDeErro("sessao_nao_guardada");
			toast.error(motivo);
			return motivo;
		}

		if (montado.current) {
			setSessao(
				confirmada.status === "autenticado"
					? confirmada
					: { status: "autenticado", user: resultado.user }
			);
		}

		const nome = resultado.user.name?.trim() || resultado.user.email;
		toast.success(`Olá, ${nome}! Você entrou na sua conta.`);

		return null;
	}, []);

	const desconectar = useCallback(async (): Promise<void> => {
		await sair();

		if (montado.current) {
			setSessao({ status: "anonimo" });
		}
	}, []);

	const aceitarLegal = useCallback(async (): Promise<string | null> => {
		const resultado = await aceitarDocumentosLegais();

		if (!resultado.ok) {
			return resultado.motivo;
		}

		if (montado.current) {
			setSessao({ status: "autenticado", user: resultado.user });
		}

		return null;
	}, []);

	const recarregar = useCallback((): void => {
		setSessao(SESSION_INICIAL);
		setTentativa((n) => n + 1);
	}, []);

	// O popup do Google pode fechar e devolver o foco antes de o callback do
	// GIS rodar, ou o Safari pode restaurar a aba com o estado antigo. Consultar
	// de novo ao voltar para a pagina aproveita o cookie que ja foi gravado.
	const revalidar = useCallback(async (): Promise<boolean> => {
		const estado = await buscarSessao();

		if (!montado.current) {
			return estado.status === "autenticado";
		}

		if (estado.status === "autenticado") {
			setSessao(estado);
			return true;
		}

		return false;
	}, []);

	useEffect(() => {
		const aoVoltar = (): void => {
			if (document.visibilityState === "visible") {
				void revalidar();
			}
		};

		document.addEventListener("visibilitychange", aoVoltar);
		window.addEventListener("focus", aoVoltar);

		return () => {
			document.removeEventListener("visibilitychange", aoVoltar);
			window.removeEventListener("focus", aoVoltar);
		};
	}, [revalidar]);

	const valor = useMemo(
		() => ({ sessao, config, entrar, desconectar, aceitarLegal, recarregar, revalidar }),
		[sessao, config, entrar, desconectar, aceitarLegal, recarregar, revalidar]
	);

	const aceitePendente = sessao.status === "autenticado" && !sessao.user.legalAccepted;

	return (
		<Contexto.Provider value={valor}>
			{children}
			{aceitePendente && (
				<ModalAceiteLegal onAceitar={aceitarLegal} onRecusar={desconectar} />
			)}
		</Contexto.Provider>
	);
}

/** Sessao da aplicacao. Precisa estar sob `ProvedorDeSessao` (ver o layout). */
export function useSessao(): UseSession {
	const valor = useContext(Contexto);

	if (!valor) {
		throw new Error("useSessao exige o ProvedorDeSessao no layout");
	}

	return valor;
}

export type { PublicUser, SessionState };
