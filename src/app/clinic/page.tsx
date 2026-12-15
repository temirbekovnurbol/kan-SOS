import { ClinicPanel } from "@/components/clinic-panel";
export const metadata={title:"Кабинет клиники — Кан-SOS",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default function ClinicPage(){return <div className="wrap section" style={{maxWidth:760}}><h1>Кабинет клиники</h1><p className="muted">Закрытая часть платформы для сотрудников клиник в списке доступа.</p><ClinicPanel botUsername={process.env.TELEGRAM_BOT_USERNAME||""}/></div>}
