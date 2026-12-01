import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { createDraft } from "../src/domain/draft.ts";
import { addPage, setPoemField } from "../src/domain/zine.ts";
import {
        SHARE_DESCRIPTION_MAX,
        SHARE_FALLBACK,
        SHARE_TITLE_MAX,
        resumir,
        shareMetadataFor,
        shareMetadataForId,
} from "../src/lib/zines/share.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

/** Rascunho real com o conteudo minimo que a leitura publica exibe. */
function draftCom(poesias) {
        let draft = createDraft();

        // `createDoc` ja nasce com uma pagina de poema: a primeira preenche ela e
        // as demais sao acrescentadas, senao o total sairia sempre um a mais.
        poesias.forEach((texto, indice) => {
                if (indice > 0) {
                        draft = { ...draft, doc: addPage(draft.doc) };
                }

                const pagina = draft.doc.pages[draft.doc.pages.length - 1];
                draft = { ...draft, doc: setPoemField(draft.doc, pagina.id, "body", texto) };
        });

        return draft;
}

// --- com Postgres real ------------------------------------------------------

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
        test("metadados com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");
        const { aceiteLegal } = await import("./helpers/aceite-legal.mjs");
        const { after, before } = await import("node:test");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

        const EMAIL = "share@teste-zine.local";
        const limpar = () => db.user.deleteMany({ where: { email: EMAIL } });

        let autor;

        before(async () => {
                await limpar();
                autor = await db.user.create({
                        data: { email: EMAIL, name: "Ana Marés", googleId: `sub-${EMAIL}`, ...aceiteLegal() },
                });
        });

        after(async () => {
                await db.zine.deleteMany({ where: { ownerId: autor.id } });
                await limpar();
                await db.$disconnect();
        });

        function conteudo(poesias) {
                return JSON.stringify(draftCom(poesias));
        }

        async function criar({ title, visibility, body }) {
                return db.zine.create({
                        data: {
                                title,
                                visibility,
                                content: JSON.parse(body),
                                contentVersion: 1,
                                ownerId: autor.id,
                        },
                });
        }

        test("CRITERIO: zine publico gera metadado com titulo e autor", async () => {
                const zine = await criar({
                        title: "Caderno de maré",
                        visibility: "public",
                        body: conteudo(["primeira", "segunda"]),
                });

                const meta = await shareMetadataForId(db, zine.id);

                assert.equal(meta.title, "Caderno de maré — Geração Zine");
                assert.match(meta.description, /Ana Marés/);
                assert.match(meta.description, /2 poesias/);
        });

        test("CRITERIO: zine privado nao vaza por URL direta", async () => {
                const zine = await criar({
                        title: "Segredo de bastidor",
                        visibility: "private",
                        body: conteudo(["nada"]),
                });

                const meta = await shareMetadataForId(db, zine.id);

                // Nem titulo nem autoria: o cartao social circula fora do site.
                assert.deepEqual(meta, SHARE_FALLBACK);
                assert.ok(!/Segredo/.test(meta.title + meta.description));
                assert.ok(!/Ana/.test(meta.title + meta.description));
        });

        test("zine de outro dono com visibility private responde igual a inexistente", async () => {
                const zine = await criar({
                        title: "Rascunho",
                        visibility: "private",
                        body: conteudo(["x"]),
                });

                const meta = await shareMetadataForId(db, zine.id);
                const inexistente = await shareMetadataForId(db, "11111111-1111-1111-1111-111111111111");

                assert.deepEqual(meta, inexistente, "os dois casos precisam ser indistinguiveis");
        });

        test("conteudo corrompido ainda gera metadado util", async () => {
                const zine = await db.zine.create({
                        data: { title: "Quebrado", visibility: "public", content: { lixo: true }, contentVersion: 1, ownerId: autor.id },
                });

                const meta = await shareMetadataForId(db, zine.id);

                assert.equal(meta.title, "Quebrado — Geração Zine");
                assert.match(meta.description, /Ana Marés/);
        });
}

// --- sem banco: so regra pura e leitura de arquivo ---------------------------
// Depois dos hooks de proposito: o `after` do escopo raiz dispara assim que o
// `before` termina, e testes aqui no topo apagariam o autor recem-criado.

test("o titulo do zine vai para o cartao social com o nome do site", () => {
        const meta = shareMetadataFor({
                title: "Caderno de maré",
                author: "Ana",
                draft: draftCom(["primeira poesia"]),
        });

        assert.equal(meta.title, "Caderno de maré — Geração Zine");
        assert.ok(meta.title.length <= SHARE_TITLE_MAX);
});

