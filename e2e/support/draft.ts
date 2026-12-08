import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const DRAFT_KEY = "geracao-zine:draft";

export type RascunhoOverrides = Record<string, unknown>;

export function rascunho(overrides: RascunhoOverrides = {}): string {
        return JSON.stringify({
                version: 3,
                layoutVersion: 1,
                step: "print",
                cover: {
                        title: "Zine de dobra",
                        author: "Steve",
                        titleFont: "geistSans",
                        authorFont: "geistMono",
                        date: "",
                },
                doc: {
                        pages: [
                                { id: "cover", kind: "cover" },
                                {
                                        id: "page-1",
                                        kind: "poem",
                                        title: "",
                                        subtitle: "",
                                        date: "",
                                        body: "Um verso curto para conferir a dobra.",
                                },
                        ],
                        sequence: 1,
                },
                format: "banner-a4",
                printMode: "simplex",
                marks: true,
                safetyMargin: 5,
                foldGuide: true,
                pageNumbers: false,
                background: "#ffffff",
                imageDescriptions: {},
                images: {},
                ...overrides,
        });
}

export async function abrirEditor(
        page: Page,
        options: { step?: string; overrides?: RascunhoOverrides } = {}
): Promise<void> {
        const { step = "print", overrides = {} } = options;

        await page.addInitScript(
                ([chave, valor]) => {
                        if (!sessionStorage.getItem("__dobras_seed")) {
                                localStorage.setItem(chave, valor);
                                sessionStorage.setItem("__dobras_seed", "1");
                        }
                },
                [DRAFT_KEY, rascunho(overrides)]
        );
        await page.goto(`/Editor?etapa=${step}`);
        await expect(page.getByTestId("navegacao-editor")).toBeVisible();
}
