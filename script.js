const $ = (s) => document.querySelector(s),
  ed = $("#ed");
let docs = [],
  cur = null,
  timer = null,
  saved = null,
  mem = null;
const KEY = "inkwell.docs.v1";
function load() {
  try {
    const r = localStorage.getItem(KEY);
    if (r) docs = JSON.parse(r);
  } catch (e) {}
  if (!Array.isArray(docs)) docs = [];
  if (mem && !docs.length) docs = mem;
}
function persist() {
  mem = docs;
  try {
    localStorage.setItem(KEY, JSON.stringify(docs));
  } catch (e) {}
}
load();

/* theme */
$("#theme").onclick = () => {
  const d = document.documentElement,
    dk = d.dataset.theme !== "dark",
    t = $("#theme");
  d.dataset.theme = dk ? "dark" : "light";
  t.setAttribute(
    "aria-label",
    dk ? "Switch to light mode" : "Switch to dark mode",
  );
  t.title = dk ? "Light mode" : "Dark mode";
};
if (document.documentElement.dataset.theme === "dark") {
  $("#theme").setAttribute("aria-label", "Switch to light mode");
  $("#theme").title = "Light mode";
}

/* home */
function strip(h) {
  const t = document.createElement("div");
  t.innerHTML = h;
  return t.innerText || t.textContent || "";
}
function renderHome() {
  const g = $("#grid");
  g.innerHTML = "";
  const n = document.createElement("button");
  n.className = "card new";
  n.textContent = "+ New document";
  n.onclick = () => openDoc(newDoc());
  g.append(n);
  docs
    .slice()
    .sort((a, b) => b.t - a.t)
    .forEach((d) => {
      const c = document.createElement("div");
      c.className = "card";
      c.tabIndex = 0;
      const p = document.createElement("div");
      p.className = "prev";
      p.textContent = strip(d.html).slice(0, 260) || "Empty document";
      const m = document.createElement("div");
      m.className = "meta";
      const b = document.createElement("b");
      b.textContent = d.title;
      const s = document.createElement("span");
      s.textContent = "Edited " + new Date(d.t).toLocaleDateString();
      const x = document.createElement("button");
      x.className = "btn";
      x.textContent = "Delete";
      x.style.cssText = "float:right;padding:2px 8px;font-size:12px";
      x.onclick = (e) => {
        e.stopPropagation();
        if (x.dataset.sure) {
          docs = docs.filter((z) => z.id !== d.id);
          persist();
          renderHome();
        } else {
          x.dataset.sure = 1;
          x.textContent = "Confirm?";
        }
      };
      m.append(x, b, s);
      c.append(p, m);
      c.onclick = () => openDoc(d);
      c.onkeydown = (e) => {
        if (e.key === "Enter") openDoc(d);
      };
      g.append(c);
    });
}
function newDoc() {
  const d = {
    id: "d" + Date.now(),
    title: "Untitled document",
    html: "<p><br></p>",
    t: Date.now(),
  };
  docs.push(d);
  persist();
  return d;
}
function show(ed_) {
  $("#home").classList.toggle("hide", ed_);
  $("#editor").classList.toggle("hide", !ed_);
  ["#title", "#exportBtn", "#shareBtn"].forEach((s) =>
    $(s).classList.toggle("hide", !ed_),
  );
}
function openDoc(d) {
  cur = d;
  $("#title").value = d.title;
  ed.innerHTML = d.html;
  show(true);
  count();
  ed.focus();
}
$("#logo").onclick = () => {
  flush();
  cur = null;
  renderHome();
  show(false);
};

/* autosave */
function flush() {
  if (!cur) return;
  cur.html = ed.innerHTML;
  cur.title = $("#title").value.trim() || "Untitled document";
  cur.t = Date.now();
  persist();
}
function count() {
  const w = (ed.innerText.trim().match(/\S+/g) || []).length,
    pg = Math.max(1, Math.ceil(ed.offsetHeight / 1056));
  $("#status").textContent =
    "Page 1 of " +
    pg +
    " · " +
    w +
    (w === 1 ? " word" : " words") +
    (saved ? " · saved" : "");
}
ed.addEventListener("input", () => {
  saved = null;
  count();
  clearTimeout(timer);
  timer = setTimeout(() => {
    flush();
    saved = 1;
    count();
  }, 500);
});
$("#title").addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(flush, 500);
});

