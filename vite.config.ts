/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Медленные тесты подсвечиваются в отчёте (review #2).
    slowTestThreshold: 3000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/domain/**', 'src/workspace/**', 'src/graph/**', 'src/inspector3d/**'],
      exclude: ['**/*.test.*', '**/*.generated.*', 'src/domain/data/**'],
      // Пороги — по замеренному состоянию (review P2); поднимать по мере роста.
      thresholds: { lines: 70, functions: 70, branches: 65, statements: 70 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'domain',
          include: ['src/domain/**/*.test.ts', 'src/inspector3d/**/*.test.ts', 'src/test/**/*.test.ts', 'tools/**/*.test.ts'],
          environment: 'node',
          testTimeout: 5000,
        },
      },
      {
        extends: true,
        test: {
          name: 'ui',
          include: ['src/App.*.test.tsx', 'src/workspace/**/*.test.tsx'],
          environment: 'jsdom',
          // Тяжёлые UI-тесты (userEvent + drag) на нагруженных машинах выходят
          // за 5 с; под инструментацией coverage — до ~2× дольше.
          testTimeout: 40000,
        },
      },
    ],
  },
});
