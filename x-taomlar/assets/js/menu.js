/* ============================================================
   X TAOMLAR — menyu ma'lumotlari
   Narxlarni o'zgartirish uchun faqat shu faylni tahrirlang.
   price — so'mda (UZS), butun son.
   ============================================================ */

window.RESTAURANT = {
  name: "X Taomlar",
  tagline: { uz: "Milliy taomlar", ru: "Национальная кухня", en: "Uzbek kitchen" },
  phone: "+998 90 000 00 00",
  workHours: "10:00 – 23:00",
  deliveryMinutes: 40,
  currency: { uz: "so'm", ru: "сум", en: "UZS" }
};

window.CATEGORIES = [
  { id: "all",   img: "assets/img/cat-all.webp",   uz: "Barchasi", ru: "Всё",      en: "All"      },
  { id: "osh",   img: "assets/img/cat-osh.webp",   uz: "Oshlar",   ru: "Плов",     en: "Pilaf"    },
  { id: "gosht", img: "assets/img/cat-gosht.webp", uz: "Go'shtli", ru: "Мясные",   en: "Meat"     },
  { id: "xamir", img: "assets/img/cat-xamir.webp", uz: "Xamirli",  ru: "Из теста", en: "Dough"    },
  { id: "kabob", img: "assets/img/cat-kabob.webp", uz: "Kabob",    ru: "Кабоб",    en: "Kabob"    }
];

/* Qo'shimchalar (garnir) — har taom ostida ko'rsatiladi */
const SET = {
  salat:  { uz: "Pomidor-bodring salati, non, pribor va suv",
            ru: "Салат из помидоров и огурцов, лепёшка, приборы и вода",
            en: "Tomato & cucumber salad, bread, cutlery and water" },
  qatiq:  { uz: "Qatiq, non, pribor va suv",
            ru: "Катык, лепёшка, приборы и вода",
            en: "Qatiq (yogurt), bread, cutlery and water" },
  bulyon: { uz: "Bulyon, non, pribor va suv",
            ru: "Бульон, лепёшка, приборы и вода",
            en: "Broth, bread, cutlery and water" },
  guruch: { uz: "Guruch, pomidor-bodring salati, non, pribor va suv",
            ru: "Рис, салат из помидоров и огурцов, лепёшка, приборы и вода",
            en: "Rice, tomato & cucumber salad, bread, cutlery and water" },
  tuzlama:{ uz: "Tuzlama, non, pribor va suv",
            ru: "Тузлама, лепёшка, приборы и вода",
            en: "Tuzlama salad, bread, cutlery and water" },
  sous:   { uz: "Vostochnyy sous, non, pribor va suv",
            ru: "Восточный соус, лепёшка, приборы и вода",
            en: "Eastern sauce, bread, cutlery and water" }
};

