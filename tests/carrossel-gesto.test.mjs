import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const {
	deslocamentoVisivel,
	intencaoHorizontal,
	LIMIAR_DE_ARRASTO,
	paginaAposArrasto,
} = await import("../src/lib/zines/gestos.ts");

const carrossel = ler("src/components/CarrosselDoZine/index.tsx");

test("arrastar para a esquerda avanca uma pagina", () => {
	assert.equal(paginaAposArrasto(0, 5, -LIMIAR_DE_ARRASTO), 1);
	assert.equal(paginaAposArrasto(2, 5, -120), 3);
});

test("arrastar para a direita volta uma pagina", () => {
	assert.equal(paginaAposArrasto(3, 5, LIMIAR_DE_ARRASTO), 2);
	assert.equal(paginaAposArrasto(1, 5, 200), 0);
});

test("um toque curto nao troca de pagina", () => {
	// Tocar para rolar ou para parar a leitura nao pode folhear o zine.
	assert.equal(paginaAposArrasto(2, 5, 0), 2);
	assert.equal(paginaAposArrasto(2, 5, LIMIAR_DE_ARRASTO - 1), 2);
	assert.equal(paginaAposArrasto(2, 5, -(LIMIAR_DE_ARRASTO - 1)), 2);
});

test("o arrasto nao passa das pontas", () => {
	assert.equal(paginaAposArrasto(0, 5, 300), 0, "na primeira pagina nao ha para onde voltar");
	assert.equal(paginaAposArrasto(4, 5, -300), 4, "na ultima pagina nao ha para onde avancar");
});

test("um zine de uma pagina so nao anda", () => {
	assert.equal(paginaAposArrasto(0, 1, -300), 0);
	assert.equal(paginaAposArrasto(0, 1, 300), 0);
});

test("o arrasto vertical e rolagem, nao folhear", () => {
	// Rolar a leitura nao pode trocar de folha no meio do caminho.
	assert.equal(intencaoHorizontal(10, 120), false);
	assert.equal(intencaoHorizontal(0, 80), false);
});

test("o arrasto horizontal folheia mesmo com alguma diagonal", () => {
	assert.equal(intencaoHorizontal(120, 30), true);
	assert.equal(intencaoHorizontal(-120, 40), true);
});

test("nas pontas o papel resiste ao dedo", () => {
	// Sem pagina adiante o deslocamento e um terco do dedo: o gesto avisa que
	// nao ha mais nada daquele lado sem deixar a folha sair do palco.
	assert.equal(deslocamentoVisivel(-90, 4, 5), -30);
	assert.equal(deslocamentoVisivel(90, 0, 5), 30);
});

test("no meio do zine o papel acompanha o dedo", () => {
	assert.equal(deslocamentoVisivel(-90, 2, 5), -90);
	assert.equal(deslocamentoVisivel(90, 2, 5), 90);
});

test("o carrossel escuta o gesto no palco", () => {
	assert.match(carrossel, /onPointerDown=\{aoApontar\}/);
	assert.match(carrossel, /onPointerMove=\{aoArrastar\}/);
	assert.match(carrossel, /onPointerUp=\{aoSoltar\}/);
	// Gesto interrompido pelo sistema (ligacao, notificacao) precisa voltar ao
	// lugar em vez de deixar a folha parada no meio.
	assert.match(carrossel, /onPointerCancel=\{aoCancelar\}/);
});

test("o palco deixa a rolagem vertical com o navegador", () => {
	// Sem `touch-pan-y` o navegador entrega o gesto a rolagem e o arrasto
	// horizontal nunca chega ao componente.
	assert.match(carrossel, /touch-pan-y/);
});

test("o mouse nao folheia por arrasto", () => {
	// No desktop o arrasto com o botao esquerdo selecionaria texto.
	assert.match(carrossel, /evento\.pointerType === "mouse"/);
});

test("durante o arrasto a folha cola no dedo", () => {
	// Com a transicao ligada a folha perseguiria o dedo com 300 ms de atraso.
	assert.match(carrossel, /arrasto === null \? "transition-transform duration-300" : "transition-none"/);
	assert.match(carrossel, /translateX\(calc\(-\$\{indice \* 100\}% \+ \$\{arrasto \?\? 0\}px\)\)/);
});

test("o gesto e capturado depois de virar horizontal", () => {
	// Sem a captura o `pointerup` chegaria fora do palco e a folha ficaria
	// deslocada.
	assert.match(carrossel, /setPointerCapture\(evento\.pointerId\)/);
});

test("a direcao do gesto e decidida uma vez so", () => {
	assert.match(carrossel, /if \(!intencaoHorizontal\(dx, dy\)\) \{/);
	assert.match(carrossel, /partida\.horizontal = true/);
});
