#!/usr/bin/env node
/* ============================================================
   X TAOMLAR — bot, long polling (kompyuter yoki VPS uchun).
   Vercel'da ishlatmoqchi bo'lsangiz — api/telegram.js webhook'ini
   ishlating, bu fayl u yerda ishlamaydi.

   Ishga tushirish:  node bot/bot.js
   ============================================================ */
"use strict";
require("./env.js")();

const { createBot } = require("./core.js");

const TOKEN  = process.env.BOT_TOKEN;
const WEBAPP = process.env.WEBAPP_URL;
const ADMIN  = process.env.ADMIN_CHAT_ID;

if (!TOKEN)  { console.error("❌ BOT_TOKEN topilmadi. bot/.env faylini to'ldiring."); process.exit(1); }
if (!WEBAPP) { console.error("❌ WEBAPP_URL topilmadi (https:// bilan boshlanishi shart)."); process.exit(1); }
if (!/^https:\/\//.test(WEBAPP)) { console.error("❌ WEBAPP_URL https bo'lishi kerak."); process.exit(1); }

const bot = createBot({ token: TOKEN, webapp: WEBAPP, admin: ADMIN, shopName: process.env.SHOP_NAME });

async function main() {
  const me = await bot.call("getMe", {});
  if (!me.ok) { console.error("❌ Token noto'g'ri."); process.exit(1); }

  // Webhook qo'yilgan bo'lsa polling ishlamaydi — tekshirib ogohlantiramiz
  const wh = await bot.call("getWebhookInfo", {});
  if (wh.ok && wh.result && wh.result.url) {
    console.error(`❌ Botda webhook o'rnatilgan: ${wh.result.url}`);
    console.error("   Polling uchun avval o'chiring:  node bot/set-webhook.js off");
    process.exit(1);
  }

  console.log(`✅ @${me.result.username} ishga tushdi. Mini App: ${WEBAPP}`);
  console.log("   Mijozlar /start yozib, «Menyuni ochish» tugmasi orqali kirishadi.");
  if (!ADMIN) console.warn("⚠️  ADMIN_CHAT_ID yo'q — buyurtmalar konsolga yoziladi. Botga /id yozing.");

  // MUHIM: WebApp.sendData faqat klaviatura tugmasi orqali ochilgan Mini App'da
  // ishlaydi. Chat menyusi tugmasidan ochilsa buyurtma jimgina yo'qoladi.
  await bot.call("setChatMenuButton", { menu_button: { type: "commands" } });

  let offset = 0;
  for (;;) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${TOKEN}/getUpdates?timeout=50&offset=${offset}`);
      const json = await res.json();
      if (json.ok) {
        for (const u of json.result) {
          offset = u.update_id + 1;
          bot.handle(u).catch((e) => console.error("handle:", e.message));
        }
      } else {
        console.error("getUpdates:", json.description);
        await new Promise((r) => setTimeout(r, 3000));
      }
    } catch (e) {
      console.error("polling:", e.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main();