window.MENU = [
  {
    id: "toy-oshi", cat: "osh", price: 45000, img: "assets/img/toy-oshi.webp",
    tag: "hit",
    name: { uz: "To'y oshi", ru: "Той ош", en: "Wedding pilaf" },
    desc: {
      uz: "Qozonda, olovda pishirilgan to'y oshi — devzira guruch, sarg'ish sabzi va yumshoq qo'y go'shti.",
      ru: "Свадебный плов из казана на живом огне: рис девзира, сладкая морковь и нежная баранина.",
      en: "Wedding pilaf from the qozon over live fire: devzira rice, sweet carrot and tender lamb."
    },
    set: SET.salat
  },
  {
    id: "manti", cat: "xamir", price: 40000, img: "assets/img/manti.webp",
    tag: "hit",
    name: { uz: "Manti", ru: "Манты", en: "Manti" },
    desc: {
      uz: "Qo'lda yoyilgan yupqa xamir, qiymalangan go'sht va piyoz — bug'da pishirilgan 5 dona manti.",
      ru: "Тонкое тесто ручной раскатки, рубленое мясо с луком — 5 штук на пару.",
      en: "Hand-rolled thin dough, chopped meat and onion — 5 pieces steamed."
    },
    set: SET.qatiq
  },
  {
    id: "bifteks", cat: "gosht", price: 48000, img: "assets/img/bifteks.webp",
    name: { uz: "Bifteks", ru: "Бифштекс", en: "Beefsteak" },
    desc: {
      uz: "Mol go'shtidan qo'lda tayyorlangan bifteks, cho'g'da qovurilgan va ziravorlar bilan.",
      ru: "Рубленый говяжий бифштекс, обжаренный на углях, со специями.",
      en: "Hand-chopped beef steak, seared over coals with spices."
    },
    set: SET.salat
  },
  {
    id: "norin", cat: "xamir", price: 42000, img: "assets/img/norin.webp",
    name: { uz: "Norin", ru: "Норин", en: "Norin" },
    desc: {
      uz: "Ingichka to'g'ralgan xamir va qaynatilgan go'sht — Toshkentning eng qadimiy taomi.",
      ru: "Тонко нарезанное тесто с отварным мясом — старейшее ташкентское блюдо.",
      en: "Finely sliced dough with boiled meat — Tashkent's oldest dish."
    },
    set: SET.bulyon
  },
  {
    id: "gosht-say", cat: "gosht", price: 52000, img: "assets/img/gosht-say.webp",
    name: { uz: "Go'sht say", ru: "Гушт-сай", en: "Gosht say" },
    desc: {
      uz: "Qozonda dimlangan yirik go'sht bo'laklari, kartoshka va sabzavotlar.",
      ru: "Томлёное в казане мясо крупными кусками с картофелем и овощами.",
      en: "Large cuts of meat braised in the qozon with potato and vegetables."
    },
    set: SET.guruch
  },
  {
    id: "choyxona-osh", cat: "osh", price: 38000, img: "assets/img/choyxona-osh.webp",
    name: { uz: "Choyxona osh", ru: "Чайхана ош", en: "Teahouse pilaf" },
    desc: {
      uz: "Kundalik choyxona oshi — yengil, ziravorli va har doim yangi qozondan.",
      ru: "Повседневный чайханский плов — лёгкий, пряный, всегда из свежего казана.",
      en: "Everyday teahouse pilaf — light, spiced, always from a fresh qozon."
    },
    set: SET.tuzlama
  },
  {
    id: "teftel-jarkop", cat: "gosht", price: 46000, img: "assets/img/teftel.webp",
    name: { uz: "Teftel jarkop", ru: "Тефтели жаркоп", en: "Meatball jarkop" },
    desc: {
      uz: "Yumaloq teftellar pomidor sousida dimlanadi, kartoshka va ko'katlar bilan.",
      ru: "Тефтели, томлёные в томатном соусе с картофелем и зеленью.",
      en: "Meatballs braised in tomato sauce with potato and herbs."
    },
    set: SET.salat
  },
  {
    id: "qovurma-lagmon", cat: "xamir", price: 44000, img: "assets/img/lagmon.webp",
    tag: "new",
    name: { uz: "Qovurma lag'mon", ru: "Куурма лагман", en: "Fried lagman" },
    desc: {
      uz: "Cho'zma lag'mon kuchli olovda sabzavot va go'sht bilan qovuriladi.",
      ru: "Тянутая лапша, обжаренная на сильном огне с мясом и овощами.",
      en: "Hand-pulled noodles stir-fried on high heat with meat and vegetables."
    },
    set: SET.tuzlama
  },
  {
    id: "dolma-golubsi", cat: "gosht", price: 43000, img: "assets/img/dolma.webp",
    name: { uz: "Dolma golubsi", ru: "Долма-голубцы", en: "Dolma golubtsi" },
    desc: {
      uz: "Karam va tok bargiga o'ralgan qiyma, qaymoqli sousda dimlangan.",
      ru: "Фарш в капустных и виноградных листьях, томлёный в сметанном соусе.",
      en: "Minced meat wrapped in cabbage and vine leaves, braised in cream sauce."
    },
    set: SET.salat
  },
  {
    id: "mix-kotlet", cat: "gosht", price: 47000, img: "assets/img/kotlet.webp",
    name: { uz: "Mix kotlet", ru: "Микс котлет", en: "Mix cutlet" },
    desc: {
      uz: "Mol va tovuq go'shtidan aralash kotletlar, tilla rangga qovurilgan.",
      ru: "Котлеты из смеси говядины и курицы, обжаренные до золотистой корочки.",
      en: "Cutlets of mixed beef and chicken, fried to a golden crust."
    },
    set: SET.salat
  },
  {
    id: "tovuqli-qozon-kabob", cat: "kabob", price: 55000, img: "assets/img/qozon-kabob.webp",
    tag: "hit",
    name: { uz: "Tovuqli qozon kabob", ru: "Казан-кабоб с курицей", en: "Chicken qozon kabob" },
    desc: {
      uz: "Qozonda yog'da qovurilgan tovuq va kartoshka — tashqarisi tarang, ichi sersuv.",
      ru: "Курица с картофелем, обжаренные в казане — хрустящая корочка, сочная середина.",
      en: "Chicken and potato fried in the qozon — crisp outside, juicy inside."
    },
    set: SET.sous
  }
];
