import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Nitro's `vercel` preset writes `.vercel/output` (Build Output API). Locally and on any
// other host the default preset is used.
const isVercelBuild = Boolean(process.env["VERCEL"]);

export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 8080,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    // `server.entry` points TanStack Start at src/server.ts, our SSR error wrapper.
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
    nitro(isVercelBuild ? { preset: "vercel" } : {}),
  ],
});
