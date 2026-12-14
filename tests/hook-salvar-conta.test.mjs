import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const editor = ler("src/hooks/useZineEditor.ts");
const hook = ler("src/hooks/useSalvarNaConta.ts");
const botao = ler("src/components/SalvarNaConta/index.tsx");
const wizard = ler("src/components/ZineWizard/index.tsx");

test("o rascunho local continua sendo gravado pelo editor", () => {
	assert.match(editor, /saveDraft\(/, "sem isso o rascunho de quem nao entrou se perde");
	assert.match(editor, /loadDraft\(/, "o rascunho precisa voltar ao abrir");
});

test("a gravacao local passa pelo debounce, nao a cada tecla", () => {
	assert.match(editor, /localAgendado\.current\?\.agendar\(draft\)/);
	assert.match(editor, /debounce<\[ZineDraft\]>/);
});

test("o pendente local e liberado ao sair ou esconder a aba", () => {
	assert.match(editor, /addEventListener\("pagehide", liberar\)/);
	assert.match(editor, /addEventListener\("visibilitychange", aoEsconder\)/);
	assert.match(editor, /visibilityState === "hidden"/);
});

test("o editor so espelha na conta depois de ler o rascunho do navegador", () => {
	// `ready` e a garantia de que o estado inicial vazio nao sobrescreve o
	// zine ja salvo na conta.
	assert.match(editor, /useSalvarNaConta\(draft, sessao\.status === "autenticado", ready\)/);
});

test("comecar um zine novo desvincula o zine da conta", () => {
	assert.match(editor, /conta\.desvincular\(\)/);
	assert.match(hook, /idRef\.current = null/, "sem isso o zine novo sobrescreve o anterior");
	assert.match(hook, /ultimoSalvo\.current = null/);
});

test("o hook cria uma vez e depois atualiza o mesmo zine", () => {
	assert.match(hook, /criarZineNaConta/, "o primeiro salvamento cria");
	assert.match(hook, /atualizarZineNaConta/, "os seguintes atualizam");
	assert.match(hook, /idRef\.current/, "o id precisa sobreviver entre salvamentos");
});

test("o hook grava ao desmontar em vez de perder o pendente", () => {
	assert.match(hook, /agendado\.current\?\.liberar\(\)/);
	assert.match(hook, /addEventListener\("pagehide"/);
});

test("o botao existe e so aparece habilitado com titulo", () => {
	assert.match(botao, /Salvar na conta/);
	assert.match(botao, /disabled=\{salvando \|\| !conta\.podeSalvar\}/);
});

test("o botao de salvar tem o check circle antes do texto", () => {
	const icone = botao.indexOf("<Icone");
	const texto = botao.indexOf("{rotuloBotao}");

	assert.match(
		botao,
		/import \{ HiArrowPath, HiCheckCircle, HiClock, HiExclamationCircle \} from "react-icons\/hi2"/
	);
	assert.match(botao, /const Icone = ICONE_POR_ESTADO\[conta\.estado\]/);
	assert.ok(icone !== -1, "o botao precisa do icone de check");
	assert.ok(texto !== -1, "o botao precisa do rotulo");
	assert.ok(icone < texto, "o icone fica a esquerda do texto");
	assert.match(botao, /<Icone aria-hidden className=\{ESTILO_ICONE\[conta\.estado\]\} \/>/);
});

test("o check fica verde quando salvo e muda quando ha alteracao pendente", () => {
	assert.match(botao, /salvo: HiCheckCircle/);
	assert.match(botao, /salvo: "h-4 w-4 shrink-0 text-green-400"/);
	assert.match(botao, /pendente: HiClock/);
	assert.match(botao, /pendente: "h-4 w-4 shrink-0 text-amber-300 animate-pulse"/);
	assert.match(botao, /salvando: HiArrowPath/);
	assert.match(botao, /salvando: "h-4 w-4 shrink-0 animate-spin"/);
	assert.match(botao, /erro: HiExclamationCircle/);
});

test("o botao muda para Salvo na conta quando o zine esta salvo", () => {
	assert.match(
		botao,
		/const rotuloBotao = conta\.estado === "salvo" \? "Salvo na conta" : "Salvar na conta"/
	);
	assert.match(botao, /\{rotuloBotao\}/);
});

test("o texto duplicado abaixo do botao some quando salvo", () => {
	assert.match(botao, /conta\.estado === "salvo" && !conta\.erro/);
	assert.match(botao, /\? "sr-only"/);
	assert.match(botao, /: "flex flex-wrap items-center justify-center gap-2"/);
});

test("o estado do salvamento e anunciado para leitores de tela", () => {
	assert.match(botao, /role="status"/);
	assert.match(botao, /aria-live="polite"/);
});

test("quem nao entrou recebe explicacao, nao um botao quebrado", () => {
	assert.match(botao, /if \(!autenticado\)/);
	assert.match(botao, /salvo neste navegador/);
});

test("o assistente mostra a barra da conta", () => {
	assert.match(wizard, /<SalvarNaContaBotao conta=\{editor\.conta\}/);
	assert.match(wizard, /const autenticado = sessao\.status === "autenticado"/);
});

test("o editor divulga e priva pelo interruptor, sem tocar no conteudo", () => {
        assert.match(botao, /data-testid="interruptor-visibilidade"/);
        assert.match(botao, /conta\.definirVisibilidade\(publico \? "private" : "public"\)/);
        assert.match(hook, /definirVisibilidade as alterarVisibilidade/);
});

test("a barra coloca o checkbox a esquerda e o botao a direita", () => {
	const checkbox = botao.indexOf('data-testid="interruptor-visibilidade"');
	const salvar = botao.indexOf("{rotuloBotao}");

	assert.ok(checkbox !== -1, "a barra precisa do interruptor de visibilidade");
	assert.ok(salvar !== -1, "a barra precisa do botao de salvar");
	assert.ok(checkbox < salvar, "o checkbox vem antes do botao no DOM");
	assert.match(botao, /justify-between/, "os dois lados precisam ser separados");
	assert.match(botao, /className="ml-auto /, "sem checkbox, o botao ainda fica a direita");
});

test("divulgar pede confirmacao antes de sair do privado", () => {
        // Publicar tem link publico e nao desfaz o que ja foi visto; privar, sim,
        // e seguro. Por isso so a ida para `public` pergunta.
        assert.match(botao, /if \(!publico\) \{/);
        assert.match(botao, /const confirmado = await confirmar\(\{/);
        assert.match(botao, /biblioteca pública/);
});

test("sem zine na conta o interruptor nao aparece", () => {
        assert.match(botao, /conta\.visibility === null \? null :/);
});

test("divulgar exige que o conteudo ja esteja na conta", () => {
        assert.match(hook, /if \(!id\) \{\s*setErro\("Salve o zine na conta antes de divulgar\."\)/);
});

test("o seletor de categoria aparece no painel da conta", () => {
        assert.match(botao, /data-testid="seletor-categoria"/);
        assert.match(botao, /conta\.definirCategoria/);
        assert.match(hook, /definirCategoria as alterarCategoria/);
        assert.match(hook, /categoriaRef/);
});

test("abrir um zine da conta assume a visibilidade que ele ja tinha", () => {
        assert.match(
                editor,
                /conta\.adotar\(\s*resultado\.zine\.id,\s*aberto,\s*resultado\.zine\.visibility,\s*resultado\.zine\.category\?\.id \?\? null\s*\)/s
        );
});

test("o id do zine criado vai para a URL, para recarregar reabrir em vez de criar outro", () => {
        // Sem o id na URL, um reload voltava a "rascunho local" e o salvamento
        // seguinte criava um zine novo para o mesmo texto — a origem das
        // duplicatas na aba "Meus zines".
        assert.match(editor, /searchParams\.set\("zine", conta\.zineId\)/);
        assert.match(editor, /history\.replaceState/, "trocar a URL nao pode empilhar historico");
});

test("abrir o zine que este editor acabou de criar nao reabre do banco", () => {
        // Refazer o GET sobrescreveria o rascunho em digitacao pela copia salva.
        assert.match(editor, /if \(zineId === conta\.zineId\)/);
        assert.match(
                editor,
                /zineId === conta\.zineId && idCarregado !== zineId/,
                "o ajuste no render evita refazer o GET do zine recem-criado"
        );
});

test("o botao de visibilidade mostra a acao, nao o estado", () => {
        const card = ler("src/components/ZineCard/index.tsx");

        assert.match(card, /onVisibilidade\(zine, publico \? "private" : "public"\)/);
        assert.match(card, /title=\{publico \? "Privatizar" : "Publicar"\}/);
        assert.match(card, /HiOutlineEyeSlash/);
        assert.match(card, /HiOutlineEye/);
        assert.doesNotMatch(card, /<option value="private">/, "o seletor antigo nao pode sobrar");
});
