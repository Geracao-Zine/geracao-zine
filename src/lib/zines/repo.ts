import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { InputJsonValue } from "../../generated/prisma/internal/prismaNamespace.ts";
import type { ZineModel } from "../../generated/prisma/models/Zine.ts";
import type { Visibility, ZinePatch } from "./input.ts";
import { ZineError } from "./errors.ts";
import { slugWithSuffix, slugify } from "./slug.ts";
import { isFollowing } from "../perfil/follows.ts";
import { avatarExibido } from "../perfil/avatar.ts";
import { SEM_CATEGORIA } from "../categorias/constantes.ts";

export type ZineCategory = {
        id: string;
        slug: string;
        name: string;
};

export type ZineAuthor = {
        /**
         * Id da conta. E o endereco do perfil publico quando o autor nao tem
         * handle. Nulo quando o perfil foi desligado: sem id, a tag do card
         * volta a ser texto, porque o perfil nao existe mais para quem le.
         */
        id: string | null;
        name: string | null;
        avatarUrl: string | null;
        /** Handle sem o `@`. Quando existe, e o endereco preferido do perfil. */
        username: string | null;
};

/**
 * O que sai para o cliente. Igual ao model, menos `ownerId`: o dono ja e quem
 * fez a requisicao, e devolver o campo so daria motivo para tentar envia-lo de
 * volta. `mine` existe para a tela nao precisar comparar ids que nao recebe.
 */
export type PublicZine = {
        id: string;
        title: string;
        visibility: Visibility;
        content: unknown;
        contentVersion: number;
        slug: string | null;
        createdAt: string;
        updatedAt: string;
        /** Quem escreveu: a biblioteca publica precisa creditar o autor. */
        author: ZineAuthor;
        /** Categoria de descoberta; nulo enquanto o autor nao escolheu. */
        category: ZineCategory | null;
        /** Verdadeiro quando quem pediu e o dono. */
        mine: boolean;
        favorited: boolean;
        /** Quantas contas favoritaram o zine, o "curtir" da interface. */
        likesCount: number;
};

/**
 * O autor como vem do banco (select `AUTOR`). Separado de `ZineAuthor`, que e o
 * que sai para o cliente: `displayName` e `profilePublic` existem so aqui e
 * decidem o que o `author` publico vai mostrar.
 */
type AutorDoBanco = {
        id: string;
        name: string | null;
        displayName: string | null;
        avatarUrl: string | null;
        username: string | null;
        profilePublic: boolean;
};

type ZineComAutor = ZineModel & {
        owner?: AutorDoBanco | null;
        category?: ZineCategory | null;
        _count?: { favorites: number };
};

/**
 * `viewerId` decide `mine`; `favorited` vem de quem consultou, porque depende
 * da tabela de favoritos e nao da linha do zine.
 */
export function toPublicZine(
        zine: ZineComAutor,
        viewerId: string | null = null,
        favorited = false
): PublicZine {
        return {
                id: zine.id,
                title: zine.title,
                visibility: zine.visibility as Visibility,
                content: zine.content,
                contentVersion: zine.contentVersion,
                slug: zine.slug,
                createdAt: zine.createdAt.toISOString(),
                updatedAt: zine.updatedAt.toISOString(),
                author: {
                        // Perfil desligado nao tem endereco publico: o credito de autoria
                        // continua (nome e foto), mas a tag deixa de ser link. O item 10.5
                        // pede exatamente isso — some o perfil, nao o zine.
                        id:
                                zine.owner?.profilePublic === false
                                        ? null
                                        : (zine.owner?.id ?? zine.ownerId),
                        name: nomeExibido(zine.owner),
                        avatarUrl: zine.owner?.avatarUrl ?? null,
                        username:
                                zine.owner?.profilePublic === false ? null : (zine.owner?.username ?? null),
                },
                category: zine.category
                        ? {
                                  id: zine.category.id,
                                  slug: zine.category.slug,
                                  name: zine.category.name,
                          }
                        : null,
                mine: viewerId !== null && zine.ownerId === viewerId,
                favorited,
                // `?? 0` cobre consulta que esqueca o `_count`: sem a contagem o
                // numero certo e zero, nunca `undefined` na tela.
                likesCount: zine._count?.favorites ?? 0,
        };
}

