import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";

/**
 * Called by the admin panel after a product change so the shop updates immediately
 * (instead of waiting for the 60-second refresh). Only signed-in admins may trigger it.
 */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ ok: false }, { status: 401 });

  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data: isAdmin, error } = await sb.rpc("is_admin");
  if (error || !isAdmin) return Response.json({ ok: false }, { status: 403 });

  revalidatePath("/", "layout"); // products, settings and every page that shows them
  return Response.json({ ok: true });
}
