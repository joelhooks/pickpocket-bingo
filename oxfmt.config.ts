import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "scripts/vcs-command-policy.js",
    "scripts/vcs-command-policy.d.ts",
    "scripts/hooks/**",
    ".pi/extensions/git-interceptor/**",
  ],
});
