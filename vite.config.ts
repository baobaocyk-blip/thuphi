import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Sử dụng './' giúp app tự hiểu đường dẫn tương đối, 
  // không cần quan tâm tên Repository là gì hay đang chạy preview.
  base: './', 
  build: {
    outDir: 'dist',
  },
})