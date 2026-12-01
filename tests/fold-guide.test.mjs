import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import zlib from "node:zlib";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";

const raiz = fileURLToPath(new URL("..", import.meta.url));

// O modulo de PDF le os TTFs de public/ por `fetch`; aqui o disco faz esse
// papel, como o navegador faria.
globalThis.fetch = async (url) => {
        const bytes = readFileSync(join(raiz, "public", url));
        return {
                ok: true,
                arrayBuffer: async () =>
                        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        };
};

const { generateZinePdf } = await import("../src/lib/pdf/zine.ts");
const { foldGuideFor } = await import("../src/lib/pdf/fold-guide.ts");
const { FORMAT_OPTIONS } = await import("../src/domain/format.ts");
const { parseDraft, createDraft, serializeDraft } = await import("../src/domain/draft.ts");
const { DEFAULT_FOLD_GUIDE, foldGuideFrom } = await import("../src/domain/print.ts");

const poema = {
        title: "Poema",
        subtitle: "",
        date: "",
        body: "Um verso qualquer",
};

function cenario(extra = {}) {
        return {
                coverTitle: "Meu Zine",
                authorName: "Steve",
                titleFont: "geistMono",
                authorFont: "geistSans",
                date: "19/11/2026",
                format: "banner-a4",
                printMode: "simplex",
                poems: [poema],
                ...extra,
        };
}

async function gerar(extra) {
        const bytes = await generateZinePdf(cenario(extra));
        return PDFDocument.load(bytes);
}

/** Texto do fluxo de conteudo da ultima pagina, ja descomprimido. */
function conteudoDaUltimaPagina(doc) {
        const pagina = doc.getPages()[doc.getPageCount() - 1];
        const referencia = pagina.node.Contents().asArray()[0];
        const fluxo = doc.context.lookup(referencia);

        return zlib.inflateSync(Buffer.from(fluxo.getContents())).toString("latin1");
}

// --- conteudo das instrucoes ------------------------------------------------

test("todo formato do catalogo tem instrucoes", () => {
        for (const option of FORMAT_OPTIONS) {
                const guide = foldGuideFor(option.id);

                assert.ok(guide, `${option.id}: sem guia`);
                assert.ok(guide.sheet.length > 0, `${option.id}: sem descricao da folha`);
                assert.ok(guide.steps.length > 0, `${option.id}: sem passos`);
                assert.ok(guide.reading.length > 0, `${option.id}: sem explicacao de leitura`);
        }
});

test("os passos nao sao vazios nem repetidos", () => {
        for (const option of FORMAT_OPTIONS) {
                const { steps } = foldGuideFor(option.id);

                for (const passo of steps) {
                        assert.equal(passo, passo.trim(), `${option.id}: passo com espaco sobrando`);
                        assert.ok(passo.length > 10, `${option.id}: passo curto demais`);
                }

                assert.equal(
                        new Set(steps).size,
                        steps.length,
                        `${option.id}: passo repetido`
                );
        }
});

test("o primeiro passo sempre manda imprimir", () => {
        for (const option of FORMAT_OPTIONS) {
                const [primeiro] = foldGuideFor(option.id).steps;

                assert.match(primeiro, /^Imprima/, `${option.id}: primeiro passo nao e a impressao`);
        }
});

test("dobra sem corte nao manda cortar, e dobra com corte manda", () => {
        const semCorte = ["banner-a4", "duas-colunas-vertical", "trifold", "z-fold", "gatefold"];
        const comCorte = ["mini-zine", "mini-zine-16"];

        for (const id of semCorte) {
                const texto = foldGuideFor(id).steps.join(" ");

                assert.doesNotMatch(texto, /[Cc]orte|Corte/, `${id}: manda cortar sem precisar`);
        }

        for (const id of comCorte) {
                const texto = foldGuideFor(id).steps.join(" ");

                assert.match(texto, /Corte/, `${id}: deveria mandar cortar`);
        }
});

// --- pagina no PDF ----------------------------------------------------------

test("a pagina de instrucoes e opcional e entra no fim", async () => {
        const sem = await gerar({ foldGuide: false });
        const com = await gerar({ foldGuide: true });

        assert.equal(com.getPageCount(), sem.getPageCount() + 1, "uma pagina a mais, so isso");
});

test("sem o campo, o PDF sai sem a pagina extra", async () => {
        const sem = await gerar({ foldGuide: false });
        const ausente = await gerar({});

        assert.equal(ausente.getPageCount(), sem.getPageCount(), "ausente nao liga a pagina");
});