const AUTOR = {
        select: {
                id: true,
                name: true,
                displayName: true,
                avatarUrl: true,
                username: true,
                profilePublic: true,
        },
} as const;

/**
 * `_count` numa lista nao vira N+1: o Prisma resolve a contagem no mesmo
 * `findMany`, com um `group by` no banco.
 */
const COM_CONTAGEM = {
        owner: AUTOR,
        category: { select: { id: true, slug: true, name: true } },
        _count: { select: { favorites: true } },
} as const;

/** Conta que ainda aparece e pode assinar um zine publico. */
const AUTOR_ATIVO = { deactivatedAt: null, deletedAt: null } as const;

// O nome escolhido no perfil vence o do Google. Sem `displayName`, o `name` da
// conta e o melhor palpite: e o nome que a pessoa ja usa ao entrar.
function nomeExibido(
        owner: { name: string | null; displayName?: string | null } | null | undefined
): string | null {
        const escolhido = owner?.displayName?.trim();

        return escolhido && escolhido.length > 0 ? escolhido : (owner?.name ?? null);
}

function isUniqueViolation(error: unknown): boolean {
        return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

async function slugIsTaken(db: PrismaClient, slug: string, id: string): Promise<boolean> {
        const existente = await db.zine.findUnique({ where: { slug } });

        return existente !== null && existente.id !== id;
}

// Um slug so e definido quando o zine fica publico, entao ele nunca aparece
// numa URL privada. Se duas pessoas publicarem "meu-zine", a segunda recebe um
// sufixo em vez de um erro: colidir titulo nao pode impedir a publicacao.
async function slugFor(db: PrismaClient, title: string, id: string): Promise<string> {
        const base = slugify(title);

        if (!(await slugIsTaken(db, base, id)) && base.length > 0) {
                return base;
        }

        return slugWithSuffix(base, id);
}

async function assertCategoria(db: PrismaClient, id: string): Promise<void> {
        const categoria = await db.category.findUnique({ where: { id }, select: { id: true } });

        if (!categoria) {
                throw new ZineError("categoria_invalida", 400);
        }
}

/** Ids dos zines que `userId` favoritou, para marcar a lista numa consulta so. */
async function favoritedIds(db: PrismaClient, userId: string | null): Promise<Set<string>> {
        if (!userId) {
                return new Set();
        }

        const linhas = await db.favorite.findMany({ where: { userId }, select: { zineId: true } });

        return new Set(linhas.map((linha) => linha.zineId));
}

export async function listOwnZines(db: PrismaClient, ownerId: string): Promise<PublicZine[]> {
        const zines = await db.zine.findMany({
                where: { ownerId, deletedAt: null },
                orderBy: { updatedAt: "desc" },
                include: COM_CONTAGEM,
        });

        const favoritos = await favoritedIds(db, ownerId);

        return zines.map((zine) => toPublicZine(zine, ownerId, favoritos.has(zine.id)));
}

export async function listPublicZines(
        db: PrismaClient,
        viewerId: string | null = null,
        categorySlug: string | null = null
): Promise<PublicZine[]> {
        const zines = await db.zine.findMany({
                // A biblioteca inclui os zines publicos do proprio leitor; os
                // privados continuam apenas em listOwnZines.
                where: {
                        visibility: "public",
                        deletedAt: null,
                        owner: AUTOR_ATIVO,
                        // `sem-categoria` e o unico filtro que nao aponta para uma
                        // linha de categories: ele encontra os zines anteriores a
                        // esta funcionalidade.
                        ...(categorySlug === SEM_CATEGORIA
                                ? { categoryId: null }
                                : categorySlug
                                        ? { category: { slug: categorySlug } }
                                        : {}),
                },
                orderBy: { updatedAt: "desc" },
                include: COM_CONTAGEM,
        });

        const favoritos = await favoritedIds(db, viewerId);

        return zines.map((zine) => toPublicZine(zine, viewerId, favoritos.has(zine.id)));
}

/**
 * Zines favoritados por quem pediu.
 *
 * Filtra por `public`: um zine que era publico quando foi favoritado pode ter
 * virado privado depois, e nesse caso ele sai da lista em vez de continuar
 * visivel pelo favorito.
 */
export async function listFavoritedZines(db: PrismaClient, userId: string): Promise<PublicZine[]> {
        const zines = await db.zine.findMany({
                where: {
                        visibility: "public",
                        deletedAt: null,
                        owner: AUTOR_ATIVO,
                        favorites: { some: { userId } },
                },
                orderBy: { updatedAt: "desc" },
                include: COM_CONTAGEM,
        });

        return zines.map((zine) => toPublicZine(zine, userId, true));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Um id fora do formato de uuid faz o Prisma lancar erro de validacao, que
// viraria 500. Para quem chama, um id assim e simplesmente um zine que nao
// existe: 404.
function assertUuid(id: string, codigo = "zine_nao_encontrado"): void {
        if (!UUID.test(id)) {
                throw new ZineError(codigo, 404);
        }
}

/**
 * Busca um zine do dono da sessao.
 *
 * Zine de outro dono responde exatamente como zine inexistente, com 404: um 403
 * confirmaria que o id existe e deixaria alguem enumerar os zines alheios.
 */
async function ownZineOr404(db: PrismaClient, ownerId: string, id: string): Promise<ZineModel> {
        assertUuid(id);

        const zine = await db.zine.findFirst({ where: { id, ownerId, deletedAt: null } });

        if (!zine) {
                throw new ZineError("zine_nao_encontrado", 404);
        }

        return zine;
}

export async function getOwnZine(db: PrismaClient, ownerId: string, id: string): Promise<PublicZine> {
        assertUuid(id);

        const zine = await db.zine.findFirst({
                where: { id, ownerId, deletedAt: null },
                include: COM_CONTAGEM,
        });

        if (!zine) {
                throw new ZineError("zine_nao_encontrado", 404);
        }

        const favoritos = await favoritedIds(db, ownerId);

        return toPublicZine(zine, ownerId, favoritos.has(zine.id));
}

export async function getPublicZine(
        db: PrismaClient,
        id: string,
        viewerId: string | null = null
): Promise<PublicZine> {
        assertUuid(id);

        const zine = await db.zine.findFirst({
                where: { id, visibility: "public", deletedAt: null, owner: AUTOR_ATIVO },
                include: COM_CONTAGEM,
        });

        if (!zine) {
                throw new ZineError("zine_nao_encontrado", 404);
        }

        const favoritos = await favoritedIds(db, viewerId);

        return toPublicZine(zine, viewerId, favoritos.has(zine.id));
}

export async function createZine(
        db: PrismaClient,
        ownerId: string,
        dados: {
                title: string;
                content: InputJsonValue;
                contentVersion: number;
                visibility: Visibility;
                categoryId: string | null;
        }
): Promise<PublicZine> {
        if (dados.categoryId) {
                await assertCategoria(db, dados.categoryId);
        }

        // O slug depende do id (sufixo de desempate), e o id so existe depois do
        // create. Por isso o zine nasce sem slug e ele e definido no passo
        // seguinte, quando ja da para checar colisao com o id em maos.
        const zine = await db.zine.create({
                data: {
                        ownerId,
                        title: dados.title,
                        content: dados.content,
                        contentVersion: dados.contentVersion,
                        visibility: dados.visibility,
                        categoryId: dados.categoryId,
                },
                include: COM_CONTAGEM,
        });

        if (dados.visibility !== "public") {
                return toPublicZine(zine, ownerId);
        }

        const comSlug = await db.zine.update({
                where: { id: zine.id },
                data: { slug: await slugFor(db, dados.title, zine.id) },
                include: COM_CONTAGEM,
        });

        return toPublicZine(comSlug, ownerId);
}

/**
 * Atualiza um zine do dono.
 *
 * O slug acompanha a visibilidade: nasce ao publicar, e some ao voltar para
 * privado, porque a doc do model diz que ele e nulo enquanto o zine e privado.
 */
export async function updateZine(
        db: PrismaClient,
        ownerId: string,
        id: string,
        patch: ZinePatch
): Promise<PublicZine> {
        await ownZineOr404(db, ownerId, id);

        const data: {
                title?: string;
                content?: InputJsonValue;
                contentVersion?: number;
                visibility?: Visibility;
                slug?: string | null;
                categoryId?: string | null;
        } = {};

        if (patch.title !== undefined) {
                data.title = patch.title;
        }

        if (patch.content !== undefined) {
                data.content = patch.content as InputJsonValue;
        }

        if (patch.contentVersion !== undefined) {
                data.contentVersion = patch.contentVersion;
        }

        if (patch.visibility !== undefined) {
                data.visibility = patch.visibility;

                if (patch.visibility === "private") {
                        data.slug = null;
                }
        }

        if (patch.categoryId !== undefined) {
                if (patch.categoryId !== null) {
                        await assertCategoria(db, patch.categoryId);
                }

                data.categoryId = patch.categoryId;
        }

        // O slug depende do titulo final e da visibilidade final, por isso so e
        // recalculado depois de saber as duas.
        const alvo = await db.zine.findUniqueOrThrow({ where: { id } });
        const tituloFinal = data.title ?? alvo.title;
        const visibilidadeFinal = data.visibility ?? (alvo.visibility as Visibility);

        if (visibilidadeFinal === "public" && alvo.slug === null) {
                data.slug = await slugFor(db, tituloFinal, id);
        }

        try {
                const zine = await db.zine.update({ where: { id }, data, include: COM_CONTAGEM });
                return toPublicZine(zine, ownerId);
        } catch (error) {
                // Duas publicacoes simultaneas com o mesmo titulo podem escolher o
                // mesmo slug entre a checagem e o update. Quem perde a corrida tenta
                // de novo com sufixo, em vez de devolver 500.
                if (isUniqueViolation(error) && visibilidadeFinal === "public") {
                        const zine = await db.zine.update({
                                where: { id },
                                data: { ...data, slug: slugWithSuffix(slugify(tituloFinal), id) },
                                include: COM_CONTAGEM,
                        });

                        return toPublicZine(zine, ownerId);
                }

                throw error;
        }
}

export async function deleteZine(db: PrismaClient, ownerId: string, id: string): Promise<void> {
        await ownZineOr404(db, ownerId, id);
        await db.zine.delete({ where: { id } });
}

/**
 * Favorita um zine publico.
 *
 * Idempotente: favoritar duas vezes (dois cliques, duas abas) deixa uma linha
 * so, em vez de estourar a chave unica como erro para quem clicou. Zine privado
 * responde 404 mesmo existindo: o favorito nao pode ser um atalho para
 * descobrir zine alheio.
 */
export async function favoriteZine(db: PrismaClient, userId: string, zineId: string): Promise<PublicZine> {
        assertUuid(zineId);

        const zine = await db.zine.findFirst({
                where: { id: zineId, visibility: "public", deletedAt: null, owner: AUTOR_ATIVO },
                include: COM_CONTAGEM,
        });

        if (!zine) {
                throw new ZineError("zine_nao_encontrado", 404);
        }

        try {
                await db.favorite.create({ data: { userId, zineId } });
        } catch (error) {
                // P2002 aqui significa "ja estava favoritado", que e o estado desejado.
                if (!isUniqueViolation(error)) {
                        throw error;
                }
        }

        // A contagem do `findFirst` acima e anterior ao `create`, e no primeiro
        // favorito sairia uma unidade atras. Contar depois do insert devolve o
        // numero que a tela vai mostrar.
        const total = await db.favorite.count({ where: { zineId } });

        return toPublicZine({ ...zine, _count: { favorites: total } }, userId, true);
}

/** Remove o favorito. Desfavoritar o que nao estava favoritado nao e erro. */
export async function unfavoriteZine(db: PrismaClient, userId: string, zineId: string): Promise<void> {
        assertUuid(zineId);
        await db.favorite.deleteMany({ where: { userId, zineId } });
}

/** Perfil publico de quem escreve. O email fica de fora: nao e dado publico. */
export type PerfilDoAutor = {
        id: string;
        /** Nome de exibicao: o escolhido no perfil, ou o do Google. */
        name: string | null;
        avatarUrl: string | null;
        /** Handle sem o `@`. Nulo enquanto o autor nao escolheu um. */
        username: string | null;
        bio: string | null;
        profilePublic: boolean;
        /** Quantidade total de contas que seguem este autor. */
        followersCount: number;
        /** Quantidade total de contas que este autor segue. */
        followingCount: number;
        /** Verdadeiro quando quem pediu ja segue este autor. */
        following: boolean;
        /** Zines do autor, do mais recente para o mais antigo. */
        zines: PublicZine[];
};

/**
 * Perfil publico de um autor e o que ele divulgou.
 *
 * Nao existe "autor inexistente" para quem chama: id fora do formato de uuid ou
 * conta que nao existe responde 404, mas conta existente sem zine publico
 * responde 200 com lista vazia. A diferenca importa porque um perfil sem nada
 * publicado ainda e um perfil — dizer "nao existe" seria mentira.
 */
export async function getPublicProfile(
        db: PrismaClient,
        autorId: string,
        viewerId: string | null = null
): Promise<PerfilDoAutor> {
        assertUuid(autorId, "autor_nao_encontrado");

        const autor = await db.user.findUnique({
                where: { id: autorId },
                select: {
                        id: true,
                        name: true,
                        displayName: true,
                        avatarUrl: true,
                        avatarAssetId: true,
                        username: true,
                        bio: true,
                        profilePublic: true,
                        deactivatedAt: true,
                        deletedAt: true,
                },
        });

        if (!autor || autor.deletedAt || (autor.deactivatedAt && viewerId !== autorId)) {
                throw new ZineError("autor_nao_encontrado", 404);
        }

        // O dono ve os proprios rascunhos na sua visita (10.6). Para os demais a
        // lista continua sendo so o que foi publicado: quem decide e a sessao,
        // nunca um parametro da URL.
        const proprio = viewerId !== null && viewerId === autorId;

        const [zines, followersCount, followingCount, following] = await Promise.all([
                db.zine.findMany({
                        where: proprio
                                ? { ownerId: autorId, deletedAt: null }
                                : { ownerId: autorId, visibility: "public", deletedAt: null },
                        orderBy: { updatedAt: "desc" },
                        include: COM_CONTAGEM,
                }),
                db.follow.count({ where: { followingId: autorId, follower: AUTOR_ATIVO } }),
                db.follow.count({ where: { followerId: autorId, following: AUTOR_ATIVO } }),
                isFollowing(db, viewerId, autorId),
        ]);

        const favoritos = await favoritedIds(db, viewerId);

        return {
                id: autor.id,
                name: nomeExibido(autor),
                avatarUrl: avatarExibido(autor),
                username: autor.username,
                bio: autor.bio,
                profilePublic: autor.profilePublic,
                followersCount,
                followingCount,
                following,
                zines: zines.map((zine) => toPublicZine(zine, viewerId, favoritos.has(zine.id))),
        };
}
