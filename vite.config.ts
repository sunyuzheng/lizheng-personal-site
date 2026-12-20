/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import type { Plugin as PostcssPlugin } from "postcss";
import { defineConfig } from "vite";
import { guestInsightsReviewPlugin } from "./scripts/guest-insights-review-plugin";

// @fontsource lists a .woff fallback after every .woff2 source. Every browser
// the site supports reads woff2, so dropping the fallback keeps the Noto Serif
// SC stylesheet (hundreds of unicode-range slices) smaller and stops the
// unused .woff files from being emitted.
const dropWoffFallbacks: PostcssPlugin = {
  postcssPlugin: "drop-woff-fallbacks",
  // `Once` runs before Vite rewrites url() references, so the dropped files
  // are never emitted.
  Once(root) {
    root.walkAtRules("font-face", rule => {
      rule.walkDecls("src", decl => {
        decl.value = decl.value.replace(
          /,\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/g,
          ""
        );
      });
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), guestInsightsReviewPlugin()],
  css: {
    postcss: {
      plugins: [dropWoffFallbacks],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(import.meta.dirname, "client", "index.html"),
        guestIntake: path.resolve(import.meta.dirname, "client", "guest-intake", "index.html"),
        // community.lizheng.ai (vercel.json serves it on that host).
        community: path.resolve(import.meta.dirname, "client", "community-app", "index.html"),
        // city.lizheng.ai/window: the homepage's window alone, for other pages to embed.
        communityWindow: path.resolve(import.meta.dirname, "client", "community-app", "window", "index.html"),
        // www.lizheng.ai/wall: the project wall (vercel.json serves it at that address).
        wall: path.resolve(import.meta.dirname, "client", "wall-app", "index.html"),
      },
    },
  },
  server: {
    port: 3000,
    strictPort: false,
    host: true,
    allowedHosts: ["localhost", "127.0.0.1"],
    proxy: {
      "/api/ask-lizheng": {
        target: process.env.ASK_LIZHENG_DEV_TARGET || "http://127.0.0.1:8000",
        changeOrigin: true,
        rewrite: value => value.replace(/^\/api\/ask-lizheng/, "/api"),
      },
    },
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
  test: {
    // Two files are written for Node's own runner (`pnpm test:node`); Vitest finds no suite
    // in them and would report each as failed.
    exclude: [
      "**/node_modules/**",
      "**/.git/**",
      "tests/protected-deck.test.mjs",
      "scripts/stage-ask-course.test.mjs",
    ],
  },
});
