/**
 * Architectural guardrails: data access stays in its layers, colors come from
 * the design tokens, and the product name comes from `APP_NAME`.
 *
 * ESLint flat-config `files` globs are relative to each package's cwd when
 * `eslint .` runs — not repo-root paths.
 */

import noAppNameLiterals from "./rules/no-app-name-literals.js";
import noColorLiterals from "./rules/no-color-literals.js";

const prismaClientRestriction = {
  paths: [
    {
      name: "@workspace/database",
      message:
        "Prisma client belongs in server/, api/, pages, scripts, packages/database, or packages/auth. Use @workspace/database/queries/* for reads.",
    },
  ],
};

const guardrailsPlugin = {
  meta: { name: "guardrails" },
  rules: {
    "no-app-name-literals": noAppNameLiterals,
    "no-color-literals": noColorLiterals,
  },
};

/** @type {import("eslint").Linter.Config[]} */
export const guardrailsConfig = [
  {
    files: ["**/*.{js,jsx}"],
    rules: {
      "no-restricted-imports": ["error", prismaClientRestriction],
    },
  },
  {
    files: [
      "features/**/server/**",
      "app/api/**",
      "app/**/page.{js,jsx}",
      "app/**/layout.{js,jsx}",
      "scripts/**",
    ],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    plugins: { guardrails: guardrailsPlugin },
    rules: {
      "guardrails/no-color-literals": "error",
      // Each package passes { name: APP_NAME } in its own eslint.config.js.
      "guardrails/no-app-name-literals": "error",
    },
  },
];
