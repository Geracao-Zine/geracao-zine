import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const pagina = ler("src/app/Configuracoes/page.tsx");
const configuracoes = ler("src/components/Configuracoes/index.tsx");

test("a rota de configuracoes existe e tem metadados", () => {
        assert.match(pagina, /import ConfiguracoesConteudo from "@\/components\/Configuracoes"/);
        assert.match(pagina, /<ConfiguracoesConteudo \/>/);
        assert.match(pagina, /title: "Configurações · Geração Zine"/);
});

test("a tela mostra conta, perfil e documentos", () => {
        assert.match(configuracoes, /Configurações/);
        assert.match(configuracoes, /Editar perfil/);
        assert.match(configuracoes, /href="\/Perfil\/editar"/);
        assert.match(configuracoes, /href="\/termos"/);
        assert.match(configuracoes, /href="\/privacidade"/);
        assert.match(configuracoes, /data-testid="pagina-configuracoes"/);
});

test("o perfil publico e um ajuste real persistido pela API", () => {
        assert.match(configuracoes, /obterPerfilProprio/);
        assert.match(configuracoes, /salvarPerfil\(\{ profilePublic: !estado\.perfil\.profilePublic \}\)/);
        assert.match(configuracoes, /role="switch"/);
        assert.match(configuracoes, /aria-checked=\{publico\}/);
        assert.match(configuracoes, /data-testid="toggle-perfil-publico"/);
});

test("quem nao entrou recebe login em vez de uma tela vazia", () => {
        assert.match(configuracoes, /Entre para acessar as configurações/);
        assert.match(configuracoes, /<BotaoEntrar \/>/);
        assert.match(configuracoes, /sessao\.status === "autenticado"/);
});
