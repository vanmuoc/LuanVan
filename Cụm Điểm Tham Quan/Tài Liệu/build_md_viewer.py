import json
import os
from pathlib import Path
from datetime import datetime

ROOT = Path(__file__).resolve().parent
DOCS_DIR = ROOT / "docs"
OUTPUT = ROOT / "XemTaiLieu.html"

def collect_docs():
    items = []
    # 1. AGENTS.md first
    agents = ROOT / "AGENTS.md"
    if agents.exists():
        items.append({
            "id": "AGENTS",
            "title": "AGENTS.md",
            "subtitle": "Quy ước tổng quan dự án",
            "group": "Chính",
            "path": str(agents),
            "content": agents.read_text(encoding="utf-8"),
        })
    # 2. All docs/*.md sorted
    if DOCS_DIR.exists():
        for p in sorted(DOCS_DIR.glob("*.md")):
            text = p.read_text(encoding="utf-8")
            first_h = ""
            for line in text.splitlines():
                if line.startswith("# "):
                    first_h = line[2:].strip()
                    break
            items.append({
                "id": p.stem,
                "title": first_h or p.name,
                "subtitle": p.name,
                "group": "Tài liệu nghiệp vụ (docs/)",
                "path": str(p),
                "content": text,
            })
    # 2b. All docs/playbooks/*.md sorted
    playbooks_dir = DOCS_DIR / "playbooks"
    if playbooks_dir.exists():
        for p in sorted(playbooks_dir.glob("*.md")):
            text = p.read_text(encoding="utf-8")
            first_h = ""
            for line in text.splitlines():
                if line.startswith("# "):
                    first_h = line[2:].strip()
                    break
            items.append({
                "id": f"playbook_{p.stem}",
                "title": first_h or p.name,
                "subtitle": f"playbooks/{p.name}",
                "group": "Playbook Thi công Đa Model (playbooks/)",
                "path": str(p),
                "content": text,
            })
    # 3. Report in parent folder if present
    report = ROOT.parent / "BaoCao_ChinhSua_CDM.md"
    if report.exists():
        items.append({
            "id": "BaoCao_ChinhSua_CDM",
            "title": "Báo cáo chỉnh sửa CDM",
            "subtitle": report.name,
            "group": "Tham khảo khác",
            "path": str(report),
            "content": report.read_text(encoding="utf-8"),
        })
    return items

HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="vi" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Trình đọc tài liệu dự án (Markdown Viewer)</title>
<style>
  :root {
    --bg: #f6f8fa;
    --surface: #ffffff;
    --sidebar-bg: #f0f3f6;
    --border: #d8dee4;
    --text: #1f2328;
    --muted: #59636e;
    --accent: #0969da;
    --accent-soft: #ddf4ff;
    --code-bg: #eff2f5;
    --pre-bg: #161b22;
    --pre-text: #e6edf3;
    --row-alt: #f8fafc;
    --quote-bg: #f0f6fc;
    --todo-bg: #fff8c5;
    --todo-text: #7d4e00;
    --todo-border: #d4a72c;
    --ok-bg: #dafbe1;
    --ok-text: #116329;
  }
  [data-theme="dark"] {
    --bg: #0d1117;
    --surface: #161b22;
    --sidebar-bg: #0f141b;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #8b949e;
    --accent: #58a6ff;
    --accent-soft: #1f3350;
    --code-bg: #262c36;
    --pre-bg: #0b0f14;
    --pre-text: #e6edf3;
    --row-alt: #1b222c;
    --quote-bg: #152232;
    --todo-bg: #3b2e08;
    --todo-text: #f2cc60;
    --todo-border: #9e6a03;
    --ok-bg: #122d1a;
    --ok-text: #56d364;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); }
  .app { display: grid; grid-template-columns: 300px 1fr; height: 100vh; }
  .sidebar {
    background: var(--sidebar-bg); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .brand { padding: 16px 16px 12px; border-bottom: 1px solid var(--border); }
  .brand h1 { font-size: 16px; margin: 0 0 4px; color: var(--text); }
  .brand p { font-size: 12px; margin: 0; color: var(--muted); }
  .tools { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; border-bottom: 1px solid var(--border); }
  .search-input {
    width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px;
    background: var(--surface); color: var(--text); font-size: 13px; outline: none;
  }
  .search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .btn-row { display: flex; gap: 6px; }
  .btn {
    flex: 1; padding: 6px 8px; border: 1px solid var(--border); border-radius: 7px;
    background: var(--surface); color: var(--text); font-size: 12px; cursor: pointer; font-weight: 500;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); }
  .nav { flex: 1; overflow-y: auto; padding: 8px 10px 16px; }
  .nav-group { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 700; margin: 12px 6px 6px; }
  .nav-item {
    display: block; width: 100%; text-align: left; border: 1px solid transparent;
    background: transparent; color: var(--text); padding: 8px 10px; border-radius: 8px;
    cursor: pointer; margin-bottom: 3px;
  }
  .nav-item:hover { background: var(--surface); border-color: var(--border); }
  .nav-item.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .nav-title { font-size: 13px; font-weight: 600; display: block; line-height: 1.3; }
  .nav-sub { font-size: 11px; color: var(--muted); display: block; margin-top: 2px; }
  .main { display: flex; flex-direction: column; overflow: hidden; }
  .topbar {
    height: 52px; padding: 0 24px; border-bottom: 1px solid var(--border); background: var(--surface);
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-shrink: 0;
  }
  .topbar-title { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .topbar-meta { font-size: 12px; color: var(--muted); }
  .scroll { flex: 1; overflow-y: auto; padding: 28px 36px 60px; }
  .doc {
    max-width: 1080px; margin: 0 auto; background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 32px 40px; line-height: 1.65; font-size: 15px;
  }
  .doc h1 { font-size: 26px; margin: 0 0 16px; padding-bottom: 10px; border-bottom: 2px solid var(--border); }
  .doc h2 { font-size: 20px; margin: 28px 0 12px; padding-bottom: 6px; border-bottom: 1px solid var(--border); color: var(--accent); }
  .doc h3 { font-size: 16px; margin: 20px 0 8px; }
  .doc p { margin: 10px 0; }
  .doc ul, .doc ol { margin: 8px 0 12px; padding-left: 24px; }
  .doc li { margin: 4px 0; }
  .doc blockquote {
    margin: 14px 0; padding: 10px 16px; border-left: 4px solid var(--accent);
    background: var(--quote-bg); border-radius: 0 8px 8px 0; color: var(--text);
  }
  .doc code {
    font-family: "Cascadia Code", "Consolas", monospace; font-size: 0.88em;
    background: var(--code-bg); padding: 2px 6px; border-radius: 5px;
  }
  .pre-wrap { position: relative; margin: 14px 0; }
  .doc pre {
    background: var(--pre-bg); color: var(--pre-text); padding: 16px 18px; border-radius: 10px;
    overflow-x: auto; font-size: 13px; line-height: 1.5; margin: 0;
  }
  .doc pre code { background: transparent; padding: 0; color: inherit; font-size: inherit; }
  .copy-btn {
    position: absolute; top: 8px; right: 8px; font-size: 11px; padding: 4px 8px;
    border-radius: 6px; border: 1px solid #444c56; background: #2d333b; color: #e6edf3; cursor: pointer;
  }
  .copy-btn:hover { background: #444c56; }
  .table-wrap { overflow-x: auto; margin: 14px 0; border: 1px solid var(--border); border-radius: 9px; }
  .doc table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  .doc th, .doc td { padding: 9px 12px; border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); text-align: left; vertical-align: top; }
  .doc th:last-child, .doc td:last-child { border-right: none; }
  .doc tr:last-child td { border-bottom: none; }
  .doc thead th { background: var(--sidebar-bg); font-weight: 700; position: sticky; top: 0; }
  .doc tbody tr:nth-child(even) td { background: var(--row-alt); }
  .badge-todo {
    display: inline-block; background: var(--todo-bg); color: var(--todo-text);
    border: 1px solid var(--todo-border); padding: 1px 6px; border-radius: 5px; font-size: 12px; font-weight: 600;
  }
  .badge-crud {
    display: inline-block; background: var(--ok-bg); color: var(--ok-text);
    padding: 1px 6px; border-radius: 5px; font-size: 12px; font-weight: 600;
  }
  .drop-overlay {
    display: none; position: fixed; inset: 0; background: rgba(9,105,218,.18);
    border: 4px dashed var(--accent); z-index: 999; align-items: center; justify-content: center;
    font-size: 22px; font-weight: 700; color: var(--accent); backdrop-filter: blur(2px);
  }
  .drop-overlay.show { display: flex; }
  .search-hit { background: #fff0a6; color: #1f2328; padding: 0 2px; border-radius: 3px; }
  @media print {
    .sidebar, .topbar { display: none !important; }
    .app { display: block; height: auto; }
    .scroll { overflow: visible; padding: 0; }
    .doc { border: none; max-width: none; padding: 0; }
  }
  @media (max-width: 860px) {
    .app { grid-template-columns: 1fr; }
    .sidebar { height: 220px; border-right: none; border-bottom: 1px solid var(--border); }
    .scroll { padding: 14px; }
    .doc { padding: 18px; }
  }
</style>
</head>
<body>
<div class="drop-overlay" id="dropOverlay">Thả file .md vào đây để đọc ngay</div>
<div class="app">
  <aside class="sidebar">
    <div class="brand">
      <h1>📚 Tài liệu Luận Văn</h1>
      <p>Cập nhật: __UPDATED_AT__</p>
    </div>
    <div class="tools">
      <input type="text" class="search-input" id="searchInput" placeholder="🔎 Tìm nhanh bảng, cột, TODO...">
      <div class="btn-row">
        <button class="btn" id="openBtn" title="Mở file .md bất kỳ trên máy">📂 Mở .md</button>
        <button class="btn" id="themeBtn">🌙 Giao diện</button>
        <button class="btn" onclick="window.print()">🖨️ In</button>
      </div>
      <input type="file" id="fileInput" accept=".md,.markdown,.txt" multiple hidden>
    </div>
    <nav class="nav" id="nav"></nav>
  </aside>
  <main class="main">
    <header class="topbar">
      <div class="title-block">
        <div class="topbar-title" id="topbarTitle">—</div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="topbar-meta" id="topbarMeta">Bản chỉ đọc (cổng 5500 / file tĩnh)</span>
        <a href="http://127.0.0.1:8765" style="text-decoration:none;padding:6px 12px;border-radius:7px;background:var(--accent);color:#fff;font-size:12px;font-weight:600">✏️ Mở bản Sửa & Lưu (cổng 8765)</a>
      </div>
    </header>
    <div class="scroll">
      <article class="doc" id="doc"></article>
    </div>
  </main>
</div>

<script>
const DOCS = __DOCS_JSON__;

function escHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderInline(text) {
  // Protect inline code spans so * / _ / links inside `...` are never parsed as Markdown
  const codeSlots = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => {
    const safe = escHtml(c);
    const html = c.includes("TODO") ? `<span class="badge-todo">${safe}</span>` : `<code>${safe}</code>`;
    const idx = codeSlots.push(html) - 1;
    return `\x00CODE${idx}\x00`;
  });
  let out = escHtml(s);
  // Links
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, `<a href="$2" target="_blank" style="color:var(--accent)">$1</a>`);
  // Bold + italic
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  // Highlight standalone CRUD badge inside table cells
  out = out.replace(/(?<![A-Za-z0-9_])CRUD(?![A-Za-z0-9_])/g, `<span class="badge-crud">CRUD</span>`);
  out = out.replace(/\[TODO([^\]]*)\]/g, `<span class="badge-todo">[TODO$1]</span>`);
  out = out.replace(/\x00CODE(\d+)\x00/g, (_, i) => codeSlots[Number(i)]);
  return out;
}

