(function () {
  "use strict";
  var state = { wb: null, rows: [], headers: [], sheetNames: [], sheetIndex: 0, data: [] };

  var $ = function (id) { return document.getElementById(id); };
  var fileInput = $("fileInput"), statusEl = $("status"), mapBox = $("mapBox"),
      mapGrid = $("mapGrid"), buildBtn = $("buildBtn"), sheetBox = $("sheetBox"),
      sheetSelect = $("sheetSelect"), printBox = $("printBox"), sheetOut = $("sheetOut"),
      printBtn = $("printBtn"), csvBtn = $("csvBtn"), resetBtn = $("resetBtn");

  var FIELDS = [
    { key: "name", label: "اسم الطالب", hints: ["اسم", "الطالب", "التلميذ", "name"] },
    { key: "gender", label: "النوع (ولد / بنت)", hints: ["نوع", "جنس", "gender", "sex"] },
    { key: "seat", label: "رقم الجلوس (اختياري)", hints: ["جلوس", "رقم", "seat", "code"] },
    { key: "t1", label: "درجة الترم الأول", hints: ["اول", "أول", "الاول", "term1", "فصل دراسي اول"] },
    { key: "t2", label: "درجة الترم الثاني", hints: ["ثاني", "الثاني", "term2", "فصل دراسي ثاني"] },
    { key: "total", label: "المجموع (اختياري)", hints: ["مجموع", "نهائي", "total"] }
  ];

  function setStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = "tool-status" + (kind ? " " + kind : "");
  }

  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/\s+/g, " ").trim().toLowerCase();
  }

  function guessIndex(headers, hints) {
    for (var h = 0; h < hints.length; h++) {
      for (var i = 0; i < headers.length; i++) {
        var n = norm(headers[i]);
        if (n && n.indexOf(norm(hints[h])) > -1) return i;
      }
    }
    return -1;
  }

  function readSheet(wb, idx) {
    var ws = wb.Sheets[wb.SheetNames[idx]];
    var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: "" });
    // find header row: the row in first 12 with most non-empty cells
    var best = 0, bestCount = -1;
    for (var i = 0; i < Math.min(aoa.length, 12); i++) {
      var c = aoa[i].filter(function (x) { return String(x).trim() !== ""; }).length;
      if (c > bestCount) { bestCount = c; best = i; }
    }
    var headers = aoa[best].map(function (x, i) { return String(x).trim() || ("عمود " + (i + 1)); });
    var rows = aoa.slice(best + 1).filter(function (r) {
      return r.some(function (x) { return String(x).trim() !== ""; });
    });
    state.headers = headers;
    state.rows = rows;
    renderMapping();
  }

  function renderMapping() {
    mapGrid.innerHTML = "";
    FIELDS.forEach(function (f) {
      var lab = document.createElement("label");
      var span = document.createElement("span");
      span.textContent = f.label;
      var sel = document.createElement("select");
      sel.dataset.key = f.key;
      var opt0 = document.createElement("option");
      opt0.value = "-1"; opt0.textContent = "— بدون —";
      sel.appendChild(opt0);
      state.headers.forEach(function (h, i) {
        var o = document.createElement("option");
        o.value = String(i); o.textContent = h;
        sel.appendChild(o);
      });
      var g = guessIndex(state.headers, f.hints);
      sel.value = String(g);
      lab.appendChild(span); lab.appendChild(sel);
      mapGrid.appendChild(lab);
    });
    mapBox.hidden = false;
  }

  function num(v) {
    if (v === "" || v == null) return null;
    var n = Number(String(v).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[^\d.\-]/g, ""));
    return isFinite(n) ? n : null;
  }

  function build() {
    var map = {};
    Array.prototype.forEach.call(mapGrid.querySelectorAll("select"), function (s) {
      map[s.dataset.key] = parseInt(s.value, 10);
    });
    if (map.name < 0) { setStatus("لازم تحدد عمود اسم الطالب.", "err"); return; }

    var boys = [], girls = [], unknown = [];
    state.rows.forEach(function (r) {
      var name = String(r[map.name] || "").trim();
      if (!name) return;
      var g = map.gender >= 0 ? norm(r[map.gender]) : "";
      var rec = {
        name: name,
        seat: map.seat >= 0 ? String(r[map.seat] || "").trim() : "",
        t1: map.t1 >= 0 ? num(r[map.t1]) : null,
        t2: map.t2 >= 0 ? num(r[map.t2]) : null,
        total: map.total >= 0 ? num(r[map.total]) : null
      };
      if (rec.total == null && (rec.t1 != null || rec.t2 != null)) {
        rec.total = (rec.t1 || 0) + (rec.t2 || 0);
      }
      if (/^ب|بنت|انث|أنث|female|f$/.test(g) || g.indexOf("بنت") > -1 || g.indexOf("اناث") > -1) girls.push(rec);
      else if (/^و|ولد|ذكر|male/.test(g) || g.indexOf("ولد") > -1 || g.indexOf("ذكور") > -1) boys.push(rec);
      else unknown.push(rec);
    });

    var coll = new Intl.Collator("ar");
    var byName = function (a, b) { return coll.compare(a.name, b.name); };
    boys.sort(byName); girls.sort(byName); unknown.sort(byName);
    state.data = { boys: boys, girls: girls, unknown: unknown };
    renderSheet();
    setStatus("تم تجهيز الكشف: " + ar(boys.length + girls.length + unknown.length) + " طالبًا (أولاد " + ar(boys.length) + " — بنات " + ar(girls.length) + (unknown.length ? " — غير محدد " + ar(unknown.length) : "") + ").", "ok");
    printBox.hidden = false;
    sheetOut.hidden = false;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }

  function ar(v) {
    return String(v == null ? "" : v).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }

  function cell(v) { return v == null || v === "" ? "—" : esc(v); }

  function rowsHtml(list, title, startIndex) {
    if (!list.length) return "";
    var out = ['<tr class="grp"><td colspan="5">' + esc(title) + " (" + ar(list.length) + ")</td></tr>"];
    list.forEach(function (r, i) {
      out.push("<tr><td>" + ar(startIndex + i + 1) + "</td><td class=\"name\">" + esc(r.name) + "</td><td>" +
        cell(r.t1) + "</td><td>" + cell(r.t2) + "</td><td>" + cell(r.total) + "</td></tr>");
    });
    return out.join("");
  }

  function renderSheet() {
    var cls = $("className").value.trim();
    var subj = $("subject").value.trim();
    var year = $("year").value.trim();
    var d = state.data;
    var total = d.boys.length + d.girls.length + d.unknown.length;
    var html = [];
    html.push('<div class="sheet">');
    html.push('<div class="sheet-head">');
    html.push('<p class="sh-school">مدرسة أبو سلطان النموذجية المشتركة</p>');
    html.push('<p class="sh-sub">إدارة فايد التعليمية — محافظة الإسماعيلية</p>');
    html.push('<div class="sh-meta">');
    if (cls) html.push("<span>الفصل: " + esc(cls) + "</span>");
    if (subj) html.push("<span>المادة: " + esc(subj) + "</span>");
    if (year) html.push("<span>العام الدراسي: " + esc(ar(year)) + "</span>");
    html.push("<span>عدد الطلاب: " + ar(total) + "</span>");
    html.push("</div></div>");
    html.push("<table><thead><tr><th>م</th><th>اسم الطالب</th><th>الترم الأول</th><th>الترم الثاني</th><th>المجموع</th></tr></thead><tbody>");
    html.push(rowsHtml(d.boys, "الطلاب", 0));
    html.push(rowsHtml(d.girls, "الطالبات", d.boys.length));
    html.push(rowsHtml(d.unknown, "بدون تحديد النوع", d.boys.length + d.girls.length));
    html.push("</tbody></table>");
    html.push('<div class="sheet-foot"><span>عدد الطلاب: ' + ar(total) + "</span><span>توقيع المعلم: ....................</span><span>توقيع المدير: ....................</span></div>");
    html.push("</div>");
    sheetOut.innerHTML = html.join("");
  }

  function handleFile(file) {
    setStatus("جاري قراءة الملف…");
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var data = new Uint8Array(e.target.result);
        var wb = XLSX.read(data, { type: "array" });
        state.wb = wb;
        state.sheetNames = wb.SheetNames.slice();
        if (wb.SheetNames.length > 1) {
          sheetSelect.innerHTML = "";
          wb.SheetNames.forEach(function (n, i) {
            var o = document.createElement("option");
            o.value = String(i); o.textContent = n;
            sheetSelect.appendChild(o);
          });
          sheetBox.hidden = false;
        } else {
          sheetBox.hidden = true;
        }
        state.sheetIndex = 0;
        readSheet(wb, 0);
        setStatus("تم قراءة الملف: " + file.name + " — راجع الأعمدة ثم اضغط «أنشئ الكشف».", "ok");
        printBox.hidden = true;
        sheetOut.hidden = true;
      } catch (err) {
        setStatus("تعذّر قراءة الملف. تأكد أنه Excel أو CSV سليم. (" + err.message + ")", "err");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  fileInput.addEventListener("change", function () {
    if (fileInput.files && fileInput.files[0]) handleFile(fileInput.files[0]);
  });
  sheetSelect.addEventListener("change", function () {
    state.sheetIndex = parseInt(sheetSelect.value, 10) || 0;
    readSheet(state.wb, state.sheetIndex);
    printBox.hidden = true; sheetOut.hidden = true;
  });
  buildBtn.addEventListener("click", build);
  printBtn.addEventListener("click", function () { window.print(); });
  resetBtn.addEventListener("click", function () {
    fileInput.value = ""; state.data = null;
    mapBox.hidden = true; sheetBox.hidden = true; printBox.hidden = true; sheetOut.hidden = true;
    setStatus("لم يتم اختيار ملف بعد.");
  });
  csvBtn.addEventListener("click", function () {
    var d = state.data; if (!d) return;
    var lines = [["م", "اسم الطالب", "الترم الأول", "الترم الثاني", "المجموع", "النوع"]];
    var i = 1;
    [["الطلاب", d.boys, "ولد"], ["الطالبات", d.girls, "بنت"], ["بدون تحديد", d.unknown, ""]].forEach(function (grp) {
      grp[1].forEach(function (r) {
        lines.push([i++, r.name, r.t1 == null ? "" : r.t1, r.t2 == null ? "" : r.t2, r.total == null ? "" : r.total, grp[2]]);
      });
    });
    var csv = "\uFEFF" + lines.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "كشف-الدرجات.csv";
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
