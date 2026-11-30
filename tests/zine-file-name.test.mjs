import assert from "node:assert/strict";
import { test } from "node:test";

const { zineFileName } = await import("../src/lib/zine-file-name.ts");
const { SLUG_MAX_LENGTH } = await import("../src/lib/zines/slug.ts");

test("usa o titulo e a data em ISO", () => {
        assert.equal(zineFileName("Meu Zine", "2026-03-15"), "meu-zine-2026-03-15.pdf");
});

test("tira acento do titulo", () => {
        assert.equal(zineFileName("Poesias Incríveis", "2026-01-02"), "poesias-incriveis-2026-01-02.pdf");
});

test("sem data, o nome fica so com o titulo", () => {
        assert.equal(zineFileName("Meu Zine", ""), "meu-zine.pdf");
});

test("data invalida nao entra no nome", () => {
        assert.equal(zineFileName("Meu Zine", "2026-02-31"), "meu-zine.pdf");
        assert.equal(zineFileName("Meu Zine", "15/03/2026"), "meu-zine.pdf");
});

test("titulo vazio ou sem letra cai no nome generico", () => {
        assert.equal(zineFileName("", "2026-03-15"), "zine-2026-03-15.pdf");
        assert.equal(zineFileName("   ", ""), "zine.pdf");
        assert.equal(zineFileName("!!!", ""), "zine.pdf");
});

test("barra e dois-pontos nao viram caminho de arquivo", () => {
        const nome = zineFileName("../../etc/passwd", "2026-03-15");

        assert.equal(nome, "etc-passwd-2026-03-15.pdf");
        assert.ok(!nome.includes("/"), "o nome nao pode conter barra");
});

test("titulo longo respeita o limite e nao termina com hifen", () => {
        const nome = zineFileName("a".repeat(SLUG_MAX_LENGTH + 40), "2026-03-15");
        const base = nome.replace("-2026-03-15.pdf", "");

        assert.equal(base.length, SLUG_MAX_LENGTH);
        assert.ok(!base.endsWith("-"), "o titulo nao pode terminar com hifen");
});

test("sempre termina em .pdf", () => {
        for (const [titulo, data] of [
                ["Meu Zine", "2026-03-15"],
                ["", ""],
                ["A/B", "2026-12-31"],
        ]) {
                assert.ok(zineFileName(titulo, data).endsWith(".pdf"));
        }
});