function parseTableRow(line) {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|")) t = t.slice(0, -1);
  return t.split("|").map(c => c.trim());
}

function isSepRow(line) {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let html = "";
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      let code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++;
      const escaped = escHtml(code.join("\n"));
      html += `<div class="pre-wrap"><button class="copy-btn" onclick="copyCode(this)">Copy</button><pre><code class="lang-${lang}">${escaped}</code></pre></div>`;
      continue;
    }

    // Blank
    if (!line.trim()) { i++; continue; }

    // Heading
    const hm = line.match(/^(#{1,4})\s+(.*)$/);
    if (hm) {
      const lvl = hm[1].length;
      html += `<h${lvl}>${renderInline(hm[2].trim())}</h${lvl}>`;
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      html += `<hr style="border:none;border-top:1px solid var(--border);margin:20px 0">`;
      i++;
      continue;
    }

    // Table
    if (line.includes("|") && i + 1 < lines.length && isSepRow(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      let rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      html += `<div class="table-wrap"><table><thead><tr>`;
      headers.forEach(h => html += `<th>${renderInline(h)}</th>`);
      html += `</tr></thead><tbody>`;
      rows.forEach(r => {
        html += `<tr>`;
        headers.forEach((_, ci) => html += `<td>${renderInline(r[ci] ?? "")}</td>`);
        html += `</tr>`;
      });
      html += `</tbody></table></div>`;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      let bq = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        bq.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      html += `<blockquote>${renderInline(bq.join(" "))}</blockquote>`;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      let items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const indent = lines[i].match(/^\s*/)[0].length;
        const txt = lines[i].replace(/^\s*[-*]\s+/, "");
        items.push(`<li style="margin-left:${indent > 0 ? 18 : 0}px">${renderInline(txt)}</li>`);
        i++;
      }
      html += `<ul>${items.join("")}</ul>`;
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      let items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i++;
      }
      html += `<ol>${items.join("")}</ol>`;
      continue;
    }

    // Paragraph
    let para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isSepRow(lines[i + 1]))
    ) {
      para.push(lines[i].trim());
      i++;
    }
    html += `<p>${renderInline(para.join(" "))}</p>`;
  }
  return html;
}

