/* ============================================================
   X TAOMLAR — bot mantiqi (umumiy)
   Ikki joydan ishlatiladi:
     bot/bot.js        — long polling (kompyuter yoki VPS)
     api/telegram.js   — webhook (Vercel serverless)
   ============================================================ */
"use strict";

const esc = (s) => String(s == null ? "" : s).replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, (c) => "\\" + c);
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const pickLang = (code) =>
  (code || "").startsWith("ru") ? "ru" : (code || "").startsWith("en") ? "en" : "uz";

function texts(shopName) {
  return {
    uz: {
      hello: (n) => `Assalomu alaykum${n ? ", " + n : ""}! 🍲\n\n*${shopName}* — qozonda pishirilgan milliy taomlar.\nShahar ichida yetkazib berish *bepul va tez*.\n\nMenyuni ochish uchun pastdagi tugmani bosing.`,
      open: "🍽 Menyuni ochish",
      got: "✅ Buyurtmangiz qabul qilindi!\nOperatorimiz tez orada qo'ng'iroq qiladi.",
      help: "Menyuni ochish uchun /start buyrug'ini yuboring.",
      bad: "⚠️ Buyurtmani o'qib bo'lmadi. Qaytadan urinib ko'ring."
    },
    ru: {
      hello: (n) => `Здравствуйте${n ? ", " + n : ""}! 🍲\n\n*${shopName}* — национальные блюда из казана.\nДоставка по городу *бесплатно и быстро*.\n\nНажмите кнопку ниже, чтобы открыть меню.`,
      open: "🍽 Открыть меню",
      got: "✅ Заказ принят!\nОператор скоро вам позвонит.",
      help: "Отправьте /start, чтобы открыть меню.",
      bad: "⚠️ Не удалось прочитать заказ. Попробуйте ещё раз."
    },
    en: {
      hello: (n) => `Hello${n ? ", " + n : ""}! 🍲\n\n*${shopName}* — Uzbek dishes from the qozon.\nDelivery across the city is *free and fast*.\n\nTap the button below to open the menu.`,
      open: "🍽 Open the menu",
      got: "✅ Order received!\nOur operator will call you shortly.",
      help: "Send /start to open the menu.",
      bad: "⚠️ Could not read the order. Please try again."
    }
  };
}

function formatOrder(order, from) {
  const pay = { cash: "Naqd", card: "Karta", click: "Click / Payme" }[order.payment] || order.payment;
  const lines = (order.items || []).map(
    (it, i) => `${i + 1}\\. ${esc(it.name)} × *${it.qty}* — ${esc(money(it.sum))} so'm`
  );
  const user = from
    ? esc([from.first_name, from.last_name].filter(Boolean).join(" ")) +
      (from.username ? ` \\(@${esc(from.username)}\\)` : "") + ` · id ${from.id}`
    : "—";
  const c = order.customer || {};
  return [
    "🧾 *YANGI BUYURTMA*",
    "",
    `👤 *Mijoz:* ${esc(c.name)}`,
    `📞 *Telefon:* ${esc(c.phone)}`,
    `📍 *Manzil:* ${esc(c.address)}`,
    c.note ? `📝 *Izoh:* ${esc(c.note)}` : null,
    `💳 *To'lov:* ${esc(pay)}`,
    "",
    "*Taomlar:*",
    ...lines,
    "",
    "🚚 Yetkazish: *bepul*",
    `💰 *Jami: ${esc(money(order.total))} so'm*`,
    "",
    `_Telegram:_ ${user}`
  ].filter(Boolean).join("\n");
}

function createBot(cfg) {
  const { token, admin } = cfg;
  const shopName = cfg.shopName || "X Taomlar";
  const TXT = texts(shopName);
  const API = `https://api.telegram.org/bot${token}`;

  async function call(method, body) {
    const res = await fetch(`${API}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({ ok: false, description: "javob JSON emas" }));
    if (!json.ok) console.error(`[${method}]`, json.description);
    return json;
  }

  // webapp manzili chaqiruv paytida ham berilishi mumkin (Vercel host'idan)
  async function handle(update, webappUrl) {
    const webapp = webappUrl || cfg.webapp;
    const msg = update && update.message;
    if (!msg) return;

    const chatId = msg.chat.id;
    const T = TXT[pickLang(msg.from && msg.from.language_code)];

    // Mini App dan kelgan buyurtma
    if (msg.web_app_data && msg.web_app_data.data) {
      let order;
      try { order = JSON.parse(msg.web_app_data.data); }
      catch (e) { return call("sendMessage", { chat_id: chatId, text: T.bad }); }

      const Tl = TXT[pickLang(order.lang)] || T;
      await call("sendMessage", { chat_id: chatId, text: Tl.got });

      const text = formatOrder(order, msg.from);
      if (admin) await call("sendMessage", { chat_id: admin, text, parse_mode: "MarkdownV2" });
      else console.log("ADMIN_CHAT_ID yo'q — buyurtma faqat logda:\n" + text);

      console.log(new Date().toISOString(), "buyurtma:", order.total, "so'm,",
        (order.items || []).length, "ta pozitsiya");
      return;
    }

    const text = (msg.text || "").trim();

    if (text.startsWith("/start")) {
      if (!webapp) {
        return call("sendMessage", { chat_id: chatId, text: "⚠️ WEBAPP_URL sozlanmagan." });
      }
      return call("sendMessage", {
        chat_id: chatId,
        text: T.hello(msg.from && msg.from.first_name),
        parse_mode: "Markdown",
        reply_markup: {
          keyboard: [[{ text: T.open, web_app: { url: webapp } }]],
          resize_keyboard: true
        }
      });
    }

    if (text === "/id") {
      return call("sendMessage", { chat_id: chatId, text: `chat_id: ${chatId}` });
    }

    return call("sendMessage", { chat_id: chatId, text: T.help });
  }

  return { call, handle, TXT };
}

module.exports = { createBot, formatOrder, pickLang, esc, money };
