#!/usr/bin/env node
/* Webhook'ni ro'yxatdan o'tkazish / o'chirish.
   Yoqish:   node bot/set-webhook.js https://loyiha.vercel.app/api/telegram
   O'chirish: node bot/set-webhook.js off        (long polling'ga qaytish uchun)
   Holati:    node bot/set-webhook.js                                        */
"use strict";
require("./env.js")();

const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) { console.error("BOT_TOKEN topilmadi (bot/.env yoki muhit o'zgaruvchisi)."); process.exit(1); }
const API = `https://api.telegram.org/bot${TOKEN}`;
const arg = process.argv[2];

(async () => {
  if (!arg) {
    const r = await (await fetch(`${API}/getWebhookInfo`)).json();
    console.log(JSON.stringify(r.result, null, 2));
    return;
  }
  if (arg === "off") {
    const r = await (await fetch(`${API}/deleteWebhook?drop_pending_updates=false`)).json();
    console.log(r.ok ? "✅ Webhook o'chirildi. Endi `node bot/bot.js` ishlatsangiz bo'ladi." : r.description);
    return;
  }
  if (!/^https:\/\//.test(arg)) { console.error("Manzil https:// bilan boshlanishi kerak."); process.exit(1); }

  const secret = process.env.TG_WEBHOOK_SECRET || "";
  const body = { url: arg, allowed_updates: ["message"] };
  if (secret) body.secret_token = secret;

  const r = await (await fetch(`${API}/setWebhook`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  })).json();

  if (!r.ok) { console.error("❌", r.description); process.exit(1); }
  console.log("✅ Webhook o'rnatildi:", arg);
  if (!secret) console.log("   Maslahat: TG_WEBHOOK_SECRET qo'ysangiz xavfsizroq bo'ladi.");

  // sendData ishlashi uchun chat menyusi tugmasi o'chirilgan bo'lishi kerak
  await fetch(`${API}/setChatMenuButton`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ menu_button: { type: "commands" } })
  });
  console.log("   Chat menyusi tugmasi o'chirildi (buyurtma faqat klaviatura tugmasidan ketadi).");
})();
