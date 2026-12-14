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
const carrossel = ler("src/components/CarrosselDoZine/index.tsx");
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
	assert.match(botao, /const rotulo = favoritado \? "Desfavoritar" : "Favoritar"/);
	assert.match(botao, /const rotuloCompleto =/);
	assert.match(botao, /aria-label=\{rotuloCompleto\}/);
	// A dica mostra so a acao; a contagem fica no rotulo acessivel.
	assert.match(botao, /<Dica rotulo=\{rotulo\}>/);
	// O icone e decorativo: o nome vem do aria-label, senao seria lido duas vezes.
	assert.match(botao, /<Icone aria-hidden/);
});

test("a contagem fica dentro do botao, a direita do coracao", () => {
        assert.match(botao, /total\?: number/);
        assert.match(botao, /numeroDeCurtidas/);
        assert.ok(
                botao.indexOf("<Icone") < botao.indexOf("{numero === null ? null : ("),
                "o numero precisa vir depois do icone",
        );
});

test("o coracao nao tem circulo em volta", () => {
        assert.ok(!botao.includes("rounded-full border"), "o botao perdeu o contorno circular");
        assert.ok(!botao.includes("border-[var(--accent-warm)]"), "o contorno de favoritado voltou");
        assert.ok(!botao.includes("border-zinc-400"), "o contorno cinza voltou");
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

	// O laranja de marca existe para fundo, nao para icone: sobre o branco ele
	// mal alcanca o minimo e nao sobra margem para antialiasing nem para telas
	// ruins. Por isso o coracao usa `--accent-warm`, mais escuro.
	const marca = contraste("#F46A2E", "#FFFFFF");
	assert.ok(
		contraste("#A83D0C", "#FFFFFF") > marca,
		"a variante de icone precisa ser mais forte que a cor de marca",
	);

	// Os valores vem de --accent-warm nos dois temas.
	const claro = { icone: "#A83D0C", fundo: "#FFFFFF" };
	const escuro = { icone: "#F49A6E", fundo: "#272523" };

	assert.ok(contraste(claro.icone, claro.fundo) >= 3, "tema claro abaixo de 3:1");
	assert.ok(contraste(escuro.icone, escuro.fundo) >= 3, "tema escuro abaixo de 3:1");

	assert.match(botao, /text-\[var\(--accent-warm\)\]/);
	assert.ok(
		!botao.includes("var(--orange)"),
		"o coracao nao pode usar o laranja de marca como cor de icone",
	);
	assert.match(globals, /--accent-warm: #A83D0C;/);
	assert.match(globals, /--accent-warm: #F49A6E;/);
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
	assert.match(detalhe, /<BotaoVoltar destino="\/#biblioteca" rotulo="Voltar para a biblioteca" \/>/);
	// O cabecalho precisa abrir com a seta, antes do titulo.
	const cabecalho = detalhe.indexOf('className="mb-8 flex flex-wrap items-center justify-between gap-3"');
	const seta = detalhe.indexOf("<BotaoVoltar", cabecalho);
	const titulo = detalhe.indexOf("<h1", cabecalho);
	assert.ok(seta > -1 && seta < titulo, "a seta precisa vir antes do titulo, no topo");
});

test("o coracao fica no rodape inferior esquerdo do card", () => {
        const rodape = card.indexOf('className="relative z-10 flex flex-wrap items-center mt-auto gap-2"');
        const coracao = card.indexOf("<BotaoFavoritar");
        const total = card.indexOf("total={zine.likesCount}");

        assert.ok(rodape > -1, "o card precisa de um rodape no fim");
        assert.ok(coracao > rodape, "o coracao precisa ficar dentro do rodape");
        assert.ok(total > coracao, "a contagem precisa vir junto do coracao");
        assert.equal(card.split("<BotaoFavoritar").length - 1, 1, "o coracao aparece uma vez so");
        assert.ok(!card.includes("right-3 top-3"), "o coracao nao fica mais sobre a capa");
});

test("o coracao da leitura fica a esquerda dos pontos de pagina", () => {
        const controles = carrossel.indexOf('data-testid="carrossel-controles"');
        const acoes = carrossel.indexOf('data-testid="carrossel-acoes"', controles);
        const primeiroPonto = carrossel.indexOf('data-testid="carrossel-ponto"', controles);
        const setas = carrossel.indexOf('data-testid="carrossel-anterior"', controles);

        assert.match(detalhe, /acoes=\{/);
        assert.match(detalhe, /<BotaoFavoritar/);
        assert.match(detalhe, /<BotaoCompartilhar/);
        assert.ok(controles > -1, "a fileira unica precisa existir");
        assert.ok(acoes > controles, "as acoes ficam na fileira unica");
        assert.ok(primeiroPonto > acoes, "os pontos ficam depois das acoes");
        assert.ok(setas > primeiroPonto, "as setas ficam depois dos pontos");
});

test("o dono abre a leitura pela capa e edita pelo lapis", () => {
        assert.match(card, /data-testid="capa-abrir-zine"/);
        assert.match(detalhe, /HiOutlinePencil/);
        assert.match(detalhe, /data-testid="editar-zine"/);
        assert.match(detalhe, /title=\{`Editar \$\{zine\.title\}`\}/);
        assert.ok(!/>\s*Editar\s*</.test(detalhe), "o botao de editar nao pode ter texto");
});

test("o card da lista tambem oferece compartilhar ao lado do coracao", () => {
        const rodape = card.indexOf('className="relative z-10 flex flex-wrap items-center mt-auto gap-2"');
        const coracao = card.indexOf("<BotaoFavoritar", rodape);
        const compartilhar = card.indexOf("<BotaoCompartilhar", rodape);

        assert.match(card, /import BotaoCompartilhar from "@\/components\/BotaoCompartilhar"/);
        assert.ok(coracao > rodape, "o coracao precisa ficar no rodape");
        assert.ok(compartilhar > coracao, "o compartilhar fica ao lado do coracao");
        assert.match(card, /publico=\{publico\}/);
});

test("o dono nao ve o coracao no proprio zine", () => {
        // A API nao deixa favoritar o proprio zine, entao o canto fica vazio.
        assert.match(card, /const favoritavel = !zine\.mine && Boolean\(onFavoritar\);/);
        assert.match(card, /\{favoritavel \? \(/);
});

test("a miniatura usa a capa real, com titulo, autor e dobra", () => {
        // O card deixou de ser um retangulo com o titulo e passou a mostrar a capa
        // que a pessoa desenhou: fonte, cor de fundo e data vem do rascunho salvo.
        assert.match(card, /data-testid="miniatura-capa"/);
        assert.match(card, /style=\{\{ backgroundColor: fundo \}\}/);
        assert.match(card, /titleClassOf\(capa\)/);
        assert.match(card, /authorClassOf\(capa\)/);
        assert.match(card, /formatOption\(draft\.format\)/);
});

test("o texto da capa escolhe a cor de maior contraste", () => {
        // A capa tem cor propria; no tema escuro, `--foreground` clareava o texto
        // sobre capas claras. A escolha precisa olhar para o fundo da capa.
        assert.match(card, /pageBackgroundLuminance/);
        assert.match(card, /corDoTextoSobre/);
        assert.match(card, /text-\[#191817\]/);
        assert.ok(!card.includes("isDarkPageBackground"), "a capa nao pode depender do tema da tela");
});

test("o coracao nao depende mais de um chip sobre a capa", () => {
        assert.ok(!card.includes("pointer-events-auto absolute"));
        assert.ok(!card.includes("right-3 top-3"));
});
