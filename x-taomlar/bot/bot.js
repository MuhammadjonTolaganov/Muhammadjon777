#!/usr/bin/env node
/* ============================================================
   X TAOMLAR — Telegram bot (kutubxonasiz, Node 18+)
   Ishga tushirish:  node bot/bot.js
   Sozlamalar .env faylidan o'qiladi (bot/.env.example ga qarang).
   ============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");

/* ---------- .env ni o'qish ---------- */
(function loadEnv() {
  const p = path.join(__dirname, ".env");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
})();

const TOKEN     = process.env.BOT_TOKEN;
const WEBAPP    = process.env.WEBAPP_URL;
const ADMIN     = process.env.ADMIN_CHAT_ID;
const SHOP_NAME = process.env.SHOP_NAME || "X Taomlar";

if (!TOKEN)  { console.error("BOT_TOKEN topilmadi. bot/.env faylini to'ldiring."); process.exit(1); }
if (!WEBAPP) { console.error("WEBAPP_URL topilmadi (https:// bilan boshlanishi shart)."); process.exit(1); }
if (!/^https:\/\//.test(WEBAPP)) { console.error("WEBAPP_URL https bo'lishi kerak."); process.exit(1); }

const API = `https://api.telegram.org/bot${TOKEN}`;

/* ---------- matnlar ---------- */
const TXT = {
  uz: {
    hello: (n) => `Assalomu alaykum${n ? ", " + n : ""}! 🍲\n\n*${SHOP_NAME}* — qozonda pishirilgan milliy taomlar.\nShahar ichida yetkazib berish *bepul va tez*.\n\nMenyuni ochish uchun pastdagi tugmani bosing.`,
    open: "🍽 Menyuni ochish",
    got: "✅ Buyurtmangiz qabul qilindi!\nOperatorimiz tez orada qo'ng'iroq qiladi.",
    help: "Menyuni ochish uchun /start buyrug'ini yuboring."
  },
  ru: {
    hello: (n) => `Здравствуйте${n ? ", " + n : ""}! 🍲\n\n*${SHOP_NAME}* — национальные блюда из казана.\nДоставка по городу *бесплатно и быстро*.\n\nНажмите кнопку ниже, чтобы открыть меню.`,
    open: "🍽 Открыть меню",
    got: "✅ Заказ принят!\nОператор скоро вам позвонит.",
    help: "Отправьте /start, чтобы открыть меню."
  },
  en: {
    hello: (n) => `Hello${n ? ", " + n : ""}! 🍲\n\n*${SHOP_NAME}* — Uzbek dishes from the qozon.\nDelivery across the city is *free and fast*.\n\nTap the button below to open the menu.`,
    open: "🍽 Open the menu",
    got: "✅ Order received!\nOur operator will call you shortly.",
    help: "Send /start to open the menu."
  }
};
const pickLang = (code) => (code || "").startsWith("ru") ? "ru" : (code || "").startsWith("en") ? "en" : "uz";

/* ---------- Telegram API ---------- */
async function call(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const json = await res.json();
  if (!json.ok) console.error(`[${method}]`, json.description);
  return json;
}

const esc = (s) => String(s == null ? "" : s).replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, (c) => "\\" + c);
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* ---------- buyurtmani chiroyli matnga aylantirish ---------- */
function formatOrder(order, from) {
  const pay = { cash: "Naqd", card: "Karta", click: "Click / Payme" }[order.payment] || order.payment;
  const lines = order.items.map((it, i) =>
    `${i + 1}\\. ${esc(it.name)} × *${it.qty}* — ${esc(money(it.sum))} so'm`);

  const user = from
    ? `${esc([from.first_name, from.last_name].filter(Boolean).join(" "))}` +
      (from.username ? ` \\(@${esc(from.username)}\\)` : "") + ` · id ${from.id}`
    : "—";

  return [
    `🧾 *YANGI BUYURTMA*`,
    ``,
    `👤 *Mijoz:* ${esc(order.customer.name)}`,
    `📞 *Telefon:* ${esc(order.customer.phone)}`,
    `📍 *Manzil:* ${esc(order.customer.address)}`,
    order.customer.note ? `📝 *Izoh:* ${esc(order.customer.note)}` : null,
    `💳 *To'lov:* ${esc(pay)}`,
    ``,
    `*Taomlar:*`,
    ...lines,
    ``,
    `🚚 Yetkazish: *bepul*`,
    `💰 *Jami: ${esc(money(order.total))} so'm*`,
    ``,
    `_Telegram:_ ${user}`
  ].filter(Boolean).join("\n");
}

