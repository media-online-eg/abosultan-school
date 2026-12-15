/* مدرسة أبو سلطان النموذجية المشتركة — سكربت الموقع (نسخة المعاينة) */
(function () {
  "use strict";

  var MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  var AR_DIGITS = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];

  function arDigits(s) {
    return String(s).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    if (p.length !== 3) return iso;
    return arDigits(+p[2]) + " " + MONTHS[+p[1] - 1] + " " + arDigits(p[0]);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function getPath(obj, path) {
    return path.split(".").reduce(function (o, k) {
      return (o && typeof o === "object") ? o[k] : undefined;
    }, obj);
  }

  function applyText(data) {
    document.querySelectorAll("[data-key]").forEach(function (node) {
      var v = getPath(data, node.getAttribute("data-key"));
      if (typeof v === "string" && v.trim()) node.textContent = v;
    });
    document.title = (getPath(data, "school.name") || document.title);
    var yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = arDigits(new Date().getFullYear());
  }

  function newsHref(item) { return "#news/" + item.id; }

  function makeCard(item) {
    var a = el("a", "news-card");
    a.href = newsHref(item);
    if (item.images && item.images.length) {
      var th = el("div", "thumb");
      var img = el("img");
      img.src = item.images[0];
      img.alt = "";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      th.appendChild(img);
      a.appendChild(th);
    }
    var body = el("div", "body");
    if (item.date) body.appendChild(el("time", null, fmtDate(item.date)));
    body.appendChild(el("h3", null, item.title));
    var first = (item.body && item.body.length) ? item.body[0] : "";
    if (first) {
      var ex = first.length > 150 ? first.slice(0, 150).replace(/\s+\S*$/, "") + "…" : first;
      body.appendChild(el("p", "excerpt", ex));
    }
    body.appendChild(el("span", "more", "اقرأ الخبر ←"));
    a.appendChild(body);
    return a;
  }

  function renderTicker(data) {
    var track = document.getElementById("tickerTrack");
    if (!track) return;
    track.innerHTML = "";
    var items = (data.news || []).slice(0, 12);
    if (!items.length) { track.style.animation = "none"; track.appendChild(el("span", null, "لا توجد أخبار منشورة بعد.")); return; }
    var run = function () {
      items.forEach(function (n) {
        var a = el("a", null, n.title);
        a.href = newsHref(n);
        track.appendChild(a);
        track.appendChild(el("span", "sep", "✦"));
      });
    };
    run(); run(); // duplicate for a seamless loop
  }

  function renderLists(data) {
    var home = document.getElementById("homeNews");
    if (home) {
      home.innerHTML = "";
      (data.news || []).slice(0, 3).forEach(function (n) { home.appendChild(makeCard(n)); });
    }
    var grid = document.getElementById("newsGrid");
    if (grid) {
      grid.innerHTML = "";
      (data.news || []).forEach(function (n) { grid.appendChild(makeCard(n)); });
      var c = document.getElementById("newsCount");
      if (c) c.textContent = "عدد الأخبار المنشورة: " + arDigits((data.news || []).length);
    }

    var card = document.getElementById("schoolCard");
    if (card) {
      card.innerHTML = "";
      (getPath(data, "school.card") || []).forEach(function (r) {
        card.appendChild(el("dt", null, r.k));
        card.appendChild(el("dd", null, r.v));
      });
    }
    var leaders = document.getElementById("leaders");
    if (leaders) {
      leaders.innerHTML = "";
      (getPath(data, "school.leaders") || []).forEach(function (p) {
        var d = el("div");
        d.appendChild(el("b", null, p.name));
        d.appendChild(el("div", "hint", p.role));
        leaders.appendChild(d);
      });
    }
    var mission = document.getElementById("missionList");
    if (mission) {
      mission.innerHTML = "";
      (getPath(data, "school.mission") || []).forEach(function (m) { mission.appendChild(el("li", null, m)); });
    }
    var stages = document.getElementById("stagesGrid");
    if (stages) {
      stages.innerHTML = "";
      (data.stages || []).forEach(function (s) {
        var c = el("div", "card");
        c.appendChild(el("h3", null, s.title));
        c.appendChild(el("p", null, s.text));
        stages.appendChild(c);
      });
    }
    var act = document.getElementById("actGrid");
    if (act) {
      act.innerHTML = "";
      (data.activities || []).forEach(function (a) {
        var c = el("div", "card");
        c.appendChild(el("h3", null, a.title));
        (a.body || []).forEach(function (p) { c.appendChild(el("p", null, p)); });
        act.appendChild(c);
      });
    }
    var ht = document.getElementById("honorTeachers");
    if (ht) {
      ht.innerHTML = "";
      (getPath(data, "honors.teachers") || []).forEach(function (t) { ht.appendChild(el("li", null, t)); });
    }
    var hs = document.getElementById("honorStudents");
    if (hs) {
      hs.innerHTML = "";
      (getPath(data, "honors.students") || []).forEach(function (t) { hs.appendChild(el("li", null, t)); });
    }
    var ql = document.getElementById("qList");
    if (ql) {
      ql.innerHTML = "";
      var grid2 = el("div", "admin-list");
      (getPath(data, "quality.files") || []).forEach(function (f) {
        var row = el("div", "admin-item");
        var t = el("div", "t");
        t.appendChild(el("b", null, f.t));
        if (f.d) t.appendChild(el("small", null, f.d));
        row.appendChild(t);
        var a = el("a", "btn line small", "فتح الملف");
        a.href = f.u; a.target = "_blank"; a.rel = "noopener";
        row.appendChild(a);
        grid2.appendChild(row);
      });
      ql.appendChild(grid2);
    }
  }

  function renderArticle(data, id) {
    var box = document.getElementById("articleBox");
    if (!box) return;
    var item = (data.news || []).filter(function (n) { return n.id === id; })[0];
    box.innerHTML = "";
    if (!item) {
      var s = el("div", "soon");
      s.appendChild(el("h2", null, "الخبر غير موجود"));
      var back = el("a", "back", "← رجوع إلى الأخبار");
      back.href = "#news";
      s.appendChild(back);
      box.appendChild(s);
      return;
    }
    var art = el("article", "article");
    var back2 = el("a", "back", "← كل الأخبار");
    back2.href = "#news";
    art.appendChild(back2);
    art.appendChild(el("h2", null, item.title));
    art.appendChild(el("p", "meta", fmtDate(item.date) + (item.source === "blogger" ? " — مدونة المدرسة" : "")));
    (item.body || []).forEach(function (p) { art.appendChild(el("p", null, p)); });
    if (item.images && item.images.length) {
      var ph = el("div", "photos");
      item.images.forEach(function (src) {
        var img = el("img");
        img.src = src; img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
        ph.appendChild(img);
      });
      art.appendChild(ph);
    }
    if (item.url && item.source === "blogger") {
      var p2 = el("p");
      p2.style.marginTop = "24px";
      var a = el("a", null, "الخبر الأصلي على مدونة المدرسة");
      a.href = item.url; a.target = "_blank"; a.rel = "noopener";
      p2.appendChild(a);
      art.appendChild(p2);
    }
    box.appendChild(art);
  }

  /* ===== router ===== */
  var VIEWS = ["home","about","vision","stages","act","news","article","results","honors","contact","quality"];
  var TITLES = {
    home: "الرئيسية", about: "عن المدرسة", vision: "الرؤية والرسالة", stages: "المراحل الدراسية",
    act: "الأنشطة والفعاليات", news: "الأخبار", article: "خبر", results: "نتائج الامتحانات",
    honors: "لوحة الشرف", contact: "تواصل معنا", quality: "فريق الجودة"
  };

  function route(data) {
    var hash = (location.hash || "#home").replace(/^#/, "");
    var parts = hash.split("/");
    var name = parts[0] || "home";
    if (name === "news" && parts[1]) {
      renderArticle(data, parts[1]);
      show("article");
      return;
    }
    if (VIEWS.indexOf(name) === -1) name = "home";
    show(name);
  }

  function show(name) {
    VIEWS.forEach(function (v) {
      var node = document.getElementById("view-" + v);
      if (node) node.hidden = (v !== name);
    });
    document.querySelectorAll(".nav a").forEach(function (a) {
      var h = a.getAttribute("href").replace(/^#/, "");
      if (h === name || (name === "article" && h === "news")) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (name !== "article") document.title = (TITLES[name] || "الرئيسية") + " — مدرسة أبو سلطان النموذجية المشتركة";
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ===== small interactions ===== */
  function wireForms(data) {
    var rf = document.getElementById("resForm");
    if (rf) {
      rf.addEventListener("submit", function (e) {
        e.preventDefault();
        var out = document.getElementById("resOut");
        out.innerHTML = "";
        var grade = document.getElementById("rfGrade").value;
        var seat = document.getElementById("rfSeat").value.trim();
        var box = el("p", "note");
        box.textContent = "الصف: " + grade + " — رقم الجلوس: " + arDigits(seat) + ". لا توجد نتائج منشورة بعد؛ تُضاف هنا فور اعتمادها من إدارة المدرسة.";
        out.appendChild(box);
        var terms = document.getElementById("termsBox");
        if (terms) terms.style.display = "grid";
      });
    }
    var qf = document.getElementById("qForm");
    if (qf) {
      qf.addEventListener("submit", function (e) {
        e.preventDefault();
        var code = (document.getElementById("qCode").value || "").trim();
        var expected = (getPath(data, "quality.code") || "ABUSULTAN-Q");
        var gate = document.getElementById("qGate");
        var list = document.getElementById("qList");
        var msg = document.getElementById("qMsg");
        if (code === expected) {
          gate.hidden = true; list.hidden = false; msg.hidden = true;
        } else {
          msg.hidden = false;
        }
      });
    }
  }

  /* ===== mobile nav ===== */
  function wireNav() {
    var nav = document.getElementById("siteNav");
    var btn = document.getElementById("navToggle");
    if (!nav || !btn) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ===== PWA ===== */
  function wirePWA() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
    var btn = document.getElementById("installBtn");
    var deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      if (btn) btn.hidden = false;
    });
    if (btn) {
      btn.addEventListener("click", function () {
        if (deferred) { deferred.prompt(); deferred = null; btn.hidden = true; }
      });
    }
  }

  function load() {
    var demo = null;
    try { demo = JSON.parse(localStorage.getItem("abosultan_content") || "null"); } catch (e) { demo = null; }
    if (demo && demo.news) { boot(demo); return; }
    fetch("content.json", { cache: "no-cache" })
      .then(function (r) { return r.json(); })
      .then(boot)
      .catch(function () { boot({ school: {}, news: [] }); });
  }

  function boot(data) {
    applyText(data);
    renderTicker(data);
    renderLists(data);
    wireForms(data);
    wirePWA();
    wireNav();
    window.addEventListener("hashchange", function () { route(data); });
    route(data);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
