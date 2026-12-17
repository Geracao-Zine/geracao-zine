import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const pagina = ler("src/components/BibliotecaDaHome/index.tsx");
const card = ler("src/components/ZineCard/index.tsx");
const client = ler("src/lib/zines/client.ts");

test("a lista de meus zines mostra miniatura, dobra e data", () => {
        assert.match(card, /data-testid="miniatura-capa"/);
        assert.match(card, /formatOption\(draft\.format\)\?\.label/);
        assert.match(card, /dataCurta\(zine\.updatedAt\)/);
        assert.match(card, /titleClassOf\(capa\)/);
        assert.match(card, /authorClassOf\(capa\)/);
});

test("a miniatura mostra a imagem da capa com veu para o texto", () => {
        assert.match(card, /draft\?\.images\[COVER_PAGE_ID\]/);
        assert.match(card, /useImageUrl\(imagemDaCapa\?\.assetId \?\? null, zine\.id\)/);
        assert.match(card, /className="absolute inset-0 h-full w-full object-cover"/);
        assert.match(card, /bg-white\/70/);
        assert.match(card, /onError=\{\(\) => setImagemFalhou\(true\)\}/);
        assert.match(card, /const mostrarImagem = Boolean\(urlDaCapa\) && !imagemFalhou/);
});

test("excluir so aparece para o dono e pede confirmacao", () => {
        assert.match(pagina, /const excluir = useCallback\(/);
        assert.match(pagina, /const confirmado = await confirmar\(\{/);
        assert.match(pagina, /Excluir “\$\{zine\.title\}”/);
        assert.match(pagina, /onExcluir=\{zine\.mine \? excluir : undefined\}/);
        assert.match(card, /onExcluir \?/);
        assert.match(card, /data-testid="excluir-zine"/);
        assert.match(card, /aria-label=\{`Excluir \$\{zine\.title\}`\}/);
});

test("a lista remove o zine so depois do 204 da API", () => {
        assert.match(client, /export async function excluirZine/);
        assert.match(client, /method: "DELETE"/);
        assert.match(pagina, /excluirZine\(zine\.id\)/);
        assert.match(pagina, /filter\(\(item\) => item\.id !== zine\.id\)/);
});

test("os cards de meus zines tem o mesmo tamanho dos da biblioteca", () => {
        assert.match(
                pagina,
                /<div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">/,
        );
        assert.ok(
                !pagina.includes('aba === "meus" ? "sm:grid-cols-2 md:grid-cols-3"'),
                "a aba Meus nao pode ter uma grade propria",
        );
});

test("compartilhar um zine privado publica antes", () => {
        assert.match(card, /zine\.mine && !publico && onVisibilidade/);
        assert.match(card, /onPublicar=\{publicarParaCompartilhar\}/);
        assert.match(pagina, /Promise<boolean>/);
        assert.match(pagina, /const resultado = await definirVisibilidade/);
        assert.match(pagina, /return true;/);
});

test("excluir usa lixeira e as acoes do dono ficam na fileira de curtir", () => {
        const rodape = card.indexOf('className="relative z-10 flex flex-wrap items-center mt-auto gap-2"');
        const compartilhar = card.indexOf("<BotaoCompartilhar", rodape);
        const acoes = card.indexOf('className="flex shrink-0 items-center gap-1"', compartilhar);

        assert.match(card, /HiOutlineTrash/);
        assert.match(card, /data-testid="excluir-zine"/);
        assert.ok(acoes > compartilhar, "as acoes do dono precisam ficar na mesma fileira do compartilhar");
        assert.match(card, /inline-flex h-7 w-7 items-center justify-center/);
        assert.match(card, /HiOutlineTrash aria-hidden className="h-4 w-4"/);
        assert.ok(!/>\s*Excluir\s*</.test(card), "o botao de excluir nao pode ter texto");
});

test("editar e publicar/privatizar usam icones com title", () => {
        assert.match(card, /HiOutlinePencil/);
        assert.match(card, /title=\{`Editar \$\{zine\.title\}`\}/);
        assert.match(card, /title=\{publico \? "Privatizar" : "Publicar"\}/);
        assert.match(card, /HiOutlineEyeSlash/);
        assert.match(card, /HiOutlineEye/);
        assert.ok(!/>\s*Editar\s*</.test(card), "o botao de editar nao pode ter texto");
});

test("o estado vazio de meus zines convida a criar o primeiro", () => {
        assert.match(pagina, /aba === "meus"/);
        assert.match(pagina, /href="\/Create"/);
        assert.match(pagina, /Criar meu primeiro zine/);
});

test("duplicar ficou de fora desta entrega", () => {
        // A duplicacao foi adiada para revisao posterior; o card nao pode ganhar
        // um botao que ainda nao tem API nem fluxo definido.
        assert.ok(!/Duplicar|duplicar/.test(pagina), "a pagina nao deve oferecer duplicar ainda");
        assert.ok(!/Duplicar|duplicar/.test(card), "o card nao deve oferecer duplicar ainda");
});
