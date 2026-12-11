import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

function arquivosTsx(dir) {
	const absoluto = join(raiz, dir);
	return readdirSync(absoluto).flatMap((entrada) => {
		const relativo = join(dir, entrada);
		return statSync(join(raiz, relativo)).isDirectory()
			? arquivosTsx(relativo)
			: relativo.endsWith(".tsx")
				? [relativo]
				: [];
	});
}

const hook = ler("src/hooks/useZineEditor.ts");
const wizard = ler("src/components/ZineWizard/index.tsx");

test("o hook persiste o rascunho e le o que foi salvo", () => {
	assert.match(hook, /saveDraft\(/, "o hook deve salvar o rascunho");
	assert.match(hook, /loadDraft\(/, "o hook deve restaurar o rascunho ao montar");
});

test("o rascunho salvo vence a semente vinda da URL", () => {
	assert.match(
		hook,
		/if \(stored\) \{[^}]*pularSalvamentoInicial\.current = true;\s*setDraft\(stored\);/,
		"recarregar nao pode voltar ao formulario vazio nem ao seed da URL"
	);
});

test("o primeiro render nao grava o estado vazio por cima do rascunho", () => {
	assert.match(
		hook,
		/pularSalvamentoInicial\.current = true;[\s\S]*?setDraft\(stored\)/,
		"o pulo da gravacao inicial precisa acompanhar a leitura do rascunho"
	);
	assert.match(hook, /if \(pularSalvamentoInicial\.current\) \{/);
});

test("navegar entre etapas nao descarta o documento", () => {
	assert.match(hook, /\.\.\.current, step:/, "a troca de etapa deve preservar o resto do rascunho");
	assert.match(hook, /\.\.\.current, doc:/, "a edicao de poema deve preservar a etapa e a capa");
});

test("o status das etapas vem do dominio, sem regra duplicada no hook", () => {
	assert.match(
		hook,
		/import \{[^}]*stepStatus[^}]*\} from "@\/domain"/,
		"o hook deve importar stepStatus do dominio"
	);
	assert.match(hook, /statusOf = \(step: ZineStep\): StepStatus => stepStatus\(draft, step, images, layout\)/);
});

test("remover poesia pede confirmacao no wizard", () => {
	assert.match(
		wizard,
		/const confirmado = await confirmar\(\{[\s\S]*?\}\);[\s\S]*?if \(confirmado\) \{\s*editor\.removePoem\(id\);/,
		"a remocao so pode acontecer depois da confirmacao"
	);
});

test("remover poesia limpa a imagem e a descricao da pagina", () => {
        assert.match(
                hook,
                /const removePoem = \(id: string\): void => \{[\s\S]*?delete images\[id\];[\s\S]*?delete imageDescriptions\[id\];/,
                "imagem de pagina removida nao pode continuar contando no limite do zine"
        );
});

test("comecar um novo zine tambem confirma antes de apagar", () => {
	assert.match(
		wizard,
		/const confirmado = await confirmar\(\{[\s\S]*?\}\);[\s\S]*?if \(confirmado\) \{\s*editor\.reset\(\);/,
		"apagar o rascunho inteiro exige confirmacao"
	);
});

test("reordenar poesias chega ao hook em ambas as direcoes", () => {
	assert.match(wizard, /onMove=\{editor\.movePoem\}/);
	assert.match(wizard, /onRemove=\{askRemove\}/);
});

test("a etapa de dobra so abre com conteudo minimo", () => {
	assert.match(hook, /canOpen/, "o wizard precisa saber se a etapa esta liberada");
	assert.match(wizard, /disabled=\{last \|\| !editor\.canOpen/);
	assert.match(ler("src/components/ZineWizard/steps/PrintStep.tsx"), /disabled=\{!diagrammable\}/);
});

test("as quatro etapas estao ligadas ao wizard", () => {
	for (const etapa of ["CoverStep", "PoemsStep", "ReviewStep", "PrintStep"]) {
		assert.ok(wizard.includes(etapa), `${etapa} deveria estar ligado ao wizard`);
	}
});

test("o editor delega ao wizard e a entrada da criacao nao abre o editor", () => {
	const editor = ler("src/app/Editor/page.tsx");
	const criar = ler("src/app/Create/page.tsx");

	assert.ok(editor.includes("ZineWizard"), "Editor deve usar o wizard");
	assert.ok(criar.includes("CriarZine"), "Create deve usar a tela de entrada");
	assert.ok(!criar.includes("ZineWizard"), "Create nao pode abrir o editor");
	assert.ok(!/lib\/pdf/.test(editor), "Editor nao pode gerar PDF");
	assert.ok(!/lib\/pdf/.test(criar), "Create nao pode gerar PDF");
});

test("nenhum componente de tela persiste o rascunho por conta propria", () => {
	for (const caminho of arquivosTsx("src/components")) {
		const fonte = ler(caminho);
		assert.ok(
			!fonte.includes("localStorage"),
			`${caminho} deveria delegar a persistencia ao hook`
		);
	}
});

test("o README descreve o fluxo em etapas", () => {
	const readme = ler("README.md");
	for (const etapa of ["Capa e autoria", "Poesias", "Revisão", "Dobra e impressão"]) {
		assert.ok(readme.includes(etapa), `README: falta a etapa ${etapa}`);
	}
});

test("o seletor de fonte mantem os exemplos na mesma linha", () => {
const fonte = ler("src/components/FontSelector/index.tsx");

assert.ok(
!/grid-cols-1/.test(fonte),
"grid-cols-1 empilha as fontes e estica o formulario na vertical",
);
assert.ok(
/flex-wrap/.test(fonte),
"as opcoes devem correr na horizontal e quebrar so quando faltar espaco",
);
});

test("o seletor de fonte usa a cor da marca", () => {
        const fonte = ler("src/components/FontSelector/index.tsx");

        assert.match(fonte, /border-\[var\(--accent-solid\)\]/);
        assert.match(fonte, /bg-\[var\(--accent-solid\)\]\/10/);
        assert.ok(!fonte.includes("purple"), "o seletor nao deve voltar ao roxo");
});

test("o formulario da capa agrupa titulo e autor lado a lado", () => {
const fonte = ler("src/components/ZineWizard/steps/CoverStep.tsx");

assert.ok(
/sm:grid-cols-2/.test(fonte),
"titulo e autor devem dividir a linha em telas largas",
);
});
