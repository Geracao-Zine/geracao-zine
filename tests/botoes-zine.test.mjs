import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const botao = ler("src/components/BotaoFavoritar/index.tsx");
const card = ler("src/components/ZineCard/index.tsx");
const detalhe = ler("src/app/Library/[id]/page.tsx");
const globals = ler("src/app/globals.css");

test("o coracao e vazio ou cheio, nao um botao com texto", () => {
	// A forma carrega o estado: quem nao distingue cor ainda ve a diferenca.
	assert.match(botao, /const Icone = favoritado \? HiHeart : HiOutlineHeart;/);
	assert.match(botao, /from "react-icons\/hi2"/);
	assert.ok(
		!/>\s*\{favoritado \? "Favoritado" : "Favoritar"\}\s*</.test(botao),
		"o texto saiu do botao; o rotulo agora e acessivel",
	);
});

test("o estado do coracao e anunciado, nao so pintado", () => {
	// Cor sozinha nao e informacao acessivel.
	assert.match(botao, /aria-pressed=\{favoritado\}/);
	assert.match(botao, /aria-label=\{favoritado \? "Desfavoritar" : "Favoritar"\}/);
	// O icone e decorativo: o nome vem do aria-label, senao seria lido duas vezes.
	assert.match(botao, /<Icone aria-hidden/);
});

