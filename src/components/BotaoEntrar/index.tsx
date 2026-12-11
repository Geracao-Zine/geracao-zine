"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { useSession } from "@/hooks/useSession";
import { toast } from "@/components/Aviso";
import { mensagemDeFalhaGis, prepararLogin, type ResultadoCode } from "@/lib/auth/gis";
import ModalSair from "./ModalSair";
import Dica from "@/components/Dica";

const aleatorio = (bytes: number): Uint8Array => crypto.getRandomValues(new Uint8Array(bytes));

type Props = {
	onNavegar?: () => void;
};

const BotaoEntrar: React.FC<Props> = ({ onNavegar }) => {
	const { sessao, config, entrar, desconectar, revalidar } = useSession();
	const clientId = config.googleClientId ?? "";
	const [erro, setErro] = useState<string | null>(null);
	const [ocupado, setOcupado] = useState(false);
	const [confirmandoSaida, setConfirmandoSaida] = useState(false);
	const [saindo, setSaindo] = useState(false);
	const [falhouCarga, setFalhouCarga] = useState(false);
	// Muda a cada nova tentativa e esta nas dependencias do efeito: e o que faz o
	// carregamento do script ser retomado depois de um timeout.
	const [tentativa, setTentativa] = useState(0);
	const pedido = useRef<{ pedirCode: () => void } | null>(null);

	// `onNavegar` costuma chegar como arrow inline e muda de identidade a cada
	// render. Guardado numa ref, o efeito abaixo nao recria o cliente do Google
	// a cada tecla digitada na tela.
	const aoNavegar = useRef(onNavegar);

	useEffect(() => {
		aoNavegar.current = onNavegar;
	}, [onNavegar]);

	// O pedido e criado no mount para o clique abrir o popup dentro do gesto do
	// usuario; criar na hora do clique faria o navegador bloquear a janela.
	useEffect(() => {
		if (!clientId || sessao.status === "autenticado") {
			return;
		}

		let vivo = true;

		const aoResponder = (resultado: ResultadoCode): void => {
			if (!vivo) {
				return;
			}

			if (!resultado.ok) {
				// No celular o GIS as vezes avisa que a janela fechou depois de o
				// login ja ter sido concluido. Antes de acusar erro, confere a sessao.
				if (resultado.motivo === "Janela do Google fechada antes de concluir.") {
					void revalidar().then((entrou) => {
						if (!vivo) {
							return;
						}

						if (entrou) {
							setOcupado(false);
							toast.success("Você entrou na sua conta.");
							aoNavegar.current?.();
							return;
						}

						setErro(resultado.motivo);
						setOcupado(false);
						toast.error(resultado.motivo);
					});
					return;
				}

				setErro(resultado.motivo);
				setOcupado(false);
				toast.error(resultado.motivo);
				return;
			}

			setOcupado(true);
			void entrar(resultado.code).then((motivo) => {
				if (!vivo) {
					return;
				}

				setErro(motivo);
				setOcupado(false);

				if (!motivo) {
					aoNavegar.current?.();
				}
			});
		};

		void prepararLogin({
			clientId,
			aleatorio,
			aoResponder,
		})
			.then((novo) => {
				if (vivo) {
					pedido.current = novo;
				}
			})
			.catch((erro: unknown) => {
				if (vivo) {
					// "Ainda esta carregando" seria mentira aqui: o carregamento ja
					// desistiu, e a mensagem precisa dizer o que houve.
					const motivo = mensagemDeFalhaGis(erro);
					setFalhouCarga(true);
					setErro(motivo);
					toast.error(motivo);
				}
			});

		return () => {
			vivo = false;
			pedido.current = null;
		};
	}, [clientId, sessao.status, entrar, revalidar, tentativa]);

	const clicar = useCallback((): void => {
		setErro(null);

		if (!pedido.current) {
			// Depois de uma falha de carga, o pedido nao vai aparecer sozinho: o
			// clique precisa reiniciar o carregamento em vez de pedir paciencia.
			if (falhouCarga) {
				setFalhouCarga(false);
				setTentativa((n) => n + 1);
				return;
			}

			const motivo = "O login ainda esta carregando. Tente novamente em um instante.";
			setErro(motivo);
			toast.error(motivo);
			return;
		}

		setOcupado(true);
		pedido.current.pedirCode();
	}, [falhouCarga]);

	const confirmarSaida = useCallback(async (): Promise<void> => {
		setSaindo(true);

		try {
			await desconectar();
			setConfirmandoSaida(false);
			aoNavegar.current?.();
		} finally {
			setSaindo(false);
		}
	}, [desconectar]);

	// Quem ja tem sessao continua podendo sair mesmo que o client id tenha sido
	// removido do servidor; so o botao de entrar depende da configuracao.
	if (sessao.status === "autenticado") {
		const nome = sessao.user.name ?? sessao.user.email;

		return (
			<div className="flex items-center gap-2">
				<Dica rotulo={sessao.user.email}>
					<span className="hidden text-sm text-[var(--muted)] sm:inline dark:text-[var(--muted)]">
						{nome}
					</span>
				</Dica>
				<button
					type="button"
					onClick={() => setConfirmandoSaida(true)}
					className="px-3 py-1.5 rounded-full hover:text-[var(--accent-warm)] transition-colors"
				>
					Sair
				</button>
				<ModalSair
					aberto={confirmandoSaida}
					ocupado={saindo}
					onCancelar={() => setConfirmandoSaida(false)}
					onConfirmar={() => {
						void confirmarSaida();
					}}
				/>
			</div>
		);
	}

	// Sem client id configurado no servidor, o botao nao aparece: abrir um popup
	// que o Google recusaria so confundiria o visitante.
	if (!clientId) {
		return null;
	}

	// `indisponivel` tambem espera: nao sabemos se ha sessao, e oferecer "Entrar"
	// para quem ja esta logado so levaria a um login desnecessario.
	if (sessao.status === "carregando" || sessao.status === "indisponivel") {
		return <span className="px-3 py-1.5 text-sm text-[var(--muted)]">Carregando…</span>;
	}

	return (
		<div className="flex flex-col items-start gap-1">
			<button
				type="button"
				onClick={clicar}
				disabled={ocupado}
				className="
					inline-flex items-center gap-2 rounded-full border border-zinc-400 bg-transparent
					px-4 py-1.5 font-semibold text-[var(--foreground)]
					transition-colors duration-300 ease-out
					hover:border-zinc-500 hover:bg-zinc-900/5
					disabled:cursor-not-allowed disabled:opacity-60
					motion-reduce:transition-none
					dark:border-zinc-600 dark:hover:border-zinc-500 dark:hover:bg-white/10
				"
			>
				{/* O "G" colorido e a marca que o usuario reconhece; o rotulo acessivel
				    vem do texto ao lado, entao o icone e decorativo. */}
				<FcGoogle aria-hidden className="h-5 w-5 shrink-0" />
				{ocupado
					? "Entrando…"
					: falhouCarga
						? "Tentar novamente"
						: "Entrar com Google"}
			</button>
			{erro && (
				<span role="alert" className="max-w-56 text-xs text-red-600 dark:text-red-400">
					{erro}
				</span>
			)}
		</div>
	);
};

export default BotaoEntrar;
