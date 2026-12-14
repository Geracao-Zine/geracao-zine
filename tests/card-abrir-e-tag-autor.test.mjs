import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const card = ler("src/components/ZineCard/index.tsx");

test("o botao Visualizar saiu do card", () => {
	// O pedido era remover o botao: ele repetia a acao do card inteiro e
	// ocupava a fileira de baixo, que fica vazia para quem so le.
	// O rotulo como texto do JSX, e nao a palavra num comentario que explica a
// remocao.
assert.ok(!/>\s*Visualizar\s*</.test(card), "o rotulo Visualizar nao pode sobrar no card");
	assert.ok(
		!/href=\{`\/Library\/\$\{zine\.id\}`\}\s+className="rounded-md border/.test(card),
		"o botao com borda que abria o zine voltou",
	);
});

test("o card inteiro abre o zine para quem nao e o dono", () => {
	// Uma camada esticada cobre o card; o link e o alvo de clique e de teclado.
	assert.match(card, /const abrivel = !zine\.mine;/);
	assert.match(card, /\{abrivel \? \(/);
	assert.match(card, /<Link/);
	assert.match(card, /href=\{`\/Library\/\$\{zine\.id\}`\}/);
	assert.match(card, /className="absolute inset-0 rounded-2xl/);
});

test("o link esticado tem nome acessivel proprio", () => {
	// Um link vazio seria anunciado como "link" e nada mais.
	assert.match(card, /aria-label=\{`Ver \$\{zine\.title\}`\}/);
	assert.match(card, /data-testid="card-abrir-zine"/);
});

test("o link esticado mostra o foco do teclado", () => {
	// Sem contorno, quem navega por Tab perde onde esta: a camada nao tem texto.
	assert.match(card, /focus-visible:outline-2/);
	assert.match(card, /focus-visible:outline-\[var\(--purple-dark\)\]/);
});

test("o card do dono abre a leitura pela capa", () => {
	// O card inteiro continua sem link para nao engolir os controles; a capa
	// ganhou um link proprio para a leitura.
	const capa = card.indexOf('data-testid="miniatura-capa"');
	const linkCapa = card.indexOf('data-testid="capa-abrir-zine"', capa);
	const controles = card.indexOf('data-testid="editar-zine"', capa);

	assert.match(card, /const abrivel = !zine\.mine;/);
	assert.match(card, /data-testid="capa-abrir-zine"/);
	assert.match(card, /aria-label=\{`Visualizar \$\{zine\.title\}`\}/);
	assert.ok(linkCapa > capa && linkCapa < controles, "a capa abre antes dos controles");
	assert.match(card, /data-testid="editar-zine"/);
	assert.match(card, /data-testid="alternar-visibilidade"/);
});

test("o coracao fica acima da camada de clique", () => {
	// Sem `z-10` o rodape ficaria atras do link e favoritar abriria o zine.
	assert.match(card, /relative z-10 flex flex-wrap items-center/);
	assert.ok(
		card.indexOf("relative z-10 flex flex-wrap items-center") < card.indexOf("<BotaoFavoritar"),
		"o rodape precisa envolver o coracao",
	);
});

test("o nome do autor aparece como tag arredondada com arroba", () => {
	// A tag separa a autoria do resto do texto e o "@" diz que e um nome de
	// autor, e nao mais uma linha qualquer.
	assert.match(card, /data-testid="tag-autor"/);
	assert.match(card, /rounded-full border border-zinc-300/);
	assert.match(card, /\{handle \|\| nomeDoAutor \? `@\$\{autor\}` : autor\}/);
});

test("sem nome nem handle, a tag nao inventa um arroba vazio", () => {
	// "@Autor sem nome" seria pior que o texto puro.
	assert.match(card, /const nomeDoAutor = zine\.author\.name\?\.trim\(\) \|\| null;/);
	assert.match(card, /const handle = zine\.author\.username\?\.trim\(\) \|\| null;/);
	assert.match(card, /const autor = handle \?\? nomeDoAutor \?\? "Autor sem nome";/);
});

test("a tag nao estoura o card com nome comprido", () => {
	assert.match(card, /max-w-full items-center truncate/);
});

test("a tag do autor nao e o unico lugar com o nome", () => {
        // O nome saiu do paragrafo e virou tag: nao pode ter sobrado duplicado.
        // Duas ocorrencias no codigo sao o link e o fallback de texto — nunca as
        // duas renderizam ao mesmo tempo, porque o ternario escolhe uma.
        assert.equal(card.split('data-testid="tag-autor"').length - 1, 2, "a tag aparece no link e no fallback");
        assert.ok(
                !/<p className="text-sm text-\[var\(--muted\)\]">\{autor\}<\/p>/.test(card),
                "o paragrafo antigo do autor ficou junto da tag",
        );
});

test("a tag leva ao perfil do autor", () => {
	// O "@" sozinho promete um perfil; sem link seria enfeite. O handle e o
	// endereco preferido; sem ele, o uuid segue valendo.
	assert.match(card, /const enderecoDoPerfil = handle/);
	assert.match(card, /\/Perfil\/@\$\{handle\}/);
	assert.match(card, /href=\{enderecoDoPerfil\}/);
});

test("a tag fica acima da camada que abre o zine", () => {
        // A camada cobre o card inteiro. Sem `relative z-10` a tag ficaria atras
        // dela e clicar no autor abriria o zine.
        assert.match(card, /relative z-10 inline-flex w-fit max-w-full items-center truncate rounded-full/);
});

test("o card mostra a categoria ao lado do autor", () => {
        assert.match(card, /data-testid="tag-categoria"/);
        assert.match(card, /zine\.category\.name/);
});

test("sem endereco do autor a tag continua texto", () => {
        // Link para lugar nenhum e pior do que nenhum link. Perfil desligado
        // chega aqui sem id e sem handle, e entao cai no texto.
        assert.match(card, /\{enderecoDoPerfil \? \(/);
});

test("a capa deixa o clique passar para o link do card", () => {
// A capa e `relative`, entao pinta acima da camada esticada e engolia o
// clique no titulo — so o texto abaixo dela abria o zine. O bug so apareceu
// no navegador; por isso o teste guarda a classe.
assert.match(card, /\$\{abrivel \? "pointer-events-none" : ""\}/);
});

test("o coracao nao depende mais da capa para receber clique", () => {
// A capa continua ignorando o ponteiro para o link do card, mas o coracao
// agora mora no rodape, fora dela.
assert.match(card, /relative z-10 flex flex-wrap items-center/);
assert.ok(!card.includes("pointer-events-auto absolute right-3 top-3"));
});

test("o card do dono mantem a capa clicavel", () => {
// Sem link, nao ha por que a capa ignorar o ponteiro.
assert.match(card, /const abrivel = !zine\.mine;/);
assert.ok(
!/className="relative mb-4 flex h-32[^"]*pointer-events-none"/.test(card),
"a capa nao pode ignorar o ponteiro por padrao",
);
});
