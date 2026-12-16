import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY first.");

  const db = createClient(url, key, { auth: { persistSession: false } });
  // Synthetic rows are clearly marked and excluded from matching and notifications.
  const cities = ["Бишкек", "Ош", "Джалал-Абад", "Каракол", "Нарын", "Талас", "Баткен", "Токмок", "Балыкчы", "Другой"];
  const demoDonors = Array.from({ length: 24 }, (_, index) => ({
    telegram_id: -910000000 - index,
    blood_group: (["O", "A", "B", "AB"] as const)[index % 4],
    rh: index % 2 ? "+" : "-",
    city: cities[index % cities.length],
    consent_at: new Date().toISOString(),
    is_demo: true,
    notify: false,
  }));
  const { error: donorError } = await db.from("donors").upsert(demoDonors, { onConflict: "telegram_id" });
  if (donorError) throw donorError;

  const demoClinicName = "ТЕСТОВАЯ — Кан-SOS (демо)";
  const { data: clinic, error: clinicReadError } = await db.from("clinics").select("id,is_demo")
    .eq("name", demoClinicName).eq("city", "Бишкек").maybeSingle();
  if (clinicReadError) throw clinicReadError;
  if (!clinic) {
    const { error } = await db.from("clinics").insert({ name: demoClinicName, city: "Бишкек", is_active: true, is_demo: true });
    if (error) throw error;
  } else if (!clinic.is_demo) {
    const { error } = await db.from("clinics").update({ is_demo: true }).eq("id", clinic.id);
    if (error) throw error;
  }
  console.log("Created/updated 24 demo donors and a clearly labeled demo clinic. Demo donors cannot receive notifications or be clinic-verified.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
