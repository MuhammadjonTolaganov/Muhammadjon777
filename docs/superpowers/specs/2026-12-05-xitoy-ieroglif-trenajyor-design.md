# Xitoy ieroglif trenajyori — dizayn hujjati

Sana: 2026-12-05
Holati: tasdiqlash kutilmoqda

---

## 1. Nima uchun bu kerak (intent)

Muhammadjon xitoy tilini o'rganyapti. Pinyin va tarjima xotirada qoladi,
**ieroglifning o'zi qolmayapti** — ayniqsa yozilishi. Chiziqlar ko'p,
shakllar bir-biriga o'xshash, tartibsiz so'ralganda esga tushmaydi.

Uning o'z gapi: *"qo'lim eslashini xohlayman"* — ya'ni miya eslamaganda
ham qo'l harakati o'zi chiqib kelsin. Bu mushak xotirasi, va unga
**yozish mashqi** kerak, tanish mashqi emas.

Mashq vaqti — **kechqurun**.

### Muvaffaqiyat nimada

Bir oydan keyin: tanish bo'lmagan tartibda so'ralgan 20 ta ieroglifning
kamida 15 tasini qog'ozga to'g'ri chiziq tartibi bilan yoza olish.
Va ilovani har kuni kechqurun ochishni o'zi xohlashi.

---

## 2. Goals / Non-goals / Anti-goals

### Goals
1. Ieroglifni **barmoq bilan chizib** mashq qilish, har bir chiziq
   to'g'ri tartibda ekanini tekshirish bilan.
2. Yangi ieroglif chiqqanda **yozilish tartibini animatsiya** qilib ko'rsatish.
3. Ieroglifni **komponentlarga ajratib** ko'rsatish (妈 = 女 + 马) — rasm
   sifatida emas, konstruktor sifatida yodlash uchun.
4. Har bir so'zning **to'g'ri talaffuzini** eshitish (noto'g'ri yodlab
   qo'ymaslik uchun).
5. Foydalanuvchi **o'z so'zlarini qo'sha olishi**, ularni **dars bo'yicha**
   guruhlashi, keyin "5-dars so'zlarini ber" deyishi.
6. **Takrorlash jadvali** (spaced repetition) — qaysi so'z qachon
   so'ralishini tizim o'zi hal qiladi.
7. Kechqurun **eslatma** kelishi.

### Non-goals (bu versiyada qilinmaydi)
- Anki o'rnini bosish. Bu bitta aniq muammoga qaratilgan vosita.
- Ko'p foydalanuvchi, ijtimoiy funksiyalar, so'z to'plamlarini ulashish.
- An'anaviy (traditional) ieroglif. Faqat soddalashtirilgan (simplified).
- Qo'lyozmani rasmga olib taniydigan OCR. Chiziq tekshiruvi buni qoplaydi.
- To'lov, obuna, monetizatsiya.
- Grammatika darsliklari, talaffuz nazariyasi, ton mashqlari (alohida mavzu).

### Anti-goals (bular bo'lsa, loyiha ishlamagan hisoblanadi)
- **Ieroglifni rasm sifatida yodlashga majburlash.** Komponentlar
  ko'rsatilmasa, ilova mavjud muammoni takrorlaydi, xolos.
- **So'z qo'shish zerikarli bo'lishi.** 20 ta so'z kiritish 20 daqiqa
  olsa, ilova bir haftadan keyin tashlab yuboriladi. Kiritish tez
  bo'lishi shart.
- **Kompyuter talab qilishi.** Mashq telefonda, karavotda, kechqurun
  bo'ladi. Sichqoncha bilan chizish — qo'l xotirasini bermaydi.

---

## 3. Cheklovlar (constraints)

