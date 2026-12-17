import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
    '^/tasks(?:/|$)': process.env.TASK_API_TARGET || 'http://127.0.0.1:3000',
};

export default defineConfig({
    plugins: [react()],
    server: { host: '127.0.0.1', proxy },
    preview: { host: '127.0.0.1', proxy },
});
