import { defineConfig } from "tsdown";

// The package has no dependencies. The build fails if a package gets bundled,
// or if the output imports anything.
export default defineConfig({
  entry: { index: "src/mod.ts" },
  format: "esm",
  platform: "neutral",
  target: "es2022",
  dts: true,
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  deps: {
    onlyBundle: [],
    onlyImport: [],
  },
});
