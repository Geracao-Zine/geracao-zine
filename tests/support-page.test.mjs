import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { APOIO } from "../src/lib/apoio.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

test("a configuracao do Pix aponta para o CPF, o titular e o banco combinados", () => {
	assert.equal(APOIO.pix.chave, "42411273800");
	assert.equal(APOIO.pix.chaveFormatada, "424.112.738-00");
	assert.equal(APOIO.pix.titular, "Steve Ferreira da Silva");
	assert.equal(APOIO.pix.banco, "Banco do Brasil");
});

test("o Apoia.se usa a URL combinada enquanto o perfil real nao existe", () => {
	assert.equal(APOIO.apoiaSe.url, "https://apoia.se/geracaozine");
	assert.equal(APOIO.apoiaSe.emCriacao, true);
});

test("a pagina mostra Pix, Apoia.se e transparencia de custos", () => {
	const pagina = ler("src/app/Support/page.tsx");

	assert.match(pagina, /APOIO\.pix\.chaveFormatada/);
	assert.match(pagina, /APOIO\.pix\.titular/);
	assert.match(pagina, /APOIO\.pix\.banco/);
	assert.match(pagina, /APOIO\.apoiaSe\.url/);
	assert.match(pagina, /APOIO\.apoiaSe\.emCriacao/);
	assert.match(pagina, /Transparência de custos/);
	assert.match(pagina, /Hospedagem da aplicação e banco de dados/);
	assert.match(pagina, /O Banco do Brasil pode cobrar/);
	assert.match(pagina, /desconta 13% do valor/);
	assert.match(pagina, /Apoiar no Apoia\.se/);
	assert.ok(!pagina.includes("Quero apoiar"), "o botao morto do placeholder nao pode voltar");
});

test("o botao de copiar usa a area de transferencia e anuncia o resultado", () => {
	const botao = ler("src/components/BotaoCopiarPix/index.tsx");

	assert.match(botao, /navigator\.clipboard\.writeText\(chave\)/);
	assert.match(botao, /document\.execCommand\("copy"\)/);
	assert.match(botao, /role="status"/);
	assert.match(botao, /aria-live="polite"/);
	assert.match(botao, /Chave Pix copiada/);
});

test("o link do Apoia.se abre fora do site com rel seguro", () => {
	const pagina = ler("src/app/Support/page.tsx");

	assert.match(pagina, /target="_blank"/);
	assert.match(pagina, /rel="noreferrer"/);
});
