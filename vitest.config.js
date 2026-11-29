import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    test: {
        environment: 'node',
        include: ['resources/js/**/*.test.{js,jsx}'],
        environmentMatchGlobs: [['resources/js/Components/UI/**/*.test.jsx', 'jsdom']],
        setupFiles: ['resources/js/test/setup.js'],
    },
});