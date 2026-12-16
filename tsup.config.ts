import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  dts: true,
  clean: true,
  target: "esnext",
  format: ["esm", "cjs"],
  minify: true,
  sourcemap: true,
});
