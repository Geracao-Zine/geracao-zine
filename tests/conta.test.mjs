import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const { excluirConta, inativarConta, mensagemDeErro } = await import("../src/lib/auth/client.ts");
const { DELETE, PATCH } = await import("../src/app/api/conta/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");

const ler = (nome) => readFile(new URL(`../${nome}`, import.meta.url), "utf8");

function resposta(corpo, status = 200) {
        return new Response(JSON.stringify(corpo), {
                status,
                headers: { "content-type": "application/json" },
        });
}

function espiao(resultado) {
        const chamadas = [];
        const fetcher = async (url, init) => {
                chamadas.push({ url, init });
                if (resultado instanceof Error) {
                        throw resultado;
                }
                return resultado;
        };

        return { fetcher, chamadas };
}

function pedido(metodo, cookie, corpo) {
        return new Request("http://localhost:3000/api/conta", {
                method: metodo,
                headers: {
                        host: "localhost:3000",
                        ...(cookie ? { cookie } : {}),
                        ...(corpo ? { "content-type": "application/json" } : {}),
                },
                ...(corpo ? { body: JSON.stringify(corpo) } : {}),
        });
}

test("inativarConta envia PATCH com acao explicita e same-origin", async () => {
        const { fetcher, chamadas } = espiao(resposta({ ok: true }));

        assert.deepEqual(await inativarConta(fetcher), { ok: true });
        assert.equal(chamadas[0].url, "/api/conta");
        assert.equal(chamadas[0].init.method, "PATCH");
        assert.equal(chamadas[0].init.credentials, "same-origin");
        assert.deepEqual(JSON.parse(chamadas[0].init.body), { acao: "inativar" });
});

test("excluirConta envia DELETE e nao manda corpo", async () => {
        const { fetcher, chamadas } = espiao(resposta({ ok: true }));

        assert.deepEqual(await excluirConta(fetcher), { ok: true });
        assert.equal(chamadas[0].url, "/api/conta");
        assert.equal(chamadas[0].init.method, "DELETE");
        assert.equal(chamadas[0].init.body, undefined);
        assert.equal(chamadas[0].init.credentials, "same-origin");
});

test("erro da API vira mensagem legivel, sem codigo cru", async () => {
        const { fetcher } = espiao(resposta({ error: "conta_inativa" }, 401));

        assert.deepEqual(await inativarConta(fetcher), {
                ok: false,
                motivo: mensagemDeErro("conta_inativa"),
        });
});

test("falha de rede em excluirConta nao propaga erro", async () => {
        const { fetcher } = espiao(new TypeError("fetch failed"));

        assert.deepEqual(await excluirConta(fetcher), {
                ok: false,
                motivo: mensagemDeErro("falha_ao_excluir"),
        });
});

test("PATCH recusa origem estrangeira antes de tocar no banco", async () => {
        const response = await PATCH(
                new Request("http://localhost:3000/api/conta", {
                        method: "PATCH",
                        headers: {
                                host: "localhost:3000",
                                origin: "https://site-malicioso.com",
                                "content-type": "application/json",
                        },
                        body: JSON.stringify({ acao: "inativar" }),
                }),
        );

        assert.equal(response.status, 403);
        assert.equal((await response.json()).error, "origem_invalida");
});

test("PATCH exige a acao inativar, e nao um corpo vazio", async () => {
        for (const body of ["{nao-e-json", "{}", JSON.stringify({ acao: "excluir" })]) {
                const response = await PATCH(
                        new Request("http://localhost:3000/api/conta", {
                                method: "PATCH",
                                headers: { host: "localhost:3000", "content-type": "application/json" },
                                body,
                        }),
                );

                assert.ok([400].includes(response.status), `corpo ${body}`);
        }
});

test("DELETE recusa origem estrangeira", async () => {
        const response = await DELETE(
                new Request("http://localhost:3000/api/conta", {
                        method: "DELETE",
                        headers: { host: "localhost:3000", origin: "https://site-malicioso.com" },
                }),
        );

        assert.equal(response.status, 403);
});

test("a API de conta exige sessao, CSRF e confirmacao no servidor", async () => {
        const rota = await ler("src/app/api/conta/route.ts");

        assert.match(rota, /export async function PATCH/);
        assert.match(rota, /export async function DELETE/);
        assert.match(rota, /acao !== "inativar"/);
        assert.match(rota, /deactivatedAt: new Date\(\)/);
        assert.match(rota, /\$transaction/);
        assert.match(rota, /deletedAt: agora/);
        assert.match(rota, /prisma\.zine\.updateMany/);
        assert.doesNotMatch(rota, /prisma\.user\.delete/);
        assert.match(rota, /withoutSessionCookie/);
        assert.match(rota, /isSameOrigin/);
});

