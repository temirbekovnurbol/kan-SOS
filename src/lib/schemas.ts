import { z } from "zod";
import { BLOOD_GROUPS, CITIES } from "./constants";
const hasPrivateInfo = (value: string) =>
  /https?:\/\/|www\.|\b[\w.+-]+@[\w-]+\.[\w.-]+\b|@[A-Za-z0-9_]{4,}|\b\d[\d\s()+-]{7,}\d\b/i.test(value);

export const requestSchema = z.object({
  clinic_id: z.string().uuid("Выберите участвующую клинику"),
  city: z.enum(CITIES),
  requester_phone: z.string().trim().min(7, "Укажите номер для связи").max(32, "Проверьте номер телефона")
    .regex(/^\+?[\d\s().-]+$/, "Введите номер телефона в допустимом формате"),
  hospital: z.string().trim().min(2).max(120)
    .refine(v => !hasPrivateInfo(v), "Уберите телефоны, ссылки и контакты из названия больницы"),
  blood_group: z.enum(BLOOD_GROUPS),
  rh: z.enum(["+", "-"]),
  doses: z.coerce.number().int().min(1).max(10),
  needed_until: z.string().datetime(),
  comment: z.string().max(200).optional().default("")
    .refine(v => !hasPrivateInfo(v), "Уберите телефоны, ссылки и контакты из комментария"),
}).refine(v => {
  const d = Date.parse(v.needed_until);
  return d > Date.now() && d <= Date.now() + 7 * 86400000;
}, { message: "Срок должен быть в пределах ближайших 7 дней", path: ["needed_until"] });
