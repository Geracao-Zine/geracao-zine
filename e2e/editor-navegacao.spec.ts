import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { abrirEditor } from "./support/draft";

async function medirNavegacao(page: Page) {
        const navegacao = page.getByTestId("navegacao-editor");
        const voltar = page.getByTestId("botao-voltar-editor");
        const continuar = page.getByTestId("botao-continuar-editor");

        await expect(navegacao).toBeVisible();
        await expect(voltar).toBeVisible();
        await expect(continuar).toBeVisible();

        const [caixaNavegacao, caixaVoltar, caixaContinuar] = await Promise.all([
                navegacao.boundingBox(),
                voltar.boundingBox(),
                continuar.boundingBox(),
        ]);

        expect(caixaNavegacao).not.toBeNull();
        expect(caixaVoltar).not.toBeNull();
        expect(caixaContinuar).not.toBeNull();

        return {
                navegacao: caixaNavegacao!,
                voltar: caixaVoltar!,
                continuar: caixaContinuar!,
        };
}

function expectSeparados(
        caixas: Awaited<ReturnType<typeof medirNavegacao>>,
        distanciaMinima: number
): void {
        const distancia =
                caixas.continuar.x - (caixas.voltar.x + caixas.voltar.width);

        expect(distancia).toBeGreaterThan(distanciaMinima);
        expect(caixas.voltar.x - caixas.navegacao.x).toBeLessThan(2);
        expect(
                caixas.navegacao.x +
                        caixas.navegacao.width -
                        (caixas.continuar.x + caixas.continuar.width)
        ).toBeLessThan(2);
}

test("voltar e continuar ficam em lados opostos do rodapé", async ({ page }) => {
        await abrirEditor(page, { step: "cover" });

        const caixas = await medirNavegacao(page);

        expectSeparados(caixas, 80);

        const novoZine = page.getByRole("button", { name: "Começar um novo zine" });
        const caixaNovoZine = await novoZine.boundingBox();

        expect(caixaNovoZine).not.toBeNull();
        expect(caixaNovoZine!.y).toBeGreaterThan(
                caixas.navegacao.y + caixas.navegacao.height
        );
});

test("no celular voltar e continuar continuam separados", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await abrirEditor(page, { step: "cover" });

        const caixas = await medirNavegacao(page);

        expectSeparados(caixas, 40);
});
