export function resolveAuthBaseURL(env = process.env) {
  if (env.VERCEL_ENV === "preview") {
    const previewHost = env.VERCEL_BRANCH_URL || env.VERCEL_URL;
    if (previewHost) return `https://${previewHost}`;
  }

  return env.BETTER_AUTH_URL || undefined;
}