/* ---------- xabarlarni qayta ishlash ---------- */
async function handle(update) {
  const msg = update.message;
  if (!msg) return;

  const chatId = msg.chat.id;
  const lang = pickLang(msg.from && msg.from.language_code);
  const T = TXT[lang];

  // Mini App dan kelgan buyurtma
  if (msg.web_app_data && msg.web_app_data.data) {
    let order;
    try { order = JSON.parse(msg.web_app_data.data); }
    catch (e) { return call("sendMessage", { chat_id: chatId, text: "⚠️ Buyurtmani o'qib bo'lmadi." }); }

    const Tl = TXT[pickLang(order.lang)] || T;
    await call("sendMessage", { chat_id: chatId, text: Tl.got });

    const text = formatOrder(order, msg.from);
    if (ADMIN) await call("sendMessage", { chat_id: ADMIN, text, parse_mode: "MarkdownV2" });
    else console.log("ADMIN_CHAT_ID yo'q — buyurtma faqat konsolda:\n", text);

    console.log(new Date().toISOString(), "buyurtma:", order.total, "so'm,", order.items.length, "ta pozitsiya");
    return;
  }

  const text = (msg.text || "").trim();

  if (text.startsWith("/start")) {
    return call("sendMessage", {
      chat_id: chatId,
      text: T.hello(msg.from && msg.from.first_name),
      parse_mode: "Markdown",
      reply_markup: {
        keyboard: [[{ text: T.open, web_app: { url: WEBAPP } }]],
        resize_keyboard: true
      }
    });
  }

  if (text === "/id") {
    return call("sendMessage", { chat_id: chatId, text: `chat_id: ${chatId}` });
  }

  return call("sendMessage", { chat_id: chatId, text: T.help });
}

/* ---------- long polling ---------- */
async function main() {
  const me = await call("getMe", {});
  if (!me.ok) { console.error("Token noto'g'ri."); process.exit(1); }
  console.log(`✅ @${me.result.username} ishga tushdi. Mini App: ${WEBAPP}`);
  console.log("   Mijozlar /start yozib, «Menyuni ochish» tugmasi orqali kirishadi.");
  if (!ADMIN) console.warn("⚠️  ADMIN_CHAT_ID belgilanmagan — buyurtmalar konsolga yoziladi. /id bilan o'z id'ingizni oling.");

  // MUHIM: Telegram'da WebApp.sendData FAQAT klaviatura tugmasi orqali
  // ochilgan Mini App'da ishlaydi. Chat menyusi tugmasidan ochilsa,
  // buyurtma jimgina yo'qoladi. Shuning uchun menyu tugmasini o'chirib,
  // yagona ishlaydigan kirish yo'lini qoldiramiz — /start dagi tugma.
  await call("setChatMenuButton", { menu_button: { type: "commands" } });

  let offset = 0;
  for (;;) {
    try {
      const res = await fetch(`${API}/getUpdates?timeout=50&offset=${offset}`);
      const json = await res.json();
      if (json.ok) {
        for (const u of json.result) {
          offset = u.update_id + 1;
          handle(u).catch((e) => console.error("handle:", e.message));
        }
      }
    } catch (e) {
      console.error("polling:", e.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main();
