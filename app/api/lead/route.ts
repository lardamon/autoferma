type LeadPayload = {
  car?: string;
  destination?: string;
  name?: string;
  contact?: string;
};

function clean(value: unknown) {
  return String(value ?? "").trim().slice(0, 500);
}

export async function POST(request: Request) {
  const body = (await request.json()) as LeadPayload;
  const lead = {
    car: clean(body.car),
    destination: clean(body.destination),
    name: clean(body.name),
    contact: clean(body.contact),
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

  const deliveries: Promise<Response>[] = [];
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (botToken && chatId) {
    deliveries.push(
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          reply_markup: {
            inline_keyboard: [
              [{ text: "Взять в работу", callback_data: "take_lead" }],
            ],
          },
        }),
      }),
    );
  }

  const webhookUrls = (process.env.LEADS_WEBHOOK_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  webhookUrls.forEach((url) => {
    deliveries.push(
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lead, source: "autoferma" }),
      }),
    );
  });

  if (deliveries.length === 0) {
    return Response.json({ ok: true, demo: true });
  }

  const results = await Promise.allSettled(deliveries);
  const delivered = results.some(
    (result) => result.status === "fulfilled" && result.value.ok,
  );

  if (!delivered) {
    return Response.json({ ok: false, error: "Delivery failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
