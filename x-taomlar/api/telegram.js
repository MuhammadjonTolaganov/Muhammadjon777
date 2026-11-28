/* ============================================================
   Telegram webhook — Vercel serverless funksiya.
   Manzili: https://<loyiha>.vercel.app/api/telegram
   Vercel'da quyidagi Environment Variables kerak:
     BOT_TOKEN        — @BotFather bergan token (majburiy)
     ADMIN_CHAT_ID    — buyurtmalar tushadigan chat (botga /id yozing)
     TG_WEBHOOK_SECRET— ixtiyoriy, lekin tavsiya etiladi
     SHOP_NAME        — ixtiyoriy, standart: X Taomlar
     WEBAPP_URL       — ixtiyoriy; berilmasa so'rov host'idan olinadi
   ============================================================ */
"use strict";

const { createBot } = require("../bot/core.js");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("X Taomlar webhook ishlayapti.");
  }

  const secret = process.env.TG_WEBHOOK_SECRET;
  if (secret && req.headers["x-telegram-bot-api-secret-token"] !== secret) {
    return res.status(401).json({ ok: false });
  }

  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.error("BOT_TOKEN sozlanmagan");
    return res.status(200).json({ ok: true });   // Telegram qayta urinmasin
  }

  // WEBAPP_URL berilmasa — shu deploy manzilining o'zi
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const webapp = process.env.WEBAPP_URL || (host ? `https://${host}/` : null);

  const bot = createBot({
    token,
    admin: process.env.ADMIN_CHAT_ID,
    shopName: process.env.SHOP_NAME,
    webapp
  });

  try {
    let body = req.body;
    if (typeof body === "string") body = JSON.parse(body);
    await bot.handle(body, webapp);
  } catch (e) {
    console.error("webhook:", e && e.message);
  }

  // Telegram har doim 200 kutadi — aks holda update'ni qayta yuboraveradi
  return res.status(200).json({ ok: true });
};