test("a folha de instrucoes e A4 retrato mesmo numa dobra paisagem", async () => {
        const doc = await gerar({ format: "trifold", printMode: "simplex", foldGuide: true });
        const paginas = doc.getPages();
        const ultima = paginas[paginas.length - 1];

        assert.equal(Math.round(ultima.getWidth()), 595);
        assert.equal(Math.round(ultima.getHeight()), 842);
        assert.notEqual(Math.round(ultima.getWidth()), Math.round(ultima.getHeight()));
});

test("a folha de instrucoes tem texto desenhado", async () => {
        const doc = await gerar({ foldGuide: true });
        const conteudo = conteudoDaUltimaPagina(doc);

        assert.ok(conteudo.length > 0, "a pagina ficou em branco");
        assert.match(conteudo, /Tj/, "nenhum texto foi escrito");
        // O titulo usa o tamanho maior; e o que separa a folha de uma pagina de poema.
        assert.match(conteudo, /22 Tf/, "sem titulo no tamanho esperado");
});

test("no duplex a folha de instrucoes nao desfaz o par da impressao", async () => {
        const semGuia = await gerar({ printMode: "duplex" });
        const comGuia = await gerar({ printMode: "duplex", foldGuide: true });

        // O zine precisa continuar com numero par de paginas; a folha extra vem
        // depois do pareamento, entao nao conta para ele.
        assert.equal(semGuia.getPageCount() % 2, 0, "o zine duplex ja deveria estar pareado");
        assert.equal(comGuia.getPageCount(), semGuia.getPageCount() + 1);
});

test("a folha de instrucoes fica depois de todas as paginas do zine", async () => {
        const doc = await gerar({ format: "trifold", printMode: "duplex", foldGuide: true });
        const ultima = doc.getPages()[doc.getPageCount() - 1];

        assert.equal(Math.round(ultima.getWidth()), 595, "a ultima pagina e a folha A4 de instrucoes");
        assert.equal(Math.round(ultima.getHeight()), 842);
});

// --- diagrama da folha ------------------------------------------------------

test("o diagrama desenha a folha e as dobras", async () => {
        const doc = await gerar({ format: "mini-zine", foldGuide: true });
        const conteudo = conteudoDaUltimaPagina(doc);

        // pdf-lib fecha o retangulo da folha como caminho (`h`) antes de pintar.
        assert.match(conteudo, /^h$/m, "a folha nao foi desenhada");
        assert.match(conteudo, /\[4 3\] 0 d/, "nenhuma dobra tracejada");
        // O minizine corta no meio e dobra nas laterais: as duas linhas
        // existem, e a continuidade e o que separa o corte da dobra.
        const linhas = (conteudo.match(/ l$/gm) ?? []).length;
        assert.ok(linhas >= 4, `so ${linhas} linhas no diagrama`);
});

test("o diagrama numera as paginas de cada painel", async () => {
        const doc = await gerar({ format: "mini-zine-16", foldGuide: true });
        const conteudo = conteudoDaUltimaPagina(doc);
        const textos = (conteudo.match(/ Tj$/gm) ?? []).length;

        // Dezesseis paineis numerados, mais o titulo, os passos e a legenda.
        assert.ok(textos >= 16, `so ${textos} trechos de texto na folha`);
});

test("a legenda usa o tamanho miudo, separado do corpo", async () => {
        const doc = await gerar({ foldGuide: true });
        const conteudo = conteudoDaUltimaPagina(doc);

        // O unico texto em 7.5pt da folha e a legenda do diagrama.
        assert.match(conteudo, /7\.5 Tf/, "a legenda nao foi escrita");
});

// --- rascunho ---------------------------------------------------------------

test("rascunho novo ja vem com a folha de instrucoes ligada", () => {
        assert.equal(createDraft().foldGuide, true);
        assert.equal(DEFAULT_FOLD_GUIDE, true);
});

test("rascunho antigo, sem o campo, ganha a folha de instrucoes", () => {
        const antigo = createDraft();
        delete antigo.foldGuide;

        const lido = parseDraft(JSON.stringify(antigo));

        assert.equal(lido.foldGuide, true);
});

test("o campo desligado sobrevive ao salvar e ler", () => {
        const rascunho = { ...createDraft(), foldGuide: false };

        assert.equal(parseDraft(serializeDraft(rascunho)).foldGuide, false);
});

test("valor invalido no rascunho cai no padrao", () => {
        for (const valor of ["sim", 1, null, {}, []]) {
                assert.equal(foldGuideFrom(valor), true, `aceitou ${JSON.stringify(valor)}`);
        }
});
