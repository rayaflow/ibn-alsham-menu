/* ===== منيو ابن الشام ===== */
(function () {
  "use strict";

  var LS_CART = "ibnsham-cart-v3";
  var LS_USER = "ibnsham-user-v1";
  var state = { menu: null, cart: [], q: "", bestAll: false };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString("en-US") + " ج.م";
  }
  function byId(id) {
    var i;
    for (i = 0; i < state.menu.items.length; i++) if (state.menu.items[i].id === id) return state.menu.items[i];
    for (i = 0; i < state.menu.combos.length; i++) if (state.menu.combos[i].id === id) return state.menu.combos[i];
    return null;
  }
  function catName(id) {
    var c = state.menu.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.name : "";
  }

  /* ---------- Arabic numbers & time ---------- */
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function clockLabel(hhmm) {
    var p = String(hhmm).split(":");
    var h = parseInt(p[0], 10), m = parseInt(p[1] || "0", 10);
    var suffix = h < 12 ? "ص" : "م";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return arNum(h12) + (m ? ":" + arNum(m < 10 ? "0" + m : m) : "") + " " + suffix;
  }
  function nowInCairo() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === "hour") h = +p.value; if (p.type === "minute") m = +p.value; });
      return h * 60 + m;
    } catch (e) {
      var d = new Date();
      return d.getHours() * 60 + d.getMinutes();
    }
  }
  function toMin(hhmm) {
    var p = String(hhmm).split(":");
    return parseInt(p[0], 10) * 60 + parseInt(p[1] || "0", 10);
  }
  function openState() {
    var hours = (state.menu.restaurant.hours || [])[0];
    if (!hours) return { open: true, label: "مفتوح الآن" };
    var now = nowInCairo(), o = toMin(hours.open), c = toMin(hours.close), open;
    if (o === c) open = true;
    else if (c > o) open = now >= o && now < c;
    else open = now >= o || now < c;
    if (open) return { open: true, label: "مفتوح الآن" };
    return { open: false, label: "مقفول · يفتح " + clockLabel(hours.open) };
  }
  function paintStatus() {
    var s = openState(), box = $("status");
    box.className = "status" + (s.open ? "" : " closed");
    $("statusText").textContent = s.label;
    box.title = s.open ? "المطعم بيستقبل طلبات دلوقتي" : "الطلب بيتسجل ويتأكد وقت الفتح";
  }

  /* ---------- media ---------- */
  var SIZES_LIST = "(min-width:1100px) 132px,(min-width:720px) 120px,96px";
  function mediaHTML(item, eager) {
    var key = item.img || "meals";
    var alt = item.name + (item.cat ? " — " + catName(item.cat) : "") + " من منيو ابن الشام";
    var s480 = "img/" + key + "-480.webp", s960 = "img/" + key + "-960.webp";
    var avif = "img/" + key + "-480.avif 480w, img/" + key + "-960.avif 960w";
    var webp = s480 + " 480w, " + s960 + " 960w";
    return '<picture>' +
      '<source type="image/avif" srcset="' + avif + '" sizes="' + SIZES_LIST + '">' +
      '<source type="image/webp" srcset="' + webp + '" sizes="' + SIZES_LIST + '">' +
      '<img src="' + s480 + '" alt="' + esc(alt) + '" width="480" height="360" ' +
      (eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">' +
      '</picture>';
  }

  /* ---------- cards ---------- */
  function priceHTML(item) {
    if (item.variants && item.variants.length) {
      var prices = item.variants.map(function (v) { return v.price; }).filter(function (p) { return p != null; });
      var min = Math.min.apply(null, prices), max = Math.max.apply(null, prices);
      return '<span class="price">' + arNum(min) + (max !== min ? " – " + arNum(max) : "") + ' <small>ج.م</small></span>';
    }
    var out = '<span class="price">' + arNum(Math.round(item.price)) + ' <small>ج.م</small></span>';
    if (item.oldPrice) out += '<span class="was">' + arNum(item.oldPrice) + " ج.م</span>";
    return out;
  }
  function flag(item) {
    var t = item.tags || [];
    if (t.indexOf("offer") > -1) return '<span class="flag">عرض</span>';
    if (t.indexOf("best") > -1) return '<span class="flag">الأكثر طلبًا</span>';
    if (t.indexOf("spicy") > -1) return '<span class="flag hot">حار</span>';
    return "";
  }
  function cardHTML(item, opts) {
    opts = opts || {};
    var hasV = item.variants && item.variants.length;
    var isOffer = (item.tags || []).indexOf("offer") > -1;
    return '<article class="card' + (isOffer ? " offer" : "") + '" data-id="' + item.id + '">' +
      '<div class="card-media">' + mediaHTML(item, opts.eager) + flag(item) + "</div>" +
      '<div class="card-body">' +
        '<h3 class="card-name">' + esc(item.name) + "</h3>" +
        (item.desc ? '<p class="card-desc">' + esc(item.desc) + "</p>" : "") +
        '<div class="card-price">' + priceHTML(item) + "</div>" +
      "</div>" +
      '<button class="add' + (hasV ? " has-variants" : "") + '" type="button" data-add="' + item.id +
        '" aria-label="' + esc("أضف " + item.name + " للسلة") + '">' + (hasV ? "اختار" : "＋") + "</button>" +
      "</article>";
  }

  /* ---------- render ---------- */
  function renderCats() {
    var nav = $("cats");
    nav.innerHTML = "";
    state.menu.categories.forEach(function (c) {
      var b = el("button", "chip", '<span class="ico" aria-hidden="true">' + (c.icon || "") + "</span>" + esc(c.name));
      b.type = "button";
      b.dataset.cat = c.id;
      b.setAttribute("aria-current", "false");
      b.addEventListener("click", function () {
        var t = document.getElementById("sec-" + c.id);
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        setActiveCat(c.id);
      });
      nav.appendChild(b);
    });
  }
  function setActiveCat(id) {
    Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (c) {
      c.setAttribute("aria-current", c.dataset.cat === id ? "true" : "false");
    });
  }
  function renderBest() {
    var best = state.menu.items.filter(function (i) { return (i.tags || []).indexOf("best") > -1 && i.available !== false; });
    var shown = state.bestAll ? best : best.slice(0, 4);
    $("bestList").innerHTML = shown.map(function (i, n) { return cardHTML(i, { eager: n < 2 }); }).join("");
    $("bestMore").textContent = state.bestAll ? "أقل" : "عرض الكل";
    $("bestSec").hidden = !best.length;
  }
  function renderOffers() {
    $("offersList").innerHTML = state.menu.combos.map(function (c) { return cardHTML(c); }).join("");
    $("offersSec").hidden = !state.menu.combos.length;
  }
  function renderSections() {
    var host = $("sections");
    host.innerHTML = "";
    state.menu.categories.forEach(function (c) {
      var items = state.menu.items.filter(function (i) { return i.cat === c.id && i.available !== false; });
      if (!items.length) return;
      var sec = el("section", "sec cat-sec");
      sec.id = "sec-" + c.id;
      sec.innerHTML = '<div class="sec-head"><h2>' + esc(c.name) + '</h2><span class="hint">' + arNum(items.length) + " صنف</span></div>" +
        '<div class="list">' + items.map(function (i) { return cardHTML(i); }).join("") + "</div>";
      host.appendChild(sec);
    });
  }
  function renderInfo() {
    var r = state.menu.restaurant, d = r.delivery || {};
    $("heroAddr").textContent = [r.address ? r.address.split("،")[0] : "", r.landmark || ""].filter(Boolean).join(" • ") || r.address || "";
    var addr = $("addrLink");
    addr.textContent = r.address || "";
    addr.href = r.mapUrl || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(r.name + " " + (r.address || "")));
    $("hoursTxt").textContent = (r.hours || []).map(function (h) {
      return "كل يوم من " + clockLabel(h.open) + " لـ" + clockLabel(h.close);
    }).join(" · ");
    $("deliveryTxt").textContent = [d.time ? d.time : "", d.fee ? "رسوم " + money(d.fee) : "توصيل مجاني", d.minOrder ? "أقل طلب " + money(d.minOrder) : ""].filter(Boolean).join(" · ");
    $("zonesTxt").textContent = (d.zones || []).join(" · ");
    var tel = $("telBtn"), phone = r.phone || "";
    tel.textContent = phone ? "اتصل: " + phone : "اتصل بالمطعم";
    tel.href = "tel:+" + String(phone).replace(/\D/g, "").replace(/^0/, "20");
    $("waDirect").href = "https://wa.me/" + String(r.whatsapp || "").replace(/\D/g, "") + "?text=" +
      encodeURIComponent("السلام عليكم، عايز أطلب من " + r.name);
    var facts = [];
    if (d.time) facts.push("توصيل " + d.time);
    if (d.minOrder) facts.push("أقل طلب " + money(d.minOrder));
    if (d.fee) facts.push("التوصيل " + money(d.fee));
    $("heroFacts").innerHTML = facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("");
    var n = $("notice");
    if (r.notice && r.notice.on && r.notice.text) { n.textContent = r.notice.text; n.hidden = false; }
    else n.hidden = true;
  }

  /* ---------- search ---------- */
  function normalize(s) {
    return String(s || "").toLowerCase()
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/\s+/g, " ").trim();
  }
  function runSearch() {
    var q = normalize(state.q), res = $("results");
    if (!q) { res.hidden = true; $("bestSec").hidden = false; $("offersSec").hidden = false; $("sections").hidden = false; return; }
    var hits = state.menu.items.concat(state.menu.combos).filter(function (i) {
      return normalize(i.name + " " + (i.desc || "") + " " + catName(i.cat || "")).indexOf(q) > -1;
    });
    res.hidden = false;
    $("resultsTitle").textContent = "نتائج البحث (" + arNum(hits.length) + ")";
    $("resultsList").innerHTML = hits.map(function (i) { return cardHTML(i); }).join("");
    $("resultsEmpty").hidden = hits.length > 0;
    $("bestSec").hidden = true; $("offersSec").hidden = true; $("sections").hidden = true;
  }
  function clearSearch() {
    state.q = ""; $("q").value = ""; $("qClear").hidden = true;
    $("results").hidden = true; $("sections").hidden = false;
    $("bestSec").hidden = false; $("offersSec").hidden = false;
  }

  /* ---------- cart ---------- */
  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_CART) || "[]");
      state.cart = Array.isArray(raw) ? raw.filter(function (l) { return byId(l.id); }) : [];
    } catch (e) { state.cart = []; }
  }
  function saveCart() {
    try { localStorage.setItem(LS_CART, JSON.stringify(state.cart)); } catch (e) {}
  }
  function unitPrice(line) {
    var it = byId(line.id);
    if (!it) return 0;
    if (line.variant) {
      var v = (it.variants || []).filter(function (x) { return x.label === line.variant; })[0];
      return v ? v.price : 0;
    }
    return it.price || 0;
  }
  function lineKey(id, variant) { return id + "|" + (variant || ""); }
  function addLine(item, variant) {
    var key = lineKey(item.id, variant);
    var found = state.cart.filter(function (l) { return lineKey(l.id, l.variant) === key; })[0];
    if (found) found.qty++;
    else state.cart.push({ id: item.id, variant: variant || "", qty: 1 });
    saveCart(); paintBar(); toast("اتضاف للسلة: " + item.name);
  }
  function setQty(idx, delta) {
    var l = state.cart[idx]; if (!l) return;
    l.qty += delta;
    if (l.qty <= 0) state.cart.splice(idx, 1);
    saveCart(); paintBar();
    if (state.cart.length) cartSheet(); else { closeSheet(); }
  }
  function subtotal() { return state.cart.reduce(function (s, l) { return s + unitPrice(l) * l.qty; }, 0); }
  function count() { return state.cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function deliveryFee() {
    var d = state.menu.restaurant.delivery || {}, sub = subtotal();
    if (!sub) return 0;
    if (d.freeOver && sub >= d.freeOver) return 0;
    return Number(d.fee) || 0;
  }
  function paintBar() {
    var c = count();
    $("barSum").textContent = money(subtotal() + deliveryFee());
    $("barCount").textContent = c ? arNum(c) + (c === 1 ? " صنف" : " أصناف") : "السلة فاضية";
  }
  function toast(msg) {
    var t = $("toast");
    t.innerHTML = "<span>" + esc(msg) + "</span>";
    t.classList.add("on");
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove("on"); }, 1700);
  }

  /* ---------- sheets ---------- */
  function openSheet(title, html, foot, after) {
    $("sheetTitle").textContent = title;
    $("sheetBody").innerHTML = html;
    $("sheetFoot").innerHTML = foot || "";
    $("sheet").hidden = false;
    document.body.style.overflow = "hidden";
    if (after) after();
  }
  function closeSheet() {
    $("sheet").hidden = true;
    document.body.style.overflow = "";
  }
  function variantSheet(item) {
    var html = item.variants.map(function (v, i) {
      return '<button class="line" type="button" data-variant="' + i + '" style="width:100%;background:none;border:0;border-bottom:1px solid #f2e9db;text-align:start;cursor:pointer">' +
        '<div class="line-main"><div class="line-name">' + esc(v.label) + "</div></div>" +
        '<div class="line-price">' + money(v.price) + "</div></button>";
    }).join("");
    openSheet("اختار الحجم", html, "", function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-variant]"), function (b) {
        b.addEventListener("click", function () {
          addLine(item, item.variants[+b.dataset.variant].label);
          closeSheet();
        });
      });
    });
  }
  function cartSheet() {
    var d = state.menu.restaurant.delivery || {};
    if (!state.cart.length) {
      openSheet("السلة", '<p class="empty">السلة فاضية. اختار أصنافك من المنيو وابدأ الطلب.</p>', "");
      return;
    }
    var lines = state.cart.map(function (l, i) {
      var it = byId(l.id);
      return '<div class="line">' +
        '<img src="img/' + (it.img || "meals") + '-480.webp" alt="' + esc(it.name) + '" loading="lazy" width="52" height="52">' +
        '<div class="line-main"><div class="line-name">' + esc(it.name) + "</div>" +
        (l.variant ? '<div class="line-sub">' + esc(l.variant) + "</div>" : "") +
        '<div class="qty"><button type="button" data-dec="' + i + '" aria-label="قلل">−</button><b>' + arNum(l.qty) +
        '</b><button type="button" data-inc="' + i + '" aria-label="زود">+</button></div></div>' +
        '<div class="line-price">' + money(unitPrice(l) * l.qty) + "</div></div>";
    }).join("");

    var sub = subtotal(), fee = deliveryFee(), total = sub + fee;
    var min = Number(d.minOrder) || 0, belowMin = min && sub < min;
    var sum = '<div class="sum"><div><span>الإجمالي الفرعي</span><b>' + money(sub) + "</b></div>" +
      "<div><span>التوصيل</span><b>" + (fee ? money(fee) : "مجاني") + "</b></div>" +
      '<div class="total"><span>المطلوب دفعه</span><b>' + money(total) + "</b></div></div>";
    var warn = belowMin ? '<div class="warn">أقل قيمة للطلب ' + money(min) + ". ناقصك " + money(min - sub) + " عشان تقدر تبعت الطلب.</div>" : "";
    var user = {};
    try { user = JSON.parse(localStorage.getItem(LS_USER) || "{}"); } catch (e) {}
    var form = '<div class="form" id="orderForm">' +
      '<div class="row2"><label>الاسم<input id="fName" autocomplete="name" value="' + esc(user.name || "") + '" placeholder="اسمك"></label>' +
      '<label>الموبايل<input id="fPhone" inputmode="tel" autocomplete="tel" value="' + esc(user.phone || "") + '" placeholder="01xxxxxxxxx"></label></div>' +
      '<label>العنوان بالتفصيل<input id="fAddr" autocomplete="street-address" value="' + esc(user.address || "") + '" placeholder="الشارع، العمارة، الدور، علامة مميزة"></label>' +
      '<label>ملاحظات للمطعم (اختياري)<textarea id="fNote" placeholder="مثلاً: بدون بصل، تومية زيادة…"></textarea></label>' +
      "</div>";
    var foot = sum + warn + form +
      '<button class="send" id="sendWa" type="button" disabled>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1.9-.2-3.8-1.3-1.6-.9-2.7-2.4-3-2.8-.3-.4-.9-1.3-.9-2.4s.6-1.7.8-1.9c.2-.2.4-.3.6-.3h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.3-.1.5.2.3.7 1.1 1.4 1.7.9.8 1.6 1 1.9 1.1.2.1.4.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3.1.2.1.7-.1 1.4z"/></svg>' +
      "أرسل الطلب على واتساب</button>" +
      '<p class="foot-note">هيفتح واتساب المطعم برسالة فيها طلبك كامل. المطعم يأكد الطلب والأسعار ووقت التوصيل.</p>';

    openSheet("مراجعة الطلب", lines, foot, function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-inc]"), function (b) {
        b.addEventListener("click", function () { setQty(+b.dataset.inc, 1); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-dec]"), function (b) {
        b.addEventListener("click", function () { setQty(+b.dataset.dec, -1); });
      });
      var btn = $("sendWa");
      function valid() {
        var ok = !belowMin && state.cart.length > 0 &&
          $("fName").value.trim().length > 1 &&
          /^0?1\d{9}$/.test($("fPhone").value.replace(/[\s-]/g, "")) &&
          $("fAddr").value.trim().length > 4;
        btn.disabled = !ok;
        return ok;
      }
      ["fName", "fPhone", "fAddr"].forEach(function (id) { $(id).addEventListener("input", valid); });
      valid();
      btn.addEventListener("click", function () {
        if (!valid()) return;
        var u = { name: $("fName").value.trim(), phone: $("fPhone").value.trim(), address: $("fAddr").value.trim() };
        try { localStorage.setItem(LS_USER, JSON.stringify(u)); } catch (e) {}
        window.location.href = buildWaLink(u, $("fNote").value.trim());
      });
    });
  }

  function buildWaLink(user, note) {
    var r = state.menu.restaurant;
    var lines = ["*طلب جديد من منيو " + r.name + "*", ""];
    state.cart.forEach(function (l, i) {
      var it = byId(l.id);
      lines.push(arNum(i + 1) + ". " + arNum(l.qty) + " × " + it.name + (l.variant ? " (" + l.variant + ")" : "") + " — " + money(unitPrice(l) * l.qty));
    });
    var sub = subtotal(), fee = deliveryFee();
    lines.push("");
    lines.push("الإجمالي الفرعي: " + money(sub));
    lines.push("التوصيل: " + (fee ? money(fee) : "مجاني"));
    lines.push("*المطلوب دفعه: " + money(sub + fee) + "*");
    lines.push("");
    lines.push("الاسم: " + user.name);
    lines.push("الموبايل: " + user.phone);
    lines.push("العنوان: " + user.address);
    if (note) lines.push("ملاحظات: " + note);
    lines.push("");
    lines.push("(الطلب من المنيو الأونلاين)");
    return "https://wa.me/" + String(r.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  /* ---------- events ---------- */
  function wire() {
    document.addEventListener("click", function (e) {
      var add = e.target.closest ? e.target.closest("[data-add]") : null;
      if (add) {
        var item = byId(add.dataset.add);
        if (!item) return;
        if (item.variants && item.variants.length) variantSheet(item);
        else addLine(item, "");
        return;
      }
      if (e.target.closest("[data-close]")) closeSheet();
    });
    $("barBtn").addEventListener("click", cartSheet);
    $("bestMore").addEventListener("click", function () { state.bestAll = !state.bestAll; renderBest(); });
    $("q").addEventListener("input", function () {
      state.q = this.value;
      $("qClear").hidden = !this.value;
      runSearch();
    });
    $("qClear").addEventListener("click", clearSearch);
    $("resultsClear").addEventListener("click", clearSearch);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) setActiveCat(en.target.id.replace("sec-", ""));
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      setTimeout(function () {
        Array.prototype.forEach.call(document.querySelectorAll(".cat-sec"), function (s) { io.observe(s); });
      }, 300);
    }
    setInterval(paintStatus, 60000);
  }

  function boot() {
    fetch("data/menu.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("menu"); return r.json(); })
      .then(function (menu) {
        state.menu = menu;
        loadCart();
        renderCats(); renderBest(); renderOffers(); renderSections(); renderInfo(); paintBar(); paintStatus();
        wire();
      })
      .catch(function () {
        $("sections").innerHTML = '<p class="empty">مش قادرين نحمّل المنيو دلوقتي. اتأكد من الإنترنت وجرّب تحدّث الصفحة.</p>';
      });
  }
  boot();
})();
