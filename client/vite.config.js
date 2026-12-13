// Người phụ trách: Nguyễn Đức Trọng
// Cấu hình Vite: chạy giao diện ở http://localhost:5173 (backend chạy riêng ở cổng 5000).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: false },
  preview: { port: 4173 },
});
