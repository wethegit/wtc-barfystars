import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";
import ts from "typescript";

const { config, error } = ts.readConfigFile(
  resolve(import.meta.dirname, "tsconfig.json"),
  ts.sys.readFile,
);
if (error) {
  throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
}

const paths: Record<string, string[]> = config.compilerOptions.paths;
const coreEntry = resolve(import.meta.dirname, paths["wtc-barfystars"][0]);
const reactEntry = resolve(
  import.meta.dirname,
  paths["wtc-barfystars/react"][0],
);

export default defineConfig(({ command, mode }) => {
  const playground = command === "serve" || mode === "playground";
  const browser = mode === "browser";

  return {
    plugins: playground
      ? [react()]
      : browser
        ? []
        : [
            dts({
              tsconfigPath: "tsconfig.build.json",
              include: ["src"],
              outDirs: ["dist"],
            }),
          ],
    resolve: {
      tsconfigPaths: playground,
    },
    build: playground
      ? {
          outDir: "playground-dist",
        }
      : {
          emptyOutDir: !browser,
          sourcemap: true,
          lib: {
            entry: browser
              ? coreEntry
              : {
                  "wtc-barfystars": coreEntry,
                  "react/index": reactEntry,
                },
            name: "wtcBarfystars",
            formats: browser ? ["iife"] : ["es"],
            fileName: (_format, name) =>
              browser ? "wtc-barfystars.iife.js" : `${name}.js`,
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
