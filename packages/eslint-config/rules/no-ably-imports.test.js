import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import rule from "./no-ably-imports.js";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester();

ruleTester.run("no-ably-imports", rule, {
  valid: [
    {
      name: "the realtime package's server entry",
      code: `import { publish } from "@workspace/realtime/server";`,
    },
    {
      name: "the realtime package's browser entry, loaded on demand",
      code: `const realtime = await import("@workspace/realtime/browser");`,
    },
    {
      name: "a package whose name only starts with ably",
      code: `import ablyish from "ablyish";`,
    },
    {
      name: "the name in a string that isn't a module",
      code: `const provider = "ably";`,
    },
  ],
  invalid: [
    {
      name: "the SDK",
      code: `import * as Ably from "ably";`,
      errors: [{ messageId: "ablyImport", data: { source: "ably" } }],
    },
    {
      name: "one of the SDK's entries",
      code: `import { useChannel } from "ably/react";`,
      errors: [{ messageId: "ablyImport", data: { source: "ably/react" } }],
    },
    {
      name: "another of Ably's packages",
      code: `import { ChatClient } from "@ably/chat";`,
      errors: [{ messageId: "ablyImport", data: { source: "@ably/chat" } }],
    },
    {
      name: "a re-export",
      code: `export { Rest } from "ably";`,
      errors: [{ messageId: "ablyImport", data: { source: "ably" } }],
    },
    {
      name: "a re-export of everything",
      code: `export * from "ably";`,
      errors: [{ messageId: "ablyImport", data: { source: "ably" } }],
    },
    {
      name: "the SDK loaded on demand",
      code: `const Ably = await import("ably");`,
      errors: [{ messageId: "ablyImport", data: { source: "ably" } }],
    },
    {
      name: "the SDK required",
      code: `const Ably = require("ably");`,
      errors: [{ messageId: "ablyImport", data: { source: "ably" } }],
    },
  ],
});
