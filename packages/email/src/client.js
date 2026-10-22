import { Resend } from "resend";

let _client = null;

function getResend() {
  if (!_client) _client = new Resend(process.env.RESEND_API_KEY);
  return _client;
}

/** Lazy-initialized Resend client so the constructor does not run at module load (e.g. during Next.js build). */
export const resend = {
  get emails() {
    return getResend().emails;
  },
};
