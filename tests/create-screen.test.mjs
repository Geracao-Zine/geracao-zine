import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const ler = (nome) => readFile(new URL(`../${nome}`, import.meta.url), "utf8");

test("a tela Create nao monta o editor", async () => {
        const pagina = await ler("src/app/Create/page.tsx");

        assert.match(pagina, /CriarZine/);
        assert.doesNotMatch(pagina, /ZineWizard/);
        assert.doesNotMatch(pagina, /initialStep="cover"/);
});

test("a tela Create oferece zine novo e retomada do rascunho", async () => {
        const tela = await ler("src/components/CriarZine/index.tsx");

        assert.match(tela, /data-testid="tela-create"/);
        assert.match(tela, /data-testid="botao-comecar-zine"/);
        assert.match(tela, /data-testid="botao-continuar-rascunho"/);
        assert.match(tela, /clearDraft\(browserStorage\(\)\)/);
        assert.match(tela, /roteador\.push\("\/Editor"\)/);
        assert.match(tela, /loadDraft|parseDraft/);
        assert.doesNotMatch(tela, /<ZineWizard/);
});

test("o caminho ate o PDF alterna as etapas em zigzag", async () => {
        const tela = await ler("src/components/CriarZine/index.tsx");

        assert.match(tela, /data-testid="trilha-etapas"/);
        assert.match(tela, /M 125 208 L 375 288 L 625 208 L 875 288/);
        assert.match(tela, /gridRowStart: abaixo \? 3 : 1/);
});

test("os botoes de criar apontam para a tela de entrada", async () => {
        const menu = await ler("src/components/NavLinks/index.tsx");
        const home = await ler("src/app/page.tsx");
        const biblioteca = await ler("src/components/BibliotecaDaHome/index.tsx");

        assert.match(menu, /href: "\/Create"/);
        assert.match(home, /href="\/Create"/);
        assert.match(biblioteca, /href="\/Create"/);
});

test("o editor continua disponivel apenas na rota Editor", async () => {
        const editor = await ler("src/app/Editor/page.tsx");

        assert.match(editor, /<ZineWizard/);
        assert.match(editor, /initialStep/);
        assert.match(editor, /zineId/);
});
