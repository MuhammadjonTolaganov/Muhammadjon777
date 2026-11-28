/* ============================================================
   X TAOMLAR — ilova mantiqi
   ============================================================ */
(function () {
  "use strict";

  var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  var LS_LANG = "xt.lang", LS_CART = "xt.cart";

  var state = {
    lang: "uz",
    cat: "all",
    q: "",
    cart: {},           // { dishId: qty }
    openDish: null,
    sheetQty: 1,
    pay: "cash"
  };

  /* ---------- yordamchilar ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function t(key) { return (window.T[state.lang] && window.T[state.lang][key]) || key; }
  function tn(key, n) { return t(key).replace("{n}", n); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  function priceHTML(n) {
    return money(n) + ' <span>' + t("sum") + "</span>";
  }
  function L(obj) { return obj[state.lang] || obj.uz; }
  function dish(id) {
    for (var i = 0; i < window.MENU.length; i++) if (window.MENU[i].id === id) return window.MENU[i];
    return null;
  }
  function haptic(style) {
    try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(style || "light"); } catch (e) {}
  }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* Rasm yuklanmasa — milliy naqshli o'rinbosar */
  function fallbackSrc(label) {
    var ch = (label || "X").trim().charAt(0).toUpperCase();
    var svg =
      "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>" +
      "<rect width='400' height='300' fill='%23F6EAD5'/>" +
      "<path d='M200 92 L214 128 L252 142 L214 156 L200 192 L186 156 L148 142 L186 128 Z' fill='%23E2A33C' opacity='.5'/>" +
      "<text x='200' y='158' font-family='Georgia,serif' font-size='54' font-weight='bold' fill='%231E1512' " +
      "opacity='.55' text-anchor='middle'>" + ch + "</text></svg>";
    return "data:image/svg+xml;utf8," + svg;
  }
  function imgGuard(el, label) {
    el.addEventListener("error", function () {
      if (el.dataset.fb) return;
      el.dataset.fb = "1";
      el.src = fallbackSrc(label);
    });
  }

  /* ---------- savat ---------- */
  function cartCount() {
    var n = 0; for (var k in state.cart) n += state.cart[k]; return n;
  }
  function cartTotal() {
    var s = 0;
    for (var k in state.cart) { var d = dish(k); if (d) s += d.price * state.cart[k]; }
    return s;
  }
  function setQty(id, n) {
    if (n <= 0) delete state.cart[id]; else state.cart[id] = n;
    store(LS_CART, JSON.stringify(state.cart));
    renderCartChrome(); renderGrid(); renderCart();
    syncClosingConfirmation();
  }

  function syncClosingConfirmation() {
    if (!tg) return;
    try {
      if (cartCount() > 0) tg.enableClosingConfirmation && tg.enableClosingConfirmation();
      else tg.disableClosingConfirmation && tg.disableClosingConfirmation();
    } catch (e) {}
  }

  /* Telegram "orqaga" tugmasi: varaqni yopadi, ichki sahifadan menyuga qaytaradi */
  function syncBackButton() {
    if (!tg || !tg.BackButton) return;
    try {
      var deep = state.openDish || !$("#view-menu").classList.contains("is-on");
      if (deep) tg.BackButton.show(); else tg.BackButton.hide();
    } catch (e) {}
  }

  /* ---------- til ---------- */
  function applyStatic() {
    document.documentElement.lang = state.lang;
    $$("[data-t]").forEach(function (el) { el.textContent = t(el.dataset.t); });

    $(".brand__sub").textContent = L(window.RESTAURANT.tagline);
    $("#q").placeholder = t("searchPh");
    $("#q").setAttribute("aria-label", t("searchPh"));
    $("#in-name").placeholder = t("namePh");
    $("#in-addr").placeholder = t("addressPh");
    $("#in-note").placeholder = t("notePh");
    $("#langShort").textContent = (window.LANGS.filter(function (l) { return l.code === state.lang; })[0] || {}).short;

    $("#promoCity").textContent = L({ uz: "Shahar bo'ylab", ru: "По всему городу", en: "Across the city" });
    $("#promoFast").textContent = tn("fastDelivery", window.RESTAURANT.deliveryMinutes)
      .replace(/^./, function (c) { return c.toUpperCase(); });
    $("#promoHours").textContent = window.RESTAURANT.workHours;

    $("#infHours").textContent = window.RESTAURANT.workHours;
    var ph = $("#infPhone");
    ph.textContent = window.RESTAURANT.phone;
    ph.href = "tel:" + window.RESTAURANT.phone.replace(/[^+\d]/g, "");
    $("#infDelivery").textContent = tn("infoDeliveryText", window.RESTAURANT.deliveryMinutes);
  }

  function setLang(code) {
    state.lang = code;
    store(LS_LANG, code);
    applyStatic();
    renderCats(); renderGrid(); renderCart(); renderCartChrome(); renderLangPick();
    if (state.openDish) fillSheet(state.openDish);
  }

  function renderLangPick() {
    $("#langPick").innerHTML = window.LANGS.map(function (l) {
      return '<button type="button" data-lang="' + l.code + '" class="' +
        (l.code === state.lang ? "is-on" : "") + '">' + esc(l.label) + "</button>";
    }).join("");
  }

  /* ---------- kategoriyalar ---------- */
  function renderCats() {
    var host = $("#cats");
    host.innerHTML = window.CATEGORIES.map(function (c) {
      return '<button type="button" class="cat' + (c.id === state.cat ? " is-on" : "") +
        '" data-cat="' + c.id + '">' +
        '<span class="cat__ring"><img class="cat__img" src="' + c.img + '" alt=""></span>' +
        '<span class="cat__label">' + esc(L(c)) + "</span></button>";
    }).join("");
    $$("#cats img").forEach(function (im) { imgGuard(im, ""); });
  }

  /* ---------- menyu ---------- */
  function visible() {
    var q = state.q.trim().toLowerCase();
    return window.MENU.filter(function (d) {
      if (state.cat !== "all" && d.cat !== state.cat) return false;
      if (!q) return true;
      var hay = [d.name.uz, d.name.ru, d.name.en, L(d.desc), L(d.set)].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderGrid() {
    var list = visible(), host = $("#grid");
    $("#menuCount").textContent = tn("dishCount", list.length);
    $("#noResult").hidden = list.length > 0;
    $("#menuHead").style.display = "";

    host.innerHTML = list.map(function (d) {
      var q = state.cart[d.id] || 0;
      var tag = d.tag ? '<span class="card__tag card__tag--' + d.tag + '">' + esc(t(d.tag)) + "</span>" : "";
      var badge = q ? '<span class="card__qty">' + q + "</span>" : "";
      return '<article class="card" data-dish="' + d.id + '" tabindex="0" role="button">' +
        '<div class="card__media"><img class="card__img" src="' + d.img + '" alt="' + esc(L(d.name)) + '" loading="lazy">' +
        tag + badge + "</div>" +
        '<div class="card__body">' +
          '<h3 class="card__name">' + esc(L(d.name)) + "</h3>" +
          '<p class="card__set">' + esc(L(d.set)) + "</p>" +
          '<div class="card__foot"><span class="price">' + priceHTML(d.price) + "</span>" +
          '<button class="plus" type="button" data-add="' + d.id + '" aria-label="' + esc(t("add")) + '">' +
          '<svg><use href="#i-plus"/></svg></button></div>' +
        "</div></article>";
    }).join("");

    $$("#grid .card__img").forEach(function (im) { imgGuard(im, im.alt); });
  }

  /* ---------- savat ko'rinishi ---------- */
  function renderCart() {
    var ids = Object.keys(state.cart);
    var empty = ids.length === 0;
    $("#cartEmpty").hidden = !empty;
    $("#cartBottom").hidden = empty;
    $("#cartCount").textContent = empty ? "" : tn("dishCount", ids.length);

    $("#cartList").innerHTML = ids.map(function (id) {
      var d = dish(id); if (!d) return "";
      var q = state.cart[id];
      return '<div class="citem">' +
        '<img class="citem__img" src="' + d.img + '" alt="">' +
        '<div class="citem__main"><div class="citem__name">' + esc(L(d.name)) + "</div>" +
        '<div class="citem__price">' + money(d.price) + " × " + q + " = <b>" + money(d.price * q) + " " + t("sum") + "</b></div></div>" +
        '<div class="stepper" data-id="' + id + '">' +
          '<button type="button" data-d="-1" aria-label="-">−</button><span>' + q + "</span>" +
          '<button type="button" data-d="1" aria-label="+">+</button>' +
        "</div></div>";
    }).join("");
    $$("#cartList img").forEach(function (im) { imgGuard(im, ""); });

    $("#sumItems").innerHTML = priceHTML(cartTotal());
    $("#sumTotal").innerHTML = priceHTML(cartTotal());
  }

  function renderCartChrome() {
    var n = cartCount();
    var bar = $("#cartbar"), dot = $("#tabDot");
    $("#barN").textContent = n;
    $("#barP").innerHTML = priceHTML(cartTotal());
    dot.hidden = n === 0;
    dot.textContent = n;
    var onMenu = $("#view-menu").classList.contains("is-on");
    bar.classList.toggle("is-on", n > 0 && onMenu);
  }

  /* ---------- pastki varaq ---------- */
  function fillSheet(d) {
    $("#shImg").src = d.img;
    $("#shImg").alt = L(d.name);
    imgGuard($("#shImg"), L(d.name));
    $("#shTitle").textContent = L(d.name);
    $("#shDesc").textContent = L(d.desc);
    $("#shSet").textContent = L(d.set);
    $("#shPrice").innerHTML = money(d.price * state.sheetQty) +
      "<span>" + t("sum") + "</span>";
    $("#shQty").textContent = state.sheetQty;
    $("#shAdd").textContent = t("add");
  }
  function openSheet(id) {
    var d = dish(id); if (!d) return;
    state.openDish = d;
    state.sheetQty = state.cart[id] || 1;
    fillSheet(d);
    $("#scrim").classList.add("is-on");
    $("#sheet").classList.add("is-on");
    document.body.style.overflow = "hidden";
    syncBackButton();
    haptic("light");
  }
  function closeSheet() {
    state.openDish = null;
    $("#scrim").classList.remove("is-on");
    $("#sheet").classList.remove("is-on");
    $("#done").classList.remove("is-on");
    document.body.style.overflow = "";
    syncBackButton();
  }

  /* ---------- ko'rinishlar ---------- */
  function go(view) {
    $$(".view").forEach(function (v) { v.classList.toggle("is-on", v.id === "view-" + view); });
    $$(".tab").forEach(function (b) { b.classList.toggle("is-on", b.dataset.go === view); });
    renderCartChrome();
    syncBackButton();
    window.scrollTo({ top: 0, behavior: "instant" in document.body.style ? "instant" : "auto" });
  }

  /* ---------- buyurtma ---------- */
  function validate() {
    var ok = true;
    var name = $("#in-name").value.trim();
    var phone = $("#in-phone").value.replace(/[^\d]/g, "");
    var addr = $("#in-addr").value.trim();

    $("#f-name").classList.toggle("is-bad", !name); if (!name) ok = false;
    $("#f-phone").classList.toggle("is-bad", phone.length < 12); if (phone.length < 12) ok = false;
    $("#f-addr").classList.toggle("is-bad", !addr); if (!addr) ok = false;
    return ok;
  }

  function buildOrder() {
    var items = Object.keys(state.cart).map(function (id) {
      var d = dish(id);
      return { id: id, name: d.name.uz, qty: state.cart[id], price: d.price, sum: d.price * state.cart[id] };
    });
    return {
      v: 1,
      lang: state.lang,
      customer: {
        name: $("#in-name").value.trim(),
        phone: $("#in-phone").value.trim(),
        address: $("#in-addr").value.trim(),
        note: $("#in-note").value.trim()
      },
      payment: state.pay,
      items: items,
      total: cartTotal(),
      delivery: 0,
      createdAt: new Date().toISOString()
    };
  }

  function clearCart() {
    state.cart = {};
    store(LS_CART, "{}");
    renderCart(); renderGrid(); renderCartChrome();
    syncClosingConfirmation();
  }

  function showDone(titleKey, textKey, closeKey) {
    $("#doneTitle").textContent = t(titleKey);
    $("#doneText").textContent = t(textKey);
    $("#doneClose").textContent = t(closeKey);
    $("#scrim").classList.add("is-on");
    $("#done").classList.add("is-on");
  }

  function submitOrder(e) {
    e.preventDefault();
    if (!validate()) {
      haptic("rigid");
      var bad = $(".field.is-bad input");
      bad && bad.focus();
      return;
    }
    var btn = $("#sendBtn");
    btn.disabled = true;
    btn.textContent = t("sending");

    var payload = JSON.stringify(buildOrder());

    // Telegram tashqarisida (brauzerda) — faqat ko'rsatib qo'yamiz
    if (!tg || !tg.sendData) {
      clearCart();
      btn.disabled = false; btn.textContent = t("send");
      showDone("sentTitle", "sentText", "sentClose");
      haptic("medium");
      return;
    }

    // Savatni oldindan tozalaymiz; yuborilmasa — qaytaramiz
    var snapshot = JSON.parse(JSON.stringify(state.cart));
    clearCart();

    try { tg.sendData(payload); } catch (err) {}

    // sendData muvaffaqiyatli bo'lsa Telegram Mini App'ni darhol yopadi.
    // Ilova hali ochiqligicha qolsa — demak yubormadi (klaviatura tugmasi
    // orqali ochilmagan). Shunda savatni qaytarib, sababini aytamiz.
    setTimeout(function () {
      state.cart = snapshot;
      store(LS_CART, JSON.stringify(snapshot));
      renderCart(); renderGrid(); renderCartChrome(); syncClosingConfirmation();
      btn.disabled = false; btn.textContent = t("send");
      showDone("failTitle", "failText", "failClose");
      try { tg.HapticFeedback && tg.HapticFeedback.notificationOccurred("error"); } catch (e2) {}
    }, 2500);
  }

  /* ---------- fotolar uchun havolalar ---------- */
  function renderCredits() {
    var list = window.PHOTO_CREDITS || [];
    if (!list.length) { $("#credits").innerHTML = ""; return; }
    $("#credits").innerHTML = "<b>" + esc(t("photoCredits")) + "</b>" +
      list.map(function (c) {
        return esc(c.author) + " — <a href='" + esc(c.page) + "' target='_blank' rel='noopener'>" +
          esc(c.file) + "</a>, " + esc(c.license);
      }).join("<br>") +
      "<br>Wikimedia Commons.";
  }

  /* ---------- hodisalar ---------- */
  function wire() {
    // til
    $("#langBtn").addEventListener("click", function () {
      var i = window.LANGS.map(function (l) { return l.code; }).indexOf(state.lang);
      setLang(window.LANGS[(i + 1) % window.LANGS.length].code);
      haptic("light");
    });
    $("#langPick").addEventListener("click", function (e) {
      var b = e.target.closest("[data-lang]"); if (b) setLang(b.dataset.lang);
    });

    // qidiruv
    var q = $("#q");
    q.addEventListener("input", function () {
      state.q = q.value;
      $("#searchWrap").classList.toggle("is-filled", !!q.value);
      renderGrid();
    });
    $("#qClear").addEventListener("click", function () {
      q.value = ""; state.q = "";
      $("#searchWrap").classList.remove("is-filled");
      renderGrid(); q.focus();
    });

    // kategoriyalar
    $("#cats").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      state.cat = b.dataset.cat; renderCats(); renderGrid(); haptic("light");
    });

    // menyu kartalari
    $("#grid").addEventListener("click", function (e) {
      var add = e.target.closest("[data-add]");
      if (add) {
        e.stopPropagation();
        setQty(add.dataset.add, (state.cart[add.dataset.add] || 0) + 1);
        haptic("light");
        return;
      }
      var card = e.target.closest("[data-dish]");
      if (card) openSheet(card.dataset.dish);
    });
    $("#grid").addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest("[data-dish]");
      if (card) { e.preventDefault(); openSheet(card.dataset.dish); }
    });

    $("#heroCta").addEventListener("click", function () {
      $("#menuHead").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // pastki varaq
    $("#shClose").addEventListener("click", closeSheet);
    $("#scrim").addEventListener("click", closeSheet);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

    $("#shStep").addEventListener("click", function (e) {
      var b = e.target.closest("[data-step]"); if (!b || !state.openDish) return;
      state.sheetQty = Math.max(1, Math.min(30, state.sheetQty + Number(b.dataset.step)));
      fillSheet(state.openDish); haptic("light");
    });
    $("#shAdd").addEventListener("click", function () {
      if (!state.openDish) return;
      setQty(state.openDish.id, state.sheetQty);
      haptic("medium");
      closeSheet();
    });

    // savat qadamlari
    $("#cartList").addEventListener("click", function (e) {
      var b = e.target.closest("[data-d]"); if (!b) return;
      var id = b.parentElement.dataset.id;
      setQty(id, (state.cart[id] || 0) + Number(b.dataset.d));
      haptic("light");
    });

    // navigatsiya
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-go]"); if (!b) return;
      go(b.dataset.go); haptic("light");
    });
    $("#cartbar").addEventListener("click", function () { go("cart"); haptic("light"); });

    // to'lov
    $("#pays").addEventListener("click", function (e) {
      var b = e.target.closest("[data-pay]"); if (!b) return;
      state.pay = b.dataset.pay;
      $$("#pays .pay").forEach(function (p) { p.classList.toggle("is-on", p === b); });
    });

    // telefon maskasi (yengil)
    $("#in-phone").addEventListener("input", function () {
      var v = this.value.replace(/[^\d]/g, "");
      if (v.indexOf("998") !== 0) v = "998" + v.replace(/^998/, "");
      v = v.slice(0, 12);
      var out = "+998";
      if (v.length > 3) out += " " + v.slice(3, 5);
      if (v.length > 5) out += " " + v.slice(5, 8);
      if (v.length > 8) out += " " + v.slice(8, 10);
      if (v.length > 10) out += " " + v.slice(10, 12);
      this.value = out;
    });

    $("#orderForm").addEventListener("submit", submitOrder);
    $("#doneClose").addEventListener("click", function () { closeSheet(); go("menu"); });
  }

  /* ---------- ishga tushirish ---------- */
  function boot() {
    // saqlangan til
    var saved = load(LS_LANG);
    if (saved && window.T[saved]) state.lang = saved;
    else if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
      var c = (tg.initDataUnsafe.user.language_code || "").slice(0, 2);
      if (c === "ru") state.lang = "ru";
      else if (c === "en") state.lang = "en";
    }

    // saqlangan savat
    try {
      var raw = JSON.parse(load(LS_CART) || "{}");
      for (var k in raw) if (dish(k) && raw[k] > 0) state.cart[k] = Math.min(30, raw[k] | 0);
    } catch (e) {}

    imgGuard($("#heroImg"), "");

    applyStatic();
    renderCats(); renderGrid(); renderCart(); renderCartChrome(); renderLangPick(); renderCredits();
    wire();

    if (tg) {
      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor && tg.setHeaderColor("#1E1512");
        tg.setBackgroundColor && tg.setBackgroundColor("#FDF6E9");
        tg.disableVerticalSwipes && tg.disableVerticalSwipes();
        syncClosingConfirmation();
        syncBackButton();
        tg.BackButton && tg.BackButton.onClick(function () {
          if (state.openDish) closeSheet();
          else go("menu");
        });
        var u = tg.initDataUnsafe && tg.initDataUnsafe.user;
        if (u && u.first_name && !$("#in-name").value) {
          $("#in-name").value = [u.first_name, u.last_name].filter(Boolean).join(" ");
        }
      } catch (e) {}
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
