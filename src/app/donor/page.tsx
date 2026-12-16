import Link from "next/link";
import { cookies } from "next/headers";
import { officialUrl } from "@/lib/constants";

export default async function Donor() {
  const ky = (await cookies()).get("lang")?.value === "ky";
  const rules = officialUrl();
  const content = ky ? {
    eyebrow: "Донорлор үчүн",
    title: "Донор катары катталуу",
    intro: "Электрондук почта аркылуу катталыңыз. Жаңы аккаунтка донор ролу берилет. Профилде шаарыңызды жана кан тууралуу маалыматты көрсөтүңүз.",
    stepsTitle: "Катталуу тартиби",
    steps: ["Электрондук почта же Google аркылуу аккаунт түзүңүз.", "Профилге шаарды, байланыш номерин жана кан тобу менен резус-факторду киргизиңиз.", "Кан тобу жана резус клиника тарабынан тастыкталгандан кийин гана профилиңиз донорлорду тандоого кошулат."],
    verifyTitle: "Клиниканын текшерүүсү",
    verify: "Аккаунт түзүлгөнү кан тапшырууга медициналык уруксат берилди дегенди билдирбейт. Кан тобун жана резус-факторду катышуучу клиника текшерет. Платформа бул маалымат тастыкталмайынча профилди сурамдарга ылайык донор катары көрсөтпөйт.",
    privacy: "Телефон номери SMS-код менен текшерилбейт. Паспортту жана медициналык документтерди жүктөөнүн кереги жок.",
    register: "Аккаунт түзүү",
    profile: "Профилди толтуруу",
    medical: "Кан тапшыруудан мурун каршы көрсөтмөлөрдү дарыгерден тактаңыз.",
    official: "Расмий маалымат",
  } : {
    eyebrow: "Для доноров",
    title: "Регистрация донора",
    intro: "Зарегистрируйтесь по электронной почте. Новому аккаунту автоматически назначается роль донора. Укажите в профиле город и данные о крови.",
    stepsTitle: "Как начать",
    steps: ["Создайте аккаунт по email или через Google.", "В профиле укажите город, номер для связи, группу крови и резус-фактор.", "После проверки группы крови и резуса клиникой профиль появится среди подходящих доноров."],
    verifyTitle: "Проверка клиникой",
    verify: "Создание аккаунта не означает медицинский допуск к сдаче крови. Группу крови и резус проверяет участвующая клиника. До подтверждения платформа не включает профиль в подбор доноров.",
    privacy: "Номер телефона не проверяется SMS-кодом. Паспорт и медицинские документы загружать не нужно.",
    register: "Создать аккаунт",
    profile: "Заполнить профиль",
    medical: "Перед сдачей крови уточните противопоказания у врача.",
    official: "Официальная информация",
  };

  return <div className="wrap page prose">
    <span className="eyebrow">{content.eyebrow}</span>
    <h1>{content.title}</h1>
    <p className="muted">{content.intro}</p>
    <section className="card">
      <h2>{content.stepsTitle}</h2>
      <ol>{content.steps.map(step => <li key={step}>{step}</li>)}</ol>
      <div className="filter-actions">
        <Link className="btn" href="/login">{content.register}</Link>
        <Link className="btn btn-secondary" href="/profile">{content.profile}</Link>
      </div>
    </section>
    <section className="card" style={{ marginTop: 14 }}>
      <h2>{content.verifyTitle}</h2>
      <p>{content.verify}</p>
      <p>{content.privacy}</p>
    </section>
    <p className="muted" style={{ marginTop: 18 }}>
      {content.medical} {rules && <a href={rules} target="_blank" rel="noreferrer">{content.official}</a>}
    </p>
  </div>;
}
