import { APP_NAME } from "@workspace/config";
import { config } from "@workspace/eslint-config/base";

/** @type {import("eslint").Linter.Config} */
export default [
  ...config,
  {
    rules: {
      "guardrails/no-app-name-literals": ["error", { name: APP_NAME }],
    },
  },
  {
    // Email clients can't read the design tokens, so the email's inline
    // styles carry their own colors.
    files: ["src/send-verification-email.js"],
    rules: {
      "guardrails/no-color-literals": "off",
    },
  },
  {
    ignores: ["node_modules/**", "dist/**"],
  },
];
