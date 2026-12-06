import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": path.resolve(process.cwd(), "src") },
    },
    define: {
      "process.env.REACT_APP_BACKEND_URL": JSON.stringify(env.REACT_APP_BACKEND_URL),
    },
    build: { chunkSizeWarningLimit: 1000 },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: [".preview.emergentagent.com", ".preview.emergentcf.cloud"],
    },
    preview: { host: "0.0.0.0", port: 3000 },
  };
});