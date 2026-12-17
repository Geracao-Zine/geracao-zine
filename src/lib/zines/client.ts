import type { ZineDraft } from "../../domain/index.ts";
import { DRAFT_VERSION, parseDraft } from "../../domain/index.ts";
import {
    BIO_MAX_LENGTH,
    NOME_MAX_LENGTH,
    USERNAME_MAX_LENGTH,
    USERNAME_MIN_LENGTH,
} from "../perfil/input.ts";

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export type ZineCategory = {
        id: string;
        slug: string;
        name: string;
};

export type Categoria = ZineCategory & {
        description: string | null;
        position: number;
        zinesCount: number;
};

export type ZineAuthor = {
	/**
	 * Id da conta do autor: e o endereco de `/Perfil/[id]` quando nao ha handle.
	 * Nulo quando o perfil foi desligado — sem id, a tag nao vira link.
	 */
	id: string | null;
	name: string | null;
	avatarUrl: string | null;
	/** Handle sem o `@`. Vence o id como endereco do perfil. */
	username: string | null;
};

/** Zine como a API devolve: o que a biblioteca e o editor usam. */
export type ZineDaConta = {
	id: string;
	title: string;
	visibility: "private" | "public";
	content: unknown;
	contentVersion: number;
	slug: string | null;
	updatedAt: string;
	author: ZineAuthor;
	/** Categoria de descoberta; nulo enquanto o autor nao escolheu. */
	category: ZineCategory | null;
	/** Verdadeiro quando o zine e de quem esta vendo. */
	mine: boolean;
	favorited: boolean;
	/** Quantas contas favoritaram o zine, o "curtir" da interface. */
	likesCount: number;
};

export type ResultadoSalvar =
	| { ok: true; zine: ZineDaConta }
	| { ok: false; motivo: string };

// Codigos da API de zines que tem traducao util na tela. O resto cai numa
// mensagem generica: melhor "nao foi possivel salvar" do que um codigo cru.
const MENSAGENS: Record<string, string> = {
	nao_autenticado: "Sua sessao expirou. Entre novamente para salvar na conta.",
	sessao_invalida: "Sua sessao expirou. Entre novamente para salvar na conta.",
	titulo_ausente: "Dê um título ao zine antes de salvar na conta.",
	titulo_longo: "O título é longo demais para salvar.",
	conteudo_invalido: "O conteúdo do zine nao pode ser salvo.",
	versao_invalida: "O rascunho esta numa versao que o servidor nao aceita.",
	categoria_invalida: "Escolha uma categoria valida.",
	zine_nao_encontrado: "Este zine nao esta mais na sua conta.",
	origem_invalida: "A requisicao veio de uma origem inesperada.",
};

export const MENSAGEM_FALHA_GENERICA = "Nao foi possivel salvar agora. Tente novamente.";

export function mensagemDeErro(codigo: string): string {
	return MENSAGENS[codigo] ?? MENSAGEM_FALHA_GENERICA;
}

