import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const navbarPath = fileURLToPath(
	new URL("../src/components/Navbar/index.tsx", import.meta.url),
);
const source = readFileSync(navbarPath, "utf8");

const classes = [...source.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)]
	.flatMap((match) => (match[1] ?? match[2] ?? "").split(/\s+/))
	.filter(Boolean);

const invalidClasses = [
	"bg-neutro-50",
	"dark:bg-neutro-950",
	"border-neutro-100",
	"dark:border-neutro-800",
	"text-escuro",
	"dark:text-neutro-100",
	"bg-zinc",
	"hover:text-laranja",
];

test("navbar does not use Tailwind classes that do not exist", () => {
	for (const invalid of invalidClasses) {
		assert.ok(
			!classes.includes(invalid),
			`classe invalida encontrada: ${invalid}`,
		);
	}
});

test("navbar header has background, border and foreground colors", () => {
	assert.ok(classes.includes("bg-[var(--background)]"));
	assert.ok(classes.includes("text-[var(--foreground)]"));
	assert.ok(classes.includes("border-b"));
	assert.ok(classes.includes("border-zinc-400"));
	assert.ok(classes.includes("dark:border-zinc-600"));
});

test("a navbar e so do desktop", () => {
	// No celular quem navega e a BarraInferior. Duas barras ao mesmo tempo
	// roubariam altura da tela e dariam dois menus.
	assert.ok(classes.includes("hidden"), "a navbar precisa sumir no celular");
	assert.ok(classes.includes("md:block"), "a navbar precisa voltar a partir de md");
	assert.ok(
		!source.includes("md:hidden"),
		"o menu de hamburguer do celular saiu da navbar",
	);
	assert.ok(!/<GrMenu/.test(source), "o hamburguer do celular mora na BarraInferior");
});
