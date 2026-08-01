type TelegramCallbackQuery = {
  id?: string;
  data?: string;
  message?: {
    chat?: { id?: number | string };
    message_id?: number;
  };
};

type TelegramUpdate = {
  callback_query?: TelegramCallbackQuery;
};

async function callTelegram(
  token: string,
  method: string,
  payload: Record<string, unknown>,
) {
  return fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!token || !webhookSecret) {
    return Response.json({ ok: false }, { status: 503 });
  }

  if (
    request.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret
  ) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const update = (await request.json()) as TelegramUpdate;
  const callback = update.callback_query;

  if (!callback?.id || !callback.data) {
    return Response.json({ ok: true });
  }

  if (callback.data === "lead_in_progress") {
    await callTelegram(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Заявка уже в работе",
    });
    return Response.json({ ok: true });
  }

  if (callback.data !== "take_lead") {
    await callTelegram(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
    });
    return Response.json({ ok: true });
  }

  const chatId = callback.message?.chat?.id;
  const messageId = callback.message?.message_id;

  const actions: Promise<Response>[] = [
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
        reply_markup: {
          inline_keyboard: [
            [{ text: "В работе", callback_data: "lead_in_progress" }],
          ],
        },
      }),
    );
  }

  await Promise.all(actions);
  return Response.json({ ok: true });
}
