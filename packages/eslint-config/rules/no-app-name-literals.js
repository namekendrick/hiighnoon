import { reportInStrings } from "./report-in-strings.js";

/**
 * @param {string} name
 * @returns {RegExp} Matches `name` as a whole word, in any case.
 */
function wholeWordPattern(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "giu");
}

/**
 * The product name comes in as an option because this package can't import
 * `APP_NAME`: @workspace/config lints itself with this package, so the
 * dependency would be a cycle.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow the product name written out instead of read from APP_NAME",
    },
    messages: {
      appNameLiteral:
        "`{{name}}` spells out the product name. Use APP_NAME from @workspace/config.",
    },
    schema: [
      {
        type: "object",
        properties: { name: { type: "string", minLength: 1 } },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const name = context.options[0]?.name;
    if (!name) {
      throw new Error(
        `${context.id} needs the product name. Pass { name: APP_NAME } from @workspace/config in this package's eslint.config.js.`,
      );
    }

    const pattern = wholeWordPattern(name);

    return reportInStrings(context, {
      messageId: "appNameLiteral",
      find: (text) =>
        [...text.matchAll(pattern)].map(([match]) => ({ name: match })),
      jsxText: true,
    });
  },
};
