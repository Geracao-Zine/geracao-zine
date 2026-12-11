import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
return readFileSync(join(raiz, rel), "utf8");
}

const botao = ler("src/components/BotaoEntrar/index.tsx");
const globals = ler("src/app/globals.css");

function linear(c) {
const v = c / 255;
return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function luminancia(hex) {
const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contraste(a, b) {
const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
return (claro + 0.05) / (escuro + 0.05);
}

test("o botao de entrar mostra a marca do Google", () => {
// Sem a marca o botao vira um botao qualquer: o "G" e o que diz de qual
// provedor se trata antes de ler o texto.
assert.match(botao, /import \{ FcGoogle \} from "react-icons\/fc"/);
assert.match(botao, /<FcGoogle/);
});

test("o icone do Google e decorativo para o leitor de tela", () => {
// O texto ao lado ja nomeia a acao; anunciar o icone repetiria "Google".
assert.match(botao, /<FcGoogle aria-hidden/);
});

test("o fundo do botao e transparente, nao uma cor de marca", () => {
// O pedido era neutro e transparente: o laranja de marca puxava o olho para
// um botao secundario da navbar.
assert.match(botao, /bg-transparent/);
assert.ok(
!/bg-\[var\(--orange\)\]/.test(botao),
"o laranja de marca voltou ao botao de entrar",
);
assert.ok(
!/text-\[var\(--on-orange\)\]/.test(botao),
"o texto escuro do fundo laranja nao faz sentido num fundo transparente",
);
});

test("o texto do botao usa a cor de primeiro plano do tema", () => {
// Sobre transparente quem manda no contraste e o fundo da pagina, entao a
// cor do texto precisa seguir o tema em vez de ser fixa.
assert.match(botao, /text-\[var\(--foreground\)\]/);
assert.match(globals, /--foreground: #1E1B1C;/);
assert.match(globals, /--foreground: var\(--texto-escuro\);/);
assert.match(globals, /--texto-escuro: #F2EDE4;/);
assert.ok(contraste("#1E1B1C", "#F8F3EE") >= 4.5, "tema claro precisa de texto legivel");
assert.ok(contraste("#F2EDE4", "#191817") >= 4.5, "tema escuro precisa de texto legivel");
});

test("o feedback de cor chega devagar, nao num piscar", () => {
// "Leve lentidao" pedida: 300ms e o suficiente para a mudanca ser percebida
// como transicao, e nao como troca instantanea.
assert.match(botao, /transition-colors duration-300 ease-out/);
assert.ok(
!/transition-opacity/.test(botao),
"opacidade mudando junto com a cor dava dois avisos para o mesmo hover",
);
});

test("quem pediu menos movimento no sistema nao recebe a transicao", () => {
assert.match(botao, /motion-reduce:transition-none/);
});

test("o hover tonaliza o fundo em vez de trocar de cor", () => {
// Uma tinta de 5% no claro e 10% no escuro: o suficiente para o botao
// responder ao ponteiro sem virar um bloco colorido.
assert.match(botao, /hover:bg-zinc-900\/5/);
assert.match(botao, /dark:hover:bg-white\/10/);
assert.match(botao, /hover:border-zinc-500/);
assert.match(botao, /dark:hover:border-zinc-500/);
});

test("a borda neutra separa o botao transparente do fundo", () => {
// Transparente sem borda sumiria no fundo creme.
assert.match(botao, /border border-zinc-400/);
assert.match(botao, /dark:border-zinc-600/);
assert.match(botao, /rounded-full/);
});

test("o botao continua desabilitado enquanto o login esta em curso", () => {
// A estetica nao pode custar o estado: clicar duas vezes abriria dois popups.
assert.match(botao, /disabled=\{ocupado\}/);
assert.match(botao, /disabled:cursor-not-allowed/);
assert.match(botao, /disabled:opacity-60/);
});

test("o rotulo do botao continua dizendo o provedor", () => {
// O icone sozinho nao nomeia a acao para quem le o texto.
assert.match(botao, /"Entrar com Google"/);
assert.match(botao, /"Entrando…"/);
assert.match(botao, /"Tentar novamente"/);
});

test("o popup fechado no celular confere a sessao antes de acusar erro", () => {
// O GIS pode avisar que a janela fechou depois de o login ja ter sido
// concluido. Revalidar evita mostrar erro para quem entrou de verdade.
assert.match(botao, /resultado\.motivo === "Janela do Google fechada antes de concluir\."/);
assert.match(botao, /void revalidar\(\)\.then/);
assert.match(botao, /aoNavegar\.current\?\.\(\)/);
});

test("as falhas de login tambem aparecem no toast", () => {
// No celular o erro inline pode ficar abaixo do botao e passar despercebido.
assert.match(botao, /toast\.error\(resultado\.motivo\)/);
assert.match(botao, /toast\.error\(motivo\)/);
});
