import { db, publicFields } from "./db";

export type RequestItem = {
  id: string; blood_group: string; rh: string; city: string; hospital: string;
  doses: number; comment: string | null; needed_until: string; status: string;
  created_at: string; responses_count: number; is_demo: boolean;
};

const expirableStatuses = ["pending_verification", "pending_clinic_confirmation", "pending_moderation", "active", "hidden"];

/** Lazily moves requests whose deadline has passed to the explicit "expired" status. */
export async function expireStaleRequests() {
  try {
    await db().from("requests").update({ status: "expired" })
      .in("status", expirableStatuses).lt("needed_until", new Date().toISOString());
  } catch {
    // A failed cleanup must never break page rendering.
  }
}

export async function getRequests(options: { city?: string; group?: string; rh?: string; limit?: number; order?: string } = {}) {
  await expireStaleRequests();
  try {
    const s = db();
    let q = s.from("requests").select(publicFields)
      .eq("status", "active").eq("is_demo", false)
      .gt("needed_until", new Date().toISOString())
      .order(options.order === "urgent" ? "needed_until" : "created_at", { ascending: options.order === "urgent" })
      .limit(options.limit ?? 50);
    if (options.city) q = q.eq("city", options.city);
    if (options.group) q = q.eq("blood_group", options.group);
    if (options.rh) q = q.eq("rh", options.rh);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as RequestItem[];
  } catch { return [] }
}

/** Explicit preview feed. Demo requests are never mixed into public/live requests. */
export async function getDemoRequests(options: { city?: string; group?: string; rh?: string; limit?: number; order?: string } = {}) {
  await expireStaleRequests();
  try {
    let q = db().from("requests")
      .select("id,blood_group,rh,city,hospital,doses,needed_until,status,created_at,is_demo")
      .eq("is_demo", true)
      .in("status", ["pending_verification", "pending_clinic_confirmation", "pending_moderation", "active", "closed", "expired"])
      .order(options.order === "urgent" ? "needed_until" : "created_at", { ascending: options.order === "urgent" })
      .limit(options.limit ?? 18);
    if (options.city) q = q.eq("city", options.city);
    if (options.group) q = q.eq("blood_group", options.group);
    if (options.rh) q = q.eq("rh", options.rh);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as RequestItem[];
  } catch { return []; }
}

export async function getRequest(id: string) {
  await expireStaleRequests();
  try {
    const { data, error } = await db().from("requests").select(publicFields)
      .eq("id", id).eq("status", "active").eq("is_demo", false)
      .gt("needed_until", new Date().toISOString()).maybeSingle();
    if (error) return null;
    return data as RequestItem | null;
  } catch { return null }
}

export async function getStats() {
  try {
    const { data, error } = await db().from("public_stats").select("found,active,donors,avg_hours").single();
    if (error) return null;
    return data as { found: number; active: number; donors: number; avg_hours: number | null };
  } catch { return null }
}
