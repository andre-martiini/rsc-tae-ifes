import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    include: ['api/**/*.test.ts', 'src/**/*.test.ts', 'shared/**/*.test.ts', 'functions/**/*.test.ts'],
  },
});
