import type { SavedBlockContent } from "../../domain/index.ts";
import { savedBlockContentFrom } from "../../domain/index.ts";
import type {
	ResultadoBloco,
	ResultadoExclusao,
	ResultadoListaBlocos,
	SavedBlock,
} from "./types.ts";

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

const MENSAGENS: Record<string, string> = {
	nao_autenticado: "Entre na sua conta para usar a biblioteca de blocos.",
	sessao_invalida: "Sua sessão expirou. Entre novamente para usar a biblioteca.",
	nome_ausente: "Dê um nome ao conjunto antes de salvar.",
	nome_longo: "O nome do conjunto é longo demais.",
	conteudo_invalido: "Este conjunto não tem blocos válidos para salvar.",
	bloco_nao_encontrado: "Este bloco não está mais na sua biblioteca.",
};

export const MENSAGEM_FALHA_BLOCOS =
	"Não foi possível acessar a biblioteca de blocos agora.";

export function mensagemDeErroBloco(codigo: string): string {
	return MENSAGENS[codigo] ?? MENSAGEM_FALHA_BLOCOS;
}

async function codigoDeErro(resposta: Response): Promise<string> {
	try {
		const corpo: unknown = await resposta.json();

		if (typeof corpo === "object" && corpo !== null) {
			const codigo = (corpo as { error?: unknown }).error;

			if (typeof codigo === "string") {
				return codigo;
			}
		}
	} catch {
		// corpo vazio ou nao-JSON: cai no generico
	}

	return "falha_interna";
}

function blocoDe(value: unknown): SavedBlock | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return null;
	}

	const source = value as Record<string, unknown>;

	if (typeof source.id !== "string" || typeof source.name !== "string") {
		return null;
	}

	const content = savedBlockContentFrom(source.content);

	if (!content) {
		return null;
	}

	return {
		id: source.id,
		name: source.name,
		content,
		createdAt: typeof source.createdAt === "string" ? source.createdAt : "",
		updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : "",
	};
}

export async function listarBlocosSalvos(
	fetcher: Fetcher = fetch
): Promise<ResultadoListaBlocos> {
	try {
		const resposta = await fetcher("/api/blocos", {
			method: "GET",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErroBloco(await codigoDeErro(resposta)) };
		}

		const corpo: unknown = await resposta.json();
		const lista =
			typeof corpo === "object" && corpo !== null
				? (corpo as { blocos?: unknown }).blocos
				: null;

		if (!Array.isArray(lista)) {
			return { ok: false, motivo: MENSAGEM_FALHA_BLOCOS };
		}

		const blocos = lista
			.map(blocoDe)
			.filter((bloco): bloco is SavedBlock => bloco !== null);

		return { ok: true, blocos };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_BLOCOS };
	}
}

export async function salvarBlocoSalvo(
	name: string,
	content: SavedBlockContent,
	fetcher: Fetcher = fetch
): Promise<ResultadoBloco> {
	try {
		const resposta = await fetcher("/api/blocos", {
			method: "POST",
			credentials: "same-origin",
			headers: { "content-type": "application/json", accept: "application/json" },
			body: JSON.stringify({ name, content }),
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErroBloco(await codigoDeErro(resposta)) };
		}

		const corpo: unknown = await resposta.json();
		const bloco = blocoDe(
			typeof corpo === "object" && corpo !== null
				? (corpo as { bloco?: unknown }).bloco
				: null
		);

		return bloco
			? { ok: true, bloco }
			: { ok: false, motivo: MENSAGEM_FALHA_BLOCOS };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_BLOCOS };
	}
}

export async function excluirBlocoSalvo(
	id: string,
	fetcher: Fetcher = fetch
): Promise<ResultadoExclusao> {
	try {
		const resposta = await fetcher(`/api/blocos/${id}`, {
			method: "DELETE",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErroBloco(await codigoDeErro(resposta)) };
		}

		return { ok: true };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_BLOCOS };
	}
}
