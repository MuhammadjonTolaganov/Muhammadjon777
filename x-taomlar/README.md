# X Taomlar — Telegram Mini App

Milliy taomlar sotadigan Telegram Mini App. Uch tilda: **o‘zbekcha, ruscha, inglizcha**.
Yetkazib berish shahar ichida bepul.

> Nom vaqtinchalik — `X Taomlar`. O‘zgartirish uchun pastdagi **Nomni almashtirish** bo‘limiga qarang.

## Hozirgi holat — ishlab turibdi

| Nima | Holati | Manzil |
|---|---|---|
| Mini App | ✅ 24/7 | https://muhammadjon777-x-taomlar.vercel.app |
| Mini App (zaxira) | ✅ 24/7 | https://muhammadjontolaganov.github.io/Muhammadjon777/x-taomlar/ |
| Bot | ✅ 24/7 | Vercel webhook, `/api/telegram` |
| Avtomatik nashr | ✅ | `main`ga push → Vercel va `gh-pages` yangilanadi |

Server yo'q, oylik to'lov yo'q, kompyuter yopiq bo'lsa ham ishlaydi.

### Webhook buzilsa

@BotFather'da token **revoke** qilinsa, Telegram webhook'ni ham o'chiradi —
bot javob bermay qoladi. Tiklash uchun `BOT_TOKEN` ni Vercel'da yangilang,
Redeploy qiling va shu havolani oching:

```
/api/setup?key=<TG_WEBHOOK_SECRET>&set=1
```

Tokenni hech qayerga yozish shart emas — endpoint uni Vercel'dagi
`BOT_TOKEN` dan oladi. `&set=1` siz ochsangiz faqat holatni ko'rsatadi.

### Hali qilinmagan

- **Haqiqiy to'lov yo'q.** «Click / Payme» shunchaki mijozning tanlovi,
  pul o'tmaydi. Buning uchun provayder bilan shartnoma va alohida ulanish kerak.
- **Rasmlar Wikimedia'dan.** `bifteks` va `kotlet` eng kuchsizi. Oshxonaning
  o'z fotolari (900×675) ancha yaxshi chiqadi.
- **Buyurtmalar saqlanmaydi.** Faqat Telegram xabari sifatida keladi. Tarix
  kerak bo'lsa, `bot/core.js` dagi buyurtma qismiga baza qo'shiladi.

## Nimalar bor

- 11 ta taomli menyu, har biri rasm, tavsif, narx va qo‘shimchalari bilan
- Kategoriyalar, jonli qidiruv
- Taom tafsiloti (pastki varaq), soni bilan savatga qo‘shish
- Savat localStorage’da saqlanadi — ilova yopilsa ham yo‘qolmaydi
- Buyurtma formasi: ism, telefon (+998 maskasi), manzil, izoh, to‘lov turi
- Buyurtma `WebApp.sendData` orqali botga JSON bo‘lib yuboriladi
- Botda buyurtma chiroyli xabarga aylanib admin chatga tushadi

Qurilish bosqichi yo‘q — oddiy HTML, CSS va JS. Har qanday statik hostingda ishlaydi.

## Fayllar

```
x-taomlar/
├─ index.html
├─ assets/
│  ├─ css/app.css
│  ├─ js/menu.js       ← taomlar va NARXLAR shu yerda
│  ├─ js/i18n.js       ← interfeys tarjimalari
│  ├─ js/app.js        ← mantiq
│  └─ img/             ← rasmlar (webp)
└─ bot/
   ├─ bot.js           ← Telegram bot (kutubxonasiz, Node 18+)
   └─ .env.example     ← sozlama namunasi
```

## Qayerga joylashtirish kerak

Ikkita **alohida** narsa bor va ular bir joyda turishi shart emas.

| | Nima | Nima kerak |
|---|---|---|
| **Mini App** | `index.html` + `assets/` | HTTPS manzil. Statik fayllar, server kerak emas |
| **Bot** | `bot/bot.js` | O'chmaydigan Node jarayoni. Long polling — **domen, HTTPS va ochiq port kerak emas** |

**Eng oson yo'l — Vercel.** Mini App ham, bot ham bitta joyda turadi va
kompyuteringiz o'chiq bo'lsa ham **24/7 ishlaydi**. Bot bu holda webhook
rejimida (`api/telegram.js`) ishlaydi, uzluksiz jarayon kerak emas.
Quyidagi "Vercel'ga joylashtirish" bo'limiga qarang.

