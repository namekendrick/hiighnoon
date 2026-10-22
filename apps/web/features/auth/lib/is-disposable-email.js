import "server-only";

import disposableDomains from "disposable-email-domains";
import wildcardDomains from "disposable-email-domains/wildcard.json";

const EXACT_DOMAINS = new Set(disposableDomains);

function getEmailDomain(email) {
  const at = email.lastIndexOf("@");
  if (at === -1) return null;
  return email
    .slice(at + 1)
    .trim()
    .toLowerCase();
}

export function isDisposableEmail(email) {
  const domain = getEmailDomain(email);
  if (!domain) return false;

  if (EXACT_DOMAINS.has(domain)) return true;

  return wildcardDomains.some(
    (base) => domain === base || domain.endsWith(`.${base}`),
  );
}
