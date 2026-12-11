import { expect, test } from "@playwright/test";

test("a categoria da URL abre o filtro e pode voltar para todas", async ({ page }) => {
await page.goto("/?categoria=poesia#biblioteca");

const filtro = page.getByTestId("filtro-categoria");
const poesia = page.getByRole("button", { name: "Poesia", exact: true });
const todas = page.getByRole("button", { name: "Todas", exact: true });

await expect(filtro).toBeVisible();
await expect(poesia).toHaveAttribute("aria-pressed", "true");

await todas.click();

await expect(page).toHaveURL(/\/#biblioteca$/);
await expect(todas).toHaveAttribute("aria-pressed", "true");
});
