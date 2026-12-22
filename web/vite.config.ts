import { defineConfig } from "vite";
export default defineConfig({
  server: {
    watch:
      process.platform === "darwin"
        ? { usePolling: true, interval: 300 }
        : undefined,
    proxy: { "/api": process.env.API_ORIGIN || "http://127.0.0.1:8000" },
  },
});
