import { defineConfig, devices } from "@playwright/test";

const PORTA = 3100;
const BASE_URL = `http://127.0.0.1:${PORTA}`;

export default defineConfig({
        testDir: "./e2e",
        fullyParallel: true,
        forbidOnly: Boolean(process.env.CI),
        retries: process.env.CI ? 2 : 0,
        workers: 1,
        timeout: 60_000,
        expect: { timeout: 8_000 },
        reporter: [["list"], ["html", { open: "never" }]],
        use: {
                baseURL: BASE_URL,
                trace: "retain-on-failure",
                screenshot: "only-on-failure",
        },
        projects: [
                {
                        name: "chromium",
                        use: { ...devices["Desktop Chrome"] },
                },
        ],
        webServer: {
                command: [
                        "npm run build",
                        "rm -rf .next/standalone/public .next/standalone/.next/static",
                        "mkdir -p .next/standalone/.next",
                        "cp -R public .next/standalone/public",
                        "cp -R .next/static .next/standalone/.next/static",
                        `PORT=${PORTA} HOSTNAME=127.0.0.1 node .next/standalone/server.js`,
                ].join(" && "),
                url: BASE_URL,
                reuseExistingServer: !process.env.CI,
                timeout: 240_000,
                env: { NEXT_TELEMETRY_DISABLED: "1" },
        },
});
