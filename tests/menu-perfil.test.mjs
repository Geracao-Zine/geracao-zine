import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const navbar = ler("src/components/Navbar/index.tsx");
const menu = ler("src/components/MenuDoPerfil/index.tsx");
const avatar = ler("src/components/AvatarDoUsuario/index.tsx");

test("no desktop o nome sai e a foto vira o botao do menu", () => {
        assert.match(navbar, /import MenuDoPerfil from "@\/components\/MenuDoPerfil"/);
        assert.match(navbar, /sessao\.status === "autenticado" \? <MenuDoPerfil \/> : <BotaoEntrar \/>/);
        assert.match(menu, /<AvatarDoUsuario user=\{user\} className="h-10 w-10 text-sm" \/>/);
        assert.match(menu, /aria-haspopup="menu"/);
        assert.match(menu, /aria-expanded=\{aberto\}/);
        assert.match(menu, /aria-label=\{`Abrir menu de \$\{nome\}`\}/);
});

test("o menu do perfil abre no hover e tambem no teclado", () => {
        assert.match(menu, /onMouseEnter=\{\(\) => setAberto\(true\)\}/);
        assert.match(menu, /onMouseLeave=\{\(\) => \{/);
        assert.match(menu, /onFocus=\{\(\) => \{/);
        assert.match(menu, /onBlur=\{\(evento\) => \{/);
        assert.match(menu, /evento\.key === "Escape"/);
});

test("o hover mostra editar perfil, configuracoes e sair", () => {
        assert.match(menu, /href="\/Perfil\/editar"/);
        assert.match(menu, /href="\/Configuracoes"/);
        assert.match(menu, /Editar perfil/);
        assert.match(menu, /Configurações/);
        assert.match(menu, /Sair/);
        assert.match(menu, /<ModalSair/);
});

test("sair pede confirmacao e fecha o menu so depois da desconexao", () => {
        // No desktop o clique fecha o dropdown antes de abrir a confirmacao.
        assert.match(menu, /setAberto\(false\);\s*\n\s*setConfirmandoSaida\(true\);/);
        assert.match(menu, /await desconectar\(\);/);
        assert.match(menu, /<ModalSair/);
});

test("no mobile a conta nao repete configuracoes nem sair", () => {
        // As duas desceram para o rodape do hamburguer: aqui so ficam a
        // identidade e o atalho para editar o perfil, que cabem no cabecalho.
        const inicio = menu.indexOf('if (variante === "mobile")');
        const desktop = menu.indexOf('className="relative"');
        const mobile = menu.slice(inicio, desktop);
        assert.ok(mobile.includes("menu-perfil-mobile"));
        assert.match(mobile, /Editar perfil/);
        assert.ok(!mobile.includes('href="/Configuracoes"'), "configuracoes vive no rodape do menu");
        assert.ok(!mobile.includes("Sair"), "sair vive no rodape do menu");
        assert.ok(!mobile.includes("<ModalSair"), "nao ha duas confirmacoes de saida na tela");
});

test("o mobile mostra a foto no item de perfil", () => {
        assert.match(menu, /if \(variante === "mobile"\)/);
        assert.match(menu, /href=\{`\/Perfil\/\$\{user\.id\}`\}/);
        assert.match(menu, /<AvatarDoUsuario user=\{user\} className="h-11 w-11 text-base" \/>/);
        assert.match(menu, /data-testid="menu-perfil-mobile"/);
});

test("sem foto, o avatar cai na inicial para nao virar um circulo vazio", () => {
        assert.match(avatar, /const inicial = nome\.slice\(0, 1\)\.toUpperCase\(\)/);
        assert.match(avatar, /data-testid="avatar-do-usuario"/);
        assert.match(avatar, /referrerPolicy="no-referrer"/);
        assert.match(avatar, /alt=""/);
});
