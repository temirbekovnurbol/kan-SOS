import Link from "next/link";

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <div className="wrap page page-narrow">
    <section className="card grid" role="alert">
      <h1>Не удалось завершить вход</h1>
      <p>Сервис вернул ошибку при завершении авторизации:</p>
      <p className="error" style={{ overflowWrap: "anywhere" }}>{message || "Неизвестная ошибка."}</p>
      <p className="muted">Откройте вход заново и повторите попытку. Не пересылайте ссылку с параметром code.</p>
      <Link className="btn" href="/login">Вернуться ко входу</Link>
    </section>
  </div>;
}
