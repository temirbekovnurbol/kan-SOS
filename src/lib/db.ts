import { createClient } from "@supabase/supabase-js";
export function db() {
  const url=process.env.SUPABASE_URL;
  const key=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export const publicFields="id,blood_group,rh,city,hospital,doses,comment,needed_until,status,created_at,responses_count,is_demo";
