import { DEFAULT_LOGIN_REDIRECT } from "@/constants/routes";

/**
 * Where to send a player once they've signed in: `callbackUrl`, with its query
 * and fragment, when it's a path on this site, and the landing page otherwise.
 *
 * @param {unknown} callbackUrl
 * @returns {string}
 */
export function returnPath(callbackUrl) {
  if (typeof callbackUrl !== "string" || !callbackUrl.startsWith("/"))
    return DEFAULT_LOGIN_REDIRECT;

  // A browser drops tabs and line breaks from a link and reads a backslash as
  // a slash, so to it "/\evil.example" and "/\t/evil.example" are
  // protocol-relative, like "//evil.example".
  const asBrowserReadsIt = callbackUrl
    .replace(/[\t\n\r]/g, "")
    .replaceAll("\\", "/");
  return asBrowserReadsIt.startsWith("//")
    ? DEFAULT_LOGIN_REDIRECT
    : callbackUrl;
}
