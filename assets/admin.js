/* لوحة تحكم موقع مدرسة أبو سلطان النموذجية — وضع المعاينة */
(function () {
  "use strict";
  var LS_CONTENT = "abosultan_content";
  var LS_PW = "abosultan_admin_pw";
  var state = null;

  function $(id) { return document.getElementById(id); }

  async function sha(text) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  function getPath(o, p) { return p.split(".").reduce(function (a, k) { return (a && typeof a === "object") ? a[k] : undefined; }, o); }
  function setPath(o, p, v) {
    var ks = p.split("."), cur = o;
    for (var i = 0; i < ks.length - 1; i++) { if (!cur[ks[i]]) cur[ks[i]] = {}; cur = cur[ks[i]]; }
    cur[ks[ks.length - 1]] = v;
  }

  function persist() {
    localStorage.setItem(LS_CONTENT, JSON.stringify(state));
  }

  function ar2en(s){ return String(s).replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0)-0x0660); }); }

  function toISO(v) {
    v = ar2en(String(v || "")).trim();
    if (!v) return "";
    var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return m[1] + "-" + String(+m[2]).padStart(2, "0") + "-" + String(+m[3]).padStart(2, "0");
    m = v.match(/^(\d{1,2})[\/\-.]{1}(\d{1,2})[\/\-.]{1}(\d{4})$/);
    if (m) {
      var d = +m[1], mo = +m[2], y = +m[3];
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) {
        return y + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      }
    }
    return "";
  }

  function fromISO(iso) {
    if (!iso) return "";
    var p = String(iso).split("-");
    if (p.length !== 3) return iso;
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  function flash(el, text, ok) {
    el.textContent = text;
    el.className = "msg " + (ok ? "ok" : "err");
    el.hidden = false;
    setTimeout(function () { el.hidden = true; }, 3500);
  }

  /* ===== auth ===== */
  async function initGate() {
    var gate = $("gate"), app = $("app"), logout = $("logoutBtn");
    var saved = localStorage.getItem(LS_PW);
    var authed = sessionStorage.getItem("abosultan_authed") === "1";

    if (!saved) {
      $("gateTitle").textContent = "تعيين كلمة سر لوحة التحكم";
      $("gateHint").textContent = "أول مرة: اختر كلمة سر (٦ أحرف على الأقل). تُحفظ مشفّرة على جهازك.";
      $("pw2Wrap").hidden = false;
      $("gateSubmit").textContent = "تعيين كلمة السر";
    }
    if (authed && saved) {
      gate.hidden = true; app.hidden = false; logout.hidden = false;
      logout.addEventListener("click", function () {
        sessionStorage.removeItem("abosultan_authed");
        location.reload();
      });
      boot();
      return;
    }
    gate.hidden = false; app.hidden = true;

    $("gateForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("gateMsg");
      var p1 = $("pw1").value;
      if (!saved) {
        if (p1.length < 6) return flash(msg, "كلمة السر قصيرة — ٦ أحرف على الأقل.", false);
        if (p1 !== $("pw2").value) return flash(msg, "كلمتا السر غير متطابقتين.", false);
        localStorage.setItem(LS_PW, await sha(p1));
        sessionStorage.setItem("abosultan_authed", "1");
        location.reload();
      } else {
        if (await sha(p1) === saved) {
          sessionStorage.setItem("abosultan_authed", "1");
          gate.hidden = true; app.hidden = false; logout.hidden = false;
          boot();
        } else flash(msg, "كلمة السر غير صحيحة.", false);
      }
    });

    logout.addEventListener("click", function () {
      sessionStorage.removeItem("abosultan_authed");
      location.reload();
    });
  }

  /* ===== data ===== */
  function loadContent() {
    var local = localStorage.getItem(LS_CONTENT);
    if (local) { try { return Promise.resolve(JSON.parse(local)); } catch (e) {} }
    return fetch("content.json", { cache: "no-cache" }).then(function (r) { return r.json(); });
  }

  function renderNews() {
    var list = $("newsList");
    list.innerHTML = "";
    (state.news || []).forEach(function (n) {
      var row = document.createElement("div");
      row.className = "admin-item";
      var t = document.createElement("div");
      t.className = "t";
      var b = document.createElement("b");
      b.textContent = n.title;
      var s = document.createElement("small");
      s.textContent = (n.date || "بدون تاريخ") + " · " + (n.source === "blogger" ? "من بلوجر" : "من الموقع");
      t.appendChild(b); t.appendChild(s);
      row.appendChild(t);
      var acts = document.createElement("div");
      acts.className = "admin-actions";
      var edit = document.createElement("button");
      edit.className = "btn line small"; edit.textContent = "تعديل";
      edit.onclick = function () { fillForm(n); };
      var del = document.createElement("button");
      del.className = "btn small danger"; del.textContent = "حذف";
      del.onclick = function () {
        if (!confirm("حذف الخبر: " + n.title + " ؟")) return;
        state.news = state.news.filter(function (x) { return x.id !== n.id; });
        persist(); renderNews(); flash($("newsMsg"), "تم حذف الخبر من هذه النسخة.", true);
      };
      acts.appendChild(edit); acts.appendChild(del);
      row.appendChild(acts);
      list.appendChild(row);
    });
    if (!(state.news || []).length) list.innerHTML = '<p class="hint">لا توجد أخبار.</p>';
  }

  function fillForm(n) {
    $("nId").value = n ? n.id : "";
    $("nTitle").value = n ? n.title : "";
    $("nDate").value = n ? fromISO(n.date) : "";
    $("nBody").value = n ? (n.body || []).join("\n") : "";
    $("nImg").value = n && n.images && n.images.length ? n.images[0] : "";
    $("nTitle").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderPages() {
    $("pWelcome").value = getPath(state, "school.welcome_body") || "";
    $("pVision").value = getPath(state, "school.vision") || "";
    $("pAddress").value = getPath(state, "contact.address") || "";
    $("pPhone").value = getPath(state, "contact.phone") || "";
  }

  function renderMedia() {
    var list = $("mediaList");
    list.innerHTML = "";
    var imgs = state.media || [];
    if (!imgs.length) { list.innerHTML = '<p class="hint">لا توجد صور مرفوعة في هذه النسخة.</p>'; return; }
    imgs.forEach(function (m, i) {
      var row = document.createElement("div");
      row.className = "admin-item";
      var img = document.createElement("img");
      img.src = m.data; img.className = "thumb-sm"; img.alt = "";
      row.appendChild(img);
      var t = document.createElement("div"); t.className = "t";
      var b = document.createElement("b"); b.textContent = m.name;
      var s = document.createElement("small"); s.textContent = "مستخدمة في: " + (m.used || "—");
      t.appendChild(b); t.appendChild(s); row.appendChild(t);
      var copy = document.createElement("button");
      copy.className = "btn line small"; copy.textContent = "نسخ الرابط";
      copy.onclick = function () {
        navigator.clipboard.writeText(m.data).then(function () { flash($("setMsg"), "تم نسخ رابط الصورة.", true); });
      };
      row.appendChild(copy);
      list.appendChild(row);
    });
  }

  function boot() {
    loadContent().then(function (data) {
      state = data;
      if (!state.news) state.news = [];
      if (!state.media) state.media = [];
      renderNews(); renderPages(); renderMedia();
    });

    document.querySelectorAll(".tabs button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".tabs button").forEach(function (b) { b.setAttribute("aria-selected", b === btn ? "true" : "false"); });
        ["news", "pages", "media", "settings"].forEach(function (t) {
          $("tab-" + t).hidden = (t !== btn.dataset.tab);
        });
      });
    });

    $("newsForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var id = $("nId").value;
      var item = {
        id: id || ("n" + Date.now().toString(36)),
        title: $("nTitle").value.trim(),
        date: toISO($("nDate").value),
        body: $("nBody").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean),
        images: $("nImg").value.trim() ? [$("nImg").value.trim()] : [],
        source: "site"
      };
      if (!item.title) return;
      if ($("nDate").value.trim() && !item.date) return flash($("newsMsg"), "التاريخ مش مفهوم — اكتبه زي 15/12/2026.", false);
      var idx = state.news.findIndex(function (x) { return x.id === item.id; });
      if (idx > -1) state.news[idx] = item; else state.news.unshift(item);
      state.news.sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
      persist(); renderNews(); fillForm(null);
      flash($("newsMsg"), "تم حفظ الخبر في هذه النسخة (يظهر في الموقع على نفس المتصفح).", true);
    });

    $("nReset").addEventListener("click", function () { fillForm(null); });

    $("savePages").addEventListener("click", function () {
      setPath(state, "school.welcome_body", $("pWelcome").value);
      setPath(state, "school.vision", $("pVision").value);
      setPath(state, "contact.address", $("pAddress").value);
      setPath(state, "contact.phone", $("pPhone").value);
      persist();
      flash($("pagesMsg"), "تم حفظ النصوص في هذه النسخة.", true);
    });

    $("imgFile").addEventListener("change", function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        state.media.unshift({ name: f.name, data: reader.result, used: "" });
        persist(); renderMedia();
        flash($("setMsg"), "تم رفع الصورة في هذه النسخة.", true);
      };
      reader.readAsDataURL(f);
      e.target.value = "";
    });

    $("pwForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var saved = localStorage.getItem(LS_PW);
      if (await sha($("pwOld").value) !== saved) return flash($("pwMsg"), "كلمة السر الحالية غير صحيحة.", false);
      if ($("pwNew").value.length < 6) return flash($("pwMsg"), "كلمة السر الجديدة قصيرة.", false);
      localStorage.setItem(LS_PW, await sha($("pwNew").value));
      $("pwOld").value = ""; $("pwNew").value = "";
      flash($("pwMsg"), "تم تغيير كلمة السر.", true);
    });

    $("exportBtn").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "content.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      flash($("setMsg"), "تم تنزيل content.json.", true);
    });

    $("importFile").addEventListener("change", function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          state = JSON.parse(r.result);
          persist(); renderNews(); renderPages(); renderMedia();
          flash($("setMsg"), "تم استيراد المحتوى.", true);
        } catch (err) { flash($("setMsg"), "الملف غير صالح.", false); }
      };
      r.readAsText(f);
      e.target.value = "";
    });

    $("resetBtn").addEventListener("click", function () {
      if (!confirm("حذف كل تعديلات المعاينة والرجوع لملف المحتوى الأصلي؟")) return;
      localStorage.removeItem(LS_CONTENT);
      location.reload();
    });
  }

  initGate();
})();
