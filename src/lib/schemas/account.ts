import { z } from "zod";

/**
 * Password change for a signed-in studio account.
 *
 * The browser validates for a helpful form; Supabase Auth is the authority that actually
 * checks the current password (`signInWithPassword`) before accepting the new one.
 */
export const passwordChangeInput = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Use at most 72 characters.")
      .refine((v) => /[a-z]/i.test(v) && /[0-9]/.test(v), "Mix letters and numbers."),
    confirmPassword: z.string().min(1, "Repeat the new password."),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two new passwords do not match.",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one.",
  });

export type PasswordChangeInput = z.infer<typeof passwordChangeInput>;

/** Field → message map for rendering inline errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
