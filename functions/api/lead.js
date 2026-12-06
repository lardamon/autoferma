// Cloudflare Pages Function: приём заявок с формы и отправка в Telegram.
// Переменные в настройках Pages: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
// необязательно LEADS_WEBHOOK_URLS (через запятую).

function clean(value) {
  return String(value ?? "").trim().slice(0, 500);
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  const lead = {
    car: clean(body?.car),
    destination: clean(body?.destination),
    name: clean(body?.name),
    contact: clean(body?.contact),
  };

  if (!lead.car || !lead.destination || !lead.name || !lead.contact) {
    return Response.json({ ok: false, error: "Заполните все поля" }, { status: 400 });
  }

  const message = [
    "🚘 Новая заявка с autoferma",
    "",
    `Автомобиль: ${lead.car}`,
    `Страна доставки: ${lead.destination}`,
    `Имя: ${lead.name}`,
    `Телефон: ${lead.contact}`,
  ].join("\n");

  const deliveries = [];

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    deliveries.push(
      fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: message,
          reply_markup: {
            inline_keyboard: [[{ text: "Взять в работу", callback_data: "take_lead" }]],
          },
        }),
      }),
    );
  }

  String(env.LEADS_WEBHOOK_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)
    .forEach((url) => {
      deliveries.push(
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...lead, source: "autoferma" }),
        }),
      );
    });

  if (deliveries.length === 0) {
    return Response.json({ ok: false, error: "Not configured" }, { status: 503 });
  }

  const results = await Promise.allSettled(deliveries);
  const delivered = results.some((r) => r.status === "fulfilled" && r.value.ok);

  if (!delivered) {
    return Response.json({ ok: false, error: "Delivery failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
