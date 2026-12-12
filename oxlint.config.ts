import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  extends: [core],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/dist/**",
    "node_modules/**",
    ".pi/**",
    ".claude/**",
    ".cursor/**",
    "scripts/hooks/**",
    "scripts/vcs-command-policy.js",
    "scripts/vcs-command-policy.d.ts",
  ],
  options: {
    typeAware: true,
  },
  rules: {
    "jsdoc/require-param-description": "off",
    "jsdoc/require-returns-description": "off",
    "typescript/promise-function-async": "off",
    // Misreads Effect.forEach(items, fn) as Array#forEach with a thisArg.
    "unicorn/no-array-method-this-argument": "off",
    "unicorn/throw-new-error": "off",
  },
});
