import { ZineError } from "../zines/errors.ts";

export const NOME_MAX_LENGTH = 60;
export const BIO_MAX_LENGTH = 280;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

// Formato do handle: comeca com letra, so minuscula, numero, ponto, hifen e
// sublinhado. Sem maiuscula porque o Postgres diferencia `Ana` de `ana` e os
// dois seriam handles distintos apontando para pessoas diferentes.
const USERNAME = /^[a-z][a-z0-9._-]*$/;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Nomes que nao podem ser handle: rotas do produto e palavras que dariam a
// impressao de conta oficial. Guardar antes de existir handle e barato; depois
// exigiria renomear alguem que ja divulgou o endereco.
export const USERNAMES_RESERVADOS: readonly string[] = [
	"admin",
	"administrador",
	"api",
	"app",
	"auth",
	"biblioteca",
	"conta",
	"create",
	"editor",
	"equipe",
	"favicon",
	"geracao",
	"geracaozine",
	"help",
	"library",
	"login",
	"logout",
	"me",
	"moderacao",
	"new",
	"perfil",
	"privacidade",
	"root",
	"signup",
	"sobre",
	"support",
	"suporte",
	"termos",
	"user",
	"usuario",
	"zine",
	"zines",
];

export type PerfilPatch = {
	displayName?: string | null;
	bio?: string | null;
	username?: string | null;
	profilePublic?: boolean;
	/** Asset da foto escolhida; `null` volta para a foto do Google. */
	avatarAssetId?: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function textoLimpo(value: unknown, campo: string, maximo: number): string | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== "string") {
		throw new ZineError(`${campo}_invalido`, 400);
	}

	const texto = value.trim();

	// Vazio e ausencia de valor, nao erro: apagar a bio ou voltar ao nome do
	// Google e uma escolha legitima, e o formulario manda "" nesses casos.
	if (texto.length === 0) {
		return null;
	}

	if (texto.length > maximo) {
		throw new ZineError(`${campo}_longo`, 400);
	}

	return texto;
}

function usernameDe(value: unknown): string | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== "string") {
		throw new ZineError("username_invalido", 400);
	}

	// Aceitar "@ana" e " Ana " evita que colar o handle da propria tag de erro.
	const username = value.trim().replace(/^@/, "").toLowerCase();

	if (username.length === 0) {
		return null;
	}

	if (username.length < USERNAME_MIN_LENGTH) {
		throw new ZineError("username_curto", 400);
	}

	if (username.length > USERNAME_MAX_LENGTH) {
		throw new ZineError("username_longo", 400);
	}

	if (!USERNAME.test(username)) {
		throw new ZineError("username_invalido", 400);
	}

	if (USERNAMES_RESERVADOS.includes(username)) {
		throw new ZineError("username_reservado", 400);
	}

	return username;
}

/**
 * Id do asset da foto de perfil.
 *
 * So valida a forma aqui; se o asset existe e pertence a quem pediu e o repo
 * que confere, porque isso exige consultar o banco. `null` e vazio voltam para
 * a foto do Google, como `displayName` vazio volta para o nome da conta.
 */
function avatarAssetIdDe(value: unknown): string | null {
	if (value === null || value === "") {
		return null;
	}

	if (typeof value !== "string" || !UUID.test(value.trim())) {
		throw new ZineError("avatar_invalido", 400);
	}

	return value.trim();
}

/**
 * Campos aceitos na edicao do perfil. Ausente significa "nao mexer"; `null`
 * limpa o campo. O id do dono nao esta aqui de proposito: vem sempre da sessao.
 */
export function perfilPatchFrom(body: unknown): PerfilPatch {
	const record = asRecord(body);

	if (!record) {
		throw new ZineError("corpo_invalido", 400);
	}

	const patch: PerfilPatch = {};

	if (record.displayName !== undefined) {
		patch.displayName = textoLimpo(record.displayName, "nome", NOME_MAX_LENGTH);
	}

	if (record.bio !== undefined) {
		patch.bio = textoLimpo(record.bio, "bio", BIO_MAX_LENGTH);
	}

	if (record.username !== undefined) {
		patch.username = usernameDe(record.username);
	}

	if (record.profilePublic !== undefined) {
		if (typeof record.profilePublic !== "boolean") {
			throw new ZineError("profile_public_invalido", 400);
		}

		patch.profilePublic = record.profilePublic;
	}

	if (record.avatarAssetId !== undefined) {
		patch.avatarAssetId = avatarAssetIdDe(record.avatarAssetId);
	}

	return patch;
}
