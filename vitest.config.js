import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@/': fileURLToPath(new URL('./resources/js/', import.meta.url)),
            'ziggy-js': fileURLToPath(
                new URL('./vendor/tightenco/ziggy', import.meta.url)
            ),
        },
    },
    test: {
        environment: 'node',
        include: ['resources/js/**/*.test.{ts,tsx}'],
        environmentMatchGlobs: [
            ['resources/js/Components/UI/**/*.test.tsx', 'jsdom'],
            ['resources/js/Components/POS/**/*.test.tsx', 'jsdom'],
        ],
        setupFiles: ['resources/js/test/setup.ts'],
    },
});