import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import rule from "./no-color-literals.js";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

ruleTester.run("no-color-literals", rule, {
  valid: [
    { name: "a fragment link", code: `<a href="#main">Skip to content</a>` },
    {
      name: "fragment links whose names read as hex",
      code: `<a href="#feed">Skip to feed</a>;
        const nav = { href: "#cafe" };
        const docs = "https://example.com/#fade";`,
    },
    {
      name: "a var() reference",
      code: `<p style={{ color: "var(--ink)" }} />`,
    },
    {
      name: "design token classes, including one that shares a palette name",
      code: `<p className="bg-ink text-ink-2 bg-sky hover:bg-sky/80" />`,
    },
    {
      name: "classes that are not palette colors",
      code: `<p className="font-black border-transparent text-current" />`,
    },
    {
      name: "arbitrary values and variants that are not colors",
      code: `<p className="data-[color=red]:bg-ink text-[13px] bg-[url(/art/red)]" />`,
    },
  ],
  invalid: [
    {
      name: "a hex color in a style object",
      code: `<p style={{ color: "#13213c" }} />`,
      errors: [{ messageId: "colorLiteral", data: { literal: "#13213c" } }],
    },
    {
      name: "an hsl() shadow class",
      code: `<li className="shadow-[0_0_0_1px_hsl(var(--sidebar-border))]" />`,
      errors: [{ messageId: "colorLiteral", data: { literal: "hsl()" } }],
    },
    ...["rgb", "rgba", "hsla", "hwb", "lab", "lch", "oklab", "oklch"].map(
      (fn) => ({
        name: `${fn}()`,
        code: `const color = "${fn}(0 0 0)";`,
        errors: [{ messageId: "colorLiteral", data: { literal: `${fn}()` } }],
      }),
    ),
    {
      name: "a color in a template literal",
      code: "const shadow = `0 1px ${size} rgb(0 0 0 / 0.2)`;",
      errors: [{ messageId: "colorLiteral", data: { literal: "rgb()" } }],
    },
    {
      name: "an arbitrary color value",
      code: `<p className="bg-[#13213c] p-4" />`,
      errors: [{ messageId: "colorLiteral", data: { literal: "#13213c" } }],
    },
    {
      name: "named colors in arbitrary values and properties",
      code: `<p className="bg-[red] hover:shadow-[0_0_0_1px_Black] [color:white]" />`,
      errors: [
        { messageId: "colorLiteral", data: { literal: "bg-[red]" } },
        {
          messageId: "colorLiteral",
          data: { literal: "hover:shadow-[0_0_0_1px_Black]" },
        },
        { messageId: "colorLiteral", data: { literal: "[color:white]" } },
      ],
    },
    {
      name: "a palette color with an opacity modifier",
      code: `const overlay = "fixed inset-0 bg-black/50";`,
      errors: [{ messageId: "colorLiteral", data: { literal: "bg-black/50" } }],
    },
    {
      name: "a palette shade",
      code: `<h1 className="text-neutral-950">Hi</h1>`,
      errors: [
        { messageId: "colorLiteral", data: { literal: "text-neutral-950" } },
      ],
    },
    {
      name: "palette classes behind variants and on other color utilities",
      code: `cn("dark:hover:bg-white", "border-t-gray-200 from-sky-400 ring-offset-white!")`,
      errors: [
        { messageId: "colorLiteral", data: { literal: "dark:hover:bg-white" } },
        { messageId: "colorLiteral", data: { literal: "border-t-gray-200" } },
        { messageId: "colorLiteral", data: { literal: "from-sky-400" } },
        { messageId: "colorLiteral", data: { literal: "ring-offset-white!" } },
      ],
    },
  ],
});
