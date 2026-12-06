// Cloudflare Worker: статический сайт из ./out + обработчики формы и Telegram.
// Секреты в настройках Worker: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
// необязательно TELEGRAM_WEBHOOK_SECRET, LEADS_WEBHOOK_URLS.

function clean(value) {
  return String(value ?? "").trim().slice(0, 500);
}

function callTelegram(token, method, payload) {
  return fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

async function handleLead(request, env) {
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
      callTelegram(env.TELEGRAM_BOT_TOKEN, "sendMessage", {
        chat_id: env.TELEGRAM_CHAT_ID,
        text: message,
        reply_markup: {
          inline_keyboard: [[{ text: "Взять в работу", callback_data: "take_lead" }]],
        },
      }),
    );
  }
  String(env.LEADS_WEBHOOK_URLS ?? "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)
    .forEach((url) =>
      deliveries.push(
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...lead, source: "autoferma" }),
        }),
      ),
    );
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

async function handleTelegramWebhook(request, env) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const secret = env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret) return Response.json({ ok: false }, { status: 503 });
  if (request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const update = await request.json().catch(() => ({}));
  const callback = update.callback_query;
  if (!callback?.id || !callback.data) return Response.json({ ok: true });

  if (callback.data === "lead_in_progress") {
    await callTelegram(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Заявка уже в работе",
    });
    return Response.json({ ok: true });
  }
  if (callback.data !== "take_lead") {
    await callTelegram(token, "answerCallbackQuery", { callback_query_id: callback.id });
    return Response.json({ ok: true });
  }
  const chatId = callback.message?.chat?.id;
  const messageId = callback.message?.message_id;
  const actions = [
    callTelegram(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Заявка взята в работу",
    }),
  ];
  if (chatId !== undefined && messageId !== undefined) {
    actions.push(
      callTelegram(token, "editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: { inline_keyboard: [[{ text: "В работе", callback_data: "lead_in_progress" }]] },
      }),
    );
  }
  await Promise.all(actions);
  return Response.json({ ok: true });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/lead" || pathname === "/api/lead/") {
      if (request.method !== "POST") return new Response(null, { status: 405 });
      return handleLead(request, env);
    }
    if (pathname === "/api/telegram/webhook" || pathname === "/api/telegram/webhook/") {
      if (request.method !== "POST") return new Response(null, { status: 405 });
      return handleTelegramWebhook(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
