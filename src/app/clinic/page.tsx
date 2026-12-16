import { ClinicPanel } from "@/components/clinic-panel";
export const metadata={title:"Кабинет клиники — Кан-SOS",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default function ClinicPage(){return <div className="wrap page page-clinic"><span className="eyebrow">Закрытый раздел</span><h1>Кабинет клиники</h1><p className="muted">Только для сотрудников клиник, которым администратор выдал доступ.</p><ClinicPanel botUsername={process.env.TELEGRAM_BOT_USERNAME||""}/></div>}
