export const CITIES = ["Бишкек","Ош","Джалал-Абад","Каракол","Нарын","Талас","Баткен","Токмок","Балыкчы","Другой"] as const;
export const BLOOD_GROUPS = ["O","A","B","AB"] as const;
export const GROUP_LABEL: Record<string,string> = {O:"O(I)",A:"A(II)",B:"B(III)",AB:"AB(IV)"};
export const bloodLabel = (g:string,r:string) => `${GROUP_LABEL[g] ?? g} Rh${r === "-" ? "−" : "+"}`;
export const botUrl = (start = "donor") => {
  const username = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  return username ? `https://t.me/${username}?start=${encodeURIComponent(start)}` : "";
};
export const officialUrl = () => process.env.OFFICIAL_RULES_URL || "";
