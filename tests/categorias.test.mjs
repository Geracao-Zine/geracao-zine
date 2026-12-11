import assert from "node:assert/strict";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";
import { after, before, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const categorias = await import("../src/app/api/categorias/route.ts");
const zines = await import("../src/app/api/zines/route.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

function pedidoLista(query = "") {
        return new Request(`${BASE}/api/zines${query}`);
}

if (semBanco) {
        test("categorias e filtro por categoria (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

        const EMAIL = "dono@teste-categorias.local";
        const TITULO = "Zine de categoria";
        let dono;

        before(async () => {
                await db.user.deleteMany({ where: { email: EMAIL } });
                dono = await db.user.create({
                        data: { email: EMAIL, name: "Dono", googleId: `sub-${EMAIL}`, ...aceiteLegal() },
                });
        });

        after(async () => {
                await db.zine.deleteMany({ where: { ownerId: dono.id } });
                await db.user.deleteMany({ where: { email: EMAIL } });
                await db.$disconnect();
        });

        test("a API lista as categorias criadas pela migration", async () => {
                const response = await categorias.GET();
                const corpo = await response.json();

                assert.equal(response.status, 200);
                const slugs = corpo.categorias.map((categoria) => categoria.slug);

                assert.ok(slugs.includes("poesia"));
                assert.ok(slugs.includes("ficcao"));
                assert.ok(slugs.includes("outros"));
        });

        test("a biblioteca filtra por categoria e encontra os sem categoria", async () => {
                const poesia = await db.category.findUniqueOrThrow({ where: { slug: "poesia" } });
                const ficcao = await db.category.findUniqueOrThrow({ where: { slug: "ficcao" } });
                const comCategoria = await db.zine.create({
                        data: {
                                ownerId: dono.id,
                                title: TITULO,
                                content: { version: 1 },
                                contentVersion: 1,
                                visibility: "public",
                                categoryId: poesia.id,
                        },
                });
                const semCategoria = await db.zine.create({
                        data: {
                                ownerId: dono.id,
                                title: `${TITULO} sem categoria`,
                                content: { version: 1 },
                                contentVersion: 1,
                                visibility: "public",
                        },
                });

                const daPoesia = await (await zines.GET(pedidoLista("?scope=public&category=poesia"))).json();
                const daFiccao = await (await zines.GET(pedidoLista("?scope=public&category=ficcao"))).json();
                const sem = await (await zines.GET(pedidoLista("?scope=public&category=sem-categoria"))).json();

                assert.ok(daPoesia.zines.some((zine) => zine.id === comCategoria.id));
                assert.equal(daPoesia.zines.find((zine) => zine.id === comCategoria.id).category.slug, "poesia");
                assert.equal(daFiccao.zines.some((zine) => zine.id === comCategoria.id), false);
                assert.ok(sem.zines.some((zine) => zine.id === semCategoria.id));
                assert.equal(sem.zines.some((zine) => zine.id === comCategoria.id), false);
                assert.ok(ficcao.id);
        });

        test("categoria inexistente devolve lista vazia, nao erro", async () => {
                const response = await zines.GET(pedidoLista("?scope=public&category=nao-existe"));

                assert.equal(response.status, 200);
                assert.deepEqual((await response.json()).zines, []);
        });
}
