/* Amarpal Singh · Projects website
   All text that comes from the API is inserted with textContent (never innerHTML). */
(function () {
  "use strict";

  /* ================= helpers ================= */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const finePointer = matchMedia("(hover:hover) and (min-width:901px)").matches;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Create an element: h("a.btn", { href }, "text", child) */
  function h(tag, attrs, ...children) {
    const [name, ...classes] = tag.split(".");
    const el = document.createElement(name);
    if (classes.length) el.className = classes.join(" ");
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "text") el.textContent = v;
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  /** Build an icon from a fixed (trusted) SVG string. */
  function icon(markup) {
    const t = document.createElement("template");
    t.innerHTML = markup.trim();
    return t.content.firstElementChild;
  }
  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h14M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    soundOff: '<svg class="i-off" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/></svg>',
    soundOn: '<svg class="i-on" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /** Only allow http(s) links from the API. */
  function safeUrl(url) {
    if (typeof url !== "string" || !url.trim()) return "";
    try {
      const u = new URL(url, location.href);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }
  /** Smaller Cloudinary image for cards. */
  function sized(url, w) {
    const u = safeUrl(url);
    return u.includes("res.cloudinary.com") ? u.replace("/upload/f_auto,q_auto/", `/upload/f_auto,q_auto,w_${w}/`) : u;
  }
  function youtubeId(url) {
    try {
      const u = new URL(url);
      if (u.hostname.endsWith("youtu.be")) return u.pathname.slice(1);
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);
      return m ? m[2] : null;
    } catch {
      return null;
    }
  }
  const monthYear = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "");

  const STATUS = {
    current: { pill: "Available now", tag: "Now Available" },
    upcoming: { pill: "Launching soon", tag: "Launching Soon" },
    past: { pill: "Delivered", tag: "Delivered" },
  };
  const pillText = (p) => (p.status === "past" ? (p.pastBadge === "sold-out" ? "Sold out" : "Delivered") : STATUS[p.status].pill);

  document.documentElement.classList.remove("no-js");
  $("#year").textContent = new Date().getFullYear();

  /* ================= scroll effects ================= */
  const nav = $("#nav");
  const navLinks = $("#navLinks");
  const progress = $("#progress");
  const waFloat = $("#waFloat");
  let lastY = 0;
  function onScroll() {
    const y = scrollY;
    nav.classList.toggle("scrolled", y > 40);
    nav.classList.toggle("hide", y > lastY && y > 400 && !navLinks.classList.contains("open"));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    waFloat.classList.toggle("show", y > innerHeight * 0.6);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  const toggle = $("#navToggle");
  function setMenu(open) {
    navLinks.classList.toggle("open", open);
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  toggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
  $$("a", navLinks).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  /* Active nav link */
  const sectionObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting)
          $$("a", navLinks).forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("section[id]").forEach((s) => sectionObserver.observe(s));

  /* ================= animations (re-usable for new cards) ================= */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    const target = +el.dataset.count;
    if (reduceMotion) return void (el.textContent = target);
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1500);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const revealObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const siblings = $$(":scope > .reveal", el.parentElement);
        if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", `${Math.min(Math.max(0, siblings.indexOf(el)), 6) * 0.08}s`);
        el.classList.add("in");
        $$("[data-count]", el).forEach(countUp);
        revealObserver.unobserve(el);
      }),
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );
  function reveal(root = document) {
    if (root.classList && root.classList.contains("reveal")) revealObserver.observe(root);
    $$(".reveal:not(.in)", root).forEach((el) => revealObserver.observe(el));
  }

  function magnetic(root = document) {
    if (!finePointer || reduceMotion) return;
    $$(".magnetic", root).forEach((el) => {
      if (el.dataset.mag) return;
      el.dataset.mag = "1";
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "transform .5s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 500);
      });
    });
  }

  function tilt(cards) {
    if (!finePointer || reduceMotion) return;
    cards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        card.style.setProperty("--mx", x + "px");
        card.style.setProperty("--my", y + "px");
        card.style.transform = `perspective(1000px) rotateX(${(y / r.height - 0.5) * -3}deg) rotateY(${(x / r.width - 0.5) * 3}deg) translateY(-8px)`;
      });
      card.addEventListener("mouseleave", () => (card.style.transform = ""));
    });
  }

  /* Hero photo: slow parallax while scrolling */
  const heroBg = $("[data-hero-bg]");
  if (heroBg && !reduceMotion) {
    let ticking = false;
    addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = Math.min(scrollY, innerHeight);
          heroBg.style.transform = `translate3d(0, ${y * 0.3}px, 0) scale(1.08)`;
          ticking = false;
        });
      },
      { passive: true }
    );
  }
  requestAnimationFrame(() => document.body.classList.add("ready"));

  reveal();
  magnetic();

  /* ================= phone-frame videos ================= */
  const allVcards = new Set();
  const videoObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const v = $("video", e.target);
        if (!v) return;
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      }),
    { threshold: 0.35 }
  );

  function muteAll() {
    allVcards.forEach((c) => {
      const v = $("video", c);
      if (v) v.muted = true;
      c.classList.remove("unmuted");
      const b = $(".vcard__sound", c);
      if (b) b.setAttribute("aria-label", "Turn sound on");
    });
  }

  function makeVcard(video, extraClass = "") {
    const caption = (video.title || video.caption) && h("figcaption", {}, video.title && h("b", { text: video.title }), video.caption && h("span", { text: video.caption }));

    if (video.type === "youtube") {
      const id = youtubeId(video.url);
      if (!id) return null;
      return h(
        "figure.vcard.vcard--yt" + extraClass,
        {},
        h(
          "div.vcard__frame",
          {},
          h("iframe", {
            src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1&modestbranding=1`,
            title: video.title || "Project video",
            loading: "lazy",
            allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
            allowfullscreen: true,
          })
        ),
        caption
      );
    }

    const src = safeUrl(video.url);
    if (!src) return null;
    const v = h("video", { src, muted: true, loop: true, playsinline: true, preload: "metadata" });
    v.muted = true;
    const btn = h("button.vcard__sound", { type: "button", "aria-label": "Turn sound on" }, icon(ICON.soundOff), icon(ICON.soundOn));
    const bar = h("i");
    const card = h("figure.vcard" + extraClass, {}, h("div.vcard__frame", {}, v, btn, h("span.vcard__progress", {}, bar)), caption);

    allVcards.add(card);
    if (!reduceMotion) videoObserver.observe(card);
    v.addEventListener("timeupdate", () => {
      if (v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`;
    });
    $(".vcard__frame", card).addEventListener("click", () => {
      const turnOn = v.muted;
      muteAll(); // only one video with sound at a time
      if (turnOn) {
        v.muted = false;
        v.play().catch(() => {});
        card.classList.add("unmuted");
        btn.setAttribute("aria-label", "Mute");
      }
    });
    return card;
  }

  function releaseVcards(root) {
    $$(".vcard", root).forEach((c) => {
      videoObserver.unobserve(c);
      allVcards.delete(c);
      const v = $("video", c);
      if (v) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
    });
  }

  /* ================= state ================= */
  const state = { projects: [], featured: null, settings: null, tab: "current", whatsapp: "919899786660" };

  /* ================= enquiry prefill ================= */
  const interest = $("#fInterest");
  const projectOptions = $("#projectOptions");

  function ensureOption(title) {
    if (![...interest.options].some((o) => o.value === title)) {
      projectOptions.append(h("option", { value: title, text: title }));
      projectOptions.hidden = false;
    }
  }

  function enquire(project) {
    ensureOption(project.title);
    interest.value = project.title;
    if (modal.open) closeModal();
    $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    setTimeout(() => $("#fName").focus({ preventScroll: true }), 700);
  }

  /* ================= featured ================= */
  function lead(tagline) {
    const words = tagline.split(/\s+/);
    if (words.length < 3) return h("p.feature__lead", { text: tagline });
    return h("p.feature__lead", {}, words.slice(0, -2).join(" ") + " ", h("em", { text: words.slice(-2).join(" ") }));
  }

  function metaList(p) {
    const rows = [
      ["Location", p.location],
      ["Price", p.priceRange],
      [p.status === "upcoming" ? "Launch" : "Launched", p.launchDate && monthYear(p.launchDate)],
      ["Possession", p.possessionDate && monthYear(p.possessionDate)],
      ["RERA No.", p.reraNumber],
    ].filter(([, v]) => v);
    if (!rows.length) return null;
    return h("dl.meta", {}, rows.map(([k, v]) => h("div", {}, h("dt", { text: k }), h("dd", { text: v }))));
  }

  function chips(list) {
    return list && list.length ? h("div.chips", {}, list.map((c) => h("span", { text: c }))) : null;
  }

  function renderFeatured(p) {
    const mount = $("#featuredMount");
    const videosMount = $("#featuredVideos");
    releaseVcards(videosMount);
    mount.replaceChildren();
    videosMount.replaceChildren();
    if (!p) {
      $("#featured").hidden = true;
      $$("[data-nav-featured]").forEach((a) => (a.hidden = true));
      return;
    }
    const cover = sized(p.coverImage && p.coverImage.url, 1400);
    // Show the featured project's photo behind the hero too.
    const heroCover = sized(p.coverImage && p.coverImage.url, 2000);
    if (heroBg && heroCover) heroBg.src = heroCover;
    const eyebrow = [p.developer, p.subtitle].filter(Boolean).join(" · ");
    const card = h(
      "div.feature.reveal",
      {},
      h(
        "div.feature__media",
        {},
        cover ? h("img", { src: cover, alt: [p.title, p.location].filter(Boolean).join(", "), loading: "lazy" }) : null,
        h("span.feature__tag", { text: p.status === "past" ? pillText(p) : STATUS[p.status].tag })
      ),
      h(
        "div.feature__body",
        {},
        eyebrow && h("span.feature__eyebrow", { text: eyebrow }),
        h("h3.feature__title", { text: p.title }),
        p.tagline && lead(p.tagline),
        p.description && h("p.feature__desc", { text: p.description }),
        chips(p.categories),
        metaList(p),
        h(
          "div.feature__actions",
          {},
          h("a.btn.btn-primary.magnetic", { href: "#contact", onclick: (e) => (e.preventDefault(), enquire(p)) }, `Enquire About ${p.title}`, icon(ICON.arrow)),
          h("button.btn.btn-outline.magnetic", { type: "button", onclick: () => openModal(p) }, "View Details")
        )
      )
    );
    mount.append(card);

    const vids = (p.videos || []).map((v) => makeVcard(v, ".reveal")).filter(Boolean).slice(0, 2);
    if (vids.length) {
      const intro = h(
        "div.videos__intro.reveal",
        {},
        h("span.label", { text: "Watch the Walkthrough" }),
        h("h3.videos__title", {}, `See ${p.title} `, h("span.accent", { text: "Come Alive" })),
        h("p", { text: "Take a quick look at the location and the lifestyle on offer. Tap a video to turn the sound on." }),
        p.highlights && p.highlights.length ? h("ul.ticks", {}, p.highlights.slice(0, 4).map((t) => h("li", { text: t }))) : null,
        h("a.btn.btn-outline.magnetic", { href: "#contact", onclick: (e) => (e.preventDefault(), enquire(p)) }, "Book a Site Visit")
      );
      videosMount.append(h("div.videos", {}, intro, h("div.videos__grid" + (vids.length === 1 ? ".videos__grid--1" : ""), {}, vids)));
    }
    reveal($("#featured"));
    magnetic($("#featured"));
  }

  /* ================= project grid + tabs ================= */
  const grid = $("#grid");
  const gridEmpty = $("#gridEmpty");
  const tabs = $("#tabs");
  const pill = $(".tabs__pill", tabs);

  function movePill() {
    const btn = $(`[data-tab="${state.tab}"]`, tabs);
    if (!btn) return;
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = `translateX(${btn.offsetLeft}px)`;
  }
  addEventListener("resize", movePill);
  if (document.fonts) document.fonts.ready.then(movePill);

  function projectCard(p) {
    const cover = sized(p.coverImage && p.coverImage.url, 800);
    const card = h(
      "article.pcard.reveal",
      { tabindex: "0", role: "button", "aria-label": `View details of ${p.title}` },
      h(
        "div.pcard__img" + (cover ? "" : ".pcard__img--empty"),
        {},
        cover ? h("img", { src: cover, alt: p.title, loading: "lazy" }) : p.title.charAt(0).toUpperCase(),
        h("span.pill.pill--" + p.status, { text: pillText(p) }),
        p.status === "upcoming" && p.launchDate ? h("span.pcard__date", { text: "Launch: " + monthYear(p.launchDate) }) : null
      ),
      h(
        "div.pcard__body",
        {},
        p.developer && h("span.pcard__dev", { text: p.developer }),
        h("h3.pcard__title", { text: p.title }),
        p.location && h("p.pcard__loc", {}, icon(ICON.pin), h("span", { text: p.location })),
        p.priceRange && h("p.pcard__price", { text: p.priceRange }),
        chips((p.categories || []).slice(0, 4)),
        h(
          "div.pcard__actions",
          {},
          h("button.btn.btn-outline", { type: "button", tabindex: "-1" }, "View details"),
          h(
            "button.btn.btn-primary",
            {
              type: "button",
              onclick: (e) => {
                e.stopPropagation();
                enquire(p);
              },
            },
            p.status === "past" ? "Ask about similar" : "Enquire"
          )
        )
      )
    );
    card.addEventListener("click", () => openModal(p));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(p);
      }
    });
    return card;
  }

  const EMPTY_TEXT = {
    current: "New projects are being added. Message me to hear what's available right now.",
    upcoming: "No launches announced yet. Send an enquiry to hear about new launches first.",
    past: "Completed projects will appear here soon.",
  };

  function renderGrid(animate) {
    const list = state.projects.filter((p) => p.status === state.tab);
    const draw = () => {
      grid.replaceChildren(...list.map(projectCard));
      gridEmpty.hidden = list.length > 0;
      gridEmpty.textContent = EMPTY_TEXT[state.tab];
      tilt($$(".pcard", grid));
      reveal(grid);
      grid.classList.remove("switching");
    };
    if (animate && !reduceMotion) {
      grid.classList.add("switching");
      setTimeout(draw, 250);
    } else draw();
  }

  function setTab(tab, animate = true) {
    state.tab = tab;
    $$(".tabs__btn", tabs).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab));
    movePill();
    renderGrid(animate);
  }

  $$(".tabs__btn", tabs).forEach((b) => b.addEventListener("click", () => b.dataset.tab !== state.tab && setTab(b.dataset.tab)));
  tabs.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const btns = $$(".tabs__btn", tabs);
    const i = btns.findIndex((b) => b.dataset.tab === state.tab);
    const next = btns[(i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
    next.focus();
    setTab(next.dataset.tab);
  });
  $$("[data-go-tab]").forEach((a) => a.addEventListener("click", () => state.projects.length && setTab(a.dataset.goTab, false)));

  function renderProjects() {
    const counts = { current: 0, upcoming: 0, past: 0 };
    state.projects.forEach((p) => counts[p.status]++);
    $$(".tabs__btn", tabs).forEach((b) => ($("[data-tab-count]", b).textContent = counts[b.dataset.tab] || ""));
    const heroCurrent = $("[data-count-current]");
    const heroUpcoming = $("[data-count-upcoming]");
    heroCurrent.textContent = counts.current;
    heroUpcoming.textContent = counts.upcoming;

    // Enquiry dropdown: current + upcoming projects
    projectOptions.replaceChildren(
      ...state.projects.filter((p) => p.status !== "past").map((p) => h("option", { value: p.title, text: p.title }))
    );
    projectOptions.hidden = projectOptions.children.length === 0;

    state.tab = ["current", "upcoming", "past"].find((t) => counts[t]) || "current";
    setTab(state.tab, false);
  }

  /* ================= modal ================= */
  const modal = $("#modal");
  const modalContent = $("#modalContent");

  function gallery(p) {
    const seen = new Set();
    const imgs = [p.coverImage, ...(p.gallery || [])]
      .filter((m) => m && safeUrl(m.url) && !seen.has(m.url) && seen.add(m.url));
    if (!imgs.length) return null;
    let i = 0;
    const main = h("img.mgal__main", { src: sized(imgs[0].url, 1600), alt: p.title });
    const count = h("span.mgal__count", { text: `1 / ${imgs.length}` });
    const thumbs =
      imgs.length > 1 &&
      h(
        "div.mthumbs",
        {},
        imgs.map((m, j) =>
          h("button", { type: "button", "aria-label": `Photo ${j + 1}`, "aria-current": j === 0 ? "true" : "false", onclick: () => show(j) }, h("img", { src: sized(m.url, 200), alt: "", loading: "lazy" }))
        )
      );
    function show(j) {
      i = (j + imgs.length) % imgs.length;
      main.src = sized(imgs[i].url, 1600);
      count.textContent = `${i + 1} / ${imgs.length}`;
      if (thumbs) $$("button", thumbs).forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
    }
    const wrap = h(
      "div.mgal",
      {},
      main,
      imgs.length > 1 && h("button.mgal__nav.mgal__nav--prev", { type: "button", "aria-label": "Previous photo", onclick: () => show(i - 1) }, "‹"),
      imgs.length > 1 && h("button.mgal__nav.mgal__nav--next", { type: "button", "aria-label": "Next photo", onclick: () => show(i + 1) }, "›"),
      imgs.length > 1 && count
    );
    // swipe on phones
    let sx = null;
    wrap.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    wrap.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
      sx = null;
    });
    return [wrap, thumbs];
  }

  function openModal(p, fromHistory = false) {
    releaseVcards(modalContent);
    const eyebrow = [p.developer, p.subtitle].filter(Boolean).join(" · ");
    const vids = (p.videos || []).map((v) => makeVcard(v)).filter(Boolean);
    const brochure = p.brochure && safeUrl(p.brochure.url);

    modalContent.replaceChildren(
      ...(gallery(p) || []).filter(Boolean),
      h(
        "div.mbody",
        {},
        h(
          "div",
          {},
          h("span.pill.pill--" + p.status, { text: pillText(p) }),
          eyebrow && h("span.feature__eyebrow", { text: eyebrow }),
          h("h2", { id: "modalTitle", text: p.title }),
          p.tagline && lead(p.tagline),
          p.description && h("p.desc", { text: p.description }),
          chips(p.categories),
          p.highlights && p.highlights.length ? [h("h3", { text: "Highlights" }), h("ul.ticks", {}, p.highlights.map((t) => h("li", { text: t })))] : null,
          vids.length ? [h("h3", { text: "Videos" }), h("div.mvideos", {}, vids)] : null
        ),
        h(
          "aside.mside",
          {},
          metaList(p),
          h("button.btn.btn-primary", { type: "button", onclick: () => enquire(p) }, p.status === "past" ? "Ask About Similar Projects" : `Enquire About ${p.title}`, icon(ICON.arrow)),
          brochure && h("a.btn.btn-outline", { href: brochure, target: "_blank", rel: "noopener", download: "" }, icon(ICON.download), "Download Brochure"),
          h("a.btn.btn-outline", { href: waLink(`Hi Amarpal, I'd like to know more about ${p.title}.`), target: "_blank", rel: "noopener" }, "Ask on WhatsApp")
        )
      )
    );
    modalContent.scrollTop = 0;
    if (!modal.open) modal.showModal();
    document.body.classList.add("modal-open");
    if (!fromHistory && p.slug) history.pushState({ modal: p.slug }, "", "#project/" + p.slug);
  }

  function closeModal(fromHistory = false) {
    if (!modal.open) return;
    releaseVcards(modalContent);
    modal.close();
    document.body.classList.remove("modal-open");
    if (!fromHistory && history.state && history.state.modal) history.back();
  }

  $("#modalClose").addEventListener("click", () => closeModal());
  modal.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeModal();
  });
  modal.addEventListener("click", (e) => e.target === modal && closeModal());
  addEventListener("popstate", () => {
    const slug = (location.hash.match(/^#project\/([\w-]+)$/) || [])[1];
    const p = slug && state.projects.find((x) => x.slug === slug);
    if (p) openModal(p, true);
    else closeModal(true);
  });

  /* ================= settings ================= */
  function waLink(text) {
    return `https://wa.me/${state.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  }

  function applyWhatsapp() {
    $$("[data-wa-link]").forEach((a) => {
      a.href = waLink(a.dataset.waText || "");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  function setText(key, value) {
    $$(`[data-s="${key}"]`).forEach((el) => (el.textContent = value));
    $$(`[data-s-row="${key}"]`).forEach((el) => (el.hidden = !value));
  }

  function parseStat(value) {
    const m = String(value).match(/^(\d{1,6})(\D{0,4})$/);
    return m ? { n: +m[1], suffix: m[2] } : null;
  }

  function applySettings(s) {
    state.settings = s;
    if (s.whatsappNumber) state.whatsapp = s.whatsappNumber.replace(/\D/g, "");
    applyWhatsapp();

    setText("officeAddress", s.officeAddress);
    const map = safeUrl(s.mapUrl) || "https://maps.google.com/?q=" + encodeURIComponent(s.officeAddress || "");
    $$('[data-s="officeAddress"]').forEach((a) => (a.href = map));

    const phones = [s.phonePrimary, s.phoneSecondary].filter(Boolean);
    $$('[data-s="phones"]').forEach((el) => {
      el.replaceChildren();
      phones.forEach((ph, i) => {
        if (i) el.append(h("br"));
        el.append(h("a", { href: "tel:" + ph.replace(/[^\d+]/g, ""), text: ph }));
      });
    });
    $$('[data-s-row="phones"]').forEach((el) => (el.hidden = !phones.length));
    setText("phonePrimary", s.phonePrimary);

    setText("email", s.email);
    $$('[data-s="email"]').forEach((a) => a.tagName === "A" && (a.href = "mailto:" + s.email));
    setText("officeHours", s.officeHours);

    const social = s.social || {};
    $$("[data-social]").forEach((a) => {
      const url = safeUrl(social[a.dataset.social]);
      a.hidden = !url;
      if (url) a.href = url;
    });

    if (s.yearsExperience !== undefined) $$("[data-years]").forEach((el) => (el.textContent = s.yearsExperience));

    const stats = (s.stats || []).filter((x) => x.value || x.label);
    const statsGrid = $("#statsGrid");
    if (stats.length) {
      statsGrid.style.setProperty("--cols", Math.min(stats.length, 4));
      statsGrid.replaceChildren(
        ...stats.map((st) => {
          const parsed = parseStat(st.value);
          const num = parsed
            ? h("div.stats__num", {}, h("span", { dataset: { count: parsed.n }, text: "0" }), parsed.suffix)
            : h("div.stats__num", { text: st.value });
          return h("div.stats__item.reveal", {}, num, h("div.stats__label", { text: st.label }));
        })
      );
      $("#stats").hidden = false;
      reveal(statsGrid);
    }
  }

  /* ================= load data ================= */
  function projectsUnavailable() {
    // API down: hide project sections cleanly, keep the rest of the site working.
    $("#featured").hidden = true;
    $("#projects").hidden = true;
    $$("[data-nav-featured],[data-nav-projects]").forEach((a) => (a.hidden = true));
    $("#heroCounts").querySelectorAll("li").forEach((li, i) => i < 2 && (li.hidden = true));
    const explore = $('.hero__actions a[href="#projects"]');
    if (explore) {
      explore.href = "#contact";
      explore.firstChild.textContent = "Ask About Projects ";
    }
  }

  async function load() {
    applyWhatsapp();
    const api = window.SiteAPI;
    if (!api) return projectsUnavailable();

    const [settings, projects, featured] = await Promise.allSettled([api.getSettings(), api.getProjects(), api.getFeatured()]);

    if (settings.status === "fulfilled" && settings.value) applySettings(settings.value);

    if (projects.status !== "fulfilled" || !Array.isArray(projects.value)) return projectsUnavailable();
    state.projects = projects.value.filter((p) => p && p.title && STATUS[p.status]);
    state.featured = featured.status === "fulfilled" ? featured.value : state.projects.find((p) => p.isFeatured) || null;
    renderFeatured(state.featured);
    renderProjects();

    // Shared link to a project: #project/<slug>
    const slug = (location.hash.match(/^#project\/([\w-]+)$/) || [])[1];
    const p = slug && state.projects.find((x) => x.slug === slug);
    if (p) {
      history.replaceState(null, "", location.pathname);
      openModal(p);
    }
  }
  load();

  /* ================= enquiry form ================= */
  const form = $("#enquiryForm");
  const formError = $("#formError");
  function fail(msg, field) {
    formError.textContent = msg;
    formError.hidden = false;
    if (field) {
      field.closest(".field").classList.add("invalid");
      field.focus();
    }
  }
  form.addEventListener("input", (e) => {
    const f = e.target.closest(".field");
    if (f) f.classList.remove("invalid");
    formError.hidden = true;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#fName").value.trim();
    const phone = $("#fPhone").value.trim();
    const choice = interest.value;
    const message = $("#fMsg").value.trim();
    if (name.length < 2) return fail("Please enter your name.", $("#fName"));
    if (!/^[+\d][\d\s()-]{6,19}$/.test(phone)) return fail("Please enter a valid phone number.", $("#fPhone"));
    if (!choice) return fail("Please choose what you're interested in.", interest);

    const project = state.projects.find((p) => p.title === choice);
    // Save the enquiry (does not block WhatsApp opening).
    if (window.SiteAPI) {
      window.SiteAPI.sendEnquiry({
        name,
        phone,
        interest: choice,
        message,
        projectId: project ? project._id : "",
        website: $("#fWebsite").value,
      }).catch(() => {});
    }

    const text = `Hi Amarpal, I'm ${name}.\nInterested in: ${choice}\nPhone: ${phone}` + (message ? `\n\n${message}` : "");
    window.open(waLink(text), "_blank", "noopener");
    form.reset();
    formError.hidden = true;
    $(".form__note", form).textContent = "Thank you! Your enquiry has been sent. Finish sending it in WhatsApp.";
  });
})();
