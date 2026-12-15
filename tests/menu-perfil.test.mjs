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
const menuDesktop = ler("src/components/MenuDoSiteDesktop/index.tsx");
const menuMobile = ler("src/components/MenuDoPerfil/index.tsx");
const avatar = ler("src/components/AvatarDoUsuario/index.tsx");

test("a navbar do desktop usa o menu do site", () => {
        assert.match(navbar, /import MenuDoSiteDesktop from "@\/components\/MenuDoSiteDesktop"/);
        assert.match(navbar, /<MenuDoSiteDesktop \/>/);
        assert.ok(!navbar.includes("<MenuDoPerfil"), "a conta do desktop vive no menu do site");
});

test("o menu do site abre, fecha no Esc e fecha ao clicar fora", () => {
        assert.match(menuDesktop, /aria-haspopup="menu"/);
        assert.match(menuDesktop, /aria-expanded=\{aberto\}/);
        assert.match(menuDesktop, /aria-controls="menu-do-site-desktop-opcoes"/);
        assert.match(menuDesktop, /role="menu"/);
        assert.match(menuDesktop, /evento\.key === "Escape"/);
        assert.match(menuDesktop, /document\.addEventListener\("mousedown", fecharFora\)/);
});

test("o menu do site repete as acoes do menu mobile", () => {
        assert.match(menuDesktop, /<NavLinks variante="menu" conta=\{autenticado\} onClick=\{fechar\} \/>/);
        assert.match(menuDesktop, /href="\/Perfil\/editar"/);
        assert.match(menuDesktop, /Editar perfil/);
        assert.match(menuDesktop, /href="\/Configuracoes"/);
        assert.match(menuDesktop, /Configurações/);
        assert.match(menuDesktop, /\n\s*Sair\n/);
        assert.match(menuDesktop, /<ModalSair/);
});

test("o menu do site mostra Meus zines e Favoritos para quem entrou", () => {
        assert.match(menuDesktop, /<NavLinks variante="menu" conta=\{autenticado\}/);
});

test("o menu do site segue a ordem perfil, navegacao, configuracoes e sair", () => {
        const editar = menuDesktop.indexOf("Editar perfil");
        const nav = menuDesktop.indexOf("<NavLinks");
        const config = menuDesktop.indexOf('href="/Configuracoes"', nav);
        const sair = menuDesktop.indexOf("Sair", config);

        assert.ok(editar > -1 && nav > editar && config > nav && sair > config);
});

test("o menu do site mostra o login para quem esta deslogado", () => {
        assert.match(menuDesktop, /<BotaoEntrar onNavegar=\{fechar\} \/>/);
});

test("sair pede confirmacao e fecha o menu so depois da desconexao", () => {
        assert.match(menuDesktop, /setAberto\(false\);\s*\n\s*setConfirmandoSaida\(true\);/);
        assert.match(menuDesktop, /await desconectar\(\);/);
        assert.match(menuDesktop, /setConfirmandoSaida\(false\);\s*\n\s*setAberto\(false\)/);
});

test("o menu do perfil mobile so tem identidade e editar perfil", () => {
        const mobile = menuMobile;
        assert.ok(mobile.includes("menu-perfil-mobile"));
        assert.match(mobile, /Editar perfil/);
        assert.ok(!mobile.includes('href="/Configuracoes"'), "configuracoes vive no rodape do menu");
        assert.ok(!mobile.includes("Sair"), "sair vive no rodape do menu");
        assert.ok(!mobile.includes("<ModalSair"), "nao ha duas confirmacoes de saida na tela");
});

test("o mobile mostra a foto no item de perfil", () => {
        assert.match(menuMobile, /href=\{`\/Perfil\/\$\{user\.id\}`\}/);
        assert.match(menuMobile, /<AvatarDoUsuario user=\{user\} className="h-11 w-11 text-base" \/>/);
        assert.match(menuMobile, /data-testid="menu-perfil-mobile"/);
});

test("sem foto, o avatar cai na inicial para nao virar um circulo vazio", () => {
        assert.match(avatar, /const inicial = nome\.slice\(0, 1\)\.toUpperCase\(\)/);
        assert.match(avatar, /data-testid="avatar-do-usuario"/);
        assert.match(avatar, /referrerPolicy="no-referrer"/);
        assert.match(avatar, /alt=""/);
});
