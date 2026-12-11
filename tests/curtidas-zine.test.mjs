import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";
import { after, before, beforeEach, test } from "node:test";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const zines = await import("../src/app/api/zines/route.ts");
const detalhe = await import("../src/app/api/zines/[id]/route.ts");
const favorito = await import("../src/app/api/zines/[id]/favorite/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");
const { curtidasAposDesfavoritar, numeroDeCurtidas, textoDeCurtidas } = await import("../src/lib/zines/curtidas.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

const CONTEUDO = { version: 1, cover: { title: "Teste" }, doc: { pages: [] } };

function pedidoLista(cookie, query = "") {
        return new Request(`${BASE}/api/zines${query}`, { headers: cookie ? { cookie } : {} });
}

function pedidoCria(body, cookie) {
        return new Request(`${BASE}/api/zines`, {
                method: "POST",
                headers: {
                        "content-type": "application/json",
                        host: "localhost:3000",
                        ...(cookie ? { cookie } : {}),
                },
                body: JSON.stringify(body),
        });
}

function pedidoFavorito(id, cookie, method) {
        return new Request(`${BASE}/api/zines/${id}/favorite`, {
                method,
                headers: { host: "localhost:3000", ...(cookie ? { cookie } : {}) },
        });
}

const params = (id) => ({ params: Promise.resolve({ id }) });

// --- texto, sem banco ------------------------------------------------------

test("o singular e o plural da contagem", () => {
        assert.equal(textoDeCurtidas(0), "0 curtidas");
        assert.equal(textoDeCurtidas(1), "1 curtida");
        assert.equal(textoDeCurtidas(2), "2 curtidas");
});

test("numero invalido nao vira 'NaN curtidas' na tela", () => {
        // A API pode devolver campo ausente ou corpo estranho; a tela nunca deve
        // mostrar "NaN" nem "-1 curtidas".
        assert.equal(textoDeCurtidas(undefined), "0 curtidas");
        assert.equal(textoDeCurtidas(null), "0 curtidas");
        assert.equal(textoDeCurtidas(Number.NaN), "0 curtidas");
        assert.equal(textoDeCurtidas(-5), "0 curtidas");
        assert.equal(textoDeCurtidas(3.7), "3 curtidas");
});

test("o numero ao lado do coracao some quando nao ha curtidas", () => {
        assert.equal(numeroDeCurtidas(0), null);
        assert.equal(numeroDeCurtidas(undefined), null);
        assert.equal(numeroDeCurtidas(Number.NaN), null);
        assert.equal(numeroDeCurtidas(-2), null);
        assert.equal(numeroDeCurtidas(1), 1);
        assert.equal(numeroDeCurtidas(3.7), 3);
});

test("desfavoritar tira uma curtida, sem descer abaixo de zero", () => {
        assert.equal(curtidasAposDesfavoritar(5), 4);
        assert.equal(curtidasAposDesfavoritar(1), 0);
        assert.equal(curtidasAposDesfavoritar(0), 0, "zero nunca vira -1");
        assert.equal(curtidasAposDesfavoritar(Number.NaN), 0);
});

test("a listagem e o detalhe usam o botao com a contagem", () => {
        const card = ler("src/components/ZineCard/index.tsx");
        const pagina = ler("src/app/Library/[id]/page.tsx");

        assert.match(card, /total=\{zine\.likesCount\}/, "o botao da listagem mostra a contagem");
        assert.match(card, /<Curtidas total=\{zine\.likesCount\} compacto \/>/, "o card do dono mostra o coracao readonly");
        assert.match(pagina, /total=\{zine\.likesCount\}/, "o botao do detalhe mostra a contagem");
        assert.match(pagina, /<Curtidas total=\{zine\.likesCount\} compacto \/>/, "o detalhe do dono mostra o coracao readonly");
});

test("o coracao readonly continua visivel sem curtidas", () => {
        const curtidas = ler("src/components/Curtidas/index.tsx");

        assert.ok(!curtidas.includes("if (compacto && numero === null)"), "o coracao nao pode sumir no zero");
        assert.match(curtidas, /compacto \? numero : textoDeCurtidas\(total\)/);
        assert.match(curtidas, /const rotulo = numero === null \? "Nenhuma curtida"/);
});

// --- com Postgres real ------------------------------------------------------

if (semBanco) {
        test("curtidas com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

        const DONO = "curtida-dono@teste-curtida.local";
        const LEITOR = "curtida-leitor@teste-curtida.local";
        const OUTRO = "curtida-outro@teste-curtida.local";

        const doTeste = { email: { endsWith: "@teste-curtida.local" } };
        const limpar = () => db.user.deleteMany({ where: doTeste });

        let leitor;
        let outro;
        let cookieLeitor;
        let cookieOutro;

        before(async () => {
                await limpar();
                await db.user.create({
                        data: { email: DONO, name: "Autora", googleId: `sub-${DONO}`, ...aceiteLegal() },
                });
                leitor = await db.user.create({
                        data: { email: LEITOR, name: "Leitora", googleId: `sub-${LEITOR}`, ...aceiteLegal() },
                });
                outro = await db.user.create({
                        data: { email: OUTRO, name: "Outro", googleId: `sub-${OUTRO}`, ...aceiteLegal() },
                });
                cookieLeitor = `${SESSION_COOKIE}=${await signSessionToken({ userId: leitor.id, email: LEITOR })}`;
                cookieOutro = `${SESSION_COOKIE}=${await signSessionToken({ userId: outro.id, email: OUTRO })}`;
        });

        beforeEach(async () => {
                await db.favorite.deleteMany({ where: { user: doTeste } });
                await db.zine.deleteMany({ where: { owner: doTeste } });
        });

        after(async () => {
                await db.favorite.deleteMany({ where: { user: doTeste } });
                await db.zine.deleteMany({ where: { owner: doTeste } });
                await limpar();
                await db.$disconnect();
        });

        async function criarZine(body) {
                const response = await zines.POST(
                        pedidoCria({ content: CONTEUDO, contentVersion: 1, visibility: "public", ...body }, cookieLeitor)
                );
                return (await response.json()).zine;
        }

        async function favoritar(id, cookie) {
                const response = await favorito.POST(pedidoFavorito(id, cookie, "POST"), params(id));
                return { status: response.status, corpo: await response.json() };
        }

        test("zine novo nasce com zero curtidas", async () => {
                const criado = await criarZine({ title: "Sem curtidas" });

                assert.equal(criado.likesCount, 0);
        });

        test("CRITERIO: a listagem traz a contagem de cada zine", async () => {
                const criado = await criarZine({ title: "Contado" });
                await favoritar(criado.id, cookieLeitor);

                const corpo = await (await zines.GET(pedidoLista(cookieOutro, "?scope=public"))).json();
                const naLista = corpo.zines.find((z) => z.id === criado.id);

                assert.equal(naLista.likesCount, 1);
        });

        test("CRITERIO: o detalhe traz a contagem", async () => {
                const criado = await criarZine({ title: "No detalhe" });
                await favoritar(criado.id, cookieLeitor);

                const response = await detalhe.GET(pedidoLista(cookieOutro), params(criado.id));
                const corpo = await response.json();

                assert.equal(response.status, 200);
                assert.equal(corpo.zine.likesCount, 1);
        });

        test("o primeiro favorito ja devolve a contagem atualizada", async () => {
                // A leitura acontece antes do insert: sem recontar, a resposta sairia
                // com 0 e a tela mostraria uma curtida a menos.
                const criado = await criarZine({ title: "Primeiro" });

                const { corpo } = await favoritar(criado.id, cookieLeitor);

                assert.equal(corpo.zine.likesCount, 1, "nao pode devolver a contagem de antes do insert");
        });

        test("curtidas de pessoas diferentes somam", async () => {
                const criado = await criarZine({ title: "Duas pessoas" });

                await favoritar(criado.id, cookieLeitor);
                await favoritar(criado.id, cookieOutro);

                const corpo = await (await zines.GET(pedidoLista(cookieOutro, "?scope=public"))).json();

                assert.equal(corpo.zines.find((z) => z.id === criado.id).likesCount, 2);
        });

        test("favoritar duas vezes nao soma duas curtidas", async () => {
                const criado = await criarZine({ title: "Idempotente" });

                await favoritar(criado.id, cookieLeitor);
                const segunda = await favoritar(criado.id, cookieLeitor);

                assert.equal(segunda.corpo.zine.likesCount, 1, "repetir o clique nao infla a contagem");
        });

        test("a contagem e por zine, nao um total global", async () => {
                const primeiro = await criarZine({ title: "Um" });
                const segundo = await criarZine({ title: "Outro" });

                await favoritar(primeiro.id, cookieLeitor);

                const corpo = await (await zines.GET(pedidoLista(cookieOutro, "?scope=public"))).json();

                assert.equal(corpo.zines.find((z) => z.id === primeiro.id).likesCount, 1);
                assert.equal(corpo.zines.find((z) => z.id === segundo.id).likesCount, 0);
        });

        test("o dono ve a contagem no proprio zine privado", async () => {
                const criado = await criarZine({ title: "Privado", visibility: "private" });

                assert.equal(criado.likesCount, 0, "zine novo nao tem curtida");

                // O dono le o proprio rascunho por esta rota; a contagem precisa vir
                // junto, senao o detalhe do zine privado mostraria nada.
                const response = await detalhe.GET(pedidoLista(cookieLeitor), params(criado.id));
                const corpo = await response.json();

                assert.equal(response.status, 200);
                assert.equal(corpo.zine.likesCount, 0);
        });

        test("desfavoritar baixa a contagem", async () => {
                const criado = await criarZine({ title: "Desfeito" });

                await favoritar(criado.id, cookieLeitor);
                await favorito.DELETE(pedidoFavorito(criado.id, cookieLeitor, "DELETE"), params(criado.id));

                const corpo = await (await zines.GET(pedidoLista(cookieOutro, "?scope=public"))).json();

                assert.equal(corpo.zines.find((z) => z.id === criado.id).likesCount, 0);
        });

        test("o perfil do autor tambem traz a contagem dos zines", async () => {
                const criado = await criarZine({ title: "No perfil" });
                await favoritar(criado.id, cookieOutro);

                const autores = await import("../src/app/api/autores/[id]/route.ts");
                const response = await autores.GET(
                        new Request(`${BASE}/api/autores/${leitor.id}`, { headers: { host: "localhost:3000" } }),
                        params(leitor.id)
                );
                const corpo = await response.json();

                assert.equal(corpo.autor.zines.find((z) => z.id === criado.id).likesCount, 1);
        });
}
