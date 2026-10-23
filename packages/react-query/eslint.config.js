import { APP_NAME } from "@workspace/config";
import { config } from "@workspace/eslint-config/react-internal";

/** @type {import("eslint").Linter.Config} */
export default [
  ...config,
  {
    rules: {
      "guardrails/no-app-name-literals": ["error", { name: APP_NAME }],
    },
  },
  {
    ignores: ["node_modules/**", "dist/**"],
  },
];
