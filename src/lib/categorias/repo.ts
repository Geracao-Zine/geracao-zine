import type { PrismaClient } from "../../generated/prisma/client.ts";

/** Categoria como a biblioteca precisa: nome para exibir e contagem para orientar. */
export type CategoriaDaBiblioteca = {
        id: string;
        slug: string;
        name: string;
        description: string | null;
        position: number;
        /** Zines publicos de autores ativos nesta categoria. */
        zinesCount: number;
};

/**
 * Categorias na ordem editorial.
 *
 * A contagem usa os mesmos filtros da biblioteca publica: zine publico, nao
 * apagado e de autor ativo. Categoria vazia continua na lista para o filtro
 * nao mudar de forma quando o primeiro zine chega.
 */
export async function listCategories(db: PrismaClient): Promise<CategoriaDaBiblioteca[]> {
        const categorias = await db.category.findMany({
                orderBy: [{ position: "asc" }, { name: "asc" }],
                select: {
                        id: true,
                        slug: true,
                        name: true,
                        description: true,
                        position: true,
                        _count: {
                                select: {
                                        zines: {
                                                where: {
                                                        visibility: "public",
                                                        deletedAt: null,
                                                        owner: { deactivatedAt: null, deletedAt: null },
                                                },
                                        },
                                },
                        },
                },
        });

        return categorias.map(({ _count, ...categoria }) => ({
                ...categoria,
                zinesCount: _count.zines,
        }));
}
