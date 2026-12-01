import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const botao = ler("src/components/BotaoEntrar/index.tsx");
const modal = ler("src/components/BotaoEntrar/ModalSair.tsx");

test("o botao Sair abre a confirmacao em vez de desconectar na hora", () => {
        assert.match(botao, /onClick=\{\(\) => setConfirmandoSaida\(true\)\}/);
        assert.ok(
                !botao.includes("void desconectar();"),
                "o clique em Sair nao pode desconectar sem confirmacao",
        );
        assert.match(botao, /<ModalSair/);
});

test("a modal explica a consequencia e oferece cancelar ou confirmar a saida", () => {
        assert.match(modal, /<dialog/);
        assert.match(modal, /showModal\(\)/);
        assert.match(modal, /aria-labelledby="confirmar-saida-titulo"/);
        assert.match(modal, /aria-describedby="confirmar-saida-descricao"/);
        assert.match(modal, /Seus zines\s+continuam salvos/);
        assert.match(modal, /Confirmar saída/);
        assert.match(modal, /Cancelar/);
});

test("Esc e clique fora cancelam, mas nao durante a saida", () => {
        assert.match(modal, /onCancel=/);
        assert.match(modal, /event\.preventDefault\(\)/);
        assert.match(modal, /event\.target === dialogo\.current/);
        assert.match(modal, /if \(!ocupado\)/);
        assert.match(modal, /ocupado \? "Saindo…" : "Confirmar saída"/);
});

test("a modal so fecha depois que a desconexao termina", () => {
        assert.match(botao, /await desconectar\(\);\s*\n\s*setConfirmandoSaida\(false\)/);
});
