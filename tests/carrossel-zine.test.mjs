import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const carrossel = ler("src/components/CarrosselDoZine/index.tsx");
const detalhe = ler("src/app/Library/[id]/page.tsx");
const hook = ler("src/hooks/usePaginasDoZine.ts");
const pagina = ler("src/components/PaginaDesenhada/index.tsx");

test("a capa entra como primeira pagina do carrossel", () => {
	// O pedido era mover a capa para o carrossel: ela deixa de ser um cartao
	// acima da grade e passa a ser o primeiro slide.
	assert.match(hook, /key: "capa"/);
	assert.ok(
		hook.indexOf('key: "capa"') < hook.indexOf("for (const poem of poesias)"),
		"a capa precisa ser montada antes das poesias",
	);
});

test("o detalhe nao tem mais cartao de capa separado da leitura", () => {
	// Dois blocos com tamanhos e cores diferentes eram justamente o que a
	// tarefa mandou unificar.
	assert.ok(
		!/<CoverCard/.test(detalhe),
		"a capa nao pode voltar a aparecer fora do carrossel no detalhe",
	);
	assert.match(detalhe, /<CarrosselDoZine/);
	assert.ok(
		!/<GradeDePoesias|<PoemPreview/.test(detalhe),
		"a leitura precisa passar pelo carrossel, nao pela grade antiga",
	);
});

test("todas as paginas saem no mesmo palco, sem cor propria", () => {
	// A cor unica vem de o papel ser branco: nenhuma pagina pinta fundo.
	assert.ok(
		!/from-purple|to-purple|bg-gradient/.test(pagina),
		"o desenho da pagina nao pode carregar gradiente: a cor e do papel",
	);
	assert.match(pagina, /bg-white/);
	// E o mesmo componente desenha capa e poesia, entao nao ha como divergirem.
	assert.match(detalhe, /<PaginaDesenhada/);
	assert.ok(
		!(/<svg/.test(detalhe)),
		"o detalhe nao desenha SVG por conta propria",
	);
});

test("a leitura remove a linha inferior da pagina", () => {
        assert.match(detalhe, /semBordaInferior/);
        assert.match(pagina, /border-b-0/);
});

test("a troca de pagina anima o deslocamento, nao o conteudo", () => {
	assert.match(carrossel, /transition-transform/);
	assert.match(carrossel, /translateX\(calc\(-\$\{indice \* 100\}% \+ \$\{arrasto \?\? 0\}px\)\)/);
	// Quem pediu menos movimento no sistema nao recebe a animacao.
	assert.match(carrossel, /motion-reduce:transition-none/);
});

test("acoes, pontos e setas ficam na mesma fileira", () => {
        const controles = carrossel.indexOf('data-testid="carrossel-controles"');
        const acoes = carrossel.indexOf('data-testid="carrossel-acoes"', controles);
        const primeiroPonto = carrossel.indexOf('data-testid="carrossel-ponto"', controles);
        const setas = carrossel.indexOf('data-testid="carrossel-anterior"', controles);

        assert.match(carrossel, /acoes\?: ReactNode/);
        assert.match(carrossel, /grid-cols-\[minmax\(0,1fr\)_auto_minmax\(0,1fr\)\]/);
        assert.ok(controles > -1, "a fileira unica precisa existir");
        assert.ok(acoes > controles, "as acoes ficam na fileira unica");
        assert.ok(primeiroPonto > acoes, "os pontos ficam depois das acoes");
        assert.ok(setas > primeiroPonto, "as setas ficam depois dos pontos");
});

test("as setas desabilitam nas pontas", () => {
	assert.match(carrossel, /disabled=\{indice === 0\}/);
	assert.match(carrossel, /disabled=\{indice === total - 1\}/);
});

test("o teclado anda pelo carrossel", () => {
	assert.match(carrossel, /ArrowRight: indice \+ 1/);
	assert.match(carrossel, /ArrowLeft: indice - 1/);
	assert.match(carrossel, /Home: 0/);
	assert.match(carrossel, /End: total - 1/);
});

test("a pagina fora da tela nao recebe foco nem e lida", () => {
	// Sem `inert` o Tab entraria na pagina vizinha, que o leitor nao ve.
	assert.match(carrossel, /aria-hidden=\{posicao !== indice\}/);
	assert.match(carrossel, /inert=\{posicao !== indice\}/);
});

test("o leitor de tela ouve onde esta a cada troca", () => {
	assert.match(carrossel, /aria-live="polite"/);
	assert.match(carrossel, /aria-roledescription="carrossel"/);
});

test("o indice sobrevive a um zine que encolheu", () => {
	// Apagar pagina no editor e recarregar o detalhe deixaria o indice alem do
	// fim, e o carrossel mostraria um palco vazio.
	assert.match(carrossel, /Math\.min\(pedido, Math\.max\(0, total - 1\)\)/);
});

test("a numeracao do carrossel segue a ordem de leitura", () => {
	// A capa nao e numerada, como no PDF: a primeira poesia e a pagina 1.
	assert.match(hook, /let numero = 1;/);
	assert.match(hook, /numero \+= blocos\.length;/);
	assert.match(hook, /withPageNumber\(layout, atual, fontesDoTitulo\.date\)/);
});

test("a capa e medida com a fonte do autor, como no PDF", () => {
	// `coverPanel` troca o subtitulo pela fonte de autoria; sem isso o nome
	// quebraria em lugar diferente do papel.
	assert.match(hook, /subtitle: fontesDoAutor\.subtitle/);
});
