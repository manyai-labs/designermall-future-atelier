import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react(), {
    name: "local-media-route",
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (/^\/api\/media\/(products|campaign|brand)\/[a-zA-Z0-9/_-]+\.webp(?:\?.*)?$/.test(request.url || "")) request.url = request.url.slice("/api/media".length);
        next();
      });
    },
  }],
});
