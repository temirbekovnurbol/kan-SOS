"use client";

import { useState } from "react";

export function DemoRequestActions({ phone, lang = "ru" }: { phone: string; lang?: string }) {
  const [message, setMessage] = useState("");
  const ky = lang === "ky";

  return <div className="demo-request-actions">
    <button className="btn" type="button" onClick={() => setMessage(ky ? "Демо: донордун жообу симуляцияланды. Базага жөнөтүлгөн жок." : "Демо: отклик показан для презентации и не отправлен в базу.")}>
      {ky ? "Демо жооп берүү" : "Откликнуться · демо"}
    </button>
    <button className="btn btn-secondary" type="button" onClick={() => setMessage(ky ? `Демо чалуу: ${phone}. Чыныгы чалуу жасалган жок.` : `Демо-звонок: ${phone}. Реальный вызов не выполнялся.`)}>
      {ky ? `Чалуу · демо` : "Позвонить · демо"}
    </button>
    {message && <p className="demo-action-message" role="status" aria-live="polite">{message}</p>}
  </div>;
}
