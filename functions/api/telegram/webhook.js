// Cloudflare Pages Function: кнопка «Взять в работу» под заявкой в Telegram.
// Работает, только если webhook бота направлен на этот сайт
// и задан TELEGRAM_WEBHOOK_SECRET.

function callTelegram(token, method, payload) {
  return fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function onRequestPost({ request, env }) {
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
