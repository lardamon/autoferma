"use client";

import { FormEvent, useState } from "react";
import { withBasePath } from "../deployment";

// На обычном PHP-хостинге заявки принимает lead.php (задаётся при сборке).
const endpoint =
  process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? withBasePath("/api/lead");

type LeadFormProps = {
  variant: "desktop" | "mobile";
};

export function LeadForm({ variant }: LeadFormProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Lead delivery failed");
      setStatus("sent");
      const ymId = process.env.NEXT_PUBLIC_YM_ID;
      const ym = (window as unknown as { ym?: (...args: unknown[]) => void }).ym;
      if (ymId && ym) ym(Number(ymId), "reachGoal", "lead_sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className={`${variant}-lead-form`} onSubmit={submitLead}>
      <div className={`${variant}-form-heading`}>
        <span className="section-kicker">ПЕРСОНАЛЬНЫЙ РАСЧЁТ</span>
        <h2>Расскажите, какой автомобиль вам нужен</h2>
      </div>
      <label>
        <span>Автомобиль</span>
        <input
          name="car"
          placeholder="Марка, модель, комплектация"
          required
        />
      </label>
      <label>
        <span>Страна доставки</span>
        <input name="destination" placeholder="Например, Казахстан" required />
      </label>
      <label>
        <span>Ваше имя</span>
        <input name="name" placeholder="Как к вам обращаться" required />
      </label>
      <label>
        <span>Телефон или мессенджер</span>
        <input name="contact" placeholder="+7 900 000-00-00" required />
      </label>
      <button
        type="submit"
        disabled={status === "sending"}
        data-cursor-contrast={variant === "desktop" ? "always" : undefined}
      >
        {status === "sending" ? "Отправляем…" : "Отправить заявку"}
      </button>
      <p className={`${variant}-form-note`} aria-live="polite">
        {status === "sent" && "Заявка принята. Мы свяжемся с вами."}
        {status === "error" && "Не удалось отправить. Попробуйте ещё раз."}
        {status === "idle" &&
          "Нажимая кнопку, вы соглашаетесь на обработку контактных данных."}
      </p>
    </form>
  );
}