| Cheklov | Izoh |
|---|---|
| Chizish faqat telefonda ma'noli | Dizayn **mobile-first**, kompyuter ikkinchi darajali |
| Telegram ichidagi brauzer cheklangan | Mikrofon kafolatlanmagan → 2-bosqichda hisobga olinadi |
| Vercel Hobby — notijorat | Hozircha yetadi; tijorat bo'lsa Pro yoki VPS |
| Vercel Hobby cron — kuniga 1 marta | Bitta kechki eslatmaga aynan yetadi |
| Foydalanuvchi dasturchi emas | So'z qo'shish, dars yaratish — kod emas, interfeys orqali |
| Repoda ishlaydigan naqsh bor | `x-taomlar` — undan chetga chiqish asossiz bo'lmasin |

---

## 4. Hozirgi holat — repoda nima bor

`/home/user/Muhammadjon777` ichida:

- `lesson-1` … `lesson-10`, `Lesson-7` — SQL uy vazifalari. **Bu loyihaga
  aloqasi yo'q.** (Yon eslatma: `Lesson-7` va `lesson-7` ikkalasi ham bor —
  katta/kichik harf tufayli ikkilanish; alohida tozalanadi.)
- `x-taomlar/` — **ishlab turgan Telegram Mini App**. Aynan bizga kerak
  bo'lgan naqsh:
  - Vanilla HTML/CSS/JS, **build bosqichi yo'q**
  - Vercel'da joylashgan, Root Directory = `x-taomlar`
  - Bot ikki rejimda: `api/telegram.js` (webhook) va `bot/bot.js` (polling),
    mantiq umumiy `bot/core.js` da
  - Env o'zgaruvchilar Vercel'da, `.env` git'ga tushmaydi
  - `WebApp.sendData` faqat klaviatura tugmasidan ochilganda ishlaydi —
    bu tuzoq README'da yozib qo'yilgan

**Yangi loyiha shu naqshni takrorlaydi**, lekin bitta jiddiy farq bilan:
`x-taomlar` da ma'lumot saqlanmaydi (README'da ochiq yozilgan:
"Buyurtmalar saqlanmaydi"). Bizda esa so'zlar, darslar va takrorlash
jadvali **saqlanishi shart** → baza kerak.

---

## 5. Ko'rib chiqilgan yo'llar (approaches)

Suhbatda uchta yo'l ko'rildi:

| Yo'l | Mohiyati | Nega tanlanmadi / tanlandi |
|---|---|---|
| **A. Mini App markazda** | Hamma mashq bitta veb-oynada; bot faqat eshik va eslatma | **TANLANDI.** Asosiy ehtiyoj (chizish + animatsiya + audio) baribir veb-oynada. Bitta kod, bitta dizayn |
| B. Chatda drill, Mini App faqat chizishga | So'z kartalari Telegram xabari sifatida | Ikkita interfeys, ikki barobar ish. Fokus yozishda — baribir doim oyna ochiladi |
| C. Telegramsiz oddiy sayt | Faqat veb | Eslatma yo'q, odat shakllanmaydi. Kechki mashq uchun yaroqsiz |

Keyin alohida savol ko'tarildi: **sayt / Mini App / native ilova?**

Javob: Telegram Mini App — bu **oddiy veb-saytning o'zi**, Telegram uni
o'z oynasida ochadi. Shuning uchun bu "yo yoki yo" emas.

**Qaror: bitta veb-ilova yoziladi va Telegramga ulanadi.** Telegram
bepul eslatma va avtomatik login beradi; sayt esa Telegramdan mustaqil
qolaveradi. Native ilova rad etildi: 3-4 barobar ko'p mehnat, $99/yil
Apple, App Store kutishi — bularning hech biriga sabab yo'q.

**Muhim shart (foydalanuvchi bilan kelishilgan):** ma'lumot bazasi
Telegram ID ga bog'lab tashlanmaydi. Foydalanuvchi alohida yoziladi,
Telegram shunchaki kirish usullaridan biri bo'ladi.

---

## 6. Bosqichlarga bo'lish

Foydalanuvchi bilan kelishildi: hammasi birdan emas.

