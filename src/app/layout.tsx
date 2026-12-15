import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import "./globals.css";
import ru from "@/messages/ru.json";
import { botUrl, officialUrl } from "@/lib/constants";
import { Preferences } from "./preferences";
export const metadata:Metadata={title:"Кан-SOS — поиск доноров",description:"Срочные запросы на донорскую помощь в Кыргызстане",robots:{index:true,follow:true}};
export default async function RootLayout({children}:{children:React.ReactNode}){const jar=await cookies();const lang=jar.get("lang")?.value==="ky"?"ky":"ru";return <html lang={lang}><body><header className="site-header"><nav className="wrap"><Link href="/" aria-label="Кан-SOS — главная"><strong style={{fontSize:"1.3rem",color:"var(--blue)"}}>Кан-SOS</strong></Link><div className="links"><Link href="/requests">{ru.navRequests}</Link><Link href="/donor">{ru.navDonor}</Link><Link href="/about">{ru.navAbout}</Link><Preferences lang={lang}/></div></nav></header><main>{children}</main><footer className="footer"><div className="wrap grid"><p>{ru.emergency}</p><div style={{display:"flex",gap:18,flexWrap:"wrap"}}><Link href="/privacy">{ru.privacy}</Link>{officialUrl()?<a href={officialUrl()} target="_blank" rel="noreferrer">{ru.official}</a>:<span className="muted">{ru.official}: ссылка не настроена</span>}<a href={botUrl("donor")} target="_blank" rel="noreferrer">Telegram</a></div></div></footer></body></html>}
