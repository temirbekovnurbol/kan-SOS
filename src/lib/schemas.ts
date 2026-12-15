import { z } from "zod";
import { BLOOD_GROUPS, CITIES } from "./constants";
const hasPrivateInfo = (value:string) => /https?:\/\/|www\.|\b\d[\d\s()+-]{7,}\d\b/i.test(value);
export const requestSchema = z.object({city:z.enum(CITIES),hospital:z.string().trim().min(2).max(120),blood_group:z.enum(BLOOD_GROUPS),rh:z.enum(["+","-"]),doses:z.coerce.number().int().min(1).max(10),needed_until:z.string().datetime(),comment:z.string().max(200).optional().default("").refine(v=>!hasPrivateInfo(v),"Уберите телефоны и ссылки из комментария")}).refine(v=>{const d=Date.parse(v.needed_until);return d>Date.now()&&d<=Date.now()+7*86400000},{message:"Срок должен быть в пределах ближайших 7 дней",path:["needed_until"]});
