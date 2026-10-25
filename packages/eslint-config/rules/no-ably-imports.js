/**
 * @param {unknown} source
 * @returns {boolean} Whether `source` names Ably's SDK, one of its entries, or
 *   another of Ably's packages.
 */
function isAbly(source) {
  return (
    typeof source === "string" &&
    (source === "ably" ||
      source.startsWith("ably/") ||
      source.startsWith("@ably/"))
  );
}

/**
 * A rule of its own rather than a `no-restricted-imports` entry: that rule's
 * options don't merge across config objects, and the places that switch off or
 * replace the Prisma client's restriction would drop this one with it.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
export default {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow Ably's SDK outside @workspace/realtime",
    },
    messages: {
      ablyImport:
        "`{{source}}` is Ably's SDK, which only @workspace/realtime imports. Use its server or browser entry.",
    },
    schema: [],
  },
  create(context) {
    /**
     * @param {import("estree").Node | null | undefined} sourceNode
     */
    function check(sourceNode) {
      if (sourceNode?.type === "Literal" && isAbly(sourceNode.value))
        context.report({
          node: sourceNode,
          messageId: "ablyImport",
          data: { source: String(sourceNode.value) },
        });
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      "CallExpression[callee.name='require']": (node) =>
        check(node.arguments[0]),
    };
  },
};