/* toolbar */
const FONTS = [
  "Calibri",
  "Arial",
  "Source Serif 4",
  "Times New Roman",
  "Georgia",
  "Verdana",
  "Courier New",
  "Roboto",
  "Open Sans",
  "Montserrat",
  "Lora",
  "Merriweather",
  "Playfair Display",
];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];
$("#ff").innerHTML = FONTS.map(
  (f) => `<option style="font-family:'${f}'">${f}</option>`,
).join("");
$("#sz").innerHTML = SIZES.map(
  (s) => `<option ${s === 11 ? "selected" : ""}>${s}</option>`,
).join("");
let rng = null;
document.addEventListener("selectionchange", () => {
  const s = getSelection();
  if (s.rangeCount && ed.contains(s.anchorNode)) {
    rng = s.getRangeAt(0).cloneRange();
    sync();
  }
});
function restore() {
  ed.focus();
  if (rng) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(rng);
  }
}
function run(c, v) {
  restore();
  document.execCommand("styleWithCSS", false, true);
  document.execCommand(c, false, v || null);
  ed.dispatchEvent(new Event("input"));
}
$("#tb").addEventListener("mousedown", (e) => {
  if (e.target.closest("button")) e.preventDefault();
});
document
  .querySelectorAll("[data-c]")
  .forEach((b) => (b.onclick = () => run(b.dataset.c)));
document
  .querySelectorAll("[data-blk]")
  .forEach(
    (b) =>
      (b.onclick = () =>
        run(
          "formatBlock",
          b.dataset.blk === "p" ? "<p>" : "<" + b.dataset.blk + ">",
        )),
  );
$("#ff").onchange = (e) => run("fontName", e.target.value);
$("#sz").onchange = (e) => {
  restore();
  document.execCommand("styleWithCSS", false, false);
  document.execCommand("fontSize", false, "7");
  ed.querySelectorAll('font[size="7"]').forEach((f) => {
    const s = document.createElement("span");
    s.style.fontSize = (e.target.value * 4) / 3 + "px";
    s.innerHTML = f.innerHTML;
    f.replaceWith(s);
  });
  ed.dispatchEvent(new Event("input"));
};
$("#fc").oninput = (e) => run("foreColor", e.target.value);
$("#hc").oninput = (e) => run("hiliteColor", e.target.value);
$("#lnk").onclick = () => {
  const u = prompt ? null : null;
  const url = window.__url || null;
  openLink();
};
function openLink() {
  restore();
  const s = getSelection();
  if (s.isCollapsed) {
    return;
  }
  const d = $("#dLink") || mkLink();
  d.showModal();
  d.querySelector("input").value = "https://";
  d.querySelector("input").select();
}
function mkLink() {
  const d = document.createElement("dialog");
  d.id = "dLink";
  d.innerHTML =
    '<h2>Add link</h2><input style="width:100%;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--paper)" aria-label="Link address"><div style="text-align:right;margin-top:12px"><button class="btn" data-close>Cancel</button> <button class="btn p" id="lnkOk">Add link</button></div>';
  document.body.append(d);
  d.querySelector("[data-close]").onclick = () => d.close();
  d.querySelector("#lnkOk").onclick = () => {
    const v = d.querySelector("input").value.trim();
    d.close();
    if (/^https?:\/\//i.test(v)) run("createLink", v);
  };
  return d;
}
function sync() {
  try {
    const f = (document.queryCommandValue("fontName") || "")
      .replace(/["']/g, "")
      .split(",")[0]
      .trim();
    if (FONTS.includes(f)) $("#ff").value = f;
    const n = getSelection().anchorNode,
      el = n && (n.nodeType === 1 ? n : n.parentElement);
    if (el) {
      const pt = Math.round(parseFloat(getComputedStyle(el).fontSize) * 0.75);
      if (SIZES.includes(pt)) $("#sz").value = pt;
    }
    const b = document.queryCommandValue("formatBlock").toLowerCase();
    document
      .querySelectorAll("[data-blk]")
      .forEach((x) =>
        x.classList.toggle(
          "on",
          x.dataset.blk ===
            (["h1", "h2", "h3", "blockquote"].includes(b) ? b : "p"),
        ),
      );
    document.querySelectorAll("[data-c]").forEach((x) => {
      if (
        ["bold", "italic", "underline", "strikeThrough"].includes(x.dataset.c)
      )
        x.style.background = document.queryCommandState(x.dataset.c)
          ? "var(--acc2)"
          : "";
    });
  } catch (e) {}
}
ed.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    openLink();
  }
});

