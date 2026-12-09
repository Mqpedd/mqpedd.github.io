(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) =>
    Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));

  /* ---------- Background: the red silk gradient, drawn small and scaled up so it stays soft ---------- */
  const bg = document.getElementById("bg");
  const ctx = bg.getContext("2d");
  const DOWN = 6;
  let W = 0,
    H = 0;
  function sizeBg() {
    W = Math.max(2, Math.ceil(innerWidth / DOWN));
    H = Math.max(2, Math.ceil(innerHeight / DOWN));
    bg.width = W;
    bg.height = H;
  }
  function drawBg(time, scroll) {
    // nothing to draw before the canvas has been sized, and a non-finite
    // scroll or time would throw inside createRadialGradient on every frame
    if (!(W >= 1) || !(H >= 1)) return;
    if (!Number.isFinite(time)) time = 0;
    if (!Number.isFinite(scroll)) scroll = 0;
    const t = time / 1000;
    const s = Math.sin,
      c = Math.cos;
    ctx.globalCompositeOperation = "source-over";
    ctx.filter = "none";

    // base: black on the left into deep maroon
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, "#000000");
    base.addColorStop(0.45, "#1c0000");
    base.addColorStop(1, "#3a0000");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // the hot glow, low and slightly left of centre; drifts with time and scroll
    const gx = W * (0.38 + 0.04 * s(t * 0.11) - 0.06 * scroll),
      gy = H * (1.02 - 0.12 * scroll);
    const gr = Math.max(W, H) * (0.72 + 0.03 * s(t * 0.17));
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    glow.addColorStop(0, "#f00000");
    glow.addColorStop(0.28, "#c40000");
    glow.addColorStop(0.6, "rgba(110,0,0,.55)");
    glow.addColorStop(1, "rgba(60,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // the wave: a lit fold sweeping from the top right down to the bottom centre
    const sw = 0.03 * s(t * 0.13),
      sw2 = 0.03 * c(t * 0.09);
    const P = (x, y) => [x * W, y * H];
    const curve = (g) => {
      g.moveTo(...P(1.02, -0.05));
      g.bezierCurveTo(
        ...P(0.95 + sw, 0.32),
        ...P(0.9, 0.52 + sw2),
        ...P(0.72 + sw, 0.62),
      );
      g.bezierCurveTo(
        ...P(0.58, 0.7 - sw2),
        ...P(0.5 + sw, 0.82),
        ...P(0.42, 1.05),
      );
    };
    // shadow hugging the inside of the fold
    ctx.save();
    ctx.filter = `blur(${Math.max(2, W / 60)}px)`;
    ctx.strokeStyle = "rgba(0,0,0,.55)";
    ctx.lineWidth = W * 0.07;
    ctx.beginPath();
    curve(ctx);
    ctx.stroke();
    ctx.restore();
    // the lit side of the fold
    ctx.save();
    ctx.filter = `blur(${Math.max(1, W / 140)}px)`;
    ctx.beginPath();
    curve(ctx);
    ctx.lineTo(...P(1.05, 1.05));
    ctx.lineTo(...P(1.05, -0.05));
    ctx.closePath();
    const fold = ctx.createLinearGradient(...P(0.5, 1), ...P(1, 0.2));
    fold.addColorStop(0, "#8e0000");
    fold.addColorStop(0.45, "#c80000");
    fold.addColorStop(0.8, "#a10000");
    fold.addColorStop(1, "#e10000");
    ctx.fillStyle = fold;
    ctx.fill();
    ctx.restore();

    // darken the top and the left edge, as in the reference
    const top = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    top.addColorStop(0, "rgba(0,0,0,.55)");
    top.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, H);
    const left = ctx.createLinearGradient(0, 0, W * 0.22, 0);
    left.addColorStop(0, "rgba(0,0,0,.85)");
    left.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- Notch: shape follows its width ---------- */
  const notch = document.querySelector(".notch");
  const edge = document.getElementById("notch-edge");
  function shapeNotch() {
    const w = innerWidth <= 780 ? Math.min(innerWidth - 16, 330) : 700,
      h = 52;
    const d = (y0) =>
      `M0,${y0} C14,${y0} 20,4 26,14 L40,40 C44,48 50,${h - 0.5} 62,${h - 0.5} L${w - 62},${h - 0.5} C${w - 50},${h - 0.5} ${w - 44},48 ${w - 40},40 L${w - 26},14 C${w - 20},4 ${w - 14},${y0} ${w},${y0}`;
    notch.style.setProperty("--nw", w + "px");
    notch.style.clipPath = `path("${d(0)} Z")`;
    edge.setAttribute("d", d(0.5));
  }

  /* ---------- Mobile menu ---------- */
  const menuBtn = document.querySelector(".menu-btn");
  const sheet = document.getElementById("sheet");
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    sheet.classList.toggle("open", open);
  };
  menuBtn.addEventListener("click", () =>
    setMenu(menuBtn.getAttribute("aria-expanded") !== "true"),
  );
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- About statement: words light up as you scroll ---------- */
  const stmt = document.getElementById("statement");
  const stmtSection = document.querySelector(".statement");
  let wordEls = [];
  function splitStatement(text) {
    if (!stmt) return;
    let hl = false;
    stmt.innerHTML = text
      .split(/\s+/)
      .map((word) => {
        const starts = word.startsWith("*"),
          ends = /\*[.,]?$/.test(word);
        if (starts) hl = true;
        const clean = word.replace(/\*/g, "");
        const html = `<span class="w${hl ? " hl" : ""}">${clean}</span>`;
        if (ends) hl = false;
        return html;
      })
      .join(" ")
      .replace(/ (?=<span[^>]*>[^<]*<\/span>$)/, "\u00a0"); // no lone last word
    wordEls = stmt.querySelectorAll(".w");
    onScroll();
  }

  /* ---------- Clean line breaks ----------
     - hyphenated words (high-end, Sleeper-Build) never split at the hyphen
     - the last two words of a sentence stay together, so no line holds a single word */
  const TIDY = "main p, main h1, main h2, main h3, .foot small";
  function tidyBreaks() {
    document.querySelectorAll(TIDY).forEach((el) => {
      if (el.dataset.tidied || el.closest(".statement, .name-in, .sr-only")) return;
      el.dataset.tidied = "1";
      const texts = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (!walk.currentNode.parentElement.closest(".nw")) texts.push(walk.currentNode);
      for (const t of texts) {
        if (!/\p{L}-\p{L}/u.test(t.data)) continue;
        const frag = document.createDocumentFragment();
        let last = 0;
        for (const m of t.data.matchAll(/[^\s]*\p{L}-\p{L}[^\s]*/gu)) {
          frag.append(t.data.slice(last, m.index));
          const span = document.createElement("span");
          span.className = "nw";
          span.textContent = m[0];
          frag.append(span);
          last = m.index + m[0].length;
        }
        frag.append(t.data.slice(last));
        t.replaceWith(frag);
      }
      if (el.textContent.trim().split(/\s+/).length < 4) return; // short labels may wrap evenly instead
      const all = [];
      const walk2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk2.nextNode()) all.push(walk2.currentNode);
      let wordSeen = false; // true once the last word turned out to sit in a later node (a hyphenated word's span)
      for (const t of all.reverse()) {
        if (!wordSeen) {
          const m = t.data.match(/^([\s\S]*\S)[ \t\n]+(\S+\s*)$/);
          if (m) {
            t.data = m[1] + " " + m[2];
            break;
          }
          if (!t.data.trim()) continue;
          if (/^[ \t\n]/.test(t.data)) {
            t.data = t.data.replace(/^[ \t\n]+/, " ");
            break;
          }
          wordSeen = true;
          continue;
        }
        if (/[ \t\n]$/.test(t.data)) {
          t.data = t.data.replace(/[ \t\n]+$/, " ");
          break;
        }
        if (t.data.trim()) break; // two nodes touch without a space: nothing to join
      }
    });
  }

  /* ---------- Language: English / German ---------- */
  let lang = "en";
  function setLang(next) {
    lang = next;
    root.lang = next;
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (el === stmt) return;
      if (el.dataset[next] != null) {
        el.innerHTML = el.dataset[next];
        delete el.dataset.tidied;
      }
    });
    document.querySelectorAll("[data-en-placeholder]").forEach((el) => {
      el.placeholder = el.dataset[next + "Placeholder"];
    });
    document
      .querySelectorAll(".notch [data-lang-toggle]")
      .forEach((b) => {
        b.textContent = next === "en" ? "DE" : "EN";
        b.setAttribute(
          "aria-label",
          next === "en" ? "Deutsch" : "English",
        );
      });
    if (stmt) splitStatement(stmt.dataset[next]);
    tidyBreaks();
    layoutTimeline();
    try {
      localStorage.setItem("lang", next);
    } catch {}
  }
  document
    .querySelectorAll("[data-lang-toggle]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        setLang(lang === "en" ? "de" : "en"),
      ),
    );

  /* ---------- Scroll: scrim and statement ---------- */
  const scrimEl = document.querySelector(".scrim");
  let scrollK = 0;
  function onScroll() {
    scrollK = clamp(scrollY / innerHeight);
    scrimEl && scrimEl.style.setProperty("--scrim", (scrollK * 0.32).toFixed(3));
    if (!stmtSection) return;
    if (reduce || !wordEls.length) {
      wordEls.forEach((el) => el.classList.add("on"));
      return;
    }
    const r = stmtSection.getBoundingClientRect();
    const p = clamp(
      (innerHeight * 0.55 - r.top) / (r.height - innerHeight * 0.45),
    );
    const lit = Math.round(p * wordEls.length * 1.2);
    wordEls.forEach((el, i) => el.classList.toggle("on", i < lit));
  }
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Process: cards settle in as you scroll, a line joins them ---------- */
  const flow = document.getElementById("flow");
  const fSteps = flow ? [...flow.querySelectorAll(".flow-step")] : [];
  const fDots = fSteps.map((st) => st.querySelector(".fs-dot"));
  const fPaths = flow ? [...flow.querySelectorAll(".flow-trace path")] : [];
  const fLine = fPaths[0];
  let fXY = [],
    fVertical = false,
    fLen = 1,
    fDotAt = [],
    fShift = [], // side by side: how far each card sits right of the one before it
    fTarget = 0,
    fShown = 0,
    fRaf = 0;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  // starts softly, speeds up, and slows into place with a tiny settle at the
  // end (about 1%): no sudden jump when a card begins to move
  const easeLand = (t) => {
    const c = 0.5;
    const u = t * 2;
    return t < 0.5
      ? (u * u * ((c + 1) * u - c)) / 2
      : ((u - 2) * (u - 2) * ((c + 1) * (u - 2) + c) + 2) / 2;
  };

  function layoutTimeline() {
    if (!flow || !fDots.length) return;
    // layout positions, so the cards' own movement never bends the line
    const list = flow.querySelector(".flow-steps");
    fXY = fDots.map((n) => {
      const st = n.offsetParent;
      return {
        x: list.offsetLeft + st.offsetLeft + n.offsetLeft + n.offsetWidth / 2,
        y: list.offsetTop + st.offsetTop + n.offsetTop + n.offsetHeight / 2,
      };
    });
    const a0 = fXY[0], aN = fXY[fXY.length - 1];
    fVertical = Math.abs(aN.y - a0.y) > Math.abs(aN.x - a0.x);
    // one straight run from the first dot to the last
    const d = `M${a0.x} ${a0.y}L${aN.x} ${aN.y}`;
    fPaths.forEach((p) => p.setAttribute("d", d));
    // how far each card sits from the one before it: to the right when side by
    // side, below when stacked. A card starts exactly there, hidden behind it.
    fShift = fSteps.map((st, i) =>
      i ? (fVertical ? st.offsetTop - fSteps[i - 1].offsetTop : st.offsetLeft - fSteps[i - 1].offsetLeft) : 0,
    );
    // the earlier card sits on top, so the next one can slide out from behind it
    fSteps.forEach((st, i) => {
      st.style.zIndex = String(fSteps.length - i);
      st.style.setProperty("--k", "1");
    });
    // the line is drawn in step with the cards, so note where each dot sits on it
    const span = fVertical ? aN.y - a0.y : aN.x - a0.x;
    fDotAt = fXY.map((c) => (fVertical ? c.y - a0.y : c.x - a0.x) / (span || 1));
    fLen = Math.max(1, span);
    fLine.style.strokeDasharray = `${fLen} ${fLen}`;
    progressTimeline();
    paintFlow(fShown);
  }

  /* One progress value P (0 to 1) runs the sequence: each card drops in its
     own slot, with a short pause between, so they always arrive one by one. */
  const N = () => fSteps.length;
  function paintFlow(P) {
    if (!fSteps.length) return;
    const slots = 2 * N() - 1; // card, pause, card, pause, card
    let line = 0;
    fSteps.forEach((st, i) => {
      const t = clamp(P * slots - 2 * i);
      const k = easeLand(t);
      const axis = fVertical ? "translateY" : "translateX";
      if (i === 0) {
        // the first card fades in from a little above / to the left, starting
        // early so it is already there as the row scrolls into view
        st.style.transform = `${axis}(${((1 - k) * (fVertical ? -40 : -60)).toFixed(1)}px)`;
        st.style.opacity = easeOut(clamp(t * 1.6)).toFixed(3);
      } else {
        // the others slide out from behind the card before them. They switch
        // on the moment their slide starts, when that card already covers
        // them completely, so nothing ever fades or pops in on its own
        st.style.transform = `${axis}(${((1 - k) * -fShift[i]).toFixed(1)}px)`;
        st.style.opacity = t > 0 ? "1" : "0";
      }
      // the line runs with the card, so its tip stays on the moving dot
      if (i > 0 && t > 0) line = lerp(fDotAt[i - 1], fDotAt[i], Math.min(1, k));
    });
    fLine.style.strokeDashoffset = (fLen * (1 - line)).toFixed(1);
  }

  function stepFlow() {
    fRaf = 0;
    fShown = Math.abs(fTarget - fShown) < 0.001 ? fTarget : lerp(fShown, fTarget, 0.045);
    paintFlow(fShown);
    if (fShown !== fTarget) fRaf = requestAnimationFrame(stepFlow);
  }

  function progressTimeline() {
    if (!flow || !fXY.length) return;
    let P = 1;
    if (!reduce) {
      const h = innerHeight;
      const top = flow.getBoundingClientRect().top;
      const list = flow.querySelector(".flow-steps");
      const listH = list.offsetHeight;
      // where the middle of the cards is on screen right now
      const mid = top + list.offsetTop + listH / 2;
      // the sequence ends (every card in place) when the cards are centred,
      // and starts no earlier than when their top edge comes into view. The
      // preferred length is used when it fits between those two points;
      // otherwise it is shortened, so the cards just move faster
      const want = fVertical ? fXY[fXY.length - 1].y - fXY[0].y + h * 0.6 : h * 1.05;
      const room = h * 0.98 + listH / 2 - h * 0.58;
      const range = Math.max(1, Math.min(want, room));
      P = clamp((h * 0.58 + range - mid) / range); // done just before the centre
    }
    fTarget = P;
    if (reduce) {
      fShown = P;
      paintFlow(P);
    } else if (!fRaf) fRaf = requestAnimationFrame(stepFlow);
  }
  addEventListener("scroll", progressTimeline, { passive: true });
  addEventListener("resize", layoutTimeline);

  /* ---------- Glow cards: one spotlight shared by every card ---------- */
  const gcards = [...document.querySelectorAll(".gcard")];
  gcards.forEach((card) =>
    card.insertAdjacentHTML(
      "beforeend",
      '<span class="g-bloom" aria-hidden="true"></span><span class="g-edge" aria-hidden="true"></span>',
    ),
  );
  let glowAt = null;
  let glowQueued = false;
  function paintGlow() {
    glowQueued = false;
    if (!glowAt) return;
    root.style.setProperty("--xp", (glowAt.x / innerWidth).toFixed(3));
    for (const card of gcards) {
      const r = card.getBoundingClientRect();
      if (r.bottom < -300 || r.top > innerHeight + 300) continue; // off screen
      card.style.setProperty("--gx", `${(glowAt.x - r.left).toFixed(1)}px`);
      card.style.setProperty("--gy", `${(glowAt.y - r.top).toFixed(1)}px`);
    }
  }
  const queueGlow = () => {
    if (!glowQueued) {
      glowQueued = true;
      requestAnimationFrame(paintGlow);
    }
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return; // no hover on touch screens
      glowAt = { x: e.clientX, y: e.clientY };
      root.style.setProperty("--glow-on", 1);
      queueGlow();
    },
    { passive: true },
  );
  addEventListener("scroll", queueGlow, { passive: true }); // cards move under a still pointer
  document.documentElement.addEventListener("mouseleave", () =>
    root.style.setProperty("--glow-on", 0),
  );

  /* ---------- Builds: each PC floats and turns toward the pointer, like the hero ---------- */
  // any element marked data-b3d holding one PC photo, on either page
  const builds = [...document.querySelectorAll("[data-b3d]")].map((media, i) => {
    const card = media.closest(".gcard") || media;
    const img = media.querySelector("img");
    const stage = document.createElement("div");
    stage.className = "b3d";
    stage.innerHTML = '<span class="b3d-floor" aria-hidden="true"></span><div class="b3d-pc"></div>';
    const pcBox = stage.querySelector(".b3d-pc");
    img.replaceWith(stage);
    pcBox.append(img);
    // absolute URL: a relative one would resolve against assets/site.css, where the mask is used
    pcBox.style.setProperty("--src", `url("${img.src}")`);
    return {
      card,
      pc: pcBox,
      floor: stage.querySelector(".b3d-floor"),
      phase: i * 1.7, // so the four PCs don't bob in sync
      visible: false,
      x: 0, y: 0,
    };
  });
  const buildSeen = new IntersectionObserver((entries) =>
    entries.forEach((en) => {
      const b = builds.find((item) => item.card === en.target);
      if (b) b.visible = en.isIntersecting;
    }),
  );
  builds.forEach((b) => buildSeen.observe(b.card));
  function moveBuilds(now) {
    for (const b of builds) {
      if (!b.visible) continue;
      // turn toward the pointer while it is over the card, otherwise drift back to rest
      let tx = 0, ty = 0;
      if (glowAt) {
        const r = b.card.getBoundingClientRect();
        if (glowAt.x >= r.left && glowAt.x <= r.right && glowAt.y >= r.top && glowAt.y <= r.bottom) {
          tx = ((glowAt.x - r.left) / r.width - 0.5) * 2;
          ty = ((glowAt.y - r.top) / r.height - 0.5) * 2;
        }
      }
      b.x = lerp(b.x, tx, 0.08);
      b.y = lerp(b.y, ty, 0.08);
      const t = now + b.phase * 1000;
      const bob = Math.sin(t / 1500);
      const ry = b.x * 16 + Math.sin(t / 3200) * 5;
      const rx = -b.y * 9 + Math.cos(t / 2700) * 2;
      b.pc.style.transform = `translate3d(${(b.x * 12).toFixed(1)}px, ${(bob * 9 + b.y * 6).toFixed(1)}px, 0) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${(Math.sin(t / 2300) * 1.2).toFixed(2)}deg)`;
      b.pc.style.setProperty("--sheen", `${(50 - b.x * 40 - Math.sin(t / 3200) * 12).toFixed(1)}%`);
      b.floor.style.transform = `translateX(${(b.x * 10).toFixed(1)}px) scale(${(1 - bob * 0.08).toFixed(3)})`;
      b.floor.style.opacity = (0.9 - bob * 0.15).toFixed(3);
    }
  }

  /* ---------- Specs: keep numbers with their units and model names together, so a line never ends on "16" or "RTX" ---------- */
  document.querySelectorAll(".spec dd").forEach((dd) => {
    if (dd.children.length) return;
    dd.textContent = dd.textContent
      .replace(/(\d)\s+(GB|TB|MB|W|mm|MHz|GHz)\b/g, "$1 $2") // 2 TB, 360 mm
      .replace(/\s+(XT|XTX|Ti|Super|Pro|X3D)\b/g, " $1") // RX 9070 XT, 990 Pro
      .replace(/\b(RTX|GTX|RX|Ryzen \d|Core i\d|DDR\d|LGA|O11)\s+/g, "$1 ") // RTX 3070, LGA 1700
      .replace(/\s+\(/g, " ("); // keep "(modified)" with the word before it
  });

  /* ---------- Builds page: the PC waits just below the title until the title reaches the nav ---------- */
  const bds = [...document.querySelectorAll(".bd")];
  const NAV_CLEAR = 96; // just below the 84px notch
  function layoutBuildPages() {
    for (const bd of bds) {
      const name = bd.querySelector(".bd-name");
      const specs = bd.querySelector(".specs");
      const head = specs.offsetTop - name.offsetTop; // title + description
      const tall = head + Math.max(specs.offsetHeight, bd.querySelector(".bd-media").offsetHeight);
      // as close under the nav as possible, but never so low that the bottom of the PC is cut off
      const nameTop = Math.min(NAV_CLEAR, innerHeight - tall - 16);
      const pad = parseFloat(getComputedStyle(bd).paddingTop);
      bd.style.setProperty("--bd-top", `${Math.round(nameTop - pad)}px`);
      bd.style.setProperty("--media-top", `${Math.round(nameTop + head)}px`);
    }
  }
  if (bds.length) {
    const ro = new ResizeObserver(layoutBuildPages);
    bds.forEach((bd) => ["bd-name", "bd-lede", "specs"].forEach((c) => ro.observe(bd.querySelector("." + c))));
    addEventListener("resize", layoutBuildPages);
    document.fonts.ready.then(layoutBuildPages);
  }

  /* ---------- Menu sheet: edge lights up near the pointer ---------- */
  document.querySelectorAll(".glass:not(.gcard)").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
      el.style.setProperty("--lit", 1);
    });
    el.addEventListener("pointerleave", () =>
      el.style.setProperty("--lit", 0),
    );
  });

  /* ---------- Hero: PC floats and turns toward the pointer; the name moves the other way ---------- */
  const pc = document.getElementById("pc");
  const nameEl = document.getElementById("name");
  const ghost = document.getElementById("name-ghost");
  const floor = document.getElementById("floor");
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener(
    "pointermove",
    (e) => {
      tilt.tx = (e.clientX / innerWidth - 0.5) * 2;
      tilt.ty = (e.clientY / innerHeight - 0.5) * 2;
    },
    { passive: true },
  );
  function moveHero(now) {
    if (!pc) return;
    const bob = Math.sin(now / 1500); // -1..1, the float
    const k = scrollK;
    const ry = tilt.x * 16 + Math.sin(now / 3200) * 5;
    const rx = -tilt.y * 9 + Math.cos(now / 2700) * 2;
    pc.style.transform = `translate3d(${(tilt.x * 18).toFixed(1)}px, ${(bob * 14 + tilt.y * 8 - k * 90).toFixed(1)}px, 0) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${(Math.sin(now / 2300) * 1.2).toFixed(2)}deg)`;
    pc.style.setProperty(
      "--sheen",
      `${(50 - tilt.x * 40 - Math.sin(now / 3200) * 12).toFixed(1)}%`,
    );
    floor.style.transform = `translateX(${(tilt.x * 14).toFixed(1)}px) scale(${(1 - bob * 0.08 - k * 0.3).toFixed(3)})`;
    floor.style.opacity = (0.9 - bob * 0.12 - k * 0.8).toFixed(3);
    nameEl.style.transform = `translate3d(${(-tilt.x * 14).toFixed(1)}px, ${(-tilt.y * 8 + k * 70).toFixed(1)}px, 0)`;
    ghost.style.transform = `translate3d(${(-tilt.x * 34).toFixed(1)}px, ${(-tilt.y * 18 + k * 130 + 10).toFixed(1)}px, 0)`;
  }

  /* ---------- Contact form: sends through Web3Forms; without a key it opens the visitor's email app ---------- */
  const form = document.getElementById("contact-form");
  const note = document.getElementById("form-note");
  const msgs = {
    en: {
      missing: "Please fill in your name, email and message.",
      email: "Please check your email address.",
      sending: "Sending…",
      sent: "Thanks! Your message is on its way, and I'll get back to you soon.",
      failed: "That didn't go through. Please try again, or write to me directly at matiasteiner@gmail.com.",
      mailto: "Your email app should open now. If it does not, write to matiasteiner@gmail.com.",
    },
    de: {
      missing: "Bitte fülle Name, E-Mail und Nachricht aus.",
      email: "Bitte prüfe deine E-Mail-Adresse.",
      sending: "Wird gesendet…",
      sent: "Danke! Deine Nachricht ist unterwegs, ich melde mich bald bei dir.",
      failed: "Das hat nicht geklappt. Versuch es nochmals oder schreib mir direkt an matiasteiner@gmail.com.",
      mailto: "Dein E-Mail-Programm sollte sich jetzt öffnen. Falls nicht, schreib an matiasteiner@gmail.com.",
    },
  };
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (!d.name.trim() || !d.email.trim() || !d.message.trim()) {
      note.textContent = msgs[lang].missing;
      return;
    }
    if (!form.elements.email.checkValidity()) {
      note.textContent = msgs[lang].email;
      form.elements.email.focus();
      return;
    }
    const subject = `PC request from ${d.name.trim()}`;
    const key = form.dataset.key.trim();
    if (!key) {
      // no form service set up yet: hand the message to the visitor's email app
      const body = `${d.message.trim()}\n\nBudget / PC type: ${d.budget.trim() || "-"}\n\n${d.name.trim()}\n${d.email.trim()}`;
      location.href = `mailto:matiasteiner@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      note.textContent = msgs[lang].mailto;
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    note.textContent = msgs[lang].sending;
    try {
      // plain form data, as in Web3Forms' own examples: no extra permission round trip for the browser
      const fields = {
        access_key: key,
        subject,
        from_name: "STPcs website",
        name: d.name.trim(),
        email: d.email.trim(), // replies go straight to the visitor
        budget: d.budget.trim() || "-",
        message: d.message.trim(),
        language: lang,
      };
      const body = new FormData();
      for (const [k, v] of Object.entries(fields)) body.append(k, v);
      if (d.botcheck) body.append("botcheck", "on"); // only a bot ticks the hidden box
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.success) throw new Error(out.message || res.status);
      form.reset();
      note.textContent = msgs[lang].sent;
    } catch (err) {
      console.warn("Contact form:", err);
      note.textContent = msgs[lang].failed;
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- Builds reel: a wheel of photos that turns on its own ----------
     It drifts on a timer whenever it is on screen. The page's scroll is left
     alone until the reel is properly on stage (its middle near the middle of
     the window and the text fully in view); only then does the wheel step
     through the builds, and it hands the scroll straight back at either end.
     Clicking, dragging, the arrows or the keyboard take over for a few
     seconds, then the drift resumes. */
  const reel = document.getElementById("reel");
  if (reel) {
    const cards = [...reel.querySelectorAll(".reel-card")];
    const items = [...reel.querySelectorAll(".reel-item")];
    const read = reel.querySelector(".reel-read");
    const section = reel.closest("section") || reel;
    const touch = matchMedia("(hover: none)");
    const count = cards.length;
    const back = 1; // one above the one in front, one below, rest parked
    const seen = new Map();
    let at = 0;
    let onScreen = false;
    let quietUntil = 0;
    let staged = false;
    const topNo = reel.querySelector(".reel-top b");
    let dialTo = null; // set by the dial below, once it exists

    function paint() {
      reel.style.setProperty("--active", at);
      cards.forEach((card, i) => {
        let d = i - at;
        while (d < -back) d += count;
        while (d > count - 1 - back) d -= count;
        const was = seen.get(card);
        if (was !== undefined && Math.abs(d - was) > 1) {
          // this one came round the back; move it there without a sweep
          card.style.transition = "none";
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              card.style.transition = "";
            }),
          );
        }
        seen.set(card, d);
        card.style.setProperty("--d", d);
        card.style.setProperty("--ad", Math.abs(d));
        card.classList.toggle("is-off", Math.abs(d) > 1);
        card.classList.toggle("is-on", i === at);
      });
      items.forEach((item, i) => item.classList.toggle("is-on", i === at));
      if (topNo) topNo.textContent = String(at + 1).padStart(2, "0");
      if (dialTo) dialTo(at);
    }

    function go(n, wrap) {
      const next = wrap
        ? (n + count) % count
        : Math.max(0, Math.min(count - 1, n));
      if (next === at) return;
      at = next;
      paint();
    }

    // the visitor touched it: let them drive for a while
    const hush = () => (quietUntil = performance.now() + 7000);

    function drift() {
      if (reduce || !onScreen || performance.now() < quietUntil) return;
      if (reel.contains(document.activeElement)) return;
      go(at + 1, true);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (es) => es.forEach((e) => (onScreen = e.isIntersecting)),
        { threshold: 0.2 },
      ).observe(reel);
    } else {
      onScreen = true;
    }
    setInterval(drift, 4200);

    cards.forEach((card, i) =>
      card.addEventListener("click", () => {
        hush();
        go(i, false);
      }),
    );
    reel.querySelectorAll(".reel-arrow").forEach((b) =>
      b.addEventListener("click", () => {
        hush();
        go(at + Number(b.dataset.step), true);
      }),
    );

    // is the reel fully on stage? worked out on scroll, read on wheel
    let stageQueued = false;
    function checkStage() {
      stageQueued = false;
      const r = reel.getBoundingClientRect();
      const t = read.getBoundingClientRect();
      const mid = (r.top + r.bottom) / 2;
      staged =
        t.top >= 0 &&
        t.bottom <= innerHeight &&
        Math.abs(mid - innerHeight / 2) < innerHeight * 0.12;
    }
    const queueStage = () => {
      if (!stageQueued) {
        stageQueued = true;
        requestAnimationFrame(checkStage);
      }
    };
    addEventListener("scroll", queueStage, { passive: true });
    addEventListener("resize", queueStage);
    checkStage();

    let wheelAcc = 0;
    let wheelLock = 0;
    section.addEventListener(
      "wheel",
      (e) => {
        if (touch.matches || !staged) return; // not there yet: plain scrolling
        const way = Math.sign(e.deltaY);
        if (!way || at + way < 0 || at + way > count - 1) return; // at an end
        e.preventDefault();
        hush();
        if (e.timeStamp < wheelLock) return;
        wheelAcc += e.deltaY;
        if (Math.abs(wheelAcc) > 45) {
          go(at + Math.sign(wheelAcc), false);
          wheelAcc = 0;
          wheelLock = e.timeStamp + 340;
        }
      },
      { passive: false },
    );

    /* drag: up and down along the wheel with a mouse, sideways on a phone,
       where an up-and-down swipe always belongs to the page */
    let dragFrom = null;
    reel.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragFrom = { x: e.clientX, y: e.clientY, used: false };
    });
    reel.addEventListener("pointermove", (e) => {
      if (!dragFrom || dragFrom.used) return;
      const dx = e.clientX - dragFrom.x;
      const dy = e.clientY - dragFrom.y;
      if (touch.matches || e.pointerType !== "mouse") {
        if (Math.abs(dy) > Math.abs(dx)) {
          if (Math.abs(dy) > 12) dragFrom = null; // that's a scroll
          return;
        }
        if (Math.abs(dx) > 40) {
          hush();
          go(at - Math.sign(dx), true);
          dragFrom.used = true;
        }
        return;
      }
      if (Math.abs(dy) > 46) {
        hush();
        go(at - Math.sign(dy), true);
        dragFrom.used = true;
      }
    });
    const dropDrag = () => (dragFrom = null);
    reel.addEventListener("pointerup", dropDrag);
    reel.addEventListener("pointercancel", dropDrag);

    reel.addEventListener("keydown", (e) => {
      const way =
        e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? -1
          : e.key === "ArrowRight" || e.key === "ArrowDown"
            ? 1
            : 0;
      if (!way) return;
      e.preventDefault();
      hush();
      go(at + way, true);
    });

    /* zoom dial (phones): a curved strip of ticks, one numbered stop per
       build. off is how far the strip has turned, in pixels; the stop under
       the marker is the build on show. */
    const dial = reel.querySelector(".reel-dial");
    if (dial) {
      const strip = dial.querySelector(".rd-ticks");
      const GAP = 92; // px between two builds
      const MINOR = 8; // small ticks per gap
      const PAD = 2; // extra gaps of ticks before the first stop (none after the last)
      const R = 170; // radius of the curve: smaller is rounder
      const marks = [];
      for (let g = -PAD; g < count - 1; g++) {
        for (let m = 0; m < MINOR + 1; m++) {
          const x = (g + m / (MINOR + 1)) * GAP;
          const el = document.createElement("i");
          const stop = m === 0 && g >= 0 && g < count;
          if (stop) el.className = "major";
          strip.appendChild(el);
          marks.push({ el, x });
        }
      }
      const last = document.createElement("i");
      last.className = "major";
      strip.appendChild(last);
      marks.push({ el: last, x: (count - 1) * GAP });
      const labels = cards.map((_, i) => {
        const b = document.createElement("b");
        b.textContent = String(i + 1).padStart(2, "0");
        strip.appendChild(b);
        return { el: b, x: i * GAP };
      });

      let off = 0;
      let target = 0;
      let raf = 0;
      let drag = null;
      function draw() {
        const place = (o, extra) => {
          const p = o.x - off;
          const a = p / R; // angle round the wheel
          const vis = Math.abs(a) < 1.45;
          o.el.style.visibility = vis ? "" : "hidden";
          if (!vis) return;
          const x = Math.sin(a) * R;
          const y = (1 - Math.cos(a)) * R * 0.7;
          o.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(a * 40).toFixed(2)}deg)${extra || ""}`;
        };
        marks.forEach((o) => place(o));
        labels.forEach((o, i) => {
          place(o);
          o.el.classList.toggle("on", i === at);
        });
      }
      function tick() {
        raf = 0;
        off = Math.abs(target - off) < 0.3 ? target : lerp(off, target, 0.16);
        draw();
        if (off !== target) raf = requestAnimationFrame(tick);
      }
      const run = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };
      dialTo = (i) => {
        if (drag) return; // the finger is in charge
        target = i * GAP;
        run();
      };

      dial.addEventListener("pointerdown", (e) => {
        e.stopPropagation(); // not a swipe on the reel itself
        drag = { x: e.clientX, y: e.clientY, from: off, live: false, id: e.pointerId };
      });
      dial.addEventListener("pointermove", (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.live) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            drag = null; // that's the page scrolling
            return;
          }
          if (Math.abs(dx) < 6) return;
          drag.live = true;
          try {
            dial.setPointerCapture(drag.id);
          } catch {}
        }
        hush();
        const max = (count - 1) * GAP;
        let o = drag.from - dx;
        if (o < 0) o = o * 0.35; // a little give past the ends
        if (o > max) o = max + (o - max) * 0.35;
        target = off = o;
        draw();
        const near = Math.max(0, Math.min(count - 1, Math.round(o / GAP)));
        if (near !== at) go(near, false); // the reel turns as you turn the dial
      });
      const release = (e) => {
        if (!drag) return;
        const wasLive = drag.live;
        drag = null;
        if (!wasLive) {
          // a tap: jump to the stop that was tapped, if any
          const r = dial.getBoundingClientRect();
          const p = e.clientX - (r.left + r.width / 2) + off;
          const n = Math.max(0, Math.min(count - 1, Math.round(p / GAP)));
          if (Math.abs(p - n * GAP) < GAP * 0.4) {
            hush();
            go(n, false);
          }
        }
        target = at * GAP; // settle onto the stop
        run();
      };
      dial.addEventListener("pointerup", release);
      dial.addEventListener("pointercancel", release);
      off = target = at * GAP;
      draw();
    }

    paint();
  }

  /* ---------- Service cards on touch: open in the reading zone ----------
     Phones keep every card at full size (see site.css). A card counts as
     open ("in") while its middle sits in the middle band of the screen, so
     the cards open as they arrive and close as they leave, in both
     directions. Three rects read once per frame while scrolling: cheap. */
  const deck = document.querySelector(".deck");
  if (deck && !reduce && matchMedia("(hover: none)").matches) {
    deck.classList.add("armed");
    const svcs = [...deck.querySelectorAll(".svc")];
    let svcQueued = false;
    const checkSvcs = () => {
      svcQueued = false;
      const h = innerHeight;
      svcs.forEach((el) => {
        const r = el.getBoundingClientRect();
        const mid = (r.top + r.bottom) / 2;
        el.classList.toggle("in", mid > h * 0.12 && mid < h * 0.82);
      });
    };
    const queueSvcs = () => {
      if (!svcQueued) {
        svcQueued = true;
        requestAnimationFrame(checkSvcs);
      }
    };
    addEventListener("scroll", queueSvcs, { passive: true });
    addEventListener("resize", queueSvcs);
    checkSvcs();
  }

  /* ---------- Builds ticker: only runs while it is on screen ---------- */
  const ticker = document.querySelector(".builds-ticker");
  if (ticker && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => ticker.classList.toggle("paused", !e.isIntersecting)).observe(ticker);
  }

  /* ---------- Frame loop ---------- */
  // phones: the background is redrawn only when the scroll has moved it, and
  // without the slow drift. A background that changes every frame forces the
  // whole page on top of it to be composited again every frame.
  const touchBg = matchMedia("(hover: none)").matches;
  let bgDrawnAt = -1;
  function frame(now) {
    if (!touchBg) drawBg(reduce ? 0 : now, scrollK);
    else if (Math.abs(scrollK - bgDrawnAt) > 0.004) {
      drawBg(0, scrollK);
      bgDrawnAt = scrollK;
    }
    if (!reduce) {
      tilt.x = lerp(tilt.x, tilt.tx, 0.08);
      tilt.y = lerp(tilt.y, tilt.ty, 0.08);
      if (scrollY < innerHeight * 1.2) moveHero(now);
      moveBuilds(now);
      requestAnimationFrame(frame);
    }
  }
  addEventListener("resize", () => {
    sizeBg(); // resizing clears the canvas
    bgDrawnAt = -1;
    shapeNotch();
    if (reduce) drawBg(0, scrollK);
  });
  addEventListener(
    "scroll",
    () => {
      if (reduce) drawBg(0, scrollK);
    },
    { passive: true },
  );

  /* ---------- Start ---------- */
  sizeBg();
  shapeNotch();
  let saved = "en";
  try {
    saved = localStorage.getItem("lang") || "en";
  } catch {}
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked === "de" || asked === "en") saved = asked;
  setLang(saved);
  document.fonts.ready.then(layoutTimeline);

  /* ---------- Scroll progress bar: along the top, round the header ----------
     The path follows the same curve as the nav (see shapeNotch), pushed out
     by half the line's width so it sits flush against the outside edge. */
  const sprog = document.querySelector(".sprog");
  if (sprog) {
    const sTrack = sprog.querySelector(".sprog-track");
    const sFill = sprog.querySelector(".sprog-fill");
    const sGrad = sprog.querySelector("#sprog-grad");
    let sLen = 1;
    const layoutSprog = () => {
      const W = document.documentElement.clientWidth;
      const w = innerWidth <= 780 ? Math.min(innerWidth - 16, 330) : 700;
      const h = 52;
      const o = innerWidth <= 880 ? 1 : 1.5; // half the line width
      const x = (W - w) / 2;
      const t = o; // the top run, flush with the top of the screen
      const b = h + o; // the run under the nav
      const d =
        `M0,${t} L${x},${t} ` +
        `C${x + 14},${t} ${x + 20},${4 + o} ${x + 26 - o * 0.5},${14 + o} ` +
        `L${x + 40 - o * 0.5},${40 + o} ` +
        `C${x + 44},${48 + o} ${x + 50},${b} ${x + 62},${b} ` +
        `L${x + w - 62},${b} ` +
        `C${x + w - 50},${b} ${x + w - 44},${48 + o} ${x + w - 40 + o * 0.5},${40 + o} ` +
        `L${x + w - 26 + o * 0.5},${14 + o} ` +
        `C${x + w - 20},${4 + o} ${x + w - 14},${t} ${x + w},${t} L${W},${t}`;
      sTrack.setAttribute("d", d);
      sFill.setAttribute("d", d);
      sGrad.setAttribute("x2", W);
      sprog.setAttribute("viewBox", `0 0 ${W} 64`);
      sprog.style.width = W + "px";
      sLen = sFill.getTotalLength();
      sFill.style.strokeDasharray = `${sLen} ${sLen}`;
      paintSprog();
    };
    let sprogQueued = false;
    const paintSprog = () => {
      sprogQueued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const k = clamp(scrollY / Math.max(1, max));
      sFill.style.strokeDashoffset = (sLen * (1 - k)).toFixed(1);
      sFill.style.opacity = k > 0.001 ? "1" : "0"; // no stray round cap at 0
    };
    addEventListener(
      "scroll",
      () => {
        if (!sprogQueued) {
          sprogQueued = true;
          requestAnimationFrame(paintSprog);
        }
      },
      { passive: true },
    );
    addEventListener("resize", layoutSprog);
    layoutSprog();
  }

  /* ---------- Coming back from the specs page: land on the right section ----------
     Links to index.html#section are remembered when clicked, because some
     viewers drop the #part on the way. The main page then jumps straight
     there (no smooth scroll from the top), and once more after the fonts
     settle, since late layout shifts would otherwise push it off target. */
  document.querySelectorAll('a[href^="index.html#"]').forEach((a) =>
    a.addEventListener("click", () => {
      try {
        sessionStorage.setItem("jumpTo", a.getAttribute("href").split("#")[1]);
      } catch {}
    }),
  );
  let jumpTo = location.hash.slice(1);
  try {
    jumpTo = jumpTo || sessionStorage.getItem("jumpTo") || "";
    sessionStorage.removeItem("jumpTo");
  } catch {}
  // for the builds, centre the carousel itself on screen, not the section top
  const jumpEl =
    jumpTo && ((jumpTo === "builds" && document.getElementById("reel")) || document.getElementById(jumpTo));
  const jumpBlock = jumpTo === "builds" ? "center" : "start";
  if (jumpEl && jumpTo !== "home") {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const land = () => {
      root.style.scrollBehavior = "auto";
      jumpEl.scrollIntoView({ block: jumpBlock, behavior: "instant" });
      requestAnimationFrame(() => (root.style.scrollBehavior = ""));
    };
    land();
    requestAnimationFrame(land);
    document.fonts.ready.then(land);
  }

  requestAnimationFrame(frame);
})();
