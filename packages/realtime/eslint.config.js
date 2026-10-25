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
    // The one package that imports Ably's SDK, so the rest of the code can't.
    files: ["src/**"],
    rules: {
      "guardrails/no-ably-imports": "off",
    },
  },
  {
    ignores: ["node_modules/**", "dist/**"],
  },
];
