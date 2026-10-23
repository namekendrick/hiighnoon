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
    // The sky blends between its day table's colours in code, so the table
    // holds them as literals rather than tokens.
    files: ["src/lib/sky.js"],
    rules: {
      "guardrails/no-color-literals": "off",
    },
  },
];