function zineDe(corpo: unknown): ZineDaConta | null {
	if (typeof corpo !== "object" || corpo === null) {
		return null;
	}

	const zine = (corpo as { zine?: unknown }).zine;

	if (typeof zine !== "object" || zine === null) {
		return null;
	}

	const candidato = zine as Partial<ZineDaConta>;

	if (typeof candidato.id !== "string" || typeof candidato.title !== "string") {
		return null;
	}

	const autor = (candidato.author ?? {}) as Partial<ZineAuthor>;
	const categoria = (candidato.category ?? null) as Partial<ZineCategory> | null;

	return {
		id: candidato.id,
		title: candidato.title,
		visibility: candidato.visibility === "public" ? "public" : "private",
		content: candidato.content,
		contentVersion:
			typeof candidato.contentVersion === "number" ? candidato.contentVersion : DRAFT_VERSION,
		slug: typeof candidato.slug === "string" ? candidato.slug : null,
		updatedAt: typeof candidato.updatedAt === "string" ? candidato.updatedAt : "",
		author: {
			// Nulo quando a API nao mandou o id: a tag do autor volta a ser
			// texto em vez de virar link para lugar nenhum.
			id: typeof autor.id === "string" ? autor.id : null,
			name: typeof autor.name === "string" ? autor.name : null,
			avatarUrl: typeof autor.avatarUrl === "string" ? autor.avatarUrl : null,
			username: typeof autor.username === "string" ? autor.username : null,
		},
		category:
			categoria &&
			typeof categoria.id === "string" &&
			typeof categoria.slug === "string" &&
			typeof categoria.name === "string"
				? { id: categoria.id, slug: categoria.slug, name: categoria.name }
				: null,
		mine: candidato.mine === true,
		favorited: candidato.favorited === true,
		likesCount:
			typeof candidato.likesCount === "number" && Number.isFinite(candidato.likesCount)
				? Math.max(0, Math.floor(candidato.likesCount))
				: 0,
	};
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

/**
 * Tira do rascunho o que a API guarda.
 *
 * `step` fica de fora de proposito: em que etapa a pessoa parou e assunto do
 * navegador, nao do zine salvo. Mandar isso faria o zine abrir na etapa de
 * impressao em outro dispositivo, o que nao e o que o autor espera.
 */
function conteudoDe(draft: ZineDraft): unknown {
	return { ...draft, step: "cover" };
}

function tituloDe(draft: ZineDraft): string {
	const titulo = draft.cover.title.trim();

	// A API exige titulo. Um zine sem titulo ainda nao esta pronto para a
	// conta: quem chama usa `tituloDe` para decidir se ja pode salvar.
	return titulo.length > 0 ? titulo : "Zine sem titulo";
}

export function podeSalvar(draft: ZineDraft): boolean {
	return draft.cover.title.trim().length > 0;
}

async function corpoDe(resposta: Response): Promise<ResultadoSalvar> {
	if (!resposta.ok) {
		return { ok: false, motivo: mensagemDeErro(await codigoDeErro(resposta)) };
	}

	const zine = zineDe(await resposta.json());

	return zine ? { ok: true, zine } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
}

/**
 * Verdadeiro quando a conta nao tem mais o zine que o editor acha que tem.
 *
 * Acontece quando o zine e apagado em outra aba: insistir no PATCH daria erro
 * para sempre e o autor perderia a gravacao automatica.
 */
function zineSumiu(resultado: ResultadoSalvar): boolean {
        return !resultado.ok && resultado.motivo === mensagemDeErro("zine_nao_encontrado");
}

/** Cria um zine novo na conta do usuario da sessao. */
export async function criarZineNaConta(
	draft: ZineDraft,
	fetcher: Fetcher = fetch,
	categoryId: string | null = null
): Promise<ResultadoSalvar> {
	try {
		const resposta = await fetcher("/api/zines", {
			method: "POST",
			credentials: "same-origin",
			headers: { "content-type": "application/json", accept: "application/json" },
			body: JSON.stringify({
				title: tituloDe(draft),
				content: conteudoDe(draft),
				contentVersion: DRAFT_VERSION,
				categoryId,
			}),
		});

		return corpoDe(resposta);
	} catch {
		// Falha de rede: quem chama mantem o rascunho local intacto.
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	}
}

/**
 * Grava o rascunho por cima de um zine que ja esta na conta.
 *
 * Se o zine sumiu (apagado em outra aba), cria um novo em vez de falhar para
 * sempre: o `zine.id` devolvido e o que passa a valer.
 */
export async function atualizarZineNaConta(
	id: string,
	draft: ZineDraft,
	fetcher: Fetcher = fetch,
	categoryId?: string | null
): Promise<ResultadoSalvar> {
	try {
		const resposta = await fetcher(`/api/zines/${id}`, {
			method: "PATCH",
			credentials: "same-origin",
			headers: { "content-type": "application/json", accept: "application/json" },
			body: JSON.stringify({
				title: tituloDe(draft),
				content: conteudoDe(draft),
				contentVersion: DRAFT_VERSION,
				...(categoryId !== undefined ? { categoryId } : {}),
			}),
		});

		const resultado = await corpoDe(resposta);

		return zineSumiu(resultado)
			? await criarZineNaConta(draft, fetcher, categoryId ?? null)
			: resultado;
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	}
}

/**
 * Zines da conta, do mais recente para o mais antigo.
 *
 * Qualquer falha vira lista vazia: nao achar o zine da conta e um caso normal
 * (conta nova), e um erro aqui nao pode impedir a pessoa de editar.
 */
export async function listarZinesDaConta(fetcher: Fetcher = fetch): Promise<ZineDaConta[]> {
	try {
		const resposta = await fetcher("/api/zines", {
			method: "GET",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return [];
		}

		const corpo: unknown = await resposta.json();
		const lista = typeof corpo === "object" && corpo !== null ? (corpo as { zines?: unknown }).zines : null;

		if (!Array.isArray(lista)) {
			return [];
		}

		return lista.map((item) => zineDe({ zine: item })).filter((zine): zine is ZineDaConta => zine !== null);
	} catch {
		return [];
	}
}

async function listaDe(fetcher: Fetcher, url: string): Promise<ZineDaConta[]> {
	try {
		const resposta = await fetcher(url, {
			method: "GET",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return [];
		}

		const corpo: unknown = await resposta.json();
		const lista = typeof corpo === "object" && corpo !== null ? (corpo as { zines?: unknown }).zines : null;

		if (!Array.isArray(lista)) {
			return [];
		}

		return lista.map((item) => zineDe({ zine: item })).filter((zine): zine is ZineDaConta => zine !== null);
	} catch {
		return [];
	}
}

/**
 * Biblioteca: zines publicos de todos os autores, inclusive os do proprio
 * leitor. Os privados ficam em "Meus".
 *
 * A categoria vai para a API porque a lista publica e global e o filtro precisa
 * valer antes da paginacao que existir no futuro. `null` traz todas.
 */
export function listarBiblioteca(
	categoria: string | null = null,
	fetcher: Fetcher = fetch
): Promise<ZineDaConta[]> {
	const query = categoria ? `?scope=public&category=${encodeURIComponent(categoria)}` : "?scope=public";

	return listaDe(fetcher, `/api/zines${query}`);
}

/** Categorias publicas com a contagem de zines de cada uma. */
export async function listarCategorias(fetcher: Fetcher = fetch): Promise<Categoria[]> {
	try {
		const resposta = await fetcher("/api/categorias", {
			method: "GET",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return [];
		}

		const corpo: unknown = await resposta.json();
		const lista =
			typeof corpo === "object" && corpo !== null
				? (corpo as { categorias?: unknown }).categorias
				: null;

		if (!Array.isArray(lista)) {
			return [];
		}

		return lista
			.map((item): Categoria | null => {
				if (typeof item !== "object" || item === null) {
					return null;
				}

				const candidato = item as Partial<Categoria>;

				if (
					typeof candidato.id !== "string" ||
					typeof candidato.slug !== "string" ||
					typeof candidato.name !== "string"
				) {
					return null;
				}

				return {
					id: candidato.id,
					slug: candidato.slug,
					name: candidato.name,
					description:
						typeof candidato.description === "string" ? candidato.description : null,
					position: typeof candidato.position === "number" ? candidato.position : 0,
					zinesCount:
						typeof candidato.zinesCount === "number"
							? Math.max(0, Math.floor(candidato.zinesCount))
							: 0,
				};
			})
			.filter((categoria): categoria is Categoria => categoria !== null);
	} catch {
		return [];
	}
}

/** Zines que quem esta logado favoritou. */
export function listarFavoritos(fetcher: Fetcher = fetch): Promise<ZineDaConta[]> {
	return listaDe(fetcher, "/api/zines?scope=favorites");
}

export type ResultadoExclusao =
        | { ok: true }
        | { ok: false; motivo: string; codigo: string };

/**
 * Apaga um zine da conta.
 *
 * A API responde 204 sem corpo; erro continua vindo em JSON, com o mesmo
 * mapeamento de mensagens do resto do modulo.
 */
export async function excluirZine(
        id: string,
        fetcher: Fetcher = fetch
): Promise<ResultadoExclusao> {
        try {
                const resposta = await fetcher(`/api/zines/${id}`, {
                        method: "DELETE",
                        credentials: "same-origin",
                        headers: { accept: "application/json" },
                });

                if (!resposta.ok) {
                        const codigo = await codigoDeErro(resposta);

                        return { ok: false, motivo: mensagemDeErro(codigo), codigo };
                }

                return { ok: true };
        } catch {
                return { ok: false, motivo: MENSAGEM_FALHA_GENERICA, codigo: "rede" };
        }
}

export type ResultadoZine =
	| { ok: true; zine: ZineDaConta }
	| { ok: false; motivo: string };

/** Busca um zine por id. Privado alheio responde igual a inexistente. */
export async function obterZine(id: string, fetcher: Fetcher = fetch): Promise<ResultadoZine> {
	try {
		const resposta = await fetcher(`/api/zines/${id}`, {
			method: "GET",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErro(await codigoDeErro(resposta)) };
		}

		const zine = zineDe(await resposta.json());

		return zine ? { ok: true, zine } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	}
}

export type ResultadoFavorito =
        | {
                  ok: true;
                  favorited: boolean;
                  /** Contagem que a API devolveu ao favoritar; ausente no desfavoritar. */
                  likesCount?: number;
          }
        // `codigo` e o codigo cru da API: quem chama precisa distinguir sessao
        // ausente, que pede login, de outras falhas, que so pedem uma mensagem.
        | { ok: false; motivo: string; codigo: string };

/**
 * Liga ou desliga o favorito.
 *
 * Devolve o estado final em vez do zine inteiro: e o unico campo que o clique
 * muda, e assim o DELETE nao precisa de um GET so para preencher o resto.
 *
 * O POST responde com o zine, entao a contagem de curtidas vem de la. O DELETE
 * responde 204 sem corpo e por isso nao traz numero: quem chama ajusta o total
 * a partir do que ja tinha na tela.
 */
export async function alternarFavorito(
	id: string,
	favoritar: boolean,
	fetcher: Fetcher = fetch
): Promise<ResultadoFavorito> {
	try {
		const resposta = await fetcher(`/api/zines/${id}/favorite`, {
			method: favoritar ? "POST" : "DELETE",
			credentials: "same-origin",
			headers: { accept: "application/json" },
		});

		if (!resposta.ok) {
			const codigo = await codigoDeErro(resposta);

			return { ok: false, motivo: mensagemDeErro(codigo), codigo };
		}

		if (!favoritar) {
			return { ok: true, favorited: false };
		}

		const total = await likesCountDaResposta(resposta);

		return total === undefined
			? { ok: true, favorited: true }
			: { ok: true, favorited: true, likesCount: total };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA, codigo: "rede" };
	}
}

/** Le `zine.likesCount` do corpo do POST. Corpo estranho nao vira erro. */
async function likesCountDaResposta(resposta: Response): Promise<number | undefined> {
	try {
		const corpo: unknown = await resposta.json();

		if (typeof corpo !== "object" || corpo === null) {
			return undefined;
		}

		const zine = (corpo as { zine?: unknown }).zine;

		if (typeof zine !== "object" || zine === null) {
			return undefined;
		}

		const total = (zine as { likesCount?: unknown }).likesCount;

		return typeof total === "number" && Number.isFinite(total) ? total : undefined;
	} catch {
		return undefined;
	}
}

/** Troca publico/privado. So o dono consegue: a API responde 404 para os outros. */
export async function definirVisibilidade(
	id: string,
	visibility: "private" | "public",
	fetcher: Fetcher = fetch
): Promise<ResultadoZine> {
	try {
		const resposta = await fetcher(`/api/zines/${id}`, {
			method: "PATCH",
			credentials: "same-origin",
			headers: { "content-type": "application/json", accept: "application/json" },
			body: JSON.stringify({ visibility }),
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErro(await codigoDeErro(resposta)) };
		}

		const zine = zineDe(await resposta.json());

		return zine ? { ok: true, zine } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	}
}

/** Troca a categoria de um zine ja gravado. So o dono consegue. */
export async function definirCategoria(
	id: string,
	categoryId: string | null,
	fetcher: Fetcher = fetch
): Promise<ResultadoZine> {
	try {
		const resposta = await fetcher(`/api/zines/${id}`, {
			method: "PATCH",
			credentials: "same-origin",
			headers: { "content-type": "application/json", accept: "application/json" },
			body: JSON.stringify({ categoryId }),
		});

		if (!resposta.ok) {
			return { ok: false, motivo: mensagemDeErro(await codigoDeErro(resposta)) };
		}

		const zine = zineDe(await resposta.json());

		return zine ? { ok: true, zine } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	} catch {
		return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
	}
}

/**
 * Converte o `content` guardado de volta em rascunho.
 *
 * Passa pelo `parseDraft` do dominio, o mesmo caminho do `localStorage`: um
 * JSON de uma versao anterior cai nos padroes campo a campo em vez de quebrar
 * o editor.
 */
export function draftDoZine(zine: ZineDaConta): ZineDraft | null {
	try {
		return parseDraft(JSON.stringify(zine.content));
	} catch {
		return null;
	}
}

/** Autor como a API de perfis devolve, com o que ele publicou. */
export type PerfilDoAutor = {
    id: string;
    /** Nome de exibicao: o escolhido no perfil, ou o do Google. */
    name: string | null;
    avatarUrl: string | null;
    /** Handle sem o `@`. Nulo enquanto o autor nao escolheu um. */
    username: string | null;
    bio: string | null;
    profilePublic: boolean;
    /** Quantidade de contas que seguem este autor. */
    followersCount: number;
    /** Quantidade de contas que este autor segue. */
    followingCount: number;
    /** Verdadeiro quando quem pediu ja segue este autor. */
    following: boolean;
    zines: ZineDaConta[];
};

export type ResultadoPerfil =
    | { ok: true; perfil: PerfilDoAutor; eu: boolean }
    | { ok: false; motivo: string };

const MENSAGENS_PERFIL: Record<string, string> = {
    autor_nao_encontrado: "Este perfil nao existe ou foi removido.",
    nao_pode_seguir_a_si: "Você não pode seguir a si mesmo.",
    nao_autenticado: "Sua sessao expirou. Entre novamente.",
    sessao_invalida: "Sua sessao expirou. Entre novamente.",
    usuario_nao_encontrado: "Sua sessao expirou. Entre novamente.",
    nome_invalido: "O nome precisa ser um texto.",
    nome_longo: `O nome pode ter no maximo ${NOME_MAX_LENGTH} caracteres.`,
    bio_invalido: "A bio precisa ser um texto.",
    bio_longo: `A bio pode ter no maximo ${BIO_MAX_LENGTH} caracteres.`,
    username_invalido: "Use letras minusculas, numeros, ponto, hifen ou sublinhado, comecando por letra.",
    username_curto: `O @ precisa ter pelo menos ${USERNAME_MIN_LENGTH} caracteres.`,
    username_longo: `O @ pode ter no maximo ${USERNAME_MAX_LENGTH} caracteres.`,
    username_reservado: "Esse @ esta reservado. Escolha outro.",
    username_em_uso: "Esse @ ja esta em uso. Escolha outro.",
    profile_public_invalido: "Valor invalido para o perfil publico.",
    avatar_invalido: "Nao foi possivel usar essa imagem como foto de perfil.",
    avatar_nao_encontrado: "Essa imagem nao esta na sua conta. Envie de novo.",
    corpo_invalido: "Nao foi possivel ler os dados enviados.",
};

function perfilDe(corpo: unknown): { perfil: PerfilDoAutor; eu: boolean } | null {
    if (typeof corpo !== "object" || corpo === null) {
        return null;
    }

    const bruto = (corpo as { autor?: unknown }).autor;

    if (typeof bruto !== "object" || bruto === null) {
        return null;
    }

    const candidato = bruto as Partial<PerfilDoAutor>;

    if (typeof candidato.id !== "string") {
        return null;
    }

    const zines = Array.isArray(candidato.zines)
        ? candidato.zines
              .map((item) => zineDe({ zine: item }))
              .filter((zine): zine is ZineDaConta => zine !== null)
        : [];

    return {
        perfil: {
            id: candidato.id,
            name: typeof candidato.name === "string" ? candidato.name : null,
            avatarUrl: typeof candidato.avatarUrl === "string" ? candidato.avatarUrl : null,
            username: typeof candidato.username === "string" ? candidato.username : null,
            bio: typeof candidato.bio === "string" ? candidato.bio : null,
            // Perfil antigo nao manda a flag; ausente vale "ligado", que e o
            // padrao do banco.
            profilePublic: candidato.profilePublic !== false,
            followersCount:
                typeof candidato.followersCount === "number" ? candidato.followersCount : 0,
            followingCount:
                typeof candidato.followingCount === "number" ? candidato.followingCount : 0,
            following: candidato.following === true,
            zines,
        },
        eu: (corpo as { eu?: unknown }).eu === true,
    };
}

/**
 * Perfil publico de um autor.
 *
 * Sem sessao tambem funciona: o perfil e publico. `eu` so vem verdadeiro quando
 * quem pede e o dono do perfil, e e o que libera a acao de editar.
 */
export async function obterPerfil(id: string, fetcher: Fetcher = fetch): Promise<ResultadoPerfil> {
    try {
        const resposta = await fetcher(`/api/autores/${id}`, {
            method: "GET",
            credentials: "same-origin",
            headers: { accept: "application/json" },
        });

        if (!resposta.ok) {
            const codigo = await codigoDeErro(resposta);

            return { ok: false, motivo: MENSAGENS_PERFIL[codigo] ?? MENSAGEM_FALHA_GENERICA };
        }

        const dados = perfilDe(await resposta.json());

        return dados ? { ok: true, ...dados } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    } catch {
        return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    }
}

export type EstadoDeSeguir = {
    following: boolean;
    followersCount: number;
    followingCount: number;
};

export type ResultadoSeguir =
    | ({ ok: true } & EstadoDeSeguir)
    | { ok: false; motivo: string; codigo: string };

/**
 * Segue ou deixa de seguir um autor.
 *
 * A tela precisa dos dois estados e da contagem nova no mesmo retorno: sem
 * isso, cada clique exigiria um GET do perfil so para atualizar o numero.
 */
export async function alternarSeguir(
    id: string,
    seguir: boolean,
    fetcher: Fetcher = fetch
): Promise<ResultadoSeguir> {
    try {
        const resposta = await fetcher(`/api/autores/${id}/follow`, {
            method: seguir ? "POST" : "DELETE",
            credentials: "same-origin",
            headers: { accept: "application/json" },
        });

        if (!resposta.ok) {
            const codigo = await codigoDeErro(resposta);

            return {
                ok: false,
                motivo: MENSAGENS_PERFIL[codigo] ?? MENSAGEM_FALHA_GENERICA,
                codigo,
            };
        }

        const corpo: unknown = await resposta.json();
        const dados = typeof corpo === "object" && corpo !== null ? corpo as Record<string, unknown> : {};

        if (
            typeof dados.following !== "boolean" ||
            typeof dados.followersCount !== "number" ||
            typeof dados.followingCount !== "number"
        ) {
            return { ok: false, motivo: MENSAGEM_FALHA_GENERICA, codigo: "resposta_invalida" };
        }

        return {
            ok: true,
            following: dados.following,
            followersCount: dados.followersCount,
            followingCount: dados.followingCount,
        };
    } catch {
        return { ok: false, motivo: MENSAGEM_FALHA_GENERICA, codigo: "rede" };
    }
}

export type ConexaoDoAutor = {
    /** Nulo quando o perfil esta desligado: a linha nao vira link. */
    id: string | null;
    name: string | null;
    avatarUrl: string | null;
    username: string | null;
    zinesCount: number;
};

export type TipoConexao = "followers" | "following";

export type ResultadoConexoes =
    | { ok: true; conexoes: ConexaoDoAutor[] }
    | { ok: false; motivo: string };

function conexaoDe(item: unknown): ConexaoDoAutor | null {
    if (typeof item !== "object" || item === null) {
        return null;
    }

    const bruto = item as Partial<ConexaoDoAutor>;

    return {
        id: typeof bruto.id === "string" ? bruto.id : null,
        name: typeof bruto.name === "string" ? bruto.name : null,
        avatarUrl: typeof bruto.avatarUrl === "string" ? bruto.avatarUrl : null,
        username: typeof bruto.username === "string" ? bruto.username : null,
        zinesCount: typeof bruto.zinesCount === "number" ? bruto.zinesCount : 0,
    };
}

/** Lista publica de seguidores ou de seguindo. */
export async function listarConexoes(
    id: string,
    tipo: TipoConexao,
    fetcher: Fetcher = fetch
): Promise<ResultadoConexoes> {
    try {
        const resposta = await fetcher(`/api/autores/${id}/${tipo}`, {
            method: "GET",
            credentials: "same-origin",
            headers: { accept: "application/json" },
        });

        if (!resposta.ok) {
            const codigo = await codigoDeErro(resposta);

            return { ok: false, motivo: MENSAGENS_PERFIL[codigo] ?? MENSAGEM_FALHA_GENERICA };
        }

        const corpo: unknown = await resposta.json();
        const lista = typeof corpo === "object" && corpo !== null ? (corpo as { conexoes?: unknown }).conexoes : null;

        if (!Array.isArray(lista)) {
            return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
        }

        return {
            ok: true,
            conexoes: lista
                .map(conexaoDe)
                .filter((conexao): conexao is ConexaoDoAutor => conexao !== null),
        };
    } catch {
        return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    }
}

/** Perfil do dono da sessao, com os campos que so ele ve. */
export type PerfilProprio = PerfilDoAutor & {
    email: string;
    displayName: string | null;
    /** Asset da foto escolhida. Nulo significa "usar a foto do Google". */
    avatarAssetId: string | null;
};

export type ResultadoPerfilProprio =
    | { ok: true; perfil: PerfilProprio }
    | { ok: false; motivo: string };

export type CamposDoPerfil = {
    displayName?: string | null;
    bio?: string | null;
    username?: string | null;
    profilePublic?: boolean;
    avatarAssetId?: string | null;
};

function perfilProprioDe(corpo: unknown): PerfilProprio | null {
    const base = perfilDe(corpo);

    if (!base) {
        return null;
    }

    const bruto = (corpo as { autor?: Record<string, unknown> }).autor ?? {};

    if (typeof bruto.email !== "string") {
        return null;
    }

    return {
        ...base.perfil,
        email: bruto.email,
        displayName: typeof bruto.displayName === "string" ? bruto.displayName : null,
        avatarAssetId: typeof bruto.avatarAssetId === "string" ? bruto.avatarAssetId : null,
    };
}

/**
 * Perfil de quem esta logado.
 *
 * A rota e `/api/autores/eu`, sem id: o servidor descobre o dono pela sessao.
 * Se um dia existir um id aqui, ele nao pode virar permissao.
 */
export async function obterPerfilProprio(fetcher: Fetcher = fetch): Promise<ResultadoPerfilProprio> {
    try {
        const resposta = await fetcher("/api/autores/eu", {
            method: "GET",
            credentials: "same-origin",
            headers: { accept: "application/json" },
        });

        if (!resposta.ok) {
            const codigo = await codigoDeErro(resposta);

            return { ok: false, motivo: MENSAGENS_PERFIL[codigo] ?? MENSAGEM_FALHA_GENERICA };
        }

        const perfil = perfilProprioDe(await resposta.json());

        return perfil ? { ok: true, perfil } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    } catch {
        return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    }
}

/**
 * Salva o perfil.
 *
 * Manda so os campos informados: ausente significa "nao mexer" e `null` limpa.
 * Uma edicao parcial nao pode zerar o que o formulario nem tocou.
 */
export async function salvarPerfil(
    campos: CamposDoPerfil,
    fetcher: Fetcher = fetch
): Promise<ResultadoPerfilProprio> {
    try {
        const resposta = await fetcher("/api/autores/eu", {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify(campos),
        });

        if (!resposta.ok) {
            const codigo = await codigoDeErro(resposta);

            return { ok: false, motivo: MENSAGENS_PERFIL[codigo] ?? MENSAGEM_FALHA_GENERICA };
        }

        const perfil = perfilProprioDe(await resposta.json());

        return perfil ? { ok: true, perfil } : { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    } catch {
        return { ok: false, motivo: MENSAGEM_FALHA_GENERICA };
    }
}
