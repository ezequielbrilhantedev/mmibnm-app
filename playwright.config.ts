import { defineConfig } from '@playwright/test';

const PORTA = 4173;

/** Ponta a ponta sobre o app compilado, em modo demonstração. Usa o Chrome já instalado (o CI do GitHub também traz um). */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORTA}`,
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    hasTouch: true,
    isMobile: true,
    // Cada teste começa do zero, sem o cache do app instalado.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'celular', use: { viewport: { width: 390, height: 844 } } },
    { name: 'celular-pequeno-escuro', use: { viewport: { width: 360, height: 740 }, colorScheme: 'dark' } },
  ],
  webServer: {
    command: `npx vite build --logLevel warn && npx vite preview --port ${PORTA} --strictPort`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { VITE_FONTE_DADOS: 'demo' },
  },
});
