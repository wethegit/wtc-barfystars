import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";

export default defineConfig(({ command, mode }) => {
  const playground = command === "serve" || mode === "playground";
  const umd = mode === "umd";

  return {
    plugins: playground ? [react()] : umd ? [] : [
      dts({
        tsconfigPath: "tsconfig.build.json",
        include: ["src"],
        outDirs: ["dist", { dir: "dist", moduleFormat: "esm" }],
      }),
    ],
    resolve: {
      alias: [
        { find: "wtc-barfystars/react", replacement: resolve("src/react/index.tsx") },
        { find: "wtc-barfystars/style.css", replacement: resolve("src/wtc-barfystars.css") },
        { find: /^wtc-barfystars$/, replacement: resolve("src/wtc-barfystars.ts") },
      ],
    },
    build: playground ? {
      outDir: "playground-dist",
    } : {
      emptyOutDir: !umd,
      sourcemap: true,
      lib: {
        entry: umd ? resolve("src/wtc-barfystars.ts") : {
          "wtc-barfystars": resolve("src/wtc-barfystars.ts"),
          "react/index": resolve("src/react/index.tsx"),
        },
        name: "wtcBarfystars",
        formats: umd ? ["umd"] : ["es", "cjs"],
        fileName: (format, name) => umd ? "wtc-barfystars.umd.js" :
          format === "es" ? `${name === "wtc-barfystars" ? `${name}.modern` : name}.mjs` :
            `${name}.js`,
        cssFileName: "wtc-barfystars",
      },
      rolldownOptions: {
        external: ["react", "react-dom", "react/jsx-runtime"],
        output: {
          exports: "named",
        },
      },
    },
  };
});
