/**
 * Architectural guardrails: data access stays in its layers, Ably stays behind
 * @workspace/realtime, colors come from the design tokens, and the product name
 * comes from `APP_NAME`.
 *
 * ESLint flat-config `files` globs are relative to each package's cwd when
 * `eslint .` runs — not repo-root paths.
 */

import noAblyImports from "./rules/no-ably-imports.js";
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

const noPrismaClientMessage =
  "@workspace/content runs without a database. The scripts in apps/web do the reading and writing.";

const guardrailsPlugin = {
  meta: { name: "guardrails" },
  rules: {
    "no-ably-imports": noAblyImports,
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
      // @workspace/realtime turns it off for its own source.
      "guardrails/no-ably-imports": "error",
      "guardrails/no-color-literals": "error",
      // Each package passes { name: APP_NAME } in its own eslint.config.js.
      "guardrails/no-app-name-literals": "error",
    },
  },
];

/**
 * For @workspace/content, which runs under plain Node, Next and Vitest without
 * a database: the Prisma client in any form, from any file, scripts included.
 * Spread it after the base config, whose exemptions it replaces.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const contentGuardrailsConfig = [
  {
    files: ["**/*.{js,jsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@workspace/database", message: noPrismaClientMessage },
          ],
          patterns: [
            {
              group: [
                "@workspace/database/*",
                "@prisma/*",
                "**/generated/client/**",
              ],
              message: noPrismaClientMessage,
            },
          ],
        },
      ],
      // no-restricted-imports passes over import() calls, so this matches
      // their sources against the same modules. ESLint's selector regexes
      // can't contain a slash, even escaped, hence \x2F.
      "no-restricted-syntax": [
        "error",
        {
          selector: String.raw`ImportExpression[source.value=/^(@workspace\x2Fdatabase(\x2F.*)?|@prisma\x2F.*|(.*\x2F)?generated\x2Fclient\x2F.*)$/]`,
          message: noPrismaClientMessage,
        },
      ],
    },
  },
];
