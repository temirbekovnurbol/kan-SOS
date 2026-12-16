import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY first.");

  const db = createClient(url, key, { auth: { persistSession: false } });
  const demoClinicName = "ТЕСТОВАЯ — Кан-SOS (демо)";
  const { data: clinic, error: clinicReadError } = await db.from("clinics").select("id")
    .eq("name", demoClinicName).eq("city", "Бишкек").maybeSingle();
  if (clinicReadError) throw clinicReadError;
  if (clinic) {
    const { count, error } = await db.from("clinic_staff").select("id", { count: "exact", head: true }).eq("clinic_id", clinic.id);
    if (error) throw error;
    if (count) throw new Error("Remove demo clinic staff explicitly before clearing the demo clinic.");
  }

  const { error: requestError } = await db.from("requests").delete().eq("is_demo", true);
  if (requestError) throw requestError;
  const { error: donorError } = await db.from("donors").delete().eq("is_demo", true);
  if (donorError) throw donorError;

  const { data: users, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw usersError;
  for (const user of users.users) {
    if (user.email?.startsWith("kan.sos.demo.donor.") && user.email.endsWith("@example.com")) {
      const { error } = await db.auth.admin.deleteUser(user.id);
      if (error) throw error;
    }
  }
  if (clinic) {
    const { error } = await db.from("clinics").delete().eq("id", clinic.id);
    if (error) throw error;
  }
  console.log("Demo requests, donors, login accounts and the labeled demo clinic were removed.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
