/* ehbodepot app.js · alleen verfraaiing: alle tekst staat al in de HTML.
   Lucht in de home-hero (WebGL, max 30 fps, pauzeert buiten beeld), zoeken (search.json) met Zoek-knop,
   zwevende producttegels (lichte parallax op desktop), reveal en tellers (GSAP + ScrollTrigger als die geladen zijn,
   anders IntersectionObserver; reveal is alleen transform, tekst is nooit onzichtbaar), tabel-fades, vloeiende FAQ,
   mobiele koopbalk. Geen scroll-kaping: scrollen blijft native. (1 dec 2026: watkoopik-stijl, geen scoreringen,
   geen tilt-kaarten en geen cursorgloed meer.) */
(function () {
  "use strict";
  var d = document, h = d.documentElement, w = window;
  var mm = function (q) { try { return w.matchMedia(q).matches; } catch (x) { return false; } };
  var RM = h.classList.contains("rm") || mm("(prefers-reduced-motion: reduce)");
  var FINE = mm("(hover: hover) and (pointer: fine)");
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var GS = !RM && w.gsap && w.ScrollTrigger ? w.gsap : null;
  h.classList.add("anim");
  if (GS) GS.registerPlugin(w.ScrollTrigger);

  var ICON = function (p, c) { return '<svg class="ic ' + (c || "") + '" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>"; };
  var I_SEARCH = ICON('<circle cx="11" cy="11" r="6.6"/><path d="M20 20l-4.3-4.3"/>');
  var I_ARROW = ICON('<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>');

  /* ---------- kop: glas zodra je scrolt ---------- */
  var top = $("[data-top]");
  var onScroll = function () { if (top) top.classList.toggle("sc", w.scrollY > 6); };
  w.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- lucht: lichte fbm-wolken in WebGL ---------- */
  function sky(wrap) {
    var c = $("canvas", wrap);
    if (!c) return;
    var gl = null;
    try { gl = c.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false }); } catch (x) {}
    if (!gl) return;
    var k = parseFloat(c.getAttribute("data-sky")) || 1;
    var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var fs = [
      "precision mediump float;uniform vec2 r;uniform float t;uniform float k;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
      "float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}",
      "void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=vec2(uv.x*r.x/r.y,uv.y)*1.6;float s=t*.02;",
      "vec2 q=vec2(fbm(p+vec2(s,0.)),fbm(p+vec2(5.2,1.3)-vec2(s*.6,s*.25)));",
      "vec2 w=vec2(fbm(p+2.*q+vec2(1.7,9.2)+s*.45),fbm(p+2.*q+vec2(8.3,2.8)-s*.35));",
      "float c=fbm(p+2.2*w);",
      "vec3 hi=vec3(.72,.92,.8);vec3 lo=vec3(.93,.98,.95);vec3 col=mix(lo,hi,smoothstep(.05,1.,uv.y));",
      "col=mix(col,vec3(.42,.82,.6),.22*k*smoothstep(.45,.95,q.y));",
      "float cl=smoothstep(.42,.80,c);col=mix(col,vec3(1.),cl*(.55+.3*k));",
      "col+=.03*smoothstep(.55,.95,w.x);",
      "gl_FragColor=vec4(col,1.);}"
    ].join("");
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
    if (!a || !b) return;
    var pr = gl.createProgram(); gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var ur = gl.getUniformLocation(pr, "r"), ut = gl.getUniformLocation(pr, "t"), uk = gl.getUniformLocation(pr, "k");
    gl.uniform1f(uk, k);
    var scale = w.innerWidth < 760 ? 0.3 : 0.38;   /* lage resolutie; de wolken zijn zacht, CSS rekt op */
    function size() {
      var W = Math.max(1, Math.round(c.clientWidth * scale)), H = Math.max(1, Math.round(c.clientHeight * scale));
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H); gl.uniform2f(ur, W, H); }
    }
    var t0 = performance.now(), last = 0, raf = 0, running = false, inView = true, shown = false, slow = 0, tired = false;
    function draw(now) { size(); gl.uniform1f(ut, (now - t0) / 1000 + 40); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!shown) { shown = true; wrap.classList.add("gl-on"); } }
    function frame(now) {
      raf = w.requestAnimationFrame(frame);
      var dt = now - last;
      if (dt < 33) return;
      /* trage GPU: na een reeks trage frames blijft de lucht stilstaan (CSS en de laatste frame blijven staan) */
      if (last && dt > 75) { if (++slow > 24) { tired = true; stop(); return; } } else if (slow) slow--;
      last = now; draw(now);
    }
    function start() { if (running || RM || tired) return; running = true; last = 0; raf = w.requestAnimationFrame(frame); }
    function stop() { running = false; w.cancelAnimationFrame(raf); }
    if (RM) { draw(t0); return; }   /* stilstaande wolken */
    if ("IntersectionObserver" in w) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; inView && !d.hidden ? start() : stop(); }).observe(wrap);
    d.addEventListener("visibilitychange", function () { d.hidden ? stop() : inView && start(); });
    c.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); stop(); wrap.classList.remove("gl-on"); });
    start();
  }
  $$(".sky").forEach(sky);

  /* ---------- zoeken over alle gidsen (search.json) ---------- */
  var IDX = null, loading = null;
  var norm = function (s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
  function loadIdx() {
    if (IDX) return Promise.resolve(IDX);
    if (!loading) loading = fetch("/search.json").then(function (r) { return r.json(); }).then(function (j) {
      j.g.forEach(function (g) { g.h = " " + norm([g.t, g.k, g.cn, g.kw, g.w].join(" ")); g.hk = " " + norm(g.k + " " + g.cn); });
      j.p.forEach(function (p) { p.h = " " + norm(p.n + " " + p.s); p.gg = j.g[p.g]; });
      IDX = j; return j;
    });
    return loading;
  }
  function item(href, img, title, sub, price) {
    return '<a class="sr-it" role="option" aria-selected="false" href="' + esc(href) + '"><span class="sr-img">' +
      (img ? '<img src="' + esc(img) + '" alt="" width="48" height="48" loading="lazy" decoding="async">' : "") +
      '</span><span class="sr-t"><b>' + esc(title) + "</b><small>" + esc(sub) + '</small></span><span class="sr-p">' + esc(price) + "</span></a>";
  }
  function guideItem(g) { return item(g.u, g.f, g.k, "Nr. 1: " + g.w, g.pr); }
  function results(q, cat) {
    var toks = norm(q).split(" ").filter(Boolean), html = "";
    var catObj = cat ? IDX.c.filter(function (c) { return c.k === cat; })[0] : null;
    var gs = IDX.g.filter(function (g) { return (!cat || g.c === cat) && toks.every(function (t) { return g.h.indexOf(t) > -1; }); });
    gs.sort(function (a, b) {
      var sa = toks.filter(function (t) { return a.hk.indexOf(" " + t) > -1; }).length, sb = toks.filter(function (t) { return b.hk.indexOf(" " + t) > -1; }).length;
      return sb - sa;
    });
    var ps = toks.length ? IDX.p.filter(function (p) { return (!cat || p.gg.c === cat) && toks.every(function (t) { return p.h.indexOf(t) > -1; }); }).slice(0, 6) : [];
    if (!toks.length && catObj) {
      html += '<div class="sr-h"><span>' + esc(catObj.n) + "</span><span>" + gs.length + (gs.length === 1 ? " gids" : " gidsen") + "</span></div>";
      html += gs.map(guideItem).join("");
      html += '<a class="sr-all" role="option" aria-selected="false" href="' + esc(catObj.u) + '">Alles over ' + esc(catObj.n.toLowerCase()) + I_ARROW + "</a>";
      return html;
    }
    if (!toks.length) {
      IDX.c.forEach(function (c) {
        var cg = IDX.g.filter(function (g) { return g.c === c.k; });
        if (!cg.length) return;
        html += '<div class="sr-h"><span>' + esc(c.n) + "</span></div>" + cg.map(guideItem).join("");
      });
      return html;
    }
    if (gs.length) html += '<div class="sr-h"><span>Gidsen</span>' + (catObj ? "<span>in " + esc(catObj.s) + "</span>" : "") + "</div>" + gs.slice(0, 6).map(guideItem).join("");
    if (ps.length) html += '<div class="sr-h"><span>Producten</span></div>' + ps.map(function (p) { return item(p.u, p.f, p.s, "Nr. " + p.r + " in " + p.gg.k, p.pr); }).join("");
    if (!html && cat) { var alt = results(q, ""); return alt.indexOf('<p class="sr-empty"') === 0 ? alt : '<div class="sr-h"><span>Niet bij ' + esc(catObj ? catObj.s : "") + ', wel hier</span></div>' + alt.replace(/^<div class="sr-h">.*?<\/div>/, ""); }
    if (!html) html = '<p class="sr-empty">Geen vergelijking gevonden voor "' + esc(q) + '". Probeer een merk, een maat of een woord als zijslaper.</p>';
    return html;
  }
  /* koppelt een invoerveld aan een resultatenlijst; keyboard: pijltjes, Enter, Esc */
  function wire(input, box, opts) {
    opts = opts || {};
    var sel = -1;
    function opts_() { return $$(".sr-it, .sr-all", box); }
    function mark(i) {
      var o = opts_(); sel = o.length ? (i + o.length) % o.length : -1;
      o.forEach(function (el, j) { el.setAttribute("aria-selected", j === sel ? "true" : "false"); if (j === sel) { el.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", ""); } });
    }
    function render() {
      loadIdx().then(function () {
        var q = input.value, cat = opts.cat ? opts.cat() : "";
        if (!q.trim() && !cat && !opts.showAll) { close(); return; }
        box.innerHTML = results(q, cat); box.hidden = false; input.setAttribute("aria-expanded", "true"); sel = -1;
      }).catch(function () {});
    }
    function close() { if (opts.showAll) return; box.hidden = true; input.setAttribute("aria-expanded", "false"); sel = -1; }
    input.addEventListener("input", render);
    input.addEventListener("focus", function () { loadIdx(); if (input.value.trim() || (opts.cat && opts.cat())) render(); });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") { ev.preventDefault(); if (box.hidden) render(); else mark(sel + 1); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); mark(sel - 1); }
      else if (ev.key === "Enter") { var o = opts_(); var t = o[sel > -1 ? sel : 0]; if (t && !box.hidden) { ev.preventDefault(); w.location.href = t.getAttribute("href"); } }
      else if (ev.key === "Escape") { if (opts.onEsc) opts.onEsc(); else { close(); input.blur(); } }
    });
    return { render: render, close: close };
  }

  /* home: zoekbalk met Zoek-knop (Enter of de knop: eerste of gekozen resultaat openen) */
  var con = $("[data-console]");
  var heroSearch = null;
  if (con) {
    var qi = $("input", con), box = $(".sres", con), go = $("[data-go]", con);
    if (qi && box) {
      heroSearch = wire(qi, box, {});
      if (go) go.addEventListener("click", function () {
        var first = !box.hidden && $(".sr-it[aria-selected=true], .sr-it, .sr-all", box);
        if (first && qi.value.trim()) { w.location.href = first.getAttribute("href"); return; }
        if (qi.value.trim()) heroSearch.render();
        qi.focus();
      });
      d.addEventListener("click", function (ev) { if (!con.contains(ev.target)) heroSearch.close(); });
    }
  }

  /* zoekvenster in de kop (alle pagina's) */
  var so = null, soInput = null, soApi = null, lastFocus = null;
  function openSearch() {
    if (!so) {
      so = d.createElement("div"); so.className = "so"; so.hidden = true;
      so.setAttribute("role", "dialog"); so.setAttribute("aria-modal", "true"); so.setAttribute("aria-label", "Zoeken");
      so.innerHTML = '<div class="so-back" data-close></div><div class="so-panel"><div class="search">' + I_SEARCH +
        '<label class="sr" for="so-q">Zoek een vergelijking</label><input id="so-q" type="search" placeholder="Zoek product, merk of norm" autocomplete="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="so-res" aria-autocomplete="list">' +
        '<button class="so-x" type="button" data-close aria-label="Zoeken sluiten"><span>Esc</span>' + ICON('<path d="M7 7l10 10M17 7L7 17"/>') + '</button></div><div class="sres" id="so-res" role="listbox" aria-label="Zoekresultaten"></div></div>';
      d.body.appendChild(so);
      soInput = $("input", so);
      soApi = wire(soInput, $(".sres", so), { showAll: true, onEsc: closeSearch });
      $$("[data-close]", so).forEach(function (el) { el.addEventListener("click", closeSearch); });
      so.addEventListener("keydown", function (ev) {
        if (ev.key !== "Tab") return;
        var f = $$("input, button, a[href]", so).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (ev.shiftKey && d.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
        else if (!ev.shiftKey && d.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
      });
    }
    lastFocus = d.activeElement;
    so.hidden = false; d.body.classList.add("so-open");
    soApi.render();
    setTimeout(function () { soInput.focus(); }, 30);
  }
  function closeSearch() { if (!so || so.hidden) return; so.hidden = true; d.body.classList.remove("so-open"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $$("[data-open-search]").forEach(function (b) { b.addEventListener("click", openSearch); });
  d.addEventListener("keydown", function (ev) {
    var t = ev.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if ((ev.key === "/" && !typing) || ((ev.metaKey || ev.ctrlKey) && (ev.key === "k" || ev.key === "K"))) {
      ev.preventDefault();
      var hq = $("#q");
      if (hq && hq.getBoundingClientRect().bottom > 70 && hq.getBoundingClientRect().top < w.innerHeight) hq.focus(); else openSearch();
    }
  });

  /* ---------- reveal, tellers, score-ringen ---------- */
  var reveal = $$(".rv");
  function showNow(el) { el.classList.add("in"); el.style.opacity = ""; el.style.transform = ""; }
  if (RM) reveal.forEach(showNow);
  else if (GS) {
    w.ScrollTrigger.batch(reveal, {
      start: "top 92%", once: true,
      onEnter: function (b) {
        GS.to(b, { opacity: 1, y: 0, duration: 0.95, ease: "power3.out", stagger: 0.08, overwrite: true,
          onComplete: function () { b.forEach(function (el) { el.classList.add("in"); GS.set(el, { clearProps: "opacity,transform" }); }); } });
      }
    });
    reveal.forEach(function (el) { if (el.getBoundingClientRect().bottom < 0) showNow(el); });
    // 1 dec 2026 vangnetten: tekst mag nooit onzichtbaar blijven (ScrollTrigger rekende soms verkeerd voor de fonts er waren)
    var vh0 = w.innerHeight;
    var eerst = reveal.filter(function (el) { var r = el.getBoundingClientRect(); return r.top < vh0 && r.bottom > 0; });
    if (eerst.length) GS.to(eerst, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.07, overwrite: true,
      onComplete: function () { eerst.forEach(function (el) { el.classList.add("in"); GS.set(el, { clearProps: "opacity,transform" }); }); } });
    var herreken = function () { try { w.ScrollTrigger.refresh(); } catch (x) {} };
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(herreken);
    w.addEventListener("load", herreken);
    if ("IntersectionObserver" in w) {
      var vang = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (!en.isIntersecting) return; var el = en.target; vang.unobserve(el);
          setTimeout(function () { if (parseFloat(getComputedStyle(el).opacity) < 0.99) { GS.killTweensOf(el); showNow(el); } }, 1400); });
      });
      reveal.forEach(function (el) { vang.observe(el); });
    }
    setTimeout(function () { reveal.forEach(function (el) { if (el.getBoundingClientRect().top < w.innerHeight && parseFloat(getComputedStyle(el).opacity) < 0.99) { GS.killTweensOf(el); showNow(el); } }); }, 3000);
  } else if ("IntersectionObserver" in w) {
    var io = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (en) { if (en.isIntersecting) { en.target.style.transitionDelay = (n++ * 70) + "ms"; en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveal.forEach(function (el) { if (el.getBoundingClientRect().bottom < 0) showNow(el); else io.observe(el); });
  } else reveal.forEach(showNow);

  function tween(from, to, dur, fn) {
    // vangnet (1 dec 2026): staat de animatie stil (achtergrondtab, trage telefoon), dan na dur+1,5 s altijd de echte eindwaarde
    setTimeout(function () { fn(to); }, (dur + 1.5) * 1000);
    if (GS) { var o = { v: from }; GS.to(o, { v: to, duration: dur, ease: "power2.out", onUpdate: function () { fn(o.v); } }); return; }
    var t0 = performance.now();
    (function step(now) { var p = Math.min(1, (now - t0) / (dur * 1000)); fn(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) w.requestAnimationFrame(step); })(t0);
  }
  function onSeen(el, fn, margin) {
    if (!("IntersectionObserver" in w)) { fn(); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin || "0px 0px -12% 0px" });
    o.observe(el);
  }
  if (!RM) {
    $$("[data-count]").forEach(function (el) {
      if (el.getBoundingClientRect().top < w.innerHeight) return;   // al in beeld bij het laden (hero): gewoon het echte getal, niet laten verspringen
      var to = parseInt(el.getAttribute("data-count"), 10) || 0, from = to === 0 ? 9 : 0;
      // de echte waarde blijft staan tot het getal in beeld komt (anders zou een stilstaande pagina 0 tonen)
      onSeen(el, function () { el.textContent = from; tween(from, to, to > 20 ? 1.8 : 1.2, function (v) { el.textContent = Math.round(v); }); });
    });
  }

  /* ---------- zwevende producttegels: lichte parallax met de muis (desktop) ---------- */
  var hero = $(".hero"), fls = $$(".fl");
  if (FINE && !RM && hero && fls.length) {
    var px = 0, py = 0, praf = 0;
    hero.addEventListener("pointermove", function (ev) {
      px = ev.clientX / w.innerWidth - 0.5; py = ev.clientY / w.innerHeight - 0.5;
      if (praf) return;
      praf = w.requestAnimationFrame(function () {
        praf = 0;
        fls.forEach(function (f, i) { var k = [14, 22, 10, 18, 8, 12][i % 6]; f.style.transform = "translate3d(" + (px * k).toFixed(1) + "px," + (py * k).toFixed(1) + "px,0)"; });
      });
    });
  }

  /* ---------- tabel: fade-randen en swipe-hint ---------- */
  $$("[data-tbl]").forEach(function (t) {
    var tw = $(".tw", t);
    var upd = function () {
      var max = tw.scrollWidth - tw.clientWidth;
      t.classList.toggle("noscroll", max <= 4);
      t.classList.toggle("fade-l", tw.scrollLeft > 4);
      t.classList.toggle("fade-r", tw.scrollLeft < max - 4);
    };
    tw.addEventListener("scroll", function () { upd(); if (tw.scrollLeft > 24) t.classList.add("swiped"); }, { passive: true });
    w.addEventListener("resize", upd);
    upd();
  });

  /* ---------- carrousel-puntjes (top 3 op mobiel) ---------- */
  $$("[data-snap]").forEach(function (sc) {
    var dots = sc.parentElement ? $(".dots", sc.parentElement) : null;
    if (!dots) return;
    var items = Array.prototype.slice.call(sc.children), ds = Array.prototype.slice.call(dots.children);
    sc.addEventListener("scroll", function () {
      if (items.length < 2) return;
      var step = items[1].offsetLeft - items[0].offsetLeft || 1, i = Math.round(sc.scrollLeft / step);
      ds.forEach(function (x, j) { x.classList.toggle("on", j === i); });
    }, { passive: true });
  });

  /* ---------- top 10 op mobiel: oordeel, specs en plus/min achter "Meer over dit product" (ronde 2, 1 dec 2026) ----------
     Zonder JS (of als dit script niet draait) blijft alles zichtbaar: alleen hier krijgt een kaart de klasse kl. CSS klapt alleen < 760px in. */
  $$(".prod").forEach(function (card) {
    var b = $(".more-p", card), more = $(".prod-more", card);
    if (!b || !more) return;
    card.classList.add("kl");
    b.hidden = false;
    b.addEventListener("click", function () {
      var open = card.classList.toggle("open");
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.firstChild.textContent = open ? "Minder tonen" : "Meer over dit product";
      if (!open && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
    });
  });
  /* een link naar #pN (tabel, snel kiezen, top 3) opent die kaart meteen */
  function openHash() {
    var t = location.hash && d.getElementById(location.hash.slice(1));
    if (t && t.classList.contains("kl") && !t.classList.contains("open")) { var bb = $(".more-p", t); if (bb) bb.click(); }
  }
  w.addEventListener("hashchange", openHash);
  openHash();

  /* ---------- FAQ: vloeiend open en dicht ---------- */
  $$(".faq details").forEach(function (dt) {
    var sum = $("summary", dt), body = $(".faq-a", dt), anim = null;
    if (!sum || !body || !body.animate) return;
    sum.addEventListener("click", function (ev) {
      if (RM) return;
      ev.preventDefault();
      if (anim) anim.cancel();
      var ease = "cubic-bezier(.2,.75,.2,1)";
      if (dt.open) {
        dt.classList.add("closing");
        anim = body.animate([{ height: body.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 320, easing: ease, fill: "forwards" });
        anim.onfinish = function () { dt.open = false; dt.classList.remove("closing"); anim.cancel(); anim = null; };
      } else {
        dt.open = true;
        anim = body.animate([{ height: "0px", opacity: 0 }, { height: body.offsetHeight + "px", opacity: 1 }], { duration: 420, easing: ease });
        anim.onfinish = function () { anim = null; };
      }
    });
  });

  /* ---------- mobiele koopbalk: pas na het antwoord, weg bij de voet ---------- */
  var st = $("[data-sticky]");
  if (st && "IntersectionObserver" in w) {
    var ans = $(".answer"), foot = $(".foot"), past = false, atFoot = false;
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.target === ans) past = !en.isIntersecting && en.boundingClientRect.top < 0;
        if (en.target === foot) atFoot = en.isIntersecting;
      });
      st.classList.toggle("show", past && !atFoot);
    });
    if (ans) o.observe(ans);
    if (foot) o.observe(foot);
  } else if (st) st.classList.add("show");

})();

/* 1 dec 2026: zijbanner wegfaden zodra de footer in beeld komt (geen overlap) */
(function () {
  var a = document.querySelector(".dpk-side"), f = document.querySelector("footer");
  if (!a || !f || !("IntersectionObserver" in window)) return;
  var bij = { foot: false, hero: false }, upd = function () { a.classList.toggle("weg", bij.foot || bij.hero); };
  new IntersectionObserver(function (es) { bij.foot = es[0].isIntersecting; upd(); }, { rootMargin: "0px 0px -40px 0px" }).observe(f);
  var hero = document.querySelector("section.hero");   // home: pas tonen als de winnaarskaarten uit beeld zijn
  if (hero) new IntersectionObserver(function (es) { bij.hero = es[0].isIntersecting; upd(); }, { rootMargin: "0px 0px -35% 0px" }).observe(hero);
})();
