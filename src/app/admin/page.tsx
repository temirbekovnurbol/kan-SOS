import {cookies} from "next/headers";
import {isAdminCookie} from "@/lib/admin-auth";
import {AdminLogin,AdminPanel} from "@/components/admin-login";
import {AdminClinics} from "@/components/admin-clinics";

export const metadata={robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function Admin(){
  const ok=isAdminCookie((await cookies()).get("kan_admin")?.value);
  return <div className="wrap page page-admin">
    <span className="eyebrow">Закрытый раздел</span>
    <h1>Модерация запросов</h1>
    <p className="muted">Раздел для уполномоченных администраторов проекта.</p>
    {ok?<><AdminPanel/><AdminClinics/></>:<section className="card admin-login-card">
      <h2>Вход администратора</h2>
      <p className="muted">Введите секрет, выданный администратору проекта.</p>
      <AdminLogin/>
    </section>}
  </div>;
}
