import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored agent/skill tooling — not project source. `next lint` scoped
    // itself to the app directories; plain eslint walks everything, so these
    // have to be excluded explicitly.
    ".claude/**",
    ".agents/**",
    ".docs/**",
    ".serena/**",
  ]),
]);

export default eslintConfig;