window.copyCode = function(btn) {
  const txt = btn.nextElementSibling.innerText;
  navigator.clipboard.writeText(txt).then(() => {
    btn.textContent = "Đã copy ✓";
    setTimeout(() => btn.textContent = "Copy", 1200);
  });
};

let currentId = DOCS[0]?.id;
const navEl = document.getElementById("nav");
const docEl = document.getElementById("doc");
const titleEl = document.getElementById("topbarTitle");
const metaEl = document.getElementById("topbarMeta");
const searchEl = document.getElementById("searchInput");

function renderNav(filter = "") {
  const q = filter.trim().toLowerCase();
  const groups = {};
  DOCS.forEach(d => {
    if (q && !(d.title.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q) || d.content.toLowerCase().includes(q))) return;
    (groups[d.group] = groups[d.group] || []).push(d);
  });
  let html = "";
  Object.keys(groups).forEach(g => {
    html += `<div class="nav-group">${escHtml(g)}</div>`;
    groups[g].forEach(d => {
      const cls = d.id === currentId ? "nav-item active" : "nav-item";
      html += `<button class="${cls}" onclick="selectDoc('${d.id}')">
        <span class="nav-title">${escHtml(d.title)}</span>
        <span class="nav-sub">${escHtml(d.subtitle)}</span>
      </button>`;
    });
  });
  navEl.innerHTML = html || `<p style="padding:12px;font-size:13px;color:var(--muted)">Không tìm thấy tài liệu phù hợp.</p>`;
}

window.selectDoc = function(id) {
  const d = DOCS.find(x => x.id === id);
  if (!d) return;
  currentId = id;
  titleEl.textContent = d.title;
  metaEl.textContent = d.subtitle;
  docEl.innerHTML = renderMarkdown(d.content);
  renderNav(searchEl.value);
  document.querySelector(".scroll").scrollTop = 0;
};

// Search
searchEl.addEventListener("input", () => renderNav(searchEl.value));

// Theme
const savedTheme = localStorage.getItem("md_viewer_theme") || "light";
document.documentElement.setAttribute("data-theme", savedTheme);
document.getElementById("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("md_viewer_theme", next);
});

// Open external .md files
const fileInput = document.getElementById("fileInput");
document.getElementById("openBtn").addEventListener("click", () => fileInput.click());
function loadFiles(files) {
  [...files].forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      const id = "ext_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const txt = String(reader.result || "");
      const firstH = (txt.match(/^#\s+(.+)$/m) || [])[1] || file.name;
      DOCS.unshift({ id, title: firstH.trim(), subtitle: file.name, group: "Mở từ máy", path: file.name, content: txt });
      selectDoc(id);
    };
    reader.readAsText(file, "utf-8");
  });
}
fileInput.addEventListener("change", e => { if (e.target.files.length) loadFiles(e.target.files); });

// Drag & Drop
const overlay = document.getElementById("dropOverlay");
window.addEventListener("dragover", e => { e.preventDefault(); overlay.classList.add("show"); });
window.addEventListener("dragleave", e => { if (e.relatedTarget === null) overlay.classList.remove("show"); });
window.addEventListener("drop", e => {
  e.preventDefault();
  overlay.classList.remove("show");
  if (e.dataTransfer.files.length) loadFiles(e.dataTransfer.files);
});

// Initial render
if (DOCS.length) selectDoc(DOCS.find(d => d.id === "01_actors_permissions")?.id || DOCS[0].id);
</script>
</body>
</html>
"""

def main():
    docs = collect_docs()
    now = datetime.now().strftime("%d/%m/%Y %H:%M")
    html = (
        HTML_TEMPLATE
        .replace("__UPDATED_AT__", now)
        .replace("__DOCS_JSON__", json.dumps(docs, ensure_ascii=False))
    )
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"Built {OUTPUT} with {len(docs)} documents ({len(html):,} chars).")

if __name__ == "__main__":
    main()