**1-bosqich (shu hujjat qamrab oladi):** yozish mashqining to'liq ishlashi.
**2-bosqich (keyin, alohida):** AI suhbat, gap tuzish, talaffuzni tekshirish.

1-bosqich o'zi yakka holda foydali bo'lishi shart — bir hafta ishlatib
ko'rib, keyin ustiga qo'shiladi.

---

## 7. 1-bosqich — nima quriladi

### 7.1 So'z qo'shish

Ikki yo'l:

1. **Bitta-bitta forma:** ieroglif, pinyin, tarjima, dars.
2. **Ro'yxatni yopishtirish (bulk paste)** — asosiy yo'l. Har qator bitta so'z:

```
妈妈   māma    ona
爸爸   bàba    ota
老师   lǎoshī  o'qituvchi
```

Ajratgich: tab yoki 2+ probel. Yopishtirilgach jadval ko'rinishida
ko'rsatiladi, foydalanuvchi tasdiqlashdan oldin tuzatadi.

*Nega bu muhim:* anti-goal'da yozilgan — kiritish zerikarli bo'lsa,
loyiha o'ladi. 20 ta so'z 1 daqiqada kirishi kerak.

### 7.2 Darslar

So'z `dars` yorlig'iga ega ("5-dars", "HSK1 oziq-ovqat" — matn, erkin).
Bosh ekranda darslar ro'yxati, har birida: nechta so'z, nechtasi bugun
takrorlanishi kerak.

"5-dars so'zlarini ber" → o'sha darsdan sessiya boshlanadi.

### 7.3 Mashq sessiyasi

Har bir so'z uchun **ikkita alohida karta** (Anki usuli):

| Karta turi | Savol | Javob |
|---|---|---|
| **Tanish** (recognition) | 妈妈 ko'rsatiladi | pinyin + tarjimani eslash |
| **Yozish** (production) | "ona / māma" ko'rsatiladi | ieroglifni **chizish** |

**Muhim: yozish kartasi so'zga emas, BELGIGA biriktiriladi.** 1-bo'limdagi
muvaffaqiyat mezoni belgilar haqida ("20 ta ieroglifning 15 tasi"), va
妈 bir nechta so'zda uchraydi. Agar karta so'zga bog'lansa, bir xil belgi
qayta-qayta mashq qilinadi va "men nechta belgi bilaman" degan savolga
javob bo'lmaydi.

Shuning uchun:
- **Tanish kartasi** → so'zga (妈妈 → māma, ona)
- **Yozish kartasi** → har bir noyob belgiga (妈 alohida, 爸 alohida)

Ikki belgili yangi so'z qo'shilsa va bitta belgi allaqachon o'rganilgan
bo'lsa, faqat yangisi yozish navbatiga tushadi.

Ikkalasi **alohida jadval bo'yicha** boradi — chunki qiyinligi har xil.
Yozish kartasi odatda ancha orqada yuradi, va bu normal.

Fokus yozishda: standart sessiyada yozish kartalari ustunlik qiladi.

### 7.4 Yozish ekrani (asosiy ekran)

Matn eskizi:

```
┌─────────────────────────────┐
│  ona                        │   ← tarjima
│  māma            🔊         │   ← pinyin + talaffuz tugmasi
├─────────────────────────────┤
│                             │
│      ┌───────────┐          │
│      │  ┊     ┊  │          │   ← chizish maydoni
│      │ ┈┈┼┈┈┈┈┼┈ │          │     (米字格 yo'naltiruvchi chiziqlar)
│      │  ┊     ┊  │          │
│      └───────────┘          │
│         1 / 2  ieroglif     │
│                             │
├─────────────────────────────┤
│  [ ko'rsat ]   [ o'tkazish ]│
└─────────────────────────────┘
```

