import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { dadosDeCompartilhamento } from "../src/lib/zines/compartilhar.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const botao = ler("src/components/BotaoCompartilhar/index.tsx");
const detalhe = ler("src/app/Library/[id]/page.tsx");

const URL_DO_ZINE = "https://geracao-zine.test/Library/abc";

test("o botao usa a folha nativa de compartilhamento", () => {
        // `navigator.share` e a caixa padrao do sistema, com as redes e o copiar
        // que o proprio aparelho oferece: nao ha lista de redes para manter.
        assert.match(botao, /typeof navigator\.share === "function"/);
        assert.match(botao, /await navigator\.share\(dados\)/);
});

test("sem a folha nativa, o botao copia a url", () => {
        // Firefox no desktop nao tem `navigator.share`; um botao que nao faz nada
        // ali seria pior do que copiar o link.
        assert.match(botao, /navigator\.clipboard/);
        assert.match(botao, /clipboard\.writeText\(url\)/);
        assert.match(botao, /copiarSemClipboard\(url\)/);
        assert.match(botao, /toast\.success\("Link copiado\."\)/);
});

test("a copia funciona fora de contexto seguro", () => {
        // `navigator.clipboard` fica indefinido em http na rede local; o textarea
        // e o caminho que sobra. Sem `select` o `execCommand` copia o que estiver
        // selecionado na pagina, nao o link.
        assert.match(botao, /document\.createElement\("textarea"\)/);
        assert.match(botao, /campo\.select\(\)/);
        assert.match(botao, /document\.execCommand\("copy"\)/);
        assert.match(botao, /document\.body\.removeChild\(campo\)/);
});

test("fechar a folha nativa nao vira mensagem de erro", () => {
        // Desistir e uma escolha da pessoa. Um toast de erro aqui puniria quem so
        // mudou de ideia.
        assert.match(botao, /erro\.name === "AbortError"/);
        assert.match(botao, /if \(erro instanceof DOMException && erro\.name === "AbortError"\) \{\s*return;/);
});

test("o botao tem o rotulo e a dica pedidos", () => {
        assert.match(botao, /export const ROTULO_COMPARTILHAR = "Compartilhar Zine"/);
        assert.match(botao, /<Dica rotulo=\{rotulo\}>/);
        assert.match(botao, /aria-label=\{rotulo\}/);
        // Icone decorativo: o nome vem do aria-label, senao seria lido duas vezes.
        assert.match(botao, /<HiOutlineShare aria-hidden/);
        assert.match(botao, /from "react-icons\/hi2"/);
});

test("o icone e de compartilhar, nao um texto solto", () => {
        assert.match(botao, /HiOutlineShare/);
        assert.ok(!/>\s*Compartilhar\s*</.test(botao), "o texto saiu do botao; virou rotulo acessivel");
});

test("zine privado nao oferece o link", () => {
        // A tela abre zine privado para o dono, mas o link responde 404 para quem
        // recebe: compartilhar ali mandaria a pessoa para um erro.
        assert.match(botao, /disabled=\{!publico \|\| ocupado\}/);
        assert.match(botao, /const rotulo = publico \? ROTULO_COMPARTILHAR : ROTULO_PRIVADO/);
        // Desabilitado nao recebe ponteiro: o span segura a dica.
        assert.match(botao, /<span className=\{[^}]*"inline-flex cursor-not-allowed"\}/);
});

test("a tela de leitura monta o botao no rodape, ao lado do coracao", () => {
        assert.match(detalhe, /import BotaoCompartilhar from "@\/components\/BotaoCompartilhar"/);
        assert.match(detalhe, /<BotaoCompartilhar/);
        assert.match(detalhe, /zineId=\{zine\.id\}/);
        assert.match(detalhe, /publico=\{zine\.visibility === "public"\}/);

        const rodape = detalhe.indexOf('className="mt-8 flex flex-wrap items-center gap-2 border-t');
        const coracao = detalhe.indexOf("<BotaoFavoritar", rodape);
        const botaoNaTela = detalhe.indexOf("<BotaoCompartilhar", rodape);

        assert.ok(rodape > -1, "o rodape de acoes precisa existir");
        assert.ok(coracao > rodape, "o coracao precisa ficar no rodape");
        assert.ok(botaoNaTela > coracao, "o compartilhar fica ao lado do coracao");
});

test("a url compartilhada e a da leitura, absoluta", () => {
        // Caminho relativo nao serve: o cartao social precisa de url completa.
        assert.match(botao, /`\$\{window\.location\.origin\}\/Library\/\$\{zineId\}`/);
});

// --- payload ----------------------------------------------------------------

test("o titulo da folha e o nome do zine", () => {
        const dados = dadosDeCompartilhamento({ titulo: "Caderno de maré", autor: "Ana", url: URL_DO_ZINE });

        assert.equal(dados.title, "Caderno de maré");
        assert.equal(dados.url, URL_DO_ZINE);
});

test("o texto credita o autor", () => {
        const dados = dadosDeCompartilhamento({ titulo: "Caderno", autor: "Ana Marés", url: URL_DO_ZINE });

        assert.equal(dados.text, "Zine de Ana Marés no Geração Zine.");
});

test("zine sem autor nao escreve 'Zine de null'", () => {
        const dados = dadosDeCompartilhamento({ titulo: "Sem autoria", autor: null, url: URL_DO_ZINE });

        assert.equal(dados.text, "Zine no Geração Zine.");
        assert.ok(!/null|undefined/.test(dados.text), dados.text);
});

test("titulo vazio cai no generico, sem folha em branco", () => {
        const dados = dadosDeCompartilhamento({ titulo: "   ", autor: "Ana", url: URL_DO_ZINE });

        assert.equal(dados.title, "Zine no Geração Zine");
});

test("espacos e quebras de linha nao vazam para a folha", () => {
        const dados = dadosDeCompartilhamento({ titulo: "  Meu\n  zine  ", autor: "  Ana\n Silva ", url: URL_DO_ZINE });

        assert.equal(dados.title, "Meu zine");
        assert.equal(dados.text, "Zine de Ana Silva no Geração Zine.");
});