Faqat Mini App kerak bo'lsa — GitHub Pages, Netlify, Cloudflare Pages ham bo'ladi.

**Bot uchun:**

| Variant | Narx | Kimga |
|---|---|---|
| O'z kompyuteringiz | bepul | Sinash uchun. Kompyuter o'chsa bot ham o'chadi |
| Oracle Cloud Free Tier | bepul | Ro'yxatdan o'tish qiyinroq, lekin umrbod bepul VPS |
| Render / Railway | bepul–$5 | Eng oson deploy, karta so'rashi mumkin |
| Hetzner / Contabo VPS | €4–5/oy | Eng ishonchli. Bot uchun eng kichik tarif yetadi |
| ps.uz / ahost.uz | mahalliy | To'lov so'mda qulay bo'lsa |

Bot juda kam resurs yeydi — 1 yadro, 512 MB xotira bemalol yetadi.

VPS'da uzluksiz ishlashi uchun:

```bash
sudo npm i -g pm2 && pm2 start bot/bot.js --name xtaomlar && pm2 save && pm2 startup
```

## Vercel'ga joylashtirish (24/7, server kerak emas)

Bot ikki rejimda ishlay oladi va kodi bitta:

| Rejim | Fayl | Qayerda |
|---|---|---|
| **Webhook** | `api/telegram.js` | Vercel. Telegram o'zi so'rov yuboradi, jarayon kutib turmaydi |
| **Long polling** | `bot/bot.js` | Kompyuter yoki VPS. Uzluksiz ishlab turishi kerak |

Ikkalasi bir vaqtda ishlamaydi — Telegram bittasini tanlaydi.

### 1. Deploy

1. [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo'ni import qiling
2. **Root Directory** ni `x-taomlar` qilib belgilang ← buni o'tkazib yubormang
3. Framework Preset: **Other**, Build Command bo'sh
4. **Deploy**

Manzilingiz: `https://<loyiha>.vercel.app/` — bu Mini App'ning o'zi.

### 2. Sozlamalar

Vercel'da **Settings → Environment Variables**:

| Nomi | Qiymati |
|---|---|
| `BOT_TOKEN` | @BotFather bergan token |
| `TG_WEBHOOK_SECRET` | o'zingiz o'ylab topgan maxfiy so'z |
| `SHOP_NAME` | X Taomlar |

`ADMIN_CHAT_ID` ni hozir qoldiring — 4-qadamda qo'shasiz.
Qo'shgach **Deployments → Redeploy** bosing (yangi o'zgaruvchilar shunda kuchga kiradi).

### 3. Webhook'ni ulash

