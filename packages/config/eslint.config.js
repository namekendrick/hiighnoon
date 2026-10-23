import { config } from "@workspace/eslint-config/base";

/** @type {import("eslint").Linter.Config} */
export default [
  ...config,
  {
    // APP_NAME is defined here, the one place the name is written out.
    rules: {
      "guardrails/no-app-name-literals": "off",
    },
  },
  {
    ignores: ["node_modules/**", "dist/**"],
  },
];
