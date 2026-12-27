import { defineConfig, type PreviewServer, type ViteDevServer } from "vite";
import handler from "./api/gradbuddy";
function attach(server: ViteDevServer | PreviewServer) {
  server.middlewares.use("/api/gradbuddy", handler);
}
export default defineConfig({
  plugins: [
    {
      name: "local-api",
      configureServer: attach,
      configurePreviewServer: attach,
    },
  ],
});
