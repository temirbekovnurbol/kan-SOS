import { ClinicPanel } from "@/components/clinic-panel";
export const metadata={title:"Кабинет клиники — Кан-SOS",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default function ClinicPage(){return <div className="wrap page" style={{maxWidth:800}}><span className="eyebrow">Закрытый раздел</span><h1 style={{fontSize:"clamp(2rem,4vw,2.8rem)"}}>Кабинет клиники</h1><p className="muted">Только для сотрудников клиник, которым администратор выдал доступ.</p><ClinicPanel botUsername={process.env.TELEGRAM_BOT_USERNAME||""}/></div>}
