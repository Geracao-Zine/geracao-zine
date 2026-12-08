import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const EU = "22222222-2222-4222-8222-222222222222";
const ALVO = "11111111-1111-4111-8111-111111111111";
const U2 = "33333333-3333-4333-8333-333333333333";
const U3 = "44444444-4444-4444-8444-444444444444";

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const schema = ler("prisma/schema.prisma");
const migracao = ler("prisma/migrations/20261202120000_add_follows/migration.sql");
const { alternarSeguir, listarConexoes, obterPerfil } = await import("../src/lib/zines/client.ts");
const { followUser, isFollowing, listConnections, unfollowUser } = await import(
        "../src/lib/perfil/follows.ts"
);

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

test("o schema declara a tabela follows com par unico e cascatas", () => {
        const bloco = schema.slice(schema.indexOf("model Follow"), schema.indexOf('@@map("follows")'));
        const blocoUser = schema.slice(schema.indexOf("model User"), schema.indexOf("enum ZineVisibility"));

        for (const campo of ["id", "followerId", "followingId", "createdAt"]) {
                assert.match(bloco, new RegExp(`^\\s*${campo}\\s+`, "m"), `falta o campo ${campo}`);
        }

        assert.match(bloco, /@@unique\(\[followerId, followingId\]\)/);
        assert.match(bloco, /@@index\(\[followingId\]\)/);
        assert.match(bloco, /onDelete:\s*Cascade/g);
        assert.match(blocoUser, /following\s+Follow\[\]/);
        assert.match(blocoUser, /followers\s+Follow\[\]/);
});

test("a migration cria a tabela, os indices e as duas FKs", () => {
        assert.match(migracao, /CREATE TABLE "follows"/);
        assert.match(migracao, /"followerId" UUID NOT NULL/);
        assert.match(migracao, /"followingId" UUID NOT NULL/);
        assert.match(migracao, /CREATE UNIQUE INDEX "follows_followerId_followingId_key"/);
        assert.match(migracao, /CREATE INDEX "follows_followingId_idx"/);
        assert.match(migracao, /ON DELETE CASCADE ON UPDATE CASCADE/g);
});

test("seguir manda POST e devolve o estado e as contagens novas", async () => {
        const { fetcher, chamadas } = espiao(
                resposta({ following: true, followersCount: 4, followingCount: 7 })
        );

        const resultado = await alternarSeguir("autor-1", true, fetcher);

        assert.deepEqual(resultado, {
                ok: true,
                following: true,
                followersCount: 4,
                followingCount: 7,
        });
        assert.equal(chamadas[0].url, "/api/autores/autor-1/follow");
        assert.equal(chamadas[0].init.method, "POST");
});

test("deixar de seguir manda DELETE e nao inventa contagem", async () => {
        const { fetcher, chamadas } = espiao(
                resposta({ following: false, followersCount: 3, followingCount: 7 })
        );

        const resultado = await alternarSeguir("autor-1", false, fetcher);

        assert.equal(resultado.ok, true);
        assert.equal(resultado.following, false);
        assert.equal(resultado.followersCount, 3);
        assert.equal(chamadas[0].init.method, "DELETE");
});

test("sessao vencida no seguir chega com codigo para abrir o login", async () => {
        const { fetcher } = espiao(resposta({ error: "sessao_invalida" }, 401));

        const resultado = await alternarSeguir("autor-1", true, fetcher);

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "sessao_invalida");
});

test("resposta de seguir sem contagens e recusada", async () => {
        const { fetcher } = espiao(resposta({ following: true }));

        const resultado = await alternarSeguir("autor-1", true, fetcher);

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "resposta_invalida");
});

test("a lista de conexoes le foto, nome e artes publicadas", async () => {
        const { fetcher, chamadas } = espiao(
                resposta({
                        conexoes: [
                                {
                                        id: "u-1",
                                        name: "Ana",
                                        avatarUrl: "https://exemplo/ana.png",
                                        username: "ana",
                                        zinesCount: 5,
                                },
                                { id: null, name: "Sem perfil", zinesCount: 0 },
                        ],
                })
        );

        const resultado = await listarConexoes("autor-1", "followers", fetcher);

        assert.equal(resultado.ok, true);
        assert.deepEqual(resultado.conexoes[0], {
                id: "u-1",
                name: "Ana",
                avatarUrl: "https://exemplo/ana.png",
                username: "ana",
                zinesCount: 5,
        });
        assert.equal(resultado.conexoes[1].zinesCount, 0);
        assert.equal(chamadas[0].url, "/api/autores/autor-1/followers");
});

test("perfil antigo sem contagens cai em zero e following falso", async () => {
        const { fetcher } = espiao(
                resposta({
                        autor: { id: "u-1", name: "Ana", zines: [] },
                        eu: false,
                })
        );

        const resultado = await obterPerfil("u-1", fetcher);

        assert.equal(resultado.ok, true);
        assert.equal(resultado.perfil.followersCount, 0);
        assert.equal(resultado.perfil.followingCount, 0);
        assert.equal(resultado.perfil.following, false);
});

function bancoFalso({ erroNoCreate, seguidores = 0, seguindo = 0 } = {}) {
        const chamadas = [];
        const db = {
                user: {
                        findUnique: async () => ({ id: ALVO, profilePublic: true }),
                },
                follow: {
                        create: async ({ data }) => {
                                chamadas.push({ metodo: "create", data });

                                if (erroNoCreate) {
                                        throw erroNoCreate;
                                }
                        },
                        count: async ({ where }) => {
                                chamadas.push({ metodo: "count", where });

                                return where.followingId ? seguidores : seguindo;
                        },
                        deleteMany: async ({ where }) => {
                                chamadas.push({ metodo: "deleteMany", where });
                        },
                        findMany: async () => [],
                        findUnique: async () => null,
                },
        };

        return { db, chamadas };
}

