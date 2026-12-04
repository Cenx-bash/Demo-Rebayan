/* ReBayan — Extras layer. Load AFTER pro.js (defer). Additive, idempotent. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const RB = () => window.RB;
  const ls = {
    get(k, fb) {
      try {
        const v = localStorage.getItem("rebayan.x." + k);
        return v ? JSON.parse(v) : fb;
      } catch {
        return fb;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("rebayan.x." + k, JSON.stringify(v));
      } catch {}
    },
  };
  const esc = (v) => (RB() ? RB().esc(v) : String(v));
  const peso = (n) => "₱" + Number(n).toLocaleString("en-US");
  const toast = (m) => RB()?.toast?.(m);

  /* ---------- theme ---------- */
  const applyTheme = (t) => {
    document.documentElement.dataset.theme = t;
    $('meta[name="theme-color"]')?.setAttribute(
      "content",
      t === "dark" ? "#15120f" : "#f3ece2",
    );
    const b = $("#themeBtn");
    if (b) b.textContent = t === "dark" ? "☀" : "☾";
  };
  applyTheme(ls.get("theme", "light"));

  /* ---------- header: theme + wishlist buttons ---------- */
  function buildHeader() {
    const actions = $(".top-actions");
    if (!actions || $("#wishBtn")) return;
    const fb = $(".footer-bottom");
    if (fb && !$("#themeBtn")) {
      const theme = document.createElement("button");
      theme.type = "button";
      theme.id = "themeBtn";
      theme.className = "x-theme";
      theme.setAttribute("aria-label", "Toggle dark mode");
      fb.append(theme);
    }
    const wl = document.createElement("button");
    wl.type = "button";
    wl.id = "wishBtn";
    wl.className = "icon-btn";
    wl.setAttribute("aria-label", "Wishlist");
    wl.innerHTML = `${RB().icon("heart")}<span class="count-badge" id="wishBadge" hidden>0</span>`;
    actions.prepend(wl);
    applyTheme(ls.get("theme", "light"));
    updateWishBadge();
  }
  function updateWishBadge() {
    const b = $("#wishBadge");
    if (!b || !RB()) return;
    const n = RB().AppState.get().wishlist.length;
    b.textContent = n;
    b.hidden = !n;
  }

  /* ---------- wishlist panel ---------- */
  let modal;
  function renderWishlist() {
    if (!modal) return;
    const ids = RB().AppState.get().wishlist;
    const items = ids.map(RB().productById).filter(Boolean);
    $(".x-modal-body", modal).innerHTML = items.length
      ? items
          .map(
            (p) => `<div class="x-wl-row">
        <a href="#/product/${esc(p.id)}" data-x-close><img src="${esc(p.img)}" alt="" width="64" height="64"/></a>
        <div class="x-wl-info"><b>${esc(p.name)}</b><span>${peso(p.price)} · ${esc(p.seller)}</span></div>
        <button type="button" class="btn btn-primary btn-sm" data-x-wl-add="${esc(p.id)}" ${p.stock ? "" : "disabled"}>Add</button>
        <button type="button" class="cart-remove" data-x-wl-rm="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">${RB().icon("x")}</button></div>`,
          )
          .join("")
      : `<p class="x-empty">Nothing saved yet. Tap the heart on any product.</p>`;
  }
  function openWishlist() {
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "x-modal";
      modal.innerHTML = `<div class="x-modal-card" role="dialog" aria-label="Wishlist"><div class="x-modal-head"><h3>Wishlist</h3>
        <button type="button" class="icon-btn" data-x-close aria-label="Close">${RB().icon("x")}</button></div><div class="x-modal-body"></div></div>`;
      document.body.append(modal);
    }
    renderWishlist();
    modal.classList.add("open");
  }
  const closeWishlist = () => modal?.classList.remove("open");

  /* ---------- promo codes ---------- */
  let promo = null;
  const PROMOS = {
    REBAYAN10: { label: "10% off", fn: (t) => Math.round(t.subtotal * 0.1) },
    SHIPFREE: { label: "Free shipping", fn: (t) => t.shipping },
    KALIKASAN50: { label: "₱50 off", fn: (t) => (t.subtotal >= 500 ? 50 : 0) },
  };
  const totals = () => RB().selectors.totals(RB().AppState.get());
  const discount = () => {
    if (!promo) return 0;
    const t = totals();
    return t.items.length ? Math.min(t.total, PROMOS[promo].fn(t)) : 0;
  };
  function paintPromo() {
    const wrap = $("#screen-checkout");
    if (!wrap) return;
    $(".x-disc", wrap)?.remove();
    const totalRow = $(".summary-row.total", wrap);
    const t = totals();
    if (!totalRow) return;
    const d = discount();
    if (d) {
      const row = document.createElement("div");
      row.className = "summary-row x-disc";
      row.innerHTML = `<span>Promo ${esc(promo)}</span><span>−${peso(d)}</span>`;
      totalRow.before(row);
    }
    totalRow.lastElementChild.textContent = peso(t.total - d);
  }
  function enhanceCheckout() {
    const wrap = $("#screen-checkout");
    if (!wrap) return;
    const ins = $$(".co-block:first-child .input", wrap);
    if (ins[0] && !ins[0].dataset.x) {
      const saved = ls.get("delivery", []);
      ins.forEach((i, k) => {
        i.dataset.x = "1";
        i.value = saved[k] || "";
      });
    }
    if (!$(".x-promo", wrap)) {
      const f = document.createElement("div");
      f.className = "x-promo";
      f.innerHTML = `<input id="promoInput" class="input" placeholder="Promo code (try REBAYAN10)" aria-label="Promo code" value="${esc(promo || "")}"/>
        <button type="button" class="btn btn-outline btn-sm" data-x-promo>Apply</button>`;
      $("#cartItems", wrap)?.after(f);
    }
    paintPromo();
  }

  /* ---------- PDP: reviews, recently viewed, share ---------- */
  const SAMPLE = [
    ["Mika R.", 5, "Sturdy and beautiful. Love the story behind the materials."],
    ["Jon D.", 5, "Arrived in 3 days and was packed with recycled paper."],
    ["Liza P.", 4, "Colour slightly differs from the photo, but great quality."],
  ];
  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  function reviewsHTML(pid) {
    const all = [...SAMPLE, ...(ls.get("reviews", {})[pid] || [])];
    const avg = all.reduce((n, r) => n + r[1], 0) / all.length;
    return `<div class="section-head"><h2>Reviews</h2><span class="dev-note"><span class="x-stars">${stars(Math.round(avg))}</span> ${avg.toFixed(1)} · ${all.length} reviews</span></div>
      <div class="x-reviews-grid"><div>${all
        .map(
          (r) =>
            `<div class="x-review"><div class="x-stars">${stars(r[1])}</div><p>${esc(r[2])}</p><span class="dev-note">— ${esc(r[0])}</span></div>`,
        )
        .join("")}</div>
      <form class="x-review-form card" id="reviewForm"><h4>Write a review</h4>
        <input class="input" name="n" placeholder="Your name" required maxlength="30"/>
        <select class="input" name="r" aria-label="Rating">${[5, 4, 3, 2, 1].map((i) => `<option value="${i}">${stars(i)}</option>`).join("")}</select>
        <textarea class="input" name="t" rows="3" placeholder="How was it?" required maxlength="300"></textarea>
        <button class="btn btn-primary btn-sm" type="submit">Post review</button></form></div>`;
  }
  function enhancePDP() {
    const pd = $("#screen-product");
    if (!pd) return;
    const pid = RB().router.parse().param;
    const p = RB().productById(pid);
    if (!p) return;
    if (!$(".x-reviews", pd)) {
      const s = document.createElement("section");
      s.className = "section x-reviews";
      s.innerHTML = reviewsHTML(pid);
      $(".pd-wrap", pd).after(s);
    }
    if (!$(".x-recent", pd)) {
      const rv = ls.get("recent", []);
      const others = rv.filter((x) => x !== pid).map(RB().productById).filter(Boolean);
      if (others.length) {
        const s = document.createElement("section");
        s.className = "section x-recent";
        s.innerHTML = `<div class="section-head"><h2>Recently viewed</h2></div><div class="x-mini-row">${others
          .map(
            (o) => `<a class="x-mini" href="#/product/${esc(o.id)}"><img src="${esc(o.img)}" alt="" loading="lazy"/><b>${esc(o.name)}</b><span>${peso(o.price)}</span></a>`,
          )
          .join("")}</div>`;
        $(".x-reviews", pd).after(s);
      }
      ls.set("recent", [pid, ...rv.filter((x) => x !== pid)].slice(0, 6));
    }
    if (!$("#shareBtn", pd)) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = "shareBtn";
      b.className = "x-share";
      b.textContent = "Share";
      $(".pd-meta", pd)?.append(b);
    }
  }

  /* ---------- home: testimonials + FAQ ---------- */
  function enhanceHome() {
    const home = $("#screen-home");
    if (!home || $(".x-voices", home)) return;
    const voices = [
      ["Ana C.", "Naga City", "The parol is a conversation starter. Everyone asks where it's from."],
      ["Paolo S.", "Cebu", "Finally furniture that has a story, and it's actually well made."],
      ["Gina L.", "Iloilo", "I sell my tote here now. Orders tripled in two months."],
    ];
    const faqs = [
      ["Are the products really upcycled?", "Yes. Every maker is vetted and each listing shows its materials and where they came from."],
      ["How long is delivery?", "3–5 days via J&T Express or 2–4 days via LBC. Orders over ₱1,500 ship free."],
      ["Can I return an item?", "Unused items can be returned within 7 days for a refund."],
      ["How do I sell on ReBayan?", "Open the Seller Hub, list your product with its material story, and start receiving orders."],
    ];
    const sec = document.createElement("section");
    sec.className = "section x-voices";
    sec.innerHTML = `<div class="section-head"><h2>Loved by buyers &amp; makers</h2></div>
      <div class="steps">${voices.map(([n, l, q]) => `<figure class="step"><p class="x-quote">“${esc(q)}”</p><figcaption><b>${n}</b> · <span class="dev-note">${l}</span></figcaption></figure>`).join("")}</div>
      <div class="section-head" style="margin-top:56px"><h2>Questions</h2></div>
      <div class="x-faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
    ($(".banner-section", home) || home.lastElementChild).before(sec);
  }

  /* ---------- explore: result count + clear hint ---------- */
  function enhanceExplore() {
    const grid = $('[data-testid="explore-products"]');
    if (!grid || $(".x-sale-note")) return;
    const sale = RB().PRODUCTS.filter((p) => p.oldPrice).length;
    const note = document.createElement("p");
    note.className = "dev-note x-sale-note";
    note.textContent = `${sale} items on sale right now.`;
    grid.before(note);
  }

  /* ---------- impact: calculator ---------- */
  function enhanceImpact() {
    const el = $("#screen-impact");
    if (!el || $(".x-calc", el)) return;
    const c = document.createElement("div");
    c.className = "x-calc card";
    c.innerHTML = `<h3>Your impact calculator</h3>
      <label class="dev-note" for="calcRange">Upcycled items you buy per month: <b id="calcN">2</b></label>
      <input type="range" id="calcRange" class="range-slider" min="1" max="10" value="2"/>
      <div class="impact-grid" style="margin-top:20px"><div class="impact-metric"><div class="n" id="calcKg">0</div><div class="l">kg waste diverted / year</div></div>
      <div class="impact-metric"><div class="n" id="calcPeso">0</div><div class="l">paid to local makers / year</div></div></div>`;
    el.append(c);
    const upd = () => {
      const n = Number($("#calcRange").value);
      $("#calcN").textContent = n;
      $("#calcKg").textContent = (n * 12 * 0.9).toFixed(0);
      $("#calcPeso").textContent = peso(n * 12 * 600 * 0.85);
    };
    $("#calcRange").addEventListener("input", upd);
    upd();
  }

  /* ---------- community: events ---------- */
  function enhanceCommunity() {
    const sec = $("#screen-community .section");
    if (!sec || $(".x-events", sec)) return;
    const rsvp = ls.get("rsvp", []);
    const ev = [
      ["e1", "Naga Swap Meet", "Sat · 9:00 AM", "Naga City Plaza"],
      ["e2", "Weaving Workshop", "Sun · 2:00 PM", "Kalikasan Krafts studio"],
      ["e3", "Coastal Clean-up", "Next Sat · 7:00 AM", "Iloilo Esplanade"],
    ];
    const w = document.createElement("div");
    w.className = "x-events";
    w.innerHTML = `<div class="section-head" style="margin-top:48px"><h2>Upcoming events</h2></div><div class="steps">${ev
      .map(
        ([id, t, d, p]) => `<div class="step"><h3>${t}</h3><p>${d}<br/>${p}</p>
        <button type="button" class="btn ${rsvp.includes(id) ? "btn-primary" : "btn-outline"} btn-sm" data-x-rsvp="${id}" style="margin-top:16px">${rsvp.includes(id) ? "Going ✓" : "RSVP"}</button></div>`,
      )
      .join("")}</div>`;
    sec.append(w);
  }

  /* ---------- dashboard: earnings chart ---------- */
  function enhanceDashboard() {
    const d = $("#screen-dashboard .dash-2col");
    if (!d || $(".x-earn", d)) return;
    const days = [["Mon", 3200], ["Tue", 4100], ["Wed", 2800], ["Thu", 5200], ["Fri", 6100], ["Sat", 7400], ["Sun", 4900]];
    const max = Math.max(...days.map((x) => x[1]));
    const c = document.createElement("div");
    c.className = "chart-card x-earn";
    c.style.marginTop = "20px";
    c.innerHTML = `<h4 style="margin-bottom:20px">This week</h4><div class="x-bars">${days
      .map(([l, v]) => `<div title="${peso(v)}"><i style="height:${Math.round((v / max) * 100)}%"></i><span>${l}</span></div>`)
      .join("")}</div>
      <h4 style="margin:24px 0 8px">Top products</h4>${RB()
        .PRODUCTS.slice()
        .sort((a, b) => b.sold - a.sold)
        .slice(0, 3)
        .map((p) => `<div class="order-row"><span style="flex:1">${esc(p.name)}</span><span>${p.sold} sold</span><span>${peso(p.price * p.sold)}</span></div>`)
        .join("")}`;
    d.append(c);
  }

  /* ---------- run ---------- */
  let raf = 0,
    lastKey = "";
  function enhance() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      try {
        buildHeader();
        const n = RB().router.current;
        const key = n + "/" + (RB().router.param || "");
        if (key !== lastKey) {
          if (lastKey) scrollTo(0, 0);
          lastKey = key;
        }
        if (n === "home") enhanceHome();
        if (n === "explore") enhanceExplore();
        if (n === "product") enhancePDP();
        if (n === "checkout") enhanceCheckout();
        if (n === "impact") enhanceImpact();
        if (n === "community") enhanceCommunity();
        if (n === "dashboard") enhanceDashboard();
      } catch (e) {
        console.error("[extras]", e);
      }
    });
  }

  function bind() {
    // price slider: update label while dragging, re-render only on release
    document.addEventListener(
      "input",
      (e) => {
        if (e.target.id !== "priceRange") return;
        e.stopImmediatePropagation();
        const l = $("#priceMaxLabel");
        if (l) l.textContent = peso(e.target.value);
      },
      true,
    );
    document.addEventListener("change", (e) => {
      if (e.target.id !== "priceRange") return;
      RB().AppState.set((s) => ({ ...s, maxPrice: Number(e.target.value) }));
      RB().router.render();
      $("#priceRange")?.focus();
    });
    // broken images get a clean placeholder
    document.addEventListener(
      "error",
      (e) => {
        if (e.target.tagName === "IMG") e.target.classList.add("broken");
      },
      true,
    );
    // delivery details: persist while typing, validate before ordering
    const deliveryInputs = () => $$("#screen-checkout .co-block:first-child .input");
    document.addEventListener("input", (e) => {
      if (e.target.closest?.("#screen-checkout .co-block:first-child") && e.target.classList.contains("input"))
        ls.set("delivery", deliveryInputs().map((i) => i.value));
    });
    document.addEventListener(
      "click",
      (e) => {
        if (e.target.id !== "placeOrder") return;
        const bad = deliveryInputs().find((i) => !i.value.trim());
        if (!bad) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        toast("Please complete your delivery details");
        bad.focus();
      },
      true,
    );

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("#themeBtn")) {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        ls.set("theme", next);
        applyTheme(next);
      } else if (t.closest("#wishBtn")) openWishlist();
      else if (t.closest("[data-x-close]") || t.classList?.contains("x-modal")) closeWishlist();
      else if (t.closest("[data-x-wl-add]")) RB().cart.add(t.closest("[data-x-wl-add]").dataset.xWlAdd);
      else if (t.closest("[data-x-wl-rm]")) RB().wishlist.toggle(t.closest("[data-x-wl-rm]").dataset.xWlRm);
      else if (t.closest("[data-x-promo]")) {
        const code = $("#promoInput").value.trim().toUpperCase();
        if (!code) promo = null;
        else if (!PROMOS[code]) return toast("Invalid promo code");
        else {
          promo = code;
          toast(`${PROMOS[code].label} applied`);
        }
        paintPromo();
      } else if (t.closest("#shareBtn")) {
        const url = location.href;
        (navigator.share
          ? navigator.share({ title: document.title, url }).catch(() => {})
          : navigator.clipboard?.writeText(url).then(() => toast("Link copied"))
        );
      } else if (t.closest("[data-x-rsvp]")) {
        const id = t.closest("[data-x-rsvp]").dataset.xRsvp;
        const list = ls.get("rsvp", []);
        const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
        ls.set("rsvp", next);
        const b = t.closest("[data-x-rsvp]");
        const on = next.includes(id);
        b.textContent = on ? "Going ✓" : "RSVP";
        b.classList.toggle("btn-primary", on);
        b.classList.toggle("btn-outline", !on);
        toast(on ? "You're on the list" : "RSVP removed");
      }
    });
    document.addEventListener("submit", (e) => {
      if (e.target.id !== "reviewForm") return;
      e.preventDefault();
      const f = new FormData(e.target);
      const pid = RB().router.parse().param;
      const all = ls.get("reviews", {});
      all[pid] = [...(all[pid] || []), [f.get("n"), Number(f.get("r")), f.get("t")]];
      ls.set("reviews", all);
      $(".x-reviews")?.remove();
      enhancePDP();
      toast("Thanks for your review!");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeWishlist();
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        $("#globalSearch")?.focus();
      }
    });
    RB().AppState.subscribe(() => {
      updateWishBadge();
      renderWishlist();
    });
    // apply promo discount to saved order total
    const orig = RB().cart.placeOrder;
    RB().cart.placeOrder = function () {
      const d = discount();
      orig.call(RB().cart);
      if (d)
        RB().AppState.set((s) =>
          s.lastOrder ? { ...s, lastOrder: { ...s.lastOrder, total: Math.max(0, s.lastOrder.total - d) } } : s,
        );
      promo = null;
    };
    new MutationObserver(enhance).observe($("#screen-container"), { childList: true, subtree: true });
    enhance();
  }

  function init() {
    if (!window.RB || !$("#screen-container")) return setTimeout(init, 50);
    bind();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
