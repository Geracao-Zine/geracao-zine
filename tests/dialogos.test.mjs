import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(raiz, "src");

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

function arquivosDe(dir) {
        return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
                const caminho = join(dir, entrada.name);
                return entrada.isDirectory() ? arquivosDe(caminho) : [caminho];
        });
}

const fontes = arquivosDe(SRC);
const layout = ler("src/app/layout.tsx");
const aviso = ler("src/components/Aviso/index.tsx");
const confirmar = ler("src/components/Confirmar/index.tsx");
const dica = ler("src/components/Dica/index.tsx");

test("o layout monta os tres provedores", () => {
        assert.match(layout, /import \{ ProvedorDeAvisos \} from "@\/components\/Aviso"/);
        assert.match(layout, /import \{ ProvedorDeConfirmacao \} from "@\/components\/Confirmar"/);
        assert.match(layout, /import \{ ProvedorDeDicas \} from "@\/components\/Dica"/);

        for (const provedor of ["ProvedorDeAvisos", "ProvedorDeConfirmacao", "ProvedorDeDicas"]) {
                assert.match(layout, new RegExp(`<${provedor}>`), `falta abrir ${provedor}`);
                assert.match(layout, new RegExp(`</${provedor}>`), `falta fechar ${provedor}`);
        }
});

test("os provedores envolvem a navbar e o conteudo", () => {
        // Quem chama `toast`, `confirmar` ou usa `Dica` esta dentro das paginas;
        // provedor depois do conteudo deixaria o primeiro render sem contexto.
        const navbar = layout.indexOf("<Navbar />");
        const conteudo = layout.indexOf("{children}");

        for (const [abre, fecha] of [
                ["<ProvedorDeAvisos>", "</ProvedorDeAvisos>"],
                ["<ProvedorDeConfirmacao>", "</ProvedorDeConfirmacao>"],
                ["<ProvedorDeDicas>", "</ProvedorDeDicas>"],
        ]) {
                assert.ok(layout.indexOf(abre) < navbar, `${abre} precisa vir antes da navbar`);
                assert.ok(layout.indexOf(fecha) > conteudo, `${fecha} precisa vir depois do conteudo`);
        }
});

test("o aviso reexporta o toast e fica acima da barra inferior", () => {
        assert.match(aviso, /export \{ toast \}/);
        assert.match(aviso, /<Toaster/);
        // A barra e fixa: sem o deslocamento o toast nasce atras dela no celular.
        assert.match(aviso, /offset=\{\{ bottom: "calc\(var\(--barra-inferior\) \+ 0\.75rem\)" \}\}/);
});

test("o toast usa as cores da marca", () => {
	// O aviso nasce dentro do tema: laranja da marca na borda e icones por tipo,
	// em vez do cinza neutro que sumia no fundo.
	assert.match(aviso, /--orange/);
	assert.match(aviso, /--accent/);
	assert.match(aviso, /classNames:\s*\{/);
	assert.match(aviso, /success:/);
	assert.match(aviso, /error:/);
});

test("a confirmacao devolve promise e usa dialog nativo", () => {
        assert.match(confirmar, /new Promise<boolean>/);
        assert.match(confirmar, /<dialog/);
        assert.match(confirmar, /showModal\(\)/);
        // Uma confirmacao por vez: o pedido novo recusa o anterior, senao duas
        // telas empilham dialogos e uma promise nunca resolve.
        assert.match(confirmar, /anterior\?\.resolver\(false\)/);
});

test("a dica some quando nao ha rotulo", () => {
        // Tooltip vazio em botao sem explicacao atrapalha mais do que ajuda.
        assert.match(dica, /if \(!rotulo\) \{\s*return <>\{children\}<\/>;\s*\}/);
        assert.match(dica, /Tooltip\.Provider delayDuration=\{300\}/);
});

test("nenhum alerta ou confirmacao nativa sobrou em src", () => {
        const ofensores = fontes
                .filter((arquivo) => /\balert\(|window\.confirm\(/.test(readFileSync(arquivo, "utf8")))
                .map((arquivo) => arquivo.slice(SRC.length));

        assert.deepEqual(ofensores, [], "use toast do Aviso e confirmar do Confirmar");
});

test("nenhum title= nativo em elemento HTML", () => {
        // `title=` em componente de poema e prop, nao atributo: o teste olha so
        // os casos em que o valor e string literal, que e como o atributo nativo
        // aparece de fato.
        const ofensores = fontes
                .filter((arquivo) => /title="[^"]*"/.test(readFileSync(arquivo, "utf8")))
                .map((arquivo) => arquivo.slice(SRC.length));

        assert.deepEqual(ofensores, [], "use Dica no lugar do title nativo");
});

test("botao desabilitado com dica fica dentro de um span", () => {
        // Elemento desabilitado nao dispara ponteiro; sem o span a dica nunca
        // aparece justamente no estado em que ela explica o motivo.
        for (const arquivo of [
                "src/components/StepNav/index.tsx",
                "src/components/BotaoFavoritar/index.tsx",
                "src/components/SalvarNaConta/index.tsx",
                "src/components/PoemCard/index.tsx",
        ]) {
                const fonte = ler(arquivo);
                assert.match(
                        fonte,
                        /<Dica[\s\S]{0,400}?<span[\s\S]{0,600}?disabled/,
                        `${arquivo} precisa embrulhar o botao desabilitado num span`,
                );
        }
});