test("seguir nao deixa ninguem seguir a si mesmo", async () => {
        const { db, chamadas } = bancoFalso();

        await assert.rejects(
                () => followUser(db, EU, EU),
                (error) => error.status === 400 && error.code === "nao_pode_seguir_a_si"
        );
        assert.equal(chamadas.length, 0);
});

test("seguir cria a relacao e devolve as contagens", async () => {
        const { db, chamadas } = bancoFalso({ seguidores: 2, seguindo: 6 });

        const estado = await followUser(db, EU, ALVO);

        assert.deepEqual(estado, { following: true, followersCount: 2, followingCount: 6 });
        assert.deepEqual(chamadas[0], {
                metodo: "create",
                data: { followerId: EU, followingId: ALVO },
        });
});

test("seguir duas vezes nao estoura a chave unica", async () => {
        const { db } = bancoFalso({ erroNoCreate: { code: "P2002" } });

        const estado = await followUser(db, EU, ALVO);

        assert.equal(estado.following, true);
});

test("deixar de seguir remove a relacao e devolve o estado", async () => {
        const { db, chamadas } = bancoFalso();

        const estado = await unfollowUser(db, EU, ALVO);

        assert.deepEqual(estado, { following: false, followersCount: 0, followingCount: 0 });
        assert.deepEqual(chamadas[0], {
                metodo: "deleteMany",
                where: { followerId: EU, followingId: ALVO },
        });
});

test("a lista de conexoes esconde o link de perfil desligado", async () => {
        const privado = {
                id: U2,
                name: "Bia",
                displayName: null,
                avatarUrl: null,
                username: "bia",
                profilePublic: false,
                _count: { zines: 3 },
        };
        const publico = {
                id: U3,
                name: "Caio",
                displayName: "Caio Escolhido",
                avatarUrl: "https://exemplo/caio.png",
                username: "caio",
                profilePublic: true,
                _count: { zines: 1 },
        };
        const db = {
                user: {
                        findUnique: async () => ({ id: ALVO, profilePublic: true }),
                },
                follow: {
                        findMany: async () => [
                                { follower: privado, following: publico },
                                { follower: publico, following: privado },
                        ],
                },
        };

        const semSessao = await listConnections(db, ALVO, "followers", null);
        const doDono = await listConnections(db, ALVO, "followers", ALVO);

        assert.equal(semSessao[0].id, null);
        assert.equal(semSessao[0].name, "Bia");
        assert.equal(semSessao[0].zinesCount, 3);
        assert.equal(semSessao[1].id, U3);
        assert.equal(semSessao[1].name, "Caio Escolhido");
        assert.equal(doDono[0].id, U2, "o dono do perfil ve o link");
});

test("isFollowing responde falso para visitante e verdadeiro quando existe", async () => {
        assert.equal(await isFollowing({}, null, ALVO), false);

        const comRelacao = {
                follow: { findUnique: async () => ({ id: "f-1" }) },
        };
        const semRelacao = {
                follow: { findUnique: async () => null },
        };

        assert.equal(await isFollowing(comRelacao, EU, ALVO), true);
        assert.equal(await isFollowing(semRelacao, EU, ALVO), false);
});

test("a tela do perfil mostra contagens clicaveis e a acao de seguir", () => {
        const pagina = ler("src/app/Perfil/[id]/page.tsx");

        assert.match(pagina, /BotaoSeguir/);
        assert.match(pagina, /ListaDeConexoes/);
        assert.match(pagina, /alternarSeguir/);
        assert.match(pagina, /data-testid="contagens-de-conexoes"/);
        assert.match(pagina, /setListaAberta\("followers"\)/);
        assert.match(pagina, /setListaAberta\("following"\)/);
        assert.match(pagina, /Entrar para seguir/);
});

test("todo botao de editar perfil leva o lapis", () => {
        // Quatro telas oferecem a mesma acao. Sem o icone, o botao da pagina de
        // perfil destoava dos demais: so texto, enquanto os outros ja tinham
        // lapis. O icone e decorativo, o nome acessivel vem do texto do link.
        const telas = [
                "src/app/Perfil/[id]/page.tsx",
                "src/components/MenuDoPerfil/index.tsx",
                "src/components/MenuDoSiteDesktop/index.tsx",
                "src/components/Configuracoes/index.tsx",
        ];

        for (const tela of telas) {
                const fonte = ler(tela);
                assert.match(fonte, /HiOutlinePencil/, `${tela} sem lapis`);
                assert.match(
                        fonte,
                        /<HiOutlinePencil[^>]*aria-hidden/,
                        `${tela}: o lapis precisa ser decorativo`,
                );
                assert.match(fonte, /Editar perfil/, `${tela} sem o rotulo`);
        }
});

test("o modal lista foto, nome e quantidade de artes", () => {
        const modal = ler("src/components/ListaDeConexoes/index.tsx");
        const botao = ler("src/components/BotaoSeguir/index.tsx");

        assert.match(modal, /listarConexoes/);
        assert.match(modal, /conexao\.avatarUrl/);
        assert.match(modal, /conexao\.name/);
        assert.match(modal, /artes publicadas/);
        assert.match(modal, /role="tab"/);
        assert.match(botao, /aria-pressed=\{seguindo\}/);
        assert.match(botao, /Deixar de seguir/);
});
