import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { serverPublicClient } from "@/lib/supabase-server";

const payload = z.object({
  message: z.string().trim().min(1).max(2000),
  stack: z.string().max(8000).nullish(),
  path: z.string().max(300).nullish(),
});

export const Route = createFileRoute("/api/client-error")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = payload.parse(await request.json());
        } catch {
          return new Response(null, { status: 204 });
        }
        try {
          const sb = serverPublicClient();
          const { error } = await sb.from("error_logs").insert({
            message: parsed.message,
            stack: parsed.stack ?? null,
            path: parsed.path ?? null,
            user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
          });
          // Throttled or rejected reports are not the visitor's problem.
          if (error) console.warn("[error-log] not stored", error.message);
        } catch (error) {
          console.error("[error-log] failed", error);
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
