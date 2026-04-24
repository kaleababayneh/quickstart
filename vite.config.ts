import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
  plugins: [
    nodePolyfills({
      include: ["buffer", "process"],
      globals: {
        Buffer: true,
        process: true,
        global: true,
      },
    }),
  ],
  assetsInclude: ["**/*.wasm"],
  optimizeDeps: {
    exclude: [
      "rq-library-wasm",
      "blake3",
      "@bokuweb/zstd-wasm",
    ],
    esbuildOptions: {
      define: {
        global: "globalThis",
      },
    },
  },
});
