import { defineConfig, devices } from "@playwright/test";

const PUERTO = 3100;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${PUERTO}` },
  projects: [{ name: "movil", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `pnpm exec next build && pnpm exec next start -p ${PUERTO}`,
    env: { NEXT_PUBLIC_VISTA_PREVIA: "1" },
    port: PUERTO,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
