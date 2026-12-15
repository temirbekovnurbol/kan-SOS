import {cookies} from "next/headers";
import {RequestForm} from "@/components/request-form";
import ru from "@/messages/ru.json";
import ky from "@/messages/ky.json";

export default async function NewRequest(){
  const lang=(await cookies()).get("lang")?.value==="ky"?"ky":"ru";
  const t=lang==="ky"?ky:ru;
  return <div className="wrap page request-page">
    <span className="eyebrow">{lang==="ky"?"Жаңы өтүнүч":"Новый запрос"}</span>
    <h1 style={{fontSize:"clamp(2rem,4vw,2.8rem)"}}>{t.needBlood}</h1>
    <p className="muted request-intro">{lang==="ky"?"Донор өтүнүчтү түшүнүшү үчүн керектүү маалыматты гана көрсөтүңүз. Жөнөтүү өтүнүчтү дароо жарыялабайт.":"Укажите только сведения, которые помогут донору понять запрос. Отправка ещё не означает публикацию."}</p>
    <p className="card callout request-warning">{t.noPatient} {lang==="ky"?"Бейтаптын аты-жөнүн, диагнозун, телефонун же үй дарегин жазбаңыз.":"Не указывайте ФИО, диагноз, телефон или домашний адрес пациента."}</p>
    <RequestForm lang={lang}/>
    <p className="muted request-footnote">{t.noPersonal}</p>
  </div>
}
