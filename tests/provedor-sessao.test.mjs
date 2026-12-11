import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const provedor = ler("src/components/ProvedorDeSessao/index.tsx");
const layout = ler("src/app/layout.tsx");
const hook = ler("src/hooks/useSession.ts");
const modalLegal = ler("src/components/ModalAceiteLegal/index.tsx");

test("a sessao tem um dono unico no layout", () => {
        // Sem provedor, cada `useSession` fazia sua propria requisicao e guardava
        // seu proprio estado: navbar e menu podiam discordar sobre quem entrou.
        assert.match(layout, /import \{ ProvedorDeSessao \} from "@\/components\/ProvedorDeSessao"/);
        assert.match(layout, /<ProvedorDeSessao>/);
        assert.match(layout, /<\/ProvedorDeSessao>/);
        // O provedor precisa envolver a navbar: ela mostra "Sair" e o menu mostra
        // as abas da conta. Um fora do outro voltaria a divergir.
        const abre = layout.indexOf("<ProvedorDeSessao>");
        const navbar = layout.indexOf("<Navbar />");
        const fecha = layout.indexOf("</ProvedorDeSessao>");
        assert.ok(abre < navbar && navbar < fecha, "a navbar precisa ficar dentro do provedor");
});

test("o hook de sessao le do provedor, nao busca sozinho", () => {
        // Um hook que voltasse a chamar `buscarSessao` criaria um segundo estado.
        assert.ok(!hook.includes("buscarSessao"), "o hook nao pode ter fetch proprio");
        assert.ok(!hook.includes("useState"), "o estado mora no provedor");
        assert.match(hook, /export \{ useSessao as useSession/);
});

test("usar o hook fora do provedor falha alto, em vez de fingir visitante", () => {
        assert.match(provedor, /const valor = useContext\(Contexto\)/);
        assert.match(provedor, /throw new Error\("useSessao exige o ProvedorDeSessao no layout"\)/);
});

test("um 500 passageiro nao rebaixa a interface para visitante", () => {
        // Sem retentativa, uma oscilacao de banco escondia o menu de quem estava
        // logado e so voltava com recarregamento manual.
        assert.match(provedor, /const TENTATIVAS = [2-9]/);
        assert.match(provedor, /estado\.status === "indisponivel" && restantes > 1/);
        assert.match(provedor, /setTimeout\(\(\) => \{/);
        assert.match(provedor, /clearTimeout\(espera\)/);
});

test("a consulta em voo nao escreve estado depois de desmontar", () => {
        assert.match(provedor, /let vivo = true;/);
        assert.match(provedor, /if \(!vivo\) \{\s*return;\s*\}/);
});

test("entrar e sair atualizam o mesmo estado que o resto da tela le", () => {
        assert.match(provedor, /\{ status: "autenticado", user: resultado\.user \}/);
        assert.match(provedor, /setSessao\(\{ status: "anonimo" \}\)/);
        assert.match(provedor, /const valor = useMemo\(/);
        assert.match(provedor, /<Contexto\.Provider value=\{valor\}>/);
});

test("o login confirma que o navegador guardou a sessao", () => {
        // Um 200 no POST nao garante cookie aceito. Sem a confirmacao, a tela
        // entrava e voltava para visitante no primeiro clique que recarregasse.
        assert.match(provedor, /const confirmada = await confirmarSessao\(\)/);
        assert.match(provedor, /confirmada\.status === "anonimo"/);
        assert.match(provedor, /mensagemDeErro\("sessao_nao_guardada"\)/);
        assert.match(provedor, /confirmada\.status === "autenticado"\s*\? confirmada/);
});

test("o login tenta de novo antes de acusar cookie ausente", () => {
	// No Safari do celular o cookie pode ficar disponivel um instante depois do
	// 200. Uma unica consulta transformava essa corrida em erro de login.
	assert.match(provedor, /const TENTATIVAS_LOGIN = [2-9]/);
	assert.match(provedor, /estado\.status === "anonimo"/);
	assert.match(provedor, /await new Promise\(\(resolver\) => setTimeout\(resolver, ESPERA_LOGIN_MS\)\)/);
});

test("a sessao e revalidada quando a pessoa volta para a pagina", () => {
	// O popup pode devolver o foco antes do callback do GIS, ou o Safari pode
	// restaurar a aba com o estado antigo. O cookie ja gravado resolve os dois.
	assert.match(provedor, /document\.addEventListener\("visibilitychange", aoVoltar\)/);
	assert.match(provedor, /window\.addEventListener\("focus", aoVoltar\)/);
	assert.match(provedor, /const revalidar = useCallback/);
});

test("o valor do contexto nao e recriado a cada render", () => {
        // Identidade nova a cada render faria todo consumidor re-renderizar junto,
        // e o efeito do login recriaria o cliente do Google sem necessidade.
        assert.match(provedor, /\[sessao, config, entrar, desconectar, aceitarLegal, recarregar, revalidar\]/);
});

test("o aceite legal bloqueia a interface e a recusa encerra a sessao", () => {
        assert.match(provedor, /sessao\.status === "autenticado" && !sessao\.user\.legalAccepted/);
        assert.match(provedor, /<ModalAceiteLegal onAceitar=\{aceitarLegal\} onRecusar=\{desconectar\} \/>/);
        assert.match(modalLegal, /onCancel=\{\(event\) => \{\s*event\.preventDefault\(\);/);
        assert.match(modalLegal, /await onRecusar\(\);/);
        assert.match(modalLegal, /router\.replace\("\/"\)/);
});
