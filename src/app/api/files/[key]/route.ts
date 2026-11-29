import { getSession } from "@/lib/session";
import { getFile, KEY_PATTERN } from "@/lib/storage";

// Images stay private: served only to a logged-in admin, never from a public bucket URL.
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[key]">) {
  if ((await getSession())?.role !== "admin") return new Response("Unauthorized", { status: 401 });
  const { key } = await ctx.params;
  if (!KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });
  const file = await getFile(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
