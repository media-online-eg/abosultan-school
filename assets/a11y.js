/* وضع الوصول الشامل — مدرسة أبو سلطان النموذجية المشتركة
   إعدادات تُحفظ على جهاز الزائر فقط، بدون أي إرسال لأي سيرفر. */
(function () {
  "use strict";

  var KEY = "abosultan_a11y_v1";
  var root = document.documentElement;
  var state = { fs: 0, space: 0, contrast: 0, calm: 0 };

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      state.fs = Math.min(3, Math.max(0, parseInt(saved.fs, 10) || 0));
      state.space = saved.space ? 1 : 0;
      state.contrast = saved.contrast ? 1 : 0;
      state.calm = saved.calm ? 1 : 0;
    }
  } catch (e) {}

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function apply() {
    if (state.fs) root.setAttribute("data-a11y-fs", String(state.fs));
    else root.removeAttribute("data-a11y-fs");
    if (state.space) root.setAttribute("data-a11y-space", "1");
    else root.removeAttribute("data-a11y-space");
    if (state.contrast) root.setAttribute("data-a11y-contrast", "1");
    else root.removeAttribute("data-a11y-contrast");
    if (state.calm) root.setAttribute("data-a11y-calm", "1");
    else root.removeAttribute("data-a11y-calm");
  }

  /* ===== قراءة الصفحة بصوت المتصفح ===== */
  var speaking = false;

  function visibleView() {
    var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) {
      if (!views[i].hidden) return views[i];
    }
    return document.querySelector("main") || document.body;
  }

  function pageText() {
    var host = visibleView();
    var nodes = host.querySelectorAll("h1,h2,h3,h4,p,li,dt,dd,figcaption,td,th");
    var out = [];
    var seen = {};
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.closest(".sr-only") || n.classList.contains("sr-only")) continue;
      if (n.querySelector("h1,h2,h3,h4,p,li,td,th")) continue; /* تجاهل الحاويات */
      var t = (n.textContent || "").replace(/\s+/g, " ").trim();
      if (!t || t.length < 2 || seen[t]) continue;
      seen[t] = 1;
      out.push(t.replace(/[.،,؛;:]+$/, ""));
      if (out.join(" ").length > 6000) break;
    }
    return out.join(". ");
  }

  function stopSpeech() {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
    speaking = false;
    syncSpeechButton();
  }

  function startSpeech() {
    if (!("speechSynthesis" in window)) {
      announce("المتصفح لا يدعم القراءة الصوتية.");
      return;
    }
    var text = pageText();
    if (!text) { announce("لا يوجد نص لقراءته."); return; }
    stopSpeech();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ar-EG";
    u.rate = 0.95;
    var hasArabicVoice = false;
    try {
      var voices = window.speechSynthesis.getVoices() || [];
      var ar = voices.filter(function (v) { return /^ar/i.test(v.lang); })[0];
      if (ar) { u.voice = ar; u.lang = ar.lang; hasArabicVoice = true; }
    } catch (e) {}
    if (!hasArabicVoice && voices && voices.length) {
      announce("جارٍ القراءة بصوت المتصفح. لو الصوت مش عربي، نزّل صوت عربي من إعدادات جهازك.");
    }
    u.onend = function () { speaking = false; syncSpeechButton(); announce("انتهت القراءة."); };
    u.onerror = function () { speaking = false; syncSpeechButton(); };
    speaking = true;
    syncSpeechButton();
    window.speechSynthesis.speak(u);
    announce("جارٍ قراءة الصفحة بصوت عالٍ.");
  }

  function announce(msg) {
    var live = document.getElementById("a11yLive");
    if (live) live.textContent = msg;
  }

  /* ===== بناء الزر واللوحة ===== */
  var fab, panel, speechBtn, fsBtns, spaceBtn, contrastBtn, calmBtn;

  function syncSpeechButton() {
    if (!speechBtn) return;
    speechBtn.textContent = speaking ? "أوقف القراءة" : "اسمع الصفحة";
    speechBtn.setAttribute("aria-pressed", speaking ? "true" : "false");
  }

  function fitPanel() {
    if (!panel) return;
    var z = 1;
    try { z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1; } catch (e) { z = 1; }
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var avail = Math.floor(vw / z) - 16;
    panel.style.width = Math.max(240, Math.min(330, avail)) + "px";
  }

  function sync() {
    if (fsBtns) {
      fsBtns.forEach(function (b) {
        var step = b.getAttribute("data-step");
        b.setAttribute("aria-pressed", String(step !== "reset" && Number(step) === state.fs));
      });
    }
    if (spaceBtn) spaceBtn.setAttribute("aria-pressed", state.space ? "true" : "false");
    if (contrastBtn) contrastBtn.setAttribute("aria-pressed", state.contrast ? "true" : "false");
    if (calmBtn) calmBtn.setAttribute("aria-pressed", state.calm ? "true" : "false");
  }

  function build() {
    if (document.getElementById("a11yFab")) return;

    fab = document.createElement("button");
    fab.type = "button";
    fab.className = "a11y-fab";
    fab.id = "a11yFab";
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", "a11yPanel");
    fab.innerHTML = '<span class="ico" aria-hidden="true">◍</span><span class="lbl">الوصول الشامل</span>';

    panel = document.createElement("div");
    panel.className = "a11y-panel";
    panel.id = "a11yPanel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "إعدادات الوصول الشامل");
    panel.innerHTML = [
      '<div class="a11y-head"><strong>الوصول الشامل</strong>',
      '<button type="button" data-act="close" aria-label="إغلاق الإعدادات">✕</button></div>',
      '<div class="a11y-row"><span>حجم الخط</span><div class="a11y-btns">',
      '<button type="button" data-act="fs" data-step="0" aria-pressed="false" aria-label="حجم الخط الطبيعي">أ</button>',
      '<button type="button" data-act="fs" data-step="1" aria-pressed="false" aria-label="تكبير الخط درجة أولى">أ+</button>',
      '<button type="button" data-act="fs" data-step="2" aria-pressed="false" aria-label="تكبير الخط درجة ثانية">أ++</button>',
      '<button type="button" data-act="fs" data-step="3" aria-pressed="false" aria-label="تكبير الخط درجة ثالثة">أ+++</button>',
      "</div></div>",
      '<div class="a11y-row"><span>تباعد الأسطر</span>',
      '<button type="button" data-act="space" aria-pressed="false">مسافات أوسع</button></div>',
      '<div class="a11y-row"><span>الألوان</span>',
      '<button type="button" data-act="contrast" aria-pressed="false">تباين عالٍ</button></div>',
      '<button type="button" data-act="calm" class="wide" aria-pressed="false">وضع هادي — بدون حركة</button>',
      '<button type="button" data-act="speak" class="wide speak" aria-pressed="false">اسمع الصفحة</button>',
      '<button type="button" data-act="reset" class="wide">إعادة الضبط</button>',
      '<p class="a11y-note">الإعدادات تُحفظ على جهازك فقط. الموقع لا يجمع أي بيانات.</p>'
    ].join("");

    var live = document.createElement("p");
    live.id = "a11yLive";
    live.className = "a11y-live";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    document.body.appendChild(live);

    speechBtn = panel.querySelector('[data-act="speak"]');
    fsBtns = Array.prototype.slice.call(panel.querySelectorAll('[data-act="fs"]'));
    spaceBtn = panel.querySelector('[data-act="space"]');
    contrastBtn = panel.querySelector('[data-act="contrast"]');
    calmBtn = panel.querySelector('[data-act="calm"]');

    fab.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      fab.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        fitPanel();
        var first = panel.querySelector("button");
        if (first) first.focus();
      }
    });

    panel.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "close") { close(); return; }
      if (act === "fs") {
        var step = Number(b.getAttribute("data-step"));
        state.fs = (step === state.fs) ? 0 : step;
        apply(); persist(); sync(); fitPanel();
        announce("حجم الخط: " + (state.fs ? "درجة " + state.fs : "طبيعي"));
      } else if (act === "space") {
        state.space = state.space ? 0 : 1;
        apply(); persist(); sync();
      } else if (act === "contrast") {
        state.contrast = state.contrast ? 0 : 1;
        apply(); persist(); sync();
      } else if (act === "calm") {
        state.calm = state.calm ? 0 : 1;
        apply(); persist(); sync();
      } else if (act === "speak") {
        if (speaking) { stopSpeech(); announce("تم إيقاف القراءة."); }
        else startSpeech();
      } else if (act === "reset") {
        stopSpeech();
        state = { fs: 0, space: 0, contrast: 0, calm: 0 };
        apply(); persist(); sync(); fitPanel();
        announce("تمت إعادة الضبط.");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) { close(); }
    });

    sync();
    syncSpeechButton();
    window.addEventListener("resize", fitPanel);
  }

  function close() {
    if (!panel) return;
    panel.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  /* فتح اللوحة من أي زر في الصفحة */
  window.openA11yPanel = function () {
    if (!panel) return;
    panel.hidden = false;
    fitPanel();
    fab.setAttribute("aria-expanded", "true");
    var first = panel.querySelector("button");
    if (first) first.focus();
  };

  function init() {
    build();
    apply();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