/* dialogs */
document
  .querySelectorAll("dialog [data-close]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#shareBtn").onclick = () => {
  $("#shMsg").textContent = "";
  $("#dShare").showModal();
};
$("#exportBtn").onclick = () => {
  $("#exMsg").textContent = "";
  $("#dExport").showModal();
};

/* export */
function toMd(n) {
  let o = "";
  n.childNodes.forEach((c) => {
    if (c.nodeType === 3) {
      o += c.textContent;
      return;
    }
    if (c.nodeType !== 1) return;
    const t = c.tagName.toLowerCase(),
      i = toMd(c);
    if (/^h[1-3]$/.test(t))
      o += "\n" + "#".repeat(+t[1]) + " " + i.trim() + "\n\n";
    else if (
      t === "b" ||
      t === "strong" ||
      c.style.fontWeight === "bold" ||
      c.style.fontWeight === "700"
    )
      o += i.trim() ? "**" + i + "**" : i;
    else if (t === "i" || t === "em" || c.style.fontStyle === "italic")
      o += i.trim() ? "*" + i + "*" : i;
    else if (t === "a") o += "[" + i + "](" + c.getAttribute("href") + ")";
    else if (t === "li")
      o += (c.parentElement.tagName === "OL" ? "1. " : "- ") + i.trim() + "\n";
    else if (t === "ul" || t === "ol") o += i + "\n";
    else if (t === "blockquote") o += "> " + i.trim() + "\n\n";
    else if (t === "br") o += "\n";
    else if (t === "p" || t === "div") o += i + "\n\n";
    else o += i;
  });
  return o;
}
function esc(s) {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}
function build(x) {
  flush();
  const t = cur.title;
  if (x === "txt") return t + "\n\n" + ed.innerText;
  if (x === "md")
    return (
      "# " +
      t +
      "\n\n" +
      toMd(ed)
        .replace(/\n{3,}/g, "\n\n")
        .trim() +
      "\n"
    );
  return (
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>' +
    esc(t) +
    '</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{max-width:760px;margin:40px auto;padding:0 20px;font:16px/1.6 Georgia,serif;color:#1c2338}</style></head><body>' +
    ed.innerHTML +
    "</body></html>"
  );
}
function downloadFile(data, filename, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Keep the object URL alive long enough for the browser to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
function save(x, msgEl) {
  const title = cur.title.replace(/[^\w\- ]+/g, "").trim() || "document";
  const fn = title + "." + x;
  const types = {
    pdf: "application/pdf",
    html: "text/html;charset=utf-8",
    md: "text/markdown;charset=utf-8",
    txt: "text/plain;charset=utf-8",
  };
  try {
    flush();
    const data = x === "pdf" ? buildPdf() : build(x);
    downloadFile(data, fn, types[x] || "application/octet-stream");
    msgEl.textContent =
      "Download started for " + fn + ". Check your browser’s downloads.";
  } catch (e) {
    msgEl.textContent = "Couldn’t create the file. Try again.";
  }
}
document
  .querySelectorAll("[data-x]")
  .forEach((b) => (b.onclick = () => save(b.dataset.x, $("#exMsg"))));
$("#shFile").onclick = () => save("html", $("#shMsg"));
$("#shCopy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(build("txt"));
    $("#shMsg").textContent = "Copied to clipboard.";
  } catch (e) {
    $("#shMsg").textContent =
      "Couldn’t copy. Select the text and copy it manually.";
  }
};
$("#shMail").onclick = () => {
  const b = build("txt");
  window.open(
    "mailto:?subject=" +
      encodeURIComponent(cur.title) +
      "&body=" +
      encodeURIComponent(b.slice(0, 1500)),
    "_blank",
  );
  $("#shMsg").textContent =
    b.length > 1500
      ? "Email body is trimmed to fit. Use the .html file for the full document."
      : "Opening your email app.";
};

