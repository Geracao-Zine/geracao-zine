import type { PrismaClient } from "../../generated/prisma/client.ts";
import { avatarExibido } from "./avatar.ts";
import { ZineError } from "../zines/errors.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(id: string): void {
        if (!UUID.test(id)) {
                throw new ZineError("autor_nao_encontrado", 404);
        }
}

function nomeExibido(user: { name: string | null; displayName?: string | null }): string | null {
        const escolhido = user.displayName?.trim();

        return escolhido && escolhido.length > 0 ? escolhido : user.name;
}

function isUniqueViolation(error: unknown): boolean {
        return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

const USUARIO_PUBLICO = {
        select: {
                id: true,
                name: true,
                displayName: true,
                avatarUrl: true,
                avatarAssetId: true,
                username: true,
                profilePublic: true,
                _count: {
                        select: {
                                zines: { where: { visibility: "public" as const, deletedAt: null } },
                        },
                },
        },
} as const;

type UsuarioPublico = {
        id: string;
        name: string | null;
        displayName: string | null;
        avatarUrl: string | null;
        avatarAssetId: string | null;
        username: string | null;
        profilePublic: boolean;
        _count: { zines: number };
};

async function autorOu404(
        db: PrismaClient,
        autorId: string,
        viewerId: string | null
): Promise<{ id: string }> {
        assertUuid(autorId);

        const autor = await db.user.findUnique({
                where: { id: autorId },
                select: { id: true, profilePublic: true, deactivatedAt: true, deletedAt: true },
        });

        if (
                !autor ||
                autor.deactivatedAt ||
                autor.deletedAt ||
                (!autor.profilePublic && viewerId !== autorId)
        ) {
                throw new ZineError("autor_nao_encontrado", 404);
        }

        return autor;
}

export type EstadoDeSeguir = {
        following: boolean;
        followersCount: number;
        followingCount: number;
};

async function estadoDeSeguir(
        db: PrismaClient,
        followerId: string,
        followingId: string,
        following: boolean
): Promise<EstadoDeSeguir> {
        const [followersCount, followingCount] = await Promise.all([
                db.follow.count({
                        where: { followingId, follower: { deactivatedAt: null, deletedAt: null } },
                }),
                db.follow.count({
                        where: { followerId: followingId, following: { deactivatedAt: null, deletedAt: null } },
                }),
        ]);

        return { following, followersCount, followingCount };
}

/** Segue outro perfil. Repetir o pedido deixa o mesmo estado. */
export async function followUser(
        db: PrismaClient,
        followerId: string,
        followingId: string
): Promise<EstadoDeSeguir> {
        if (followerId === followingId) {
                throw new ZineError("nao_pode_seguir_a_si", 400);
        }

        await autorOu404(db, followingId, followerId);

        try {
                await db.follow.create({ data: { followerId, followingId } });
        } catch (error) {
                if (!isUniqueViolation(error)) {
                        throw error;
                }
        }

        return estadoDeSeguir(db, followerId, followingId, true);
}

/** Deixa de seguir. Quem nao era seguido continua no mesmo estado. */
export async function unfollowUser(
        db: PrismaClient,
        followerId: string,
        followingId: string
): Promise<EstadoDeSeguir> {
        // Nao exige perfil publico: se o autor desligou o perfil depois de ser
        // seguido, quem segue ainda precisa conseguir limpar a relacao.
        assertUuid(followingId);
        await db.follow.deleteMany({ where: { followerId, followingId } });

        return estadoDeSeguir(db, followerId, followingId, false);
}

export type TipoConexao = "followers" | "following";

export type ConexaoDoAutor = {
        /** Nulo quando o perfil esta desligado: a linha nao vira link. */
        id: string | null;
        name: string | null;
        avatarUrl: string | null;
        username: string | null;
        /** Quantidade de zines publicos, que sao as artes postadas. */
        zinesCount: number;
};

function conexaoDe(user: UsuarioPublico, viewerId: string | null, autorId: string): ConexaoDoAutor {
        const publico = user.profilePublic || viewerId === user.id || viewerId === autorId;

        return {
                id: publico ? user.id : null,
                name: nomeExibido(user),
                avatarUrl: avatarExibido(user),
                username: publico ? user.username : null,
                zinesCount: user._count.zines,
        };
}

/** Lista publica de seguidores ou de quem o autor segue. */
export async function listConnections(
        db: PrismaClient,
        autorId: string,
        tipo: TipoConexao,
        viewerId: string | null = null
): Promise<ConexaoDoAutor[]> {
        await autorOu404(db, autorId, viewerId);

        const follows = await db.follow.findMany({
                where:
                        tipo === "followers"
                                ? {
                                        followingId: autorId,
                                        follower: { deactivatedAt: null, deletedAt: null },
                                }
                                : {
                                        followerId: autorId,
                                        following: { deactivatedAt: null, deletedAt: null },
                                },
                orderBy: { createdAt: "desc" },
                select: {
                        follower: USUARIO_PUBLICO,
                        following: USUARIO_PUBLICO,
                },
        });

        return follows.map((follow) =>
                conexaoDe(tipo === "followers" ? follow.follower : follow.following, viewerId, autorId)
        );
}

/** Verdadeiro quando `viewerId` ja segue `autorId`. */
export async function isFollowing(
        db: PrismaClient,
        viewerId: string | null,
        autorId: string
): Promise<boolean> {
        if (!viewerId) {
                return false;
        }

        assertUuid(autorId);

        const follow = await db.follow.findUnique({
                where: { followerId_followingId: { followerId: viewerId, followingId: autorId } },
                select: { id: true },
        });

        return follow !== null;
}
