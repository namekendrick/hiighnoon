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
    ignores: ["generated/**", "node_modules/**"],
  },
  {
    files: ["src/**"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: ["src/queries/**/*.js"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.object.name='prisma'][callee.property.name=/^(create|update|delete|upsert|createMany|updateMany|deleteMany)$/]",
          message:
            "The queries package is read-only. Move mutations to a feature server/ action.",
        },
      ],
    },
  },
];
