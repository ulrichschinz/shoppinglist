import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Alle Tests sind reine Funktionen / Fastify .inject() — kein DOM nötig.
    environment: 'node',
    include: ['packages/**/src/**/*.test.ts'],
  },
});