test("o coracao cheio tem contraste de icone nos dois temas", () => {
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

	// O laranja de marca reprova: 2.65:1 sobre o branco. Icone pede 3:1.
	assert.ok(contraste("#F2811D", "#FFFFFF") < 3, "o laranja de marca nao serve aqui");

	// Os valores vem de --accent-warm nos dois temas.
	const claro = { icone: "#A34A08", fundo: "#FFFFFF" };
	const escuro = { icone: "#C98A4B", fundo: "#18181B" };

	assert.ok(contraste(claro.icone, claro.fundo) >= 3, "tema claro abaixo de 3:1");
	assert.ok(contraste(escuro.icone, escuro.fundo) >= 3, "tema escuro abaixo de 3:1");

	assert.match(botao, /text-\[var\(--accent-warm\)\]/);
	assert.ok(
		!botao.includes("var(--orange)"),
		"o coracao nao pode usar o laranja de marca como cor de icone",
	);
	assert.match(globals, /--accent-warm: #A34A08;/);
	assert.match(globals, /--accent-warm: #C98A4B;/);
});

test("os dois lugares que favoritam usam o mesmo botao", () => {
	// Duas implementacoes divergiriam na primeira mudanca de cor ou de rotulo.
	assert.match(card, /import BotaoFavoritar from "@\/components\/BotaoFavoritar"/);
	assert.match(detalhe, /import BotaoFavoritar from "@\/components\/BotaoFavoritar"/);

	for (const [nome, fonte] of [["card", card], ["detalhe", detalhe]]) {
		assert.ok(
			!/bg-\[var\(--orange\)\][^"]*Favorit/.test(fonte),
			`${nome}: o botao de favoritar antigo voltou`,
		);
		assert.match(fonte, /<BotaoFavoritar/, `${nome}: precisa usar o coracao`);
	}
});

test("o coracao continua desabilitado enquanto a requisicao esta em voo", () => {
	// Sem isso, dois cliques rapidos disparariam dois PATCH e o estado piscaria.
	assert.match(botao, /disabled=\{disabled\}/);
	// `ocupado` e o nome do prop nos consumidores; o botao so repassa o `disabled`.
	assert.match(detalhe, /disabled=\{ocupado\}/);
	assert.match(card, /disabled=\{ocupado\}/);
});

test("a seta de voltar fica no topo, com nome acessivel", () => {
	const voltar = ler("src/components/BotaoVoltar/index.tsx");

	assert.match(voltar, /import \{ HiArrowLeft \} from "react-icons\/hi2"/);
	assert.match(voltar, /<HiArrowLeft aria-hidden/);
	assert.match(voltar, /aria-label=\{rotulo\}/);
	assert.match(voltar, /data-testid="botao-voltar"/);
	// Icone sozinho nao pode ser um botao sem nome.
	assert.ok(!/>\s*Voltar\s*</.test(voltar), "o botao de voltar perdeu o rotulo acessivel");
});

test("a seta volta pelo historico e tem destino para link direto", () => {
	const voltar = ler("src/components/BotaoVoltar/index.tsx");

	// `history.length > 1` sozinho levava a aba nova para about:blank: a aba ja
	// nasce com uma entrada. So volta se o referrer for do proprio site.
	assert.match(voltar, /const veioDoSite = document\.referrer\.startsWith\(window\.location\.origin\);/);
	assert.match(voltar, /if \(veioDoSite && window\.history\.length > 1\) \{/);
	assert.match(voltar, /roteador\.back\(\)/);
	// Sem historico do site (link direto, aba nova) nao ha para onde voltar.
	assert.match(voltar, /roteador\.push\(destino\)/);
});

test("a tela de leitura troca o Voltar de texto pela seta no topo", () => {
	assert.match(detalhe, /import BotaoVoltar from "@\/components\/BotaoVoltar"/);
	assert.match(detalhe, /<BotaoVoltar destino="\/Library" rotulo="Voltar para a biblioteca" \/>/);
	// O cabecalho precisa abrir com a seta, antes do titulo.
	const cabecalho = detalhe.indexOf('className="mb-8 flex flex-wrap items-center justify-between gap-3"');
	const seta = detalhe.indexOf("<BotaoVoltar", cabecalho);
	const titulo = detalhe.indexOf("<h1", cabecalho);
	assert.ok(seta > -1 && seta < titulo, "a seta precisa vir antes do titulo, no topo");
});

test("o coracao fica no canto superior direito da capa, nao na fileira de acoes", () => {
        // O canto da capa e o unico lugar do card que nao disputa espaco com o
        // titulo nem com os botoes; na fileira de baixo ele empurrava o Visualizar.
        const capa = card.indexOf("flex h-32 items-center justify-center rounded-lg bg-gradient-to-br");
        assert.ok(capa > -1, "a capa precisa ser o bloco de posicionamento do coracao");

        // `z-10` nao e decoracao, e `pointer-events-auto` tambem nao: o card
        // inteiro virou area de clique e a capa passou a ignorar o ponteiro,
        // entao sem as duas classes o coracao ficaria inalcancavel.
        const chip = card.indexOf(
                'className="pointer-events-auto absolute right-3 top-3 z-10 rounded-full bg-[var(--surface)]"'
        );
        const coracao = card.indexOf("<BotaoFavoritar");
        const fechoDaCapa = card.indexOf("</div>", capa);

        assert.ok(chip > capa, "o chip precisa estar dentro da capa");
        assert.ok(coracao > chip && coracao < fechoDaCapa, "o coracao precisa ficar dentro da capa");

        // Um unico coracao por card: o de baixo foi removido, nao duplicado.
        assert.equal(card.split("<BotaoFavoritar").length - 1, 1, "o coracao aparece uma vez so");
});

test("o dono nao ve o coracao no proprio zine", () => {
        // A API nao deixa favoritar o proprio zine, entao o canto fica vazio.
        assert.match(card, /const favoritavel = !zine\.mine && Boolean\(onFavoritar\);/);
        assert.match(card, /\{favoritavel \? \(/);
});

test("o titulo abre espaco para o coracao sem sair do eixo", () => {
        // `px-12` e simetrico de proposito: o titulo dos cards com e sem coracao
        // continua centralizado no mesmo eixo quando ficam lado a lado no grid.
        assert.match(card, /\$\{favoritavel \? "px-12" : ""\}/);
});

test("o chip de fundo preserva o contraste medido do coracao", () => {
        // O contorno cinza do coracao foi medido contra `--surface`; sobre o
        // gradiente roxo ele desapareceria.
        assert.match(card, /bg-\[var\(--surface\)\]/);
});
