import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { PerfilPatch } from "./input.ts";
import { ZineError } from "../zines/errors.ts";
import { getPublicProfile, type PerfilDoAutor } from "../zines/repo.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Perfil como o dono ve: inclui o que nao e publico. */
export type PerfilProprio = PerfilDoAutor & {
	email: string;
	displayName: string | null;
	bio: string | null;
	username: string | null;
	profilePublic: boolean;
	/** Asset escolhido no formulario. Nulo significa "usar a foto do Google". */
	avatarAssetId: string | null;
};

/**
 * Aceita uuid ou `@handle`.
 *
 * A tag do card usa o handle quando existe, senao o uuid: assim quem nao
 * escolheu handle continua tendo perfil, e ninguem fica sem endereco.
 */
function comoIdentificador(bruto: string): { id: string } | { username: string } {
	const limpo = decodeURIComponent(bruto).trim().replace(/^@/, "").toLowerCase();

	return UUID.test(limpo) ? { id: limpo } : { username: limpo };
}

async function idDoAutor(db: PrismaClient, identificador: string): Promise<string> {
	const alvo = comoIdentificador(identificador);

	if ("id" in alvo) {
		return alvo.id;
	}

	const autor = await db.user.findUnique({
		where: { username: alvo.username },
		select: { id: true },
	});

	if (!autor) {
		throw new ZineError("autor_nao_encontrado", 404);
	}

	return autor.id;
}

/**
 * Perfil publico, por uuid ou handle.
 *
 * Perfil desligado nao existe para terceiros: 404, como uma conta que nao
 * existe. O dono continua enxergando o proprio, senao desligar trancaria a
 * unica tela onde ele pode religar.
 */
export async function perfilPublico(
	db: PrismaClient,
	identificador: string,
	viewerId: string | null = null
): Promise<{ perfil: PerfilDoAutor; eu: boolean }> {
	const id = await idDoAutor(db, identificador);
	const eu = viewerId !== null && viewerId === id;

	const dono = await db.user.findUnique({
		where: { id },
		select: { profilePublic: true, deactivatedAt: true, deletedAt: true },
	});

	if (!dono || dono.deletedAt) {
		throw new ZineError("autor_nao_encontrado", 404);
	}

	if (!eu && (dono.deactivatedAt || !dono.profilePublic)) {
		throw new ZineError("autor_nao_encontrado", 404);
	}

	return { perfil: await getPublicProfile(db, id, viewerId), eu };
}

/** Perfil do dono da sessao, com os campos que so ele ve. */
export async function perfilProprio(db: PrismaClient, userId: string): Promise<PerfilProprio> {
	const user = await db.user.findUnique({
		where: { id: userId },
		select: {
			id: true,
			email: true,
			name: true,
			displayName: true,
			avatarUrl: true,
			avatarAssetId: true,
			bio: true,
			username: true,
			profilePublic: true,
			deactivatedAt: true,
			deletedAt: true,
		},
	});

	if (!user || user.deactivatedAt || user.deletedAt) {
		throw new ZineError("usuario_nao_encontrado", 404);
	}

	const { perfil } = await perfilPublico(db, user.id, user.id);

	return {
		...perfil,
		// `name` vira `displayName` na exibicao; aqui os dois saem separados para o
		// formulario mostrar o que foi escolhido e o que veio do Google.
		displayName: user.displayName,
		email: user.email,
		bio: user.bio,
		username: user.username,
		profilePublic: user.profilePublic,
		avatarAssetId: user.avatarAssetId,
	};
}

function isUniqueViolation(error: unknown): boolean {
	return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

/**
 * Confere que o asset da foto e de quem esta editando.
 *
 * Sem esta checagem, apontar `avatarAssetId` para o asset de outra pessoa
 * passaria a publicar a imagem alheia como avatar: a leitura publica autoriza
 * justamente por este vinculo.
 */
async function exigirAssetProprio(
	db: PrismaClient,
	userId: string,
	assetId: string
): Promise<void> {
	const asset = await db.imageAsset.findUnique({
		where: { id: assetId },
		select: { ownerId: true },
	});

	// Mesma resposta para "nao existe" e "e de outro": distinguir os dois diria a
	// quem tentou se o id existe, sem utilidade para quem edita o proprio perfil.
	if (!asset || asset.ownerId !== userId) {
		throw new ZineError("avatar_nao_encontrado", 404);
	}
}

/**
 * Edita o perfil do dono da sessao.
 *
 * O `userId` vem da sessao, nunca do corpo: aceitar um id ali deixaria
 * qualquer pessoa reescrever o perfil alheio sabendo o id.
 */
export async function editarPerfilProprio(
	db: PrismaClient,
	userId: string,
	patch: PerfilPatch
): Promise<PerfilProprio> {
	if (patch.avatarAssetId) {
		await exigirAssetProprio(db, userId, patch.avatarAssetId);
	}

	try {
		await db.user.update({ where: { id: userId }, data: patch });
	} catch (error) {
		// Handle e unico no banco; a corrida entre duas pessoas escolhendo o mesmo
		// username cai aqui em vez de virar 500.
		if (isUniqueViolation(error) && patch.username) {
			throw new ZineError("username_em_uso", 409);
		}

		throw error;
	}

	return perfilProprio(db, userId);
}
