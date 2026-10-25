const annotate = Boolean(process.env.CI);

/** @typedef {"ok" | "warning" | "error"} Level */

const SYMBOLS = { ok: "✔", warning: "⚠", error: "✖" };

/**
 * Where `CI` is set, a warning or an error is also printed as a GitHub
 * annotation, which shows on the pull request or the workflow run.
 *
 * @param {Level} level
 * @param {string} title The annotation's title.
 * @param {string} message
 */
export function report(level, title, message) {
  console.log(`${SYMBOLS[level]} ${message}`);
  if (annotate && level !== "ok") {
    const escaped = message
      .replaceAll("%", "%25")
      .replaceAll("\r", "%0D")
      .replaceAll("\n", "%0A");
    console.log(`::${level} title=${title}::${escaped}`);
  }
}

/** @param {import("@workspace/content").Problem[]} problems */
export function reportProblems(problems) {
  for (const { path, message } of problems) {
    report("error", "Content schedule", `${path}: ${message}`);
  }
}
