import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(fileURLToPath(new URL(name, root)), "utf8");

const pkg = JSON.parse(read("package.json"));
const lock = JSON.parse(read("package-lock.json"));

function versaoNoLock(nome) {
	const entrada = lock.packages?.[`node_modules/${nome}`];
	assert.ok(entrada, `${nome} nao esta no lockfile`);
	return entrada.version;
}

function major(versao) {
	return Number(versao.split(".")[0]);
}

function minor(versao) {
	return Number(versao.split(".")[1]);
}

test("o override de effect fica no lockfile como versao resolvida", () => {
	// GHSA-7589-6fvf-x4pw (ReDoS em Schema.TemplateLiteral) atinge effect
	// <=3.22.0 e chega aqui por prisma > @prisma/config. O Prisma fixa
	// effect 3.20.0, entao sem override a arvore continua vulneravel.
	assert.ok(pkg.overrides?.effect, "sem override o effect vulneravel volta no npm ci");
	const resolvida = versaoNoLock("effect");
	assert.ok(
		major(resolvida) > 3 || (major(resolvida) === 3 && minor(resolvida) >= 22),
		`effect ${resolvida} ainda esta na faixa vulneravel (<=3.22.0)`,
	);
});

test("a correcao nao rebaixa o Prisma", () => {
	// O `npm audit fix` sugere prisma 6.12.0, que e downgrade de major e
	// quebraria o schema 7. A correcao tem que ser o override, nunca o downgrade.
	const prisma = pkg.devDependencies?.prisma ?? pkg.dependencies?.prisma;
	assert.ok(prisma, "prisma saiu do package.json");
	assert.equal(major(versaoNoLock("prisma")), 7);
	assert.equal(major(versaoNoLock("@prisma/client")), 7);
});

test("o override nao alcanca o Next nem o React", () => {
	// Override amplo demais silenciaria atualizacoes futuras dos pacotes que
	// mais importam para a seguranca do runtime.
	assert.deepEqual(Object.keys(pkg.overrides), ["effect"]);
});

test("o Next fica acima da faixa das RCE sem autenticacao", () => {
	// GHSA-2464-fhr4-w9xw, GHSA-2xp9-vwfh-vxw4, GHSA-673q-mjm6-r5xr e
	// GHSA-p293-qw3h-jr36 sao RCE sem autenticacao. A mais exigente so corrige
	// em 16.4.1, e o historico chegou a ter 16.1.6, que casa com as quatro.
	const versao = versaoNoLock("next");
	assert.equal(major(versao), 16);
	const [menor, correcao] = versao.split(".").slice(1).map(Number);
	assert.ok(
		menor > 4 || (menor === 4 && correcao >= 1),
		`next ${versao} esta abaixo de 16.4.1 e volta a ter RCE sem autenticacao`,
	);
});

test("o jspdf nao volta para as dependencias", () => {
	// GHSA-wfv2-pwc8-crg5 (HTML Injection) so corrige em 4.2.1, e o pacote
	// nunca era importado. Reintroduzir traria a vuln de volta sem uso real.
	assert.ok(!pkg.dependencies?.jspdf, "jspdf voltou para dependencies");
	assert.ok(!lock.packages?.["node_modules/jspdf"], "jspdf voltou para o lockfile");
});
