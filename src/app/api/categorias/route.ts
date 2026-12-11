import { prisma } from "../../../lib/prisma.ts";
import { json } from "../../../lib/http.ts";
import { logError } from "../../../lib/log.ts";
import { listCategories } from "../../../lib/categorias/repo.ts";

/** Lista publica de categorias, com a contagem de zines de cada uma. */
export async function GET(): Promise<Response> {
        try {
                return json({ categorias: await listCategories(prisma) }, 200);
        } catch (error) {
                logError("Falha na API de categorias:", error);

                return json({ error: "falha_interna" }, 500);
        }
}
