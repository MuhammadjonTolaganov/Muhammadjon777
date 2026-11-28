# X Taomlar — Telegram Mini App

Milliy taomlar sotadigan Telegram Mini App. Uch tilda: **o‘zbekcha, ruscha, inglizcha**.
Yetkazib berish shahar ichida bepul.

> Nom vaqtinchalik — `X Taomlar`. O‘zgartirish uchun pastdagi **Nomni almashtirish** bo‘limiga qarang.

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

**Mini App uchun — GitHub Pages.** Bepul, repo allaqachon bor, sozlash 3 ta klik.
Netlify, Vercel, Cloudflare Pages ham xuddi shunday ishlaydi.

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

## 1-qadam. Saytni joylashtirish

Telegram Mini App faqat **HTTPS** manzilni qabul qiladi.

**GitHub Pages (eng oson):**

```bash
git add x-taomlar && git commit -m "X Taomlar mini app" && git push
```

Keyin GitHub’da: `Settings → Pages → Source: Deploy from a branch`, branch’ni tanlang.
Manzil shunday bo‘ladi:

```
https://<foydalanuvchi>.github.io/Muhammadjon777/x-taomlar/
```

Vercel yoki Netlify’ga ham shu papkani tashlasangiz bo‘ladi.

## 2-qadam. Botni sozlash

```bash
cp bot/.env.example bot/.env
```

`bot/.env` ichini to‘ldiring:

```
BOT_TOKEN=@BotFather bergan token
WEBAPP_URL=https://... (1-qadamdagi manzil)
ADMIN_CHAT_ID=
SHOP_NAME=X Taomlar
```

Botni ishga tushiring:

```bash
node bot/bot.js
```

Botga `/id` yozing — u sizning `chat_id`ingizni qaytaradi. Uni `ADMIN_CHAT_ID`ga yozing va botni qayta ishga tushiring. Shundan keyin har bir buyurtma sizga xabar bo‘lib keladi.

**Muhim:** `bot/.env` fayli `.gitignore`da — token hech qachon git’ga tushmaydi. Token chatga yoki skrinshotga tushib qolsa, @BotFather’da `/revoke` qilib yangisini oling.

## 3-qadam. @BotFather sozlamalari

1. `/mybots` → botingiz → **Bot Settings → Menu Button** → `WEBAPP_URL`ni kiriting
   (`bot.js` buni o‘zi ham qiladi, lekin qo‘lda qo‘yib qo‘ygan ma’qul)
2. `/setdescription`, `/setabouttext`, `/setuserpic` — bot profilini to‘ldiring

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
