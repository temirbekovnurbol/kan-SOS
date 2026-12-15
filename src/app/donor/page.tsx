import { botUrl, officialUrl } from "@/lib/constants";

export default function Donor() {
  const rules = officialUrl();
  return <div className="wrap page prose">
    <span className="eyebrow">Для доноров</span><h1 style={{ fontSize: "clamp(2rem,4vw,2.8rem)" }}>Стать донором</h1>
    <p className="muted">Регистрация проходит через Telegram. Она займёт несколько шагов и не требует отправлять медицинские документы.</p>
    <section className="card"><h2>Как зарегистрироваться</h2><ol><li>Откройте бота и начните регистрацию.</li><li>Поделитесь контактом через кнопку Telegram, укажите город и подтвердите согласие.</li><li>Обратитесь в участвующую клинику, чтобы сотрудник сверил группу крови и резус.</li></ol>{botUrl("donor") ? <a className="btn" href={botUrl("donor")} target="_blank" rel="noreferrer">Открыть бота в Telegram</a> : <p className="muted">Ссылка на Telegram-бот появится после настройки проекта.</p>}</section>
    <section className="card" style={{ marginTop: 14 }}><h2>Подтверждение группы крови</h2><p>После регистрации профиль ожидает проверки. В подбор для запросов включаются только доноры с подтверждёнными группой и резусом. Сотрудник клиники проверяет данные по записи клиники через закрытый кабинет.</p><p>Статус регистрации или подтверждения отображается в боте; отдельного кабинета донора на сайте сейчас нет.</p></section>
    <section className="card" style={{ marginTop: 14 }}><h2>Какие данные используются</h2><ul><li>Telegram ID для связи через бота.</li><li>Город, согласие на обработку данных и настроенный контактный отпечаток.</li><li>После проверки: группа крови, резус, клиника, сотрудник и время подтверждения.</li></ul><p>Платформа не запрашивает имя, паспорт или копии медицинских документов. Удалить профиль можно командой <code>/delete</code> в боте.</p></section>
    <p className="muted" style={{ marginTop: 18 }}>Перед сдачей крови уточните медицинские противопоказания у врача или в пункте приёма. {rules && <a href={rules} target="_blank" rel="noreferrer">Официальная информация</a>}</p>
  </div>;
}
