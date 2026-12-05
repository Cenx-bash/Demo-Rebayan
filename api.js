/* ReBayan — Pro layer v2. Load AFTER script.js.
   Non-destructive DOM enhancements + previously-missing interactions. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ic = (n) => (window.RBIcons ? window.RBIcons.icon(n) : "");
  const peso = (n) => "₱" + Number(n).toLocaleString("en-US");
  const RB = () => window.RB; // resolved lazily
  const LOW_STOCK = { stool: 1, tote: 8, sling: 5 };

  /* ============================================================
     SHELL: header, mobile tabs, footer, to-top
     ============================================================ */
  function buildShell() {
    const header = $(".top-header");
    if (!header) return;

    /* logo */
    const logo = document.createElement("a");
    logo.className = "logo";
    logo.href = "#/home";
    logo.innerHTML =
      '<span class="brand-mark" aria-hidden="true">R</span>ReBayan';

    /* clone rail links into top nav + mobile panel */
    const all = $$(".railnav .rail-btn").map((a) => ({
      href: a.getAttribute("href"),
      screen: a.dataset.screen,
      label: a.childNodes[0].textContent.trim(),
    }));
    const primary = [
      "home",
      "explore",
      "store",
      "impact",
      "community",
      "dashboard",
    ];
    const link = (l) =>
      `<a href="${l.href}" data-screen="${l.screen}">${l.label}</a>`;

    const nav = document.createElement("nav");
    nav.className = "topnav";
    nav.setAttribute("aria-label", "Main");
    nav.innerHTML = all
      .filter((l) => primary.includes(l.screen))
      .map(link)
      .join("");

    const burger = document.createElement("button");
    burger.type = "button";
    burger.className = "menu-btn";
    burger.setAttribute("aria-label", "Menu");
    burger.setAttribute("aria-expanded", "false");
    burger.innerHTML = "<span></span><span></span><span></span>";

    const panel = document.createElement("nav");
    panel.className = "menu-panel";
    panel.hidden = true;
    panel.setAttribute("aria-label", "Menu");
    panel.innerHTML = all.map(link).join("");

    const closeMenu = () => {
      panel.hidden = true;
      burger.setAttribute("aria-expanded", "false");
    };
    burger.addEventListener("click", (e) => {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
      burger.setAttribute("aria-expanded", String(!panel.hidden));
    });
    panel.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("click", (e) => {
      if (!panel.hidden && !panel.contains(e.target) && e.target !== burger)
        closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });

    header.prepend(nav);
    header.prepend(logo);
    header.prepend(burger);
    header.append(panel);

    /* mobile tab bar */
    const tabs = [
      ["home", "home", "Home"],
      ["explore", "bag", "Shop"],
      ["chat", "chat", "Chat"],
      ["tracking", "package", "Orders"],
      ["dashboard", "store", "Sell"],
    ];
    const tb = document.createElement("nav");
    tb.className = "tabbar";
    tb.setAttribute("aria-label", "Mobile");
    tb.innerHTML = tabs
      .map(
        ([k, i, l]) =>
          `<a href="#/${k}" data-tab="${k}"><span>${ic(i)}</span>${l}</a>`,
      )
      .join("");
    document.body.append(tb);

    /* footer */
    const foot = document.createElement("footer");
    foot.className = "site-footer";
    foot.innerHTML = `
      <div class="footer-grid">
        <div><div class="logo" style="margin-bottom:12px"><span class="brand-mark">R</span>ReBayan</div>
          <p style="max-width:320px;font-size:14px">The Philippines' marketplace for upcycled goods, made by local artisans.</p></div>
        <div><h6>Shop</h6><a href="#/explore">All products</a><a href="#/store">Featured artisan</a><a href="#/tracking">Track order</a></div>
        <div><h6>Company</h6><a href="#/impact">Sustainability</a><a href="#/community">Community</a><a href="#/dashboard">Sell on ReBayan</a></div>
        <div><h6>Stay in the loop</h6><form id="newsletter"><input type="email" required placeholder="you@email.com" aria-label="Email"/>
          <button class="btn btn-primary btn-sm" type="submit">Join</button></form></div>
      </div>
      <div class="footer-bottom">© ${new Date().getFullYear()} ReBayan · Naga City, Philippines</div>`;
    $(".stage").append(foot);

    $("#newsletter").addEventListener("submit", (e) => {
      e.preventDefault();
      e.target.reset();
      RB()?.toast?.("Thanks for subscribing!");
    });

    /* back-to-top + scrolled header */
    const top = document.createElement("button");
    top.className = "to-top";
    top.type = "button";
    top.setAttribute("aria-label", "Back to top");
    top.textContent = "↑";
    top.addEventListener("click", () =>
      scrollTo({ top: 0, behavior: "smooth" }),
    );
    document.body.append(top);

    addEventListener(
      "scroll",
      () => {
        header.classList.toggle("scrolled", scrollY > 8);
        top.classList.toggle("show", scrollY > 600);
      },
      { passive: true },
    );
  }

  /* ============================================================
     NAV STATE SYNC (top nav, mobile panel, tab bar)
     ============================================================ */
  function syncNav() {
    const name = location.hash.replace(/^#\/?/, "").split("/")[0] || "home";
    $$(".topnav a, .menu-panel a").forEach((a) =>
      a.classList.toggle("active", a.dataset.screen === name),
    );
    $$(".tabbar a").forEach((a) =>
      a.classList.toggle("active", a.dataset.tab === name),
    );
  }

  /* ============================================================
     PER-SCREEN ENHANCEMENTS (idempotent — runs after every render)
     ============================================================ */
  function enhanceScreen() {
    const c = $("#screen-container");
    if (!c) return;

    /* --- image fade-in --- */
    $$(".pcard .img img:not([data-pro])", c).forEach((img) => {
      img.dataset.pro = "1";
      if (img.complete) img.classList.add("loaded");
      else img.onload = img.onerror = () => img.classList.add("loaded");
    });

    /* --- low stock tags on cards --- */
    $$(".pcard:not([data-pro])", c).forEach((card) => {
      card.dataset.pro = "1";
      const n = LOW_STOCK[card.dataset.id];
      if (n && n <= 5 && !$(".stock-tag", card)) {
        const tag = document.createElement("div");
        tag.className = "stock-tag";
        tag.textContent = n === 1 ? "Only 1 left!" : `Only ${n} left`;
        $(".meta", card)?.after(tag);
      }
    });

    /* --- home: trust strip --- */
    const home = $("#screen-home", c);
    if (home && !$(".trust", home)) {
      const t = document.createElement("div");
      t.className = "trust";
      t.innerHTML = [
        ["truck", "Free shipping", "Orders over ₱1,500"],
        ["leaf", "Verified upcycled", "Every maker vetted"],
        ["lock", "Secure checkout", "Buyer protection"],
        ["undo", "7-day returns", "No-hassle refunds"],
      ]
        .map(
          ([i, a, b]) =>
            `<div><i>${ic(i)}</i><span><b>${a}</b>${b}</span></div>`,
        )
        .join("");
      $(".hero", home).after(t);
    }

    /* --- PDP: perks --- */
    const ctas = $(".pd-ctas", c);
    if (ctas && !$(".perks", c)) {
      const p = document.createElement("div");
      p.className = "perks";
      p.innerHTML = `<div>${ic("truck")} Delivery in 3–5 days</div>
        <div>${ic("undo")} 7-day returns on unused items</div>
        <div>${ic("lock")} Secure payment &amp; buyer protection</div>`;
      ctas.after(p);
    }

    /* --- PDP: gallery thumbnail switching --- */
    const gallery = $(".pd-gallery", c);
    if (gallery && !gallery.dataset.wired) {
      gallery.dataset.wired = "1";
      const main = $(".pd-main-img", gallery);
      $$(".thumb", gallery).forEach((thumb) => {
        thumb.addEventListener("click", () => {
          $$(".thumb", gallery).forEach((x) => x.classList.remove("on"));
          thumb.classList.add("on");
          if (main) main.style.backgroundImage = thumb.style.backgroundImage;
        });
      });
    }

    /* --- PDP: quantity stepper --- */
    const buy = $("#pdBuy", c);
    if (buy && !buy.dataset.qtyWired && !buy.disabled) {
      buy.dataset.qtyWired = "1";
      const wrap = document.createElement("div");
      wrap.className = "qty-stepper";
      wrap.innerHTML = `
        <button type="button" data-qty-dec aria-label="Decrease">−</button>
        <span data-qty-val aria-live="polite">1</span>
        <button type="button" data-qty-inc aria-label="Increase">+</button>`;
      buy.parentNode.insertBefore(wrap, buy);

      let qty = 1;
      const val = $("[data-qty-val]", wrap);
      const pid = RB()?.router?.parse()?.param;
      const product = pid ? RB()?.productById(pid) : null;
      const max = product ? product.stock : 99;

      const set = (n) => {
        qty = Math.max(1, Math.min(max, n));
        val.textContent = qty;
      };
      $("[data-qty-dec]", wrap).addEventListener("click", () => set(qty - 1));
      $("[data-qty-inc]", wrap).addEventListener("click", () => set(qty + 1));

      buy.addEventListener(
        "click",
        (e) => {
          if (!pid || !RB()?.cart) return;
          e.stopImmediatePropagation();
          e.preventDefault();
          RB().cart.add(pid, qty);
          set(1);
        },
        true,
      );
    }

    /* --- Follow toggle on store screen --- */
    const follow = $("[data-follow]", c);
    if (follow && !follow.dataset.wired) {
      follow.dataset.wired = "1";
      follow.addEventListener("click", () => {
        const on = follow.classList.toggle("on");
        follow.textContent = on ? "Following ✓" : "Follow";
        RB()?.toast?.(on ? "Following Kalikasan Krafts" : "Unfollowed");
      });
    }

    /* --- chat auto-scroll to newest message --- */
    const body = $("#chatBody", c);
    if (body) body.scrollTop = body.scrollHeight;

    /* --- focus chat input after send --- */
    const chatForm = $("#chatForm", c);
    if (chatForm && !chatForm.dataset.wired) {
      chatForm.dataset.wired = "1";
      chatForm.addEventListener("submit", () => {
        setTimeout(() => $("#chatInput")?.focus(), 0);
      });
    }
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    try {
      buildShell();
      syncNav();
      addEventListener("hashchange", syncNav);

      const container = $("#screen-container");
      if (container) {
        new MutationObserver(enhanceScreen).observe(container, {
          childList: true,
          subtree: true,
        });
        enhanceScreen();
      }
    } catch (e) {
      console.error("[pro] init failed:", e);
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
