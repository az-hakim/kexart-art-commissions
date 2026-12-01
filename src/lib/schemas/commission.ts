import { z } from "zod";

/** Shared between the browser form and the server function. */
export const commissionInput = z.object({
  name: z.string().trim().min(1, "Please add your name").max(120),
  email: z.string().trim().email("Please check your email address").max(255),
  inquiryType: z.string().trim().max(60).default("General Inquiry"),
  message: z.string().trim().min(10, "Please tell me a little more about the piece").max(5000),
  artworkId: z.string().uuid().nullish(),
  /** Honeypot: real visitors never fill this in. */
  website: z.string().max(200).optional(),
  /** Cloudflare Turnstile token; only sent when the widget is rendered. */
  turnstileToken: z.string().max(4096).optional(),
});

export type CommissionInput = z.infer<typeof commissionInput>;

export const trackToken = z.object({
  token: z.string().trim().min(32).max(64),
});

export const trackMessage = trackToken.extend({
  body: z.string().trim().min(1, "Please write a message").max(4000),
});
