import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const barra = ler("src/components/BarraInferior/index.tsx");
const navLinks = ler("src/components/NavLinks/index.tsx");

test("o cabecalho do hamburguer tem marca, conta e o X, nesta ordem", () => {
        const cabecalho = barra.indexOf('className="flex shrink-0 items-center gap-3 px-4 py-3"');
        const marca = barra.indexOf("logotipo geracao zine", cabecalho);
        const conta = barra.indexOf('<MenuDoPerfil', cabecalho);
        const fechar = barra.indexOf('aria-label="Fechar menu"', cabecalho);

        assert.ok(cabecalho > -1, "o cabecalho precisa existir");
        assert.ok(marca > cabecalho, "a marca abre o cabecalho");
        assert.ok(conta > marca, "a conta fica entre a marca e o X");
        assert.ok(fechar > conta, "o X fecha o cabecalho");
});

test("a folha do menu mostra a navegacao e a conta", () => {
        assert.match(barra, /<MenuDoPerfil onNavegar=\{\(\) => setAberto\(false\)\} \/>/);
        assert.match(barra, /<NavLinks/);
        assert.match(barra, /variante="menu"/);
        assert.match(barra, /conta=\{autenticado\}/);
        assert.match(navLinks, /variante\?: "topo" \| "menu"/);
});

test("o menu inclui Meus zines e Favoritos na ordem pedida", () => {
        assert.match(navLinks, /href: "\/Library\?aba=meus"/);
        assert.match(navLinks, /rotulo: "Meus zines"/);
        assert.match(navLinks, /href: "\/Library\?aba=favoritos"/);
        assert.match(navLinks, /rotulo: "Favoritos"/);
        assert.match(navLinks, /conta\?: boolean/);
        assert.match(navLinks, /DESTINOS_COM_CONTA: Destino\[\] = \[CRIAR, BIBLIOTECA, MEUS_ZINES, FAVORITOS, APOIE\]/);
});

test("Meus zines e Favoritos usam os icones das abas da biblioteca", () => {
        assert.match(navLinks, /icone: HiOutlineSquare2Stack/);
        assert.match(navLinks, /icone: HiOutlineHeart/);
});

test("o menu mobile segue a ordem perfil, navegacao, configuracoes e sair", () => {
        const perfil = barra.indexOf("<MenuDoPerfil");
        const nav = barra.indexOf("<NavLinks");
        const config = barra.indexOf('href="/Configuracoes"', nav);
        const sair = barra.indexOf("Sair", config);

        assert.ok(perfil > -1 && nav > perfil && config > nav && sair > config);
});

test("configuracoes e sair ficam no rodape, fora da area rolavel", () => {
        const rolagem = barra.indexOf('<div className="flex-1 overflow-y-auto px-5 pt-2">');
        const rodape = barra.indexOf("shrink-0 border-t border-zinc-200");

        assert.ok(rolagem > -1, "a navegacao rola");
        assert.ok(rodape > rolagem, "o rodape vem depois e nao rola com a lista");

        // Recorte, e nao `indexOf` no arquivo todo: "Sair" tambem aparece em
        // `ModalSair`, que e importado antes da area rolavel.
        const rolavel = barra.slice(rolagem, rodape);
        const rodapeFinal = barra.slice(rodape);

        assert.match(rodapeFinal, /href="\/Configuracoes"/);
        assert.match(rodapeFinal, /\n\s*Sair\n/);
        assert.ok(!rolavel.includes('href="/Configuracoes"'), "configuracoes nao rola com a lista");
        assert.ok(!rolavel.includes("LuLogOut"), "sair nao rola com a lista");
});

test("o rodape respeita a area segura do aparelho", () => {
        assert.match(barra, /pb-\[calc\(1rem\+env\(safe-area-inset-bottom\)\)\]/);
});

test("sair pede confirmacao em vez de desconectar na hora", () => {
        assert.match(barra, /onClick=\{\(\) => setConfirmandoSaida\(true\)\}/);
        assert.match(barra, /<ModalSair/);
        assert.ok(
                !barra.includes("void desconectar();"),
                "o clique em Sair nao pode desconectar sem confirmacao",
        );
});

test("a saida so fecha o menu depois que a desconexao termina", () => {
        assert.match(barra, /await desconectar\(\);\s*\n\s*setConfirmandoSaida\(false\);\s*\n\s*setAberto\(false\)/);
});
