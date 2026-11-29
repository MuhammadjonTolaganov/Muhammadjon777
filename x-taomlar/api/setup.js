/* ============================================================
   Webhook'ni o'rnatish / tekshirish uchun yordamchi endpoint.

   Nega kerak: @BotFather'da token revoke qilinsa, Telegram webhook'ni
   ham o'chiradi. Uni qayta ulash uchun token kerak — lekin token allaqachon
   Vercel'da BOT_TOKEN sifatida turibdi, shuning uchun ilovaning o'zi
   qila oladi. Tokenni hech kimga ko'rsatish shart emas.

   Ishlatish (brauzerda oching):
     /api/setup?key=<TG_WEBHOOK_SECRET>          — holatni ko'rsatadi
     /api/setup?key=<TG_WEBHOOK_SECRET>&set=1    — webhook'ni o'rnatadi

   key to'g'ri bo'lmasa hech narsa qaytarmaydi.
   ============================================================ */
"use strict";

module.exports = async function handler(req, res) {
  const secret = process.env.TG_WEBHOOK_SECRET;
  const token  = process.env.BOT_TOKEN;

  if (!secret || !token) {
    return res.status(500).json({ ok: false, error: "BOT_TOKEN yoki TG_WEBHOOK_SECRET sozlanmagan" });
  }

  const url = new URL(req.url, "https://x");
  if (url.searchParams.get("key") !== secret) {
    return res.status(404).send("Not found");
  }

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const hook = `https://${host}/api/telegram`;
  const API  = `https://api.telegram.org/bot${token}`;

  const call = async (method, body) => {
    const r = await fetch(`${API}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    return r.json();
  };

  const out = {};

  const me = await call("getMe");
  out.bot = me.ok ? "@" + me.result.username : "token ishlamayapti: " + me.description;
  if (!me.ok) return res.status(200).json(out);

  if (url.searchParams.get("set")) {
    const set = await call("setWebhook", {
      url: hook,
      secret_token: secret,
      allowed_updates: ["message"],
      drop_pending_updates: true
    });
    out.setWebhook = set.ok ? "✅ o'rnatildi" : "❌ " + set.description;

    // sendData faqat klaviatura tugmasidan ishlaydi — menyu tugmasini o'chiramiz
    await call("setChatMenuButton", { menu_button: { type: "commands" } });
  }

  const info = await call("getWebhookInfo");
  if (info.ok) {
    out.webhook = {
      url: info.result.url || "(bo'sh)",
      kutayotgan: info.result.pending_update_count,
      oxirgi_xato: info.result.last_error_message || "yo'q"
    };
  }
  out.kerakli_url = hook;

  return res.status(200).json(out);
};
