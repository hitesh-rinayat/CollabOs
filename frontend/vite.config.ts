import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    server: {
      port: 5174,
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8000",
          changeOrigin: true,
        },
      },
    },
    define: {
      // Inject API_BASE_URL at build time - fallback to VITE_ for local dev
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(env.API_BASE_URL || env.VITE_API_BASE_URL || '/api'),
    },
    build: {
      outDir: 'dist',
      sourcemap: mode === 'development',
    },
  };
});