test("a descricao credita o autor e resume o conteudo", () => {
        const meta = shareMetadataFor({
                title: "Caderno de maré",
                author: "Ana",
                draft: draftCom(["primeira", "segunda"]),
        });

        assert.match(meta.description, /Zine de Ana/);
        assert.match(meta.description, /2 poesias/);
        assert.ok(meta.description.length <= SHARE_DESCRIPTION_MAX);
});

test("a descricao usa singular quando ha uma poesia so", () => {
        const meta = shareMetadataFor({
                title: "Um",
                author: "Ana",
                draft: draftCom(["unica"]),
        });

        assert.match(meta.description, /1 poesia/);
        assert.ok(!/1 poesias/.test(meta.description), "concordancia errada no cartao");
});

test("zine sem autor nao escreve 'Zine de null'", () => {
        const meta = shareMetadataFor({
                title: "Sem autoria",
                author: null,
                draft: draftCom(["texto"]),
        });

        assert.ok(!/null|undefined/.test(meta.description), meta.description);
        assert.match(meta.description, /^Zine com /);
});

test("titulo vazio cai no texto generico, sem sobrar so o sufixo", () => {
        const meta = shareMetadataFor({ title: "   ", author: "Ana", draft: draftCom(["x"]) });

        assert.equal(meta.title, SHARE_FALLBACK.title);
});

test("titulo longo e cortado no limite, sem quebrar palavra", () => {
        const meta = shareMetadataFor({
                title: "palavra ".repeat(40),
                author: "Ana",
                draft: draftCom(["x"]),
        });

        assert.ok(meta.title.length <= SHARE_TITLE_MAX, `${meta.title.length} > ${SHARE_TITLE_MAX}`);
        assert.ok(meta.title.endsWith("— Geração Zine"), "o sufixo do site precisa sobreviver ao corte");
        assert.match(meta.title, /…/);
        // Nenhuma palavra partida ao meio antes da reticencia.
        assert.ok(!/palavr…/.test(meta.title), meta.title);
});

test("conteudo ilegivel nao inventa quantidade de paginas", () => {
        const meta = shareMetadataFor({ title: "Quebrado", author: "Ana", draft: null });

        assert.ok(!/poesia/.test(meta.description), meta.description);
        assert.match(meta.description, /Ana/);
});

test("espacos e quebras de linha nao vazam para o metadado", () => {
        const meta = shareMetadataFor({
                title: "  Meu\n  zine  ",
                author: "  Ana\n Silva ",
                draft: draftCom(["x"]),
        });

        assert.equal(meta.title, "Meu zine — Geração Zine");
        assert.ok(!/\n/.test(meta.description), meta.description);
});

test("resumir devolve o texto intacto quando ja cabe", () => {
        assert.equal(resumir("curto", 20), "curto");
        assert.equal(resumir("  com   espacos  ", 40), "com espacos");
});

test("a rota de leitura e cliente e por isso a metadata mora no layout", () => {
        // Componente de cliente nao exporta `generateMetadata`; o layout do
        // segmento e o unico lugar que roda no servidor para esta rota.
        const pagina = ler("src/app/Library/[id]/page.tsx");
        const layout = ler("src/app/Library/[id]/layout.tsx");

        assert.match(pagina, /^"use client";/);
        assert.ok(!/generateMetadata/.test(pagina));
        assert.match(layout, /export async function generateMetadata/);
        assert.match(layout, /params: Promise<\{ id: string \}>/);
});

test("a metadata consulta so zine publico e nao propaga o erro", () => {
        const share = ler("src/lib/zines/share.ts");

        // `getPublicZine` filtra `visibility: "public"`: zine privado alheio vira
        // 404 e cai no fallback, entao o metadado nao revela titulo nem autor.
        assert.match(share, /getPublicZine\(db, id\)/);
        assert.match(share, /catch \{\s*return SHARE_FALLBACK;/);
});

test("id invalido e zine inexistente nao vazam nada no metadado", async () => {
        // Banco ausente reproduz o pior caso: a consulta falha antes de filtrar.
        // O metadado precisa ser o generico, nunca um titulo ou autoria.
        const anterior = process.env.DATABASE_URL;
        delete process.env.DATABASE_URL;

        try {
                const { prisma } = await import("../src/lib/prisma.ts");

                for (const id of ["nao-e-uuid", "00000000-0000-0000-0000-000000000000"]) {
                        assert.deepEqual(await shareMetadataForId(prisma, id), SHARE_FALLBACK, id);
                }
        } finally {
                if (anterior === undefined) {
                        delete process.env.DATABASE_URL;
                } else {
                        process.env.DATABASE_URL = anterior;
                }
        }
});

test("o layout nao interfere no corpo da pagina", () => {
        const layout = ler("src/app/Library/[id]/layout.tsx");

        assert.match(layout, /return <>\{children\}<\/>;/);
});