Brauzerda bir marta oching (`<TOKEN>` va `<SECRET>` ni o'zingiznikiga almashtiring):

```
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<loyiha>.vercel.app/api/telegram&secret_token=<SECRET>
```

`{"ok":true}` chiqsa — bo'ldi. Token brauzer tarixida qolishini istamasangiz,
`bot/.env` ni to'ldirib shu buyruqni ishlating:

```bash
node bot/set-webhook.js https://<loyiha>.vercel.app/api/telegram
```

### 4. Admin chatni ulash

Botga `/id` yozing — raqamni qaytaradi. Uni Vercel'da `ADMIN_CHAT_ID`
o'zgaruvchisiga yozing va **Redeploy** qiling. Shundan keyin har bir
buyurtma sizga xabar bo'lib keladi.

### 5. Tekshirish

Botga `/start` → **«🍽 Menyuni ochish»** tugmasi chiqadi → bosing →
taom tanlab buyurtma bering. Admin chatga xabar tushishi kerak.

> **Diqqat:** Vercel'ning bepul Hobby tarifi notijorat loyihalar uchun.
> Oshxona haqiqatan ishlay boshlaganda Pro tarifga ($20/oy) o'tasiz yoki
> arzon VPS'ga ko'chasiz — kod o'zgarmaydi, faqat `bot/bot.js` ni
> ishlatasiz va `node bot/set-webhook.js off` qilasiz.

## Kompyuter yoki VPS'da ishga tushirish

Vercel ishlatmasangiz — bot long polling rejimida ishlaydi. Mini App'ning
fayllari baribir biror HTTPS manzilda turishi kerak (GitHub Pages, Netlify,
Cloudflare Pages — bari bo'ladi).

```bash
cp bot/.env.example bot/.env
```

`bot/.env` ni to'ldiring:

```
BOT_TOKEN=@BotFather bergan token
WEBAPP_URL=https://... (Mini App manzili)
ADMIN_CHAT_ID=
SHOP_NAME=X Taomlar
```

Oldin webhook qo'ygan bo'lsangiz, uni o'chiring — aks holda polling ishlamaydi:

```bash
node bot/set-webhook.js off
```

Botni ishga tushiring:

```bash
node bot/bot.js
```

Botga `/id` yozing — `chat_id`ingizni qaytaradi. Uni `ADMIN_CHAT_ID`ga yozib,
botni qayta ishga tushiring.

VPS'da uzluksiz ishlashi uchun `pm2` ishlating (buyrug'i yuqorida).

## @BotFather sozlamalari

`/mybots` → botingiz → `/setdescription`, `/setabouttext`, `/setuserpic` bilan
profilni to'ldiring.

> **Menu Button qo'ymang.** Telegram'da `WebApp.sendData` faqat **klaviatura
> tugmasi** orqali ochilgan Mini App'da ishlaydi. Chat menyusi tugmasidan
> ochilsa, buyurtma jimgina yo'qoladi. Shuning uchun bot ishga tushganda menyu
> tugmasini o'zi o'chiradi, mijozlar esa `/start` dagi
> **«🍽 Menyuni ochish»** tugmasidan kirishadi.
>
> Agar baribir menyu tugmasidan ochilsa, ilova buyurtmani yo'qotmaydi: savatni
> qaytarib, nima qilish kerakligini yozib ko'rsatadi.

## Narx va taomlarni o‘zgartirish

Hammasi bitta faylda: `assets/js/menu.js`

```js
{
  id: "toy-oshi", cat: "osh", price: 45000, img: "assets/img/toy-oshi.webp",
  tag: "hit",                       // "hit" | "new" | o'chirib tashlang
  name: { uz: "To'y oshi", ru: "Той ош", en: "Wedding pilaf" },
  desc: { uz: "...", ru: "...", en: "..." },
  set:  SET.salat                   // qo'shimchalar
}
```

- **Narx:** `price` — so‘mda, butun son (45000)
- **Yangi taom:** ro‘yxatga shunday obyekt qo‘shing, rasmni `assets/img/` ga tashlang
- **Telefon, ish vaqti, yetkazish vaqti:** fayl boshidagi `RESTAURANT` obyektida

### Nomni almashtirish

1. `assets/js/menu.js` → `RESTAURANT.name`
2. `index.html` → `<title>` va `.brand__mark` ichidagi matn
3. `bot/.env` → `SHOP_NAME`

## Ranglar

`assets/css/app.css` boshidagi `:root` ichida:

| O‘zgaruvchi | Rang | Ma’nosi |
|---|---|---|
| `--qozon` | `#1E1512` | qozon qoraligi — matn va chrome |
| `--non` | `#FDF6E9` | non kremi — fon |
| `--zira` | `#E2A33C` | zira oltini — asosiy urg‘u |
| `--anor` | `#B3301F` | anor qizili — narx va teglar |
| `--kabud` | `#17557C` | Samarqand kabudi — yetkazish |

## Buyurtma JSON formati

`WebApp.sendData` shu ko‘rinishda yuboradi:

```json
{
  "v": 1,
  "lang": "uz",
  "customer": { "name": "...", "phone": "+998 90 123 45 67", "address": "...", "note": "" },
  "payment": "cash",
  "items": [ { "id": "toy-oshi", "name": "To'y oshi", "qty": 2, "price": 45000, "sum": 90000 } ],
  "total": 90000,
  "delivery": 0,
  "createdAt": "2026-11-28T10:00:00.000Z"
}
```

Buni o‘z CRM yoki bazangizga ulash uchun `bot/bot.js` ichidagi `handle()` funksiyasiga qo‘shing.

## Rasmlar

Barcha fotolar Wikimedia Commons’dan olingan va bir xil formatga keltirilgan
(taomlar 900×675, kategoriyalar 220×220, hero 1200×845 — bir xil iliq ohangda).
Muallif va litsenziyalar ilovaning **Biz haqimizda** bo‘limida ko‘rsatilgan.
O‘z fotolaringizni qo‘yganingizda shu o‘lchamlarda saqlasangiz, ko‘rinish buzilmaydi.

## Brauzerda sinash

```bash
python3 -m http.server 8000
```

So‘ng `http://localhost:8000` ga kiring. Telegram tashqarisida ham to‘liq ishlaydi,
faqat buyurtma yuborilmaydi (`sendData` faqat Telegram ichida ishlaydi).
