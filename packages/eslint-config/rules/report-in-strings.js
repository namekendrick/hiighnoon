/**
 * Visitors that report each match `find` returns in the text of string
 * literals and template literal chunks, and in JSX text when `jsxText` is set.
 *
 * @param {import("eslint").Rule.RuleContext} context
 * @param {{
 *   messageId: string,
 *   find: (text: string) => Record<string, string>[],
 *   skip?: string,
 *   jsxText?: boolean,
 * }} options `find` returns the message data for each report. `skip` is a
 *   selector for string literals to leave alone.
 * @returns {import("eslint").Rule.RuleListener}
 */
export function reportInStrings(
  context,
  { messageId, find, skip, jsxText = false },
) {
  /**
   * @param {import("eslint").Rule.Node} node
   * @param {string} text
   */
  function check(node, text) {
    for (const data of find(text)) {
      context.report({ node, messageId, data });
    }
  }

  return {
    [skip ? `Literal:not(${skip})` : "Literal"](node) {
      if (typeof node.value === "string") check(node, node.value);
    },
    TemplateElement(node) {
      check(node, node.value.cooked ?? node.value.raw);
    },
    ...(jsxText && {
      JSXText(node) {
        check(node, node.value);
      },
    }),
  };
}
