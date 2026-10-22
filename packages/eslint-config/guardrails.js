/**
 * Architectural guardrails for data access.
 *
 * ESLint flat-config `files` globs are relative to each package's cwd when
 * `eslint .` runs — not repo-root paths.
 */

const prismaClientRestriction = {
  paths: [
    {
      name: "@workspace/database",
      message:
        "Prisma client belongs in server/, api/, pages, scripts, packages/database, or packages/auth. Use @workspace/database/queries/* for reads.",
    },
  ],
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
];
