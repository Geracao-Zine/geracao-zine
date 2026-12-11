import { expect, test } from "@playwright/test";

test("a categoria da URL abre o filtro e pode voltar para todas", async ({ page }) => {
await page.goto("/?categoria=poesia#biblioteca");

const filtro = page.getByTestId("filtro-categoria");

await expect(filtro).toBeVisible();
await expect(filtro).toHaveValue("poesia");
await expect(filtro.locator('option[value="poesia"]')).toHaveText("Poesia");

await filtro.selectOption("todas");

await expect(page).toHaveURL(/\/#biblioteca$/);
await expect(filtro).toHaveValue("todas");
});
