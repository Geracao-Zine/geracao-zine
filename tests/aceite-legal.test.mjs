import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { PRIVACY_VERSION, TERMS_VERSION, aceitouDocumentosAtuais } from "../src/lib/legal.ts";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;
const CONTEUDO = { version: 1, cover: { title: "Teste" }, doc: { pages: [] } };

function documento(nome) {
        return readFileSync(join(raiz, nome), "utf8");
}

test("o aceite exige data e versao atuais dos dois documentos", () => {
        const agora = new Date();

        assert.equal(
                aceitouDocumentosAtuais({
                        termsAcceptedAt: null,
                        termsVersion: null,
                        privacyAcceptedAt: null,
                        privacyVersion: null,
                }),
                false
        );

        assert.equal(
                aceitouDocumentosAtuais({
                        termsAcceptedAt: agora,
                        termsVersion: "0.0",
                        privacyAcceptedAt: agora,
                        privacyVersion: PRIVACY_VERSION,
                }),
                false
        );

        assert.equal(
                aceitouDocumentosAtuais({
                        termsAcceptedAt: agora,
                        termsVersion: TERMS_VERSION,
                        privacyAcceptedAt: agora,
                        privacyVersion: PRIVACY_VERSION,
                }),
                true
        );
});

test("os documentos nao deixam placeholders de dados pessoais", () => {
        for (const nome of ["TERMOS_DE_USO.md", "POLITICA_DE_PRIVACIDADE.md"]) {
                const texto = documento(nome);

                for (const marcador of ["[CONFIRMAR", "[NOME", "[CPF", "[E-MAIL", "[ENDEREÇO", "[CIDADE", "[LINK"]) {
                        assert.ok(!texto.includes(marcador), `${nome} ainda contem ${marcador}`);
                }
        }
});

test("os documentos publicos usam os dados reais confirmados", () => {
        const termos = documento("TERMOS_DE_USO.md");
        const privacidade = documento("POLITICA_DE_PRIVACIDADE.md");

        for (const texto of [termos, privacidade]) {
                assert.match(texto, /Steve Ferreira da Silva/);
                assert.match(texto, /Cotia\/SP/);
                assert.match(texto, /silvassteves@gmail\.com/);
                assert.doesNotMatch(texto, /42411273800|424\.112\.738-00/);
        }

        assert.match(privacidade, /VPS própria contratada pelo responsável/);
        assert.match(privacidade, /até \*\*30 dias\*\*/);
        assert.match(privacidade, /até \*\*12 meses\*\*/);
});

function pedidoAceite(cookie) {
        return new Request(`${BASE}/api/legal/accept`, {
                method: "POST",
                headers: {
                        host: "localhost:3000",
                        ...(cookie ? { cookie } : {}),
                },
        });
}

function pedidoCriaZine(cookie) {
        return new Request(`${BASE}/api/zines`, {
                method: "POST",
                headers: {
                        "content-type": "application/json",
                        host: "localhost:3000",
                        ...(cookie ? { cookie } : {}),
                },
                body: JSON.stringify({ title: "Aceite", content: CONTEUDO, contentVersion: 1 }),
        });
}

function pedidoEu(metodo, cookie) {
        return new Request(`${BASE}/api/autores/eu`, {
                method: metodo,
                headers: {
                        "content-type": "application/json",
                        host: "localhost:3000",
                        ...(cookie ? { cookie } : {}),
                },
                ...(metodo === "PATCH" ? { body: "{}" } : {}),
        });
}

if (semBanco) {
        test("aceite legal com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");
        const { POST: aceitar } = await import("../src/app/api/legal/accept/route.ts");
        const { POST: criarZine } = await import("../src/app/api/zines/route.ts");
        const { GET: lerEu, PATCH: editarEu } = await import("../src/app/api/autores/eu/route.ts");
        const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });
        const limpar = () => db.user.deleteMany({ where: { email: { endsWith: "@teste-aceite.local" } } });

        before(limpar);
        beforeEach(limpar);
        after(async () => {
                await limpar();
                await db.$disconnect();
        });

        async function criarPendente(email) {
                const user = await db.user.create({
                        data: { email, name: "Pendente", googleId: `sub-${email}` },
                });

                return {
                        user,
                        cookie: `${SESSION_COOKIE}=${await signSessionToken({ userId: user.id, email })}`,
                };
        }

        test("conta pendente le o proprio perfil, mas nao edita", async () => {
                const { cookie } = await criarPendente("leitura@teste-aceite.local");

                const leitura = await lerEu(pedidoEu("GET", cookie));
                const edicao = await editarEu(pedidoEu("PATCH", cookie));

                assert.equal(leitura.status, 200);
                assert.equal(edicao.status, 403);
                assert.equal((await edicao.json()).error, "termos_pendentes");
        });

        test("acao autenticada sem aceite responde 403", async () => {
                const { cookie } = await criarPendente("pendente@teste-aceite.local");

                const response = await criarZine(pedidoCriaZine(cookie));

                assert.equal(response.status, 403);
                assert.equal((await response.json()).error, "termos_pendentes");
        });

        test("aceitar grava data e versao e libera a acao", async () => {
                const { user, cookie } = await criarPendente("aceita@teste-aceite.local");

                const respostaAceite = await aceitar(pedidoAceite(cookie));
                const corpoAceite = await respostaAceite.json();

                assert.equal(respostaAceite.status, 200);
                assert.equal(corpoAceite.user.legalAccepted, true);

                const salvo = await db.user.findUnique({ where: { id: user.id } });

                assert.equal(salvo.termsVersion, TERMS_VERSION);
                assert.equal(salvo.privacyVersion, PRIVACY_VERSION);
                assert.ok(salvo.termsAcceptedAt instanceof Date);
                assert.ok(salvo.privacyAcceptedAt instanceof Date);

                const respostaZine = await criarZine(pedidoCriaZine(cookie));

                assert.equal(respostaZine.status, 201);
        });

        test("aceite sem sessao responde 401", async () => {
                const response = await aceitar(pedidoAceite(null));

                assert.equal(response.status, 401);
        });
}
