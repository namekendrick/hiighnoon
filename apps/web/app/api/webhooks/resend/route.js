import { NextResponse } from "next/server";
import { Webhook } from "svix";

import { prisma } from "@workspace/database";

const SUPPRESSED_BOUNCE_TYPES = new Set(["Permanent", "Undetermined"]);

async function suppressEmails(emails, reason) {
  await Promise.all(
    emails
      .filter((email) => typeof email === "string" && email.length > 0)
      .map((email) => {
        const normalized = email.toLowerCase();
        return prisma.emailSuppression.upsert({
          where: { email: normalized },
          create: { email: normalized, reason },
          update: { reason },
        });
      }),
  );
}

export async function POST(request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Resend webhook secret is not configured");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const payload = await request.text();
  const headers = {
    "svix-id": request.headers.get("svix-id"),
    "svix-timestamp": request.headers.get("svix-timestamp"),
    "svix-signature": request.headers.get("svix-signature"),
  };

  let event;
  try {
    event = new Webhook(secret).verify(payload, headers);
  } catch (err) {
    console.warn("Resend webhook signature verification failed", {
      error_message: err?.message,
    });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const to = event?.data?.to;
    const recipients = Array.isArray(to) ? to : to ? [to] : [];

    if (event.type === "email.bounced") {
      const bounceType = event.data?.bounce?.type;
      if (!bounceType || SUPPRESSED_BOUNCE_TYPES.has(bounceType)) {
        await suppressEmails(recipients, `bounce:${bounceType ?? "unknown"}`);
      }
    } else if (event.type === "email.complained") {
      await suppressEmails(recipients, "complaint");
    }
  } catch (err) {
    console.error("Resend webhook handler failed", {
      event_type: event?.type,
      error_message: err?.message,
    });
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
