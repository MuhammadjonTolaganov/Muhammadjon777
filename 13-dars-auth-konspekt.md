# 13-dars: Authentication va Authorization — konspekt

**Asosiy farq.** Authentication — bu "sen kimsan?" degan savolga javob, ya'ni foydalanuvchini aniqlash (login va parol). Authorization esa "senga nima mumkin?" — то есть huquqlarni tekshirish. Avval authentication bo'ladi, keyin authorizatsiya.

**Qanday usullar bor.** Darsda 4 ta variant ko'rsatildi:
1. **Supabase** — Postgres baza va Auth bitta joyda, tez boshlash uchun yaxshi.
2. **Clerk** — tayyor UI va user management, React hamda Next.js bilan qulay.
3. **Firebase** — Google platformasi, mobile va web uchun.
4. **Custom** — o'zimiz yozgan avtorizatsya (GamalSamadov/custom-auth repo).

Har bir toggle'da Claude'ga beriladigan tayyor prompt bor: "Kel, endi bu proyektga Supabase orqali avtorizatsiya funksiyasini qo'shamiz." Faqat servis nomi almashadi. **Diqqat:** Firebase'dagi promptda xato bor, u yerda ham "Clerk" yozilgan. Uni o'zing Firebase deb to'g'irla.

**Custom auth qanday ishlaydi.** Tizim 2 ta tokin ishlatadi:
- **Access token** — qisqa muddatli "kirish chiptasi". Frontend uni cookie'da saqlaydi va har so'rovga `Authorization: Bearer ...` qilib qo'shadi.
- **Refresh token** — uzoq muddatli "yangilash chiptasi". Backend uni **httpOnly** cookie'ga yozadi, JavaScript o'qiy olmaydi, поэтому havfsizroq. Access token tugasa (401 xato), frontend refresh orqali yangi tokenlarni oladi.
- Parol bazada **argon2** bilan hash qilinadi, ochiq holda saqlanmaydi. Bu juda muhim, parolni hech qachon oddiy matn qilib yozma.

**Rollar.** USER, PREMIUM, MANAGER, ADMIN. Backend har bir himoyalangan endpoint'da rolni tekshiradi. Masalan, `/api/users/list` faqat ADMIN uchun. Premium sahifaga ruxsatsiz kirgan odam `/plans` ga o'tadi, admin va manager sahifalari esa 404 qaytaradi.

**Asosiy API'lar.** `register`, `login`, `access-token`, `logout`, `profile`. Backend doim 4200, frontend 3000 portda ishlaydi. Shuning uchun bir vaqtda faqat bitta frontend va bitta backend yurgizish mumkin.

**Stack.** Backend: NestJS yoki Express, Prisma va PostgreSQL. Frontend: React (Vite) yoki Next.js 14. Docker bilan baza va Mailpit (test pochta) bitta buyruqda ishga tushadi. Murakkab variantda reCAPTCHA, email tasdiqlash hamda Google va GitHub orqali kirish ham bor.

**Qaysi birini tanlash kerak.** Kichik proyekt yoki MVP uchun Clerk yoki Supabase tezroq, chunki hammasi tayyor. O'rganish uchun Custom eng foydali: token qanday aylanishini o'z ko'zing bilan ko'rasan. Katta jamoada esa avval talab (requirements) aniqlanadi, keyin tanlanadi.

**Xavfsizlik qoidalari.**
- `.env` fayl va kalitlarni GitHub'ga yuklama.
- Frontend'da faqat tekshiruv yetarli emas, asosiy tekshiruv backend'da bo'lishi kerak.
- Token'ni localStorage'da emas, cookie'da saqla.

**Uy ishi.** Darsda berilgan shablonlarni qo'lda ko'chirib yozib chiqish (Ctrl+C emas). Это важно: qo'lda yozganda tushunasan, shunchaki nusxalasang esdan chiqadi.

**Xulosa.** Authentication = kimligini isbotlash, authorization = nimaga haqqi borligini tekshirish. Ikkalasi alohida, lekin doim birga ishlaydi.