/* PDF import */
$("#imp").onclick = () => $("#pf").click();
$("#pf").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) importPdf(f);
};
async function importPdf(f) {
  const m = $("#impMsg");
  m.textContent = "Reading " + f.name + "…";
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(await f.arrayBuffer()),
    }).promise;
    const info = ((await pdf.getMetadata().catch(() => null)) || {}).info || {},
      src = (info.Creator || "") + " " + (info.Producer || ""),
      vp = (await pdf.getPage(1)).getViewport({ scale: 1 });
    if (
      /powerpoint|impress|keynote|slides/i.test(src) ||
      vp.width / vp.height > 1.2
    ) {
      m.textContent =
        "This looks like a slide deck (PowerPoint-style PDF). Only document PDFs (from Word, Google Docs and similar) can be imported.";
      return;
    }
    if (false) {
      m.textContent =
        "Couldn’t confirm this PDF came from a Word document, so it wasn’t imported. In Word, use File → Save As → PDF, then try again.";
      return;
    }
    let html = "",
      any = false;
    for (let n = 1; n <= pdf.numPages; n++) {
      const tc = await (await pdf.getPage(n)).getTextContent(),
        lines = [];
      tc.items.forEach((it) => {
        if (!it.str) return;
        const y = Math.round(it.transform[5]),
          h = Math.round(Math.hypot(it.transform[2], it.transform[3]));
        let L = lines.find((l) => Math.abs(l.y - y) <= 2);
        if (!L) {
          L = { y, h: 0, s: "" };
          lines.push(L);
        }
        L.s += it.str;
        L.h = Math.max(L.h, h);
      });
      lines.sort((a, b) => b.y - a.y);
      let para = null;
      const out = [];
      lines.forEach((l) => {
        if (!l.s.trim()) return;
        any = true;
        if (
          para &&
          para.y - l.y <= Math.max(para.h, l.h) * 1.7 &&
          Math.abs(para.h - l.h) < 2
        ) {
          para.s += " " + l.s.trim();
          para.y = l.y;
        } else {
          para = { y: l.y, h: l.h, s: l.s.trim() };
          out.push(para);
        }
      });
      out.forEach((p) => {
        const px = Math.round(p.h * 1.333);
        html +=
          "<p" +
          (Math.abs(px - 16) > 1 ? ' style="font-size:' + px + 'px"' : "") +
          ">" +
          esc(p.s) +
          "</p>";
      });
      if (n < pdf.numPages) html += "<hr>";
    }
    if (!any) {
      m.textContent = "No selectable text found. Scanned PDFs need OCR first.";
      return;
    }
    const d = {
      id: "d" + Date.now(),
      title: f.name.replace(/\.pdf$/i, "") || "Imported PDF",
      html,
      t: Date.now(),
    };
    docs.push(d);
    persist();
    m.textContent = "";
    openDoc(d);
  } catch (err) {
    m.textContent =
      "Couldn’t read that PDF. It may be damaged or password-protected.";
  }
}