- Barmoq bilan chiziladi. Har bir chiziq **darhol** tekshiriladi.
- To'g'ri → chiziq joyiga tushadi va qoladi.
- Xato → qizarib yo'qoladi; 3 marta xato bo'lsa, o'sha chiziq
  animatsiya bo'lib ko'rsatiladi.
- "ko'rsat" → to'liq yozilish tartibi animatsiyasi.

Chiziq tekshiruvi tugagach — natija ekrani:

```
┌─────────────────────────────┐
│          妈                 │
│         māma · ona          │
│  ─────────────────────────  │
│  Tarkibi:                   │
│     女  (ayol)  — ma'no     │
│     马  (ot, mǎ) — tovush   │
│  ─────────────────────────  │
│  [ qiyin ]  [ o'rtacha ]    │
│         [ oson ]            │
└─────────────────────────────┘
```

Komponent bo'limi — **majburiy qism**, anti-goal shu yerda hal bo'ladi.

**Xato soni bahoni cheklaydi.** Hanzi Writer har bir kartada nechta xato
bo'lganini qaytaradi. Agar 3+ xato bo'lsa, "oson" tugmasi o'chiriladi;
0 xato bo'lsa "oson" oldindan tanlab qo'yiladi.

Sababi 1-bo'limda: *qo'l eslasin*. Agar 12 marta adashib, keyin "oson"
bosib yuborilsa, jadval haqiqatdan uzilib ketadi va chiziq tekshiruvining
ma'nosi qolmaydi. Baho baribir foydalanuvchiniki — faqat chegara qo'yiladi.

### 7.5 Takrorlash jadvali (SRS)

**SM-2 ning soddalashtirilgan varianti** (Anki'ning klassik algoritmi).
Uchta javob tugmasi: qiyin / o'rtacha / oson.

Nega SM-2: tushunarli, oldindan aytib bo'ladigan, kam kod. FSRS yaxshiroq,
lekin murakkab — kerak bo'lsa keyin almashtiriladi (interfeys o'zgarmaydi).

Yangi so'z: bugun → 1 kun → 3 kun → 7 kun → … (javobga qarab).

### 7.6 Eslatma

Vercel Cron, kuniga bir marta, Toshkent vaqti bilan kechqurun
(masalan 20:00 = 15:00 UTC). Bot xabar yuboradi:

> Kechki mashq vaqti. Bugun **12 ta** so'z kutyapti.
> [ Mashqni ochish ]

**1-bosqichda soat qat'iy: 20:00 Toshkent.** Vercel Hobby cron kuniga bir
marta ishlaydi va aniq daqiqani kafolatlamaydi — demak interfeysdan
ixtiyoriy soat tanlash texnik jihatdan bajarilmaydi. O'zgartirish
`vercel.json` orqali.

`users.tz` va `users.remind_at` ustunlari baribir qo'shiladi — keyin
tashqi rejalashtiruvchi yoki Pro tarif bilan ishga tushadi.

### 7.8 Sessiya siyosati (navbat)

Bular algoritm koeffitsiyenti emas, kundalik tajribani belgilaydigan
qarorlar — shuning uchun hujjatda qayd etiladi:

| Qoida | Qiymat | Nega |
|---|---|---|
| Kuniga yangi so'z | 10 ta (sozlanadi) | Butun darslikni yopishtirsa, ertasiga 200 karta tushmasligi uchun |
| Sessiya hajmi | muddati kelganlar + 10 yangi, jami 60 tagacha | Kechqurun 10-15 daqiqa |
| Yozish/tanish nisbati | yozish birinchi, tanish qoldiq vaqtda | Fokus yozishda |
| Navbat bo'sh bo'lsa | "erkin mashq" rejimi taklif qilinadi | Ikkinchi kuni bo'sh ekran odatni o'ldiradi |

**Erkin mashq jadvalga ta'sir qilmaydi** — xohlagancha chiziladi, lekin
takrorlash muddatlari o'zgarmaydi.

### 7.7 Statistika