test("o modal so libera exclusao com a palavra EXCLUIR", async () => {
        const modal = await ler("src/components/ModalConfirmacaoConta/index.tsx");

        assert.match(modal, /PALAVRA_DE_EXCLUSAO = "EXCLUIR"/);
        assert.match(modal, /confirmacao\.trim\(\) === PALAVRA_DE_EXCLUSAO/);
        assert.match(modal, /disabled=\{!podeConfirmar\}/);
        assert.match(modal, /role="alert"/);
        assert.match(modal, /aria-labelledby="confirmar-conta-titulo"/);
});

test("as duas opcoes aparecem nas configuracoes", async () => {
        const tela = await ler("src/components/Configuracoes/index.tsx");

        assert.match(tela, /data-testid="botao-inativar-conta"/);
        assert.match(tela, /data-testid="botao-excluir-conta"/);
        assert.match(tela, /<ModalConfirmacaoConta/);
        assert.match(tela, /await desconectar\(\)/);
});

// --- integracao com Postgres real -------------------------------------------

const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

if (semBanco) {
        test("rotas de conta com Postgres (puladas: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });
        const limpar = () => db.user.deleteMany({ where: { email: { endsWith: "@teste-conta.local" } } });

        before(limpar);
        beforeEach(limpar);
        after(async () => {
                await limpar();
                await db.$disconnect();
        });

        const conta = (email) =>
                db.user.create({
                        data: {
                                email,
                                name: "Conta de teste",
                                googleId: `sub-${email}`,
                                termsAcceptedAt: new Date(),
                                termsVersion: "0.1",
                                privacyAcceptedAt: new Date(),
                                privacyVersion: "0.1",
                        },
                });

        test("inativar grava a data, limpa o cookie e invalida a sessao", async () => {
                const user = await conta("inativar@teste-conta.local");
                const zine = await db.zine.create({
                        data: {
                                ownerId: user.id,
                                title: "Zine pausado",
                                content: {},
                                visibility: "public",
                        },
                });
                const token = await signSessionToken({ userId: user.id, email: user.email });
                const cookie = `${SESSION_COOKIE}=${token}`;

                const response = await PATCH(pedido("PATCH", cookie, { acao: "inativar" }));

                assert.equal(response.status, 200);
                assert.match(response.headers.getSetCookie()[0], new RegExp(`^${SESSION_COOKIE}=;`));

                const atualizado = await db.user.findUnique({ where: { id: user.id } });
                assert.ok(atualizado?.deactivatedAt instanceof Date);

                const segunda = await PATCH(pedido("PATCH", cookie, { acao: "inativar" }));
                assert.equal(segunda.status, 401);
                assert.equal((await segunda.json()).error, "conta_inativa");

                const { getPublicZine, listPublicZines } = await import("../src/lib/zines/repo.ts");
                const { perfilPublico } = await import("../src/lib/perfil/repo.ts");

                assert.ok(!(await listPublicZines(db)).some((item) => item.id === zine.id));
                await assert.rejects(() => getPublicZine(db, zine.id), /zine_nao_encontrado/);
                await assert.rejects(() => perfilPublico(db, user.id, null), /autor_nao_encontrado/);
        });

        test("excluir faz exclusao logica e inativa os zines em cascata", async () => {
                const user = await conta("excluir@teste-conta.local");
                const zine = await db.zine.create({
                        data: {
                                ownerId: user.id,
                                title: "Zine que vai junto",
                                content: {},
                                visibility: "public",
                        },
                });
                const token = await signSessionToken({ userId: user.id, email: user.email });
                const cookie = `${SESSION_COOKIE}=${token}`;

                const response = await DELETE(pedido("DELETE", cookie));

                assert.equal(response.status, 200);
                assert.match(response.headers.getSetCookie()[0], new RegExp(`^${SESSION_COOKIE}=;`));

                const usuario = await db.user.findUnique({ where: { id: user.id } });
                const zineExcluido = await db.zine.findUnique({ where: { id: zine.id } });

                assert.ok(usuario, "a conta continua no banco para auditoria");
                assert.ok(usuario.deletedAt instanceof Date);
                assert.ok(usuario.deactivatedAt instanceof Date);
                assert.ok(zineExcluido, "o zine continua no banco para auditoria");
                assert.ok(zineExcluido.deletedAt instanceof Date);

                const { getPublicZine, listOwnZines, listPublicZines } = await import("../src/lib/zines/repo.ts");
                const { perfilPublico } = await import("../src/lib/perfil/repo.ts");

                assert.ok(!(await listPublicZines(db)).some((item) => item.id === zine.id));
                assert.equal((await listOwnZines(db, user.id)).length, 0);
                await assert.rejects(() => getPublicZine(db, zine.id), /zine_nao_encontrado/);
                await assert.rejects(() => perfilPublico(db, user.id, user.id), /autor_nao_encontrado/);

                const segunda = await PATCH(pedido("PATCH", cookie, { acao: "inativar" }));
                assert.equal(segunda.status, 401);
                assert.equal((await segunda.json()).error, "conta_excluida");
        });
}
