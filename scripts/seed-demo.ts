import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const CITIES = ["Бишкек", "Ош", "Джалал-Абад", "Каракол", "Нарын", "Талас", "Баткен", "Токмок", "Балыкчы", "Другой"];
const GROUPS = ["O", "A", "B", "AB"];
const PASSWORD = "KanSOS-Demo-26!";
const DEMO_REQUEST_MARK = "[ДЕМО Кан-SOS]";
const DEMO_EMAIL_PREFIX = "kan.sos.demo.donor.";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY first.");

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: clinic, error: clinicError } = await db.from("clinics").select("id")
    .eq("name", "ТЕСТОВАЯ — Кан-SOS (демо)").eq("city", "Бишкек").eq("is_demo", true).maybeSingle();
  if (clinicError) throw clinicError;
  if (!clinic) throw new Error("Demo clinic is missing. Create it in the admin panel before seeding demo requests.");

  // Synthetic Telegram donors are never notified and never count as verified.
  const demoDonors = Array.from({ length: 24 }, (_, index) => ({
    telegram_id: -910000000 - index,
    blood_group: GROUPS[index % GROUPS.length],
    rh: index % 2 ? "+" : "-",
    city: CITIES[index % CITIES.length],
    consent_at: new Date().toISOString(),
    is_demo: true,
    notify: false,
    verification_status: "pending",
  }));
  const { error: donorError } = await db.from("donors").upsert(demoDonors, { onConflict: "telegram_id" });
  if (donorError) throw donorError;

  const { data: listedUsers, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw usersError;
  const usersByEmail = new Map((listedUsers.users || []).map(user => [user.email?.toLowerCase(), user]));
  const now = new Date();
  const accounts: Array<{ id: string; email: string; phone: string }> = [];

  for (let index = 1; index <= 45; index++) {
    const number = String(index).padStart(2, "0");
    const email = `${DEMO_EMAIL_PREFIX}${number}@example.com`;
    const displayName = `Демо донор ${number}`;
    let user = usersByEmail.get(email)?.id ? usersByEmail.get(email)! : null;
    if (user) {
      const { data, error } = await db.auth.admin.updateUserById(user.id, { password: PASSWORD, email_confirm: true });
      if (error) throw error;
      user = data.user;
    } else {
      const { data, error } = await db.auth.admin.createUser({
        email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { display_name: displayName, demo: true },
      });
      if (error) throw error;
      user = data.user;
      usersByEmail.set(email, user);
    }
    if (!user) throw new Error(`Could not create demo account ${number}.`);

    // Reserved-looking dummy numbers; demo rows are excluded from public matching.
    const phone = `+996 000 000 ${String(index).padStart(3, "0")}`;
    const { error: profileError } = await db.from("user_profiles").upsert({
      user_id: user.id,
      role: "donor",
      display_name: displayName,
      phone,
      phone_verified_at: null,
      city: CITIES[(index - 1) % CITIES.length],
      blood_group: GROUPS[(index - 1) % GROUPS.length],
      rh: index % 2 ? "+" : "-",
      donor_blood_verified_at: null,
      consent_at: now.toISOString(),
      updated_at: now.toISOString(),
    }, { onConflict: "user_id" });
    if (profileError) throw profileError;
    accounts.push({ id: user.id, email, phone });
  }

  // Re-running this script replaces only this batch; every row remains hidden
  // from public lists, response matching, and real-donor notifications.
  const { error: clearBatchError } = await db.from("requests").delete()
    .eq("is_demo", true).like("comment", `${DEMO_REQUEST_MARK}%`);
  if (clearBatchError) throw clearBatchError;

  const statuses = [
    ...Array(8).fill("pending_verification"),
    ...Array(10).fill("pending_clinic_confirmation"),
    ...Array(10).fill("pending_moderation"),
    ...Array(13).fill("active"),
    ...Array(4).fill("closed"),
  ];
  const requests = statuses.map((status: string, index: number) => {
    const contactChecked = ["pending_clinic_confirmation", "pending_moderation", "active", "closed"].includes(status);
    const clinicChecked = ["pending_moderation", "active", "closed"].includes(status);
    const closed = status === "closed";
    const past = new Date(now.getTime() - (index + 2) * 60 * 60 * 1000).toISOString();
    return {
      requester_user_id: accounts[index % accounts.length].id,
      requester_type: "representative",
      requester_phone: accounts[index].phone,
      blood_group: GROUPS[index % GROUPS.length],
      rh: index % 2 ? "+" : "-",
      city: CITIES[(index * 3) % CITIES.length],
      hospital: `ГКБ №${(index % 4) + 1}`,
      doses: (index % 3) + 1,
      comment: `${DEMO_REQUEST_MARK} Тестовая заявка №${String(index + 1).padStart(2, "0")}. Номер вымышленный.`,
      needed_until: new Date(now.getTime() + (closed ? -24 : (3 + (index % 5)) * 24) * 60 * 60 * 1000).toISOString(),
      status,
      verified_at: contactChecked ? now.toISOString() : null,
      clinic_id: clinicChecked || status === "pending_clinic_confirmation" ? clinic.id : null,
      clinic_confirmed_at: clinicChecked ? now.toISOString() : null,
      closed_at: closed ? past : null,
      closed_reason: closed ? (index % 2 ? "found" : "not_needed") : null,
      manage_token: randomBytes(32).toString("base64url"),
      responses_count: closed ? index % 3 : 0,
      is_demo: true,
    };
  });
  const { error: requestsError } = await db.from("requests").insert(requests);
  if (requestsError) throw requestsError;

  console.log(JSON.stringify({
    demoDonors: demoDonors.length,
    demoAccounts: accounts.map(({ email, phone }) => ({ email, phone })),
    sharedPassword: PASSWORD,
    demoRequests: requests.length,
    demoRequestPhones: requests.filter(request => Boolean(request.requester_phone)).length,
    note: "All requests are is_demo=true and cannot be published or matched to real donors.",
  }, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