Oddiy: ketma-ket necha kun, bugun nechta qilindi, jami nechta so'z
"o'zlashtirilgan" (oraliq ≥ 21 kun).

---

## 8. Texnik yechim

### 8.1 Stack

`x-taomlar` naqshi davom etadi:

- **Vanilla HTML / CSS / JS, build bosqichi yo'q**
- Vercel, Root Directory = yangi papka (`hanzi/`)
- **Alohida Vercel loyihasi va alohida bot** — `x-taomlar` ga tegilmaydi
- Serverless funksiyalar `hanzi/api/*.js`
- Bot mantiqi `hanzi/bot/core.js`, webhook `hanzi/api/telegram.js`

### 8.2 Ieroglif chizish va animatsiya

**[Hanzi Writer](https://github.com/chanind/hanzi-writer)** — MIT, ~10kb,
CDN orqali ulanadi.

- `animateCharacter()` — yozilish tartibi animatsiyasi
- `quiz()` — barmoq bilan chizish, har chiziqni tekshirish
- Ma'lumot 9000+ ieroglif uchun, CDN'dan ieroglif bo'yicha yuklanadi

**Litsenziya ogohlantirishi:** kutubxona MIT, lekin **chiziq ma'lumotlari
[Make Me a Hanzi](https://github.com/skishore/makemeahanzi)** dan va
**ARPHIC Public License** ostida. Bu bepul ishlatishga to'sqinlik qilmaydi,
lekin **atribut (muallif ko'rsatish) talab qiladi** — ilovaning "Dastur
haqida" bo'limiga yoziladi. Ishni boshlashdan oldin LICENSE fayli
o'qiladi va tasdiqlanadi.

### 8.3 Komponentlarga ajratish

Make Me a Hanzi'ning `dictionary.txt` fayli — har ieroglif uchun IDS
(Ideographic Description Sequence) va radikal ma'lumoti.

Ogohlantirish: ba'zi ieroglif uchun bir nechta to'g'ri ajratish mavjud,
ma'lumot mukammal emas. Ajratish chiqmasa — bo'lim shunchaki
ko'rsatilmaydi, xato berilmaydi.

### 8.4 Talaffuz (TTS)

`GET /api/tts?w=妈妈` → mp3.

- Google Cloud TTS, `cmn-CN` ovozi
- Bepul limit oyiga 1 mln belgi; bizda oyiga ~50 ming belgi chiqadi →
  amalda bepul
- **Kesh:** javobga `Cache-Control: public, max-age=31536000, immutable`
  qo'yiladi, Vercel edge o'zi saqlaydi. Alohida fayl ombori **kerak emas**

**Himoya:** `/api/tts` tekshirilgan `initData` talab qiladi. Repo ochiq,
manzil hammaga ma'lum — himoyasiz qoldirilsa, begona so'rovlar egasining
hisobidan pul yeydi.

Brauzerning o'z `SpeechSynthesis` i ishlatilmaydi: Android'da xitoy
ovozi ko'pincha yo'q, sifat qurilmaga qarab o'zgaradi — bu to'g'ridan-to'g'ri
"noto'g'ri yodlab qolmaslik" talabiga zid.

### 8.5 Baza

**Neon serverless Postgres** (bepul tarif), Vercel funksiyalaridan ulanadi.

Nega baza kerak: so'zlar va jadval saqlanishi shart; eslatma uchun server
"bugun nechta so'z kutyapti" ni bilishi kerak.

Nega localStorage emas: qurilma almashsa yo'qoladi, server ko'rmaydi.
Nega Telegram CloudStorage emas: 4096 bayt/kalit cheklovi, server o'qiy
olmaydi, Telegramdan tashqarida ishlamaydi.

Jadvallar (eskiz):

```
users     id, tg_id (nullable), created_at, tz, remind_at
lessons   id, user_id, title, position
words     id, user_id, lesson_id, hanzi, pinyin, meaning, created_at
chars     id, user_id, char            ← noyob belgi, user bo'yicha yagona
word_char word_id, char_id, position   ← so'z qaysi belgilardan tuzilgan

cards     id, user_id, kind('recognize'|'write'),
          word_id (recognize uchun) | char_id (write uchun),
          due_at, interval_days, ease, reps, lapses
reviews   id, card_id, rated, mistakes, reviewed_at   ← tarix va tahlil
```

`users.tg_id` **nullable** — bu 5-bo'limdagi shartning texnik ifodasi:
Telegram kirish usuli, egasi emas.

### 8.6 Kirish (auth)

Telegram ichida: `WebApp.initData` serverga yuboriladi, server uni
`BOT_TOKEN` bilan HMAC orqali tekshiradi (Telegram'ning standart usuli).
Tekshirilmagan `initData` ga ishonilmaydi.

**Telegramdan tashqarida 1-bosqichda hech narsa ishlamaydi** — har bir
`/api/*` so'rovi tekshirilgan `initData` talab qiladi.

Dastlabki rejadagi "sinov rejimi" **olib tashlandi**: u himoyasiz o'qish
yuzasini ochar edi, repo esa ochiq. Klaviatura kerak bo'lganda
**Telegram Desktop** ishlatiladi — u ham `initData` uzatadi, demak alohida
login mexanizmi 1-bosqichda umuman kerak emas.

### 8.7 `sendData` tuzog'i

`x-taomlar` README'da yozilgan muammo bizga **tegmaydi**: biz
`WebApp.sendData` ishlatmaymiz, ma'lumot oddiy `fetch` bilan
`/api/*` ga boradi. Demak Menu Button'dan ochilsa ham ishlaydi.

---

## 9. Quruvchiga qoldiriladigan narsalar

- Fayllarning aniq bo'linishi, funksiya nomlari
- CSS tuzilishi va rang palitrasi (`x-taomlar` uslubiga yaqin, iliq ohang)
- SM-2 ning aniq koeffitsiyentlari
- Xato holatlari matni
- Chizish maydonining aniq o'lchami va sezgirligi (telefonda sinab sozlanadi)

---

## 10. Xavflar

| Xavf | Ta'siri | Nima qilinadi |
|---|---|---|
| So'z kiritish zerikarli chiqadi | Loyiha tashlanadi | Bulk paste 1-bosqichda, majburiy |
| ARPHIC litsenziyasi | Huquqiy | LICENSE o'qiladi, atribut qo'yiladi |
| Telegram webview xususiyatlari | Chizish buzilishi mumkin | Haqiqiy telefonda erta sinaladi |
| Vercel Hobby notijorat | Qoida buzilishi | Shaxsiy foydalanishda muammo yo'q |
| Kompyuterda sichqoncha bilan chizish | Yomon tajriba | Kompyuterda yozish kartasi o'rniga tanish kartasi taklif qilinadi |
| Neon bepul tarif limiti | Baza to'xtashi | Hajm kichik; limitga yaqinlashsa ogohlantiriladi |
| Komponent ma'lumoti to'liq emas | Anti-goal amalda hal bo'lmay qolishi | `semantic`/`phonetic`/`hint` maydonlari ko'p joyda bo'sh. Qamrov o'lchanadi va hujjatga yoziladi — jim o'tkazib yuborilmaydi |
| TTS uchun GCP karta talab qiladi | Talaffuz butunlay yo'q qolishi | Ochiq savol — 12-bo'limga qarang |

---

## 11. 2-bosqich (hozir qilinmaydi, lekin yo'l ochiq qoldiriladi)

- Tanlangan dars so'zlari doirasida **AI suhbat**
- Gap tuzish mashqi
- Talaffuzni mikrofon orqali tekshirish (bu yerda Telegram webview
  cheklovi chiqadi → oddiy brauzerga o'tish kerak bo'lishi mumkin)
- Pinyinni CC-CEDICT dan avtomatik to'ldirish
