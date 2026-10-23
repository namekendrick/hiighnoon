import { Linter, RuleTester } from "eslint";
import { describe, expect, it } from "vitest";

import rule from "./no-app-name-literals.js";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

const options = [{ name: "Brightside" }];

ruleTester.run("no-app-name-literals", rule, {
  valid: [
    { name: "APP_NAME in JSX", code: `<title>{APP_NAME}</title>`, options },
    {
      name: "APP_NAME in a template literal",
      code: "const title = `Settings · ${APP_NAME}`;",
      options,
    },
    {
      name: "the name inside a longer word",
      code: `const motto = "Look on the brightsides";`,
      options,
    },
    {
      name: "the name in a comment",
      code: `// Brightside's own config lives in @workspace/config.`,
      options,
    },
    {
      name: "a name with regex characters matches only itself",
      code: `const label = "HixFi";`,
      options: [{ name: "Hi.Fi" }],
    },
  ],
  invalid: [
    {
      name: "the name in JSX text",
      code: `<h1>Welcome to Brightside</h1>`,
      options,
      errors: [{ messageId: "appNameLiteral", data: { name: "Brightside" } }],
    },
    {
      name: "the name in a string",
      code: `const subject = "Your Brightside code";`,
      options,
      errors: [{ messageId: "appNameLiteral", data: { name: "Brightside" } }],
    },
    {
      name: "the name in a template literal",
      code: "const subject = `Your ${kind} from Brightside`;",
      options,
      errors: [{ messageId: "appNameLiteral", data: { name: "Brightside" } }],
    },
    {
      name: "the name in another case",
      code: `<img alt="BRIGHTSIDE logo" />`,
      options,
      errors: [{ messageId: "appNameLiteral", data: { name: "BRIGHTSIDE" } }],
    },
    {
      name: "a name with regex characters",
      code: `const label = "Hi.Fi";`,
      options: [{ name: "Hi.Fi" }],
      errors: [{ messageId: "appNameLiteral", data: { name: "Hi.Fi" } }],
    },
  ],
});

describe("no-app-name-literals without a name", () => {
  it("stops lint, so no package skips the rule by leaving the name out", () => {
    const linter = new Linter();
    const config = {
      plugins: { guardrails: { rules: { "no-app-name-literals": rule } } },
      rules: { "guardrails/no-app-name-literals": "error" },
    };

    expect(() => linter.verify(`const x = 1;`, config)).toThrow(/APP_NAME/);
  });
});