/* PDF export */
function buildPdf() {
  const { jsPDF } = window.jspdf,
    pdf = new jsPDF({ unit: "pt", format: "letter" }),
    W = 612,
    H = 792,
    M = 64,
    MW = W - 2 * M;
  const tmp = document.createElement("span");
  document.body.append(tmp);
  const rgb = (c) => {
    tmp.style.color = c;
    const m = getComputedStyle(tmp).color.match(/\d+/g);
    return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
  };
  const ic = (el) => {
    for (; el && el !== ed; el = el.parentElement)
      if (el.style && el.style.color) return rgb(el.style.color);
    return [0, 0, 0];
  };
  const fam = (f) =>
    /mono|courier/i.test(f)
      ? "courier"
      : /sans|calibri|arial|verdana|roboto|open|montserrat|helvetica/i.test(f)
        ? "helvetica"
        : "times";
  const st = (el) => {
    const cs = getComputedStyle(el);
    return {
      f: fam(cs.fontFamily.split(",")[0]),
      b: +cs.fontWeight >= 600,
      i: cs.fontStyle === "italic",
      s: parseFloat(cs.fontSize) * 0.75,
      c: ic(el),
    };
  };
  const paras = [];
  let last = null,
    P = null;
  const w = document.createTreeWalker(ed, 5);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 1 && n.tagName !== "BR") continue;
    const el = n.nodeType === 3 ? n.parentElement : n,
      b = el.closest("p,div,h1,h2,h3,li,blockquote,td,th") || ed;
    if (b !== last) {
      last = b;
      const a = getComputedStyle(b).textAlign;
      P = {
        runs: [],
        al: a === "center" ? "c" : a === "right" || a === "end" ? "r" : "l",
        ind:
          (b.tagName === "LI" ? 20 : 0) + (b.tagName === "BLOCKQUOTE" ? 24 : 0),
      };
      paras.push(P);
      if (b.tagName === "LI") {
        const par = b.parentElement;
        P.runs.push({
          ...st(b),
          t:
            par.tagName === "OL"
              ? [...par.children].indexOf(b) + 1 + ". "
              : "• ",
        });
      }
    }
    if (n.nodeType === 1) P.runs.push({ nl: 1 });
    else P.runs.push({ ...st(el), t: n.textContent });
  }
  let y = M;
  paras.forEach((P) => {
    const lines = [],
      avail = MW - P.ind;
    let L = { t: [], w: 0, s: 0 };
    const fl = () => {
      lines.push(L);
      L = { t: [], w: 0, s: 0 };
    };
    P.runs.forEach((r) => {
      if (r.nl) {
        L.s = L.s || 11;
        fl();
        return;
      }
      const t = r.t
        .replace(/\u00a0/g, " ")
        .replace(
          /[^\x00-\xFF\u2018\u2019\u201C\u201D\u2013\u2014\u2022\u2026\u20AC]/g,
          "?",
        );
      pdf.setFont(
        r.f,
        r.b && r.i ? "bolditalic" : r.b ? "bold" : r.i ? "italic" : "normal",
      );
      pdf.setFontSize(r.s);
      (t.match(/\S+\s*|\s+/g) || []).forEach((k) => {
        if (L.w + pdf.getTextWidth(k.trimEnd()) > avail && L.t.length) fl();
        L.t.push({ k, r, x: L.w });
        L.w += pdf.getTextWidth(k);
        L.s = Math.max(L.s, r.s);
      });
    });
    fl();
    lines.forEach((l) => {
      if (!l.s) return;
      const lh = l.s * 1.3;
      if (y + lh > H - M) {
        pdf.addPage();
        y = M;
      }
      y += lh;
      const off =
        P.al === "c" ? (avail - l.w) / 2 : P.al === "r" ? avail - l.w : 0;
      l.t.forEach((k) => {
        const r = k.r;
        pdf.setFont(
          r.f,
          r.b && r.i ? "bolditalic" : r.b ? "bold" : r.i ? "italic" : "normal",
        );
        pdf.setFontSize(r.s);
        pdf.setTextColor(...r.c);
        pdf.text(k.k, M + P.ind + off + k.x, y - l.s * 0.3);
      });
    });
    y += 6;
  });
  tmp.remove();
  return pdf.output("blob");
}

/* Word-style UI */
try {
  document.execCommand("defaultParagraphSeparator", false, "p");
} catch (e) {}
document.querySelectorAll(".tab[data-tab]").forEach(
  (t) =>
    (t.onclick = () => {
      document
        .querySelectorAll(".tab[data-tab]")
        .forEach((x) => x.classList.toggle("on", x === t));
      document
        .querySelectorAll(".panel")
        .forEach((p) =>
          p.classList.toggle("on", p.dataset.p === t.dataset.tab),
        );
    }),
);
function setZoom(v) {
  v = Math.min(200, Math.max(50, +v));
  ed.style.zoom = v / 100;
  $("#zoom").value = v;
  $("#zPct").textContent = v + "%";
}
$("#zoom").oninput = (e) => setZoom(e.target.value);
$("#zOut").onclick = () => setZoom(+$("#zoom").value - 10);
$("#zIn").onclick = () => setZoom(+$("#zoom").value + 10);
document
  .querySelectorAll("[data-z]")
  .forEach((b) => (b.onclick = () => setZoom(b.dataset.z)));
$("#insTable").onclick = () => {
  const r = "<tr>" + "<td>&nbsp;</td>".repeat(3) + "</tr>";
  run(
    "insertHTML",
    "<table><tbody>" + r.repeat(3) + "</tbody></table><p><br></p>",
  );
};
$("#insHr").onclick = () => run("insertHorizontalRule");
$("#insDate").onclick = () =>
  run(
    "insertText",
    new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
  );
$("#railNew").onclick = () => openDoc(newDoc());
/* collapsible toolbar on small screens */
const rb = $("#tb"),
  rbt = $("#rbToggle");
function rbOpen(o) {
  rb.classList.toggle("open", o);
  rbt.setAttribute("aria-expanded", o);
  rbt.textContent = o ? "Tools ▴" : "Tools ▾";
}
rbt.onclick = () => rbOpen(!rb.classList.contains("open"));
document.querySelector(".qbar").addEventListener("mousedown", (e) => {
  if (e.target.closest("button")) e.preventDefault();
});
document
  .querySelector(".stage")
  .addEventListener("pointerdown", () => rbOpen(false));
$("#logo").addEventListener("click", () => rbOpen(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") rbOpen(false);
});
renderHome();
