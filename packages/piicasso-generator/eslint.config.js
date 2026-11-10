import { APP_NAME } from "@workspace/config";
import { config } from "@workspace/eslint-config/base";
import { contentGuardrailsConfig } from "@workspace/eslint-config/guardrails";

/** @type {import("eslint").Linter.Config} */
export default [
  ...config,
  // Like the content package, the generator never touches a database.
  ...contentGuardrailsConfig,
  {
    rules: {
      "guardrails/no-app-name-literals": ["error", { name: APP_NAME }],
    },
  },
  {
    ignores: ["node_modules/**"],
  },
];
