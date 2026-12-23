#!/usr/bin/env python3
"""Trình đọc & sửa file Markdown trực tiếp trên trình duyệt (chỉ thư viện chuẩn Python)."""
import json
import mimetypes
import os
import re
import socket
import threading
import webbrowser
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DOCS_DIR = ROOT / "docs"
HOST = "127.0.0.1"
DEFAULT_PORT = 8765

# Only allow reading/writing .md files inside ROOT (and optionally parent BaoCao_ChinhSua_CDM.md)
PARENT_REPORT = (ROOT.parent / "BaoCao_ChinhSua_CDM.md").resolve()


def list_md_files():
    items = []
    agents = (ROOT / "AGENTS.md").resolve()
    if agents.exists() and agents.is_file():
        items.append(_make_item(agents, "AGENTS.md", "Chính", "AGENTS.md"))

    if DOCS_DIR.exists():
        for p in sorted(DOCS_DIR.glob("*.md")):
            rp = p.resolve()
            if rp.is_file():
                rel = rp.relative_to(ROOT).as_posix()
                items.append(_make_item(rp, rel, "Tài liệu nghiệp vụ (docs/)", p.name))

    # Any other .md directly in ROOT
    for p in sorted(ROOT.glob("*.md")):
        rp = p.resolve()
        if rp.name.lower() == "agents.md":
            continue
        if rp.is_file():
            items.append(_make_item(rp, rp.name, "Thư mục Tài Liệu", rp.name))

    if PARENT_REPORT.exists() and PARENT_REPORT.is_file():
        items.append(_make_item(PARENT_REPORT, "../BaoCao_ChinhSua_CDM.md", "Tham khảo khác", PARENT_REPORT.name))

    return items


def _make_item(full_path: Path, rel_id: str, group: str, subtitle: str):
    text = full_path.read_text(encoding="utf-8")
    title = subtitle
    for line in text.splitlines():
        if line.startswith("# "):
            title = line[2:].strip()
            break
    stat = full_path.stat()
    return {
        "id": rel_id,
        "title": title,
        "subtitle": subtitle,
        "group": group,
        "path": str(full_path),
        "mtime": datetime.fromtimestamp(stat.st_mtime).strftime("%d/%m/%Y %H:%M:%S"),
        "size": stat.st_size,
    }


def resolve_allowed_md(rel_id: str) -> Path:
    if not rel_id or "\x00" in rel_id:
        raise ValueError("Đường dẫn không hợp lệ.")
    if rel_id == "../BaoCao_ChinhSua_CDM.md":
        target = PARENT_REPORT
    else:
        target = (ROOT / rel_id).resolve()
        try:
            target.relative_to(ROOT.resolve())
        except ValueError:
            raise ValueError("Không được phép truy cập ngoài thư mục Tài Liệu.")
    if target.suffix.lower() != ".md":
        raise ValueError("Chỉ hỗ trợ file .md.")
    return target


def read_md_file(rel_id: str):
    p = resolve_allowed_md(rel_id)
    if not p.exists():
        raise FileNotFoundError(f"Không tìm thấy file: {rel_id}")
    content = p.read_text(encoding="utf-8")
    stat = p.stat()
    title = p.name
    for line in content.splitlines():
        if line.startswith("# "):
            title = line[2:].strip()
            break
    return {
        "id": rel_id,
        "title": title,
        "subtitle": p.name,
        "path": str(p),
        "content": content,
        "mtime": datetime.fromtimestamp(stat.st_mtime).strftime("%d/%m/%Y %H:%M:%S"),
    }


def save_md_file(rel_id: str, content: str):
    p = resolve_allowed_md(rel_id)
    p.parent.mkdir(parents=True, exist_ok=True)
    # Normalize line endings to \n for clean markdown
    normalized = content.replace("\r\n", "\n")
    p.write_text(normalized, encoding="utf-8")
    stat = p.stat()
    title = p.name
    for line in normalized.splitlines():
        if line.startswith("# "):
            title = line[2:].strip()
            break
    return {
        "ok": True,
        "id": rel_id,
        "title": title,
        "mtime": datetime.fromtimestamp(stat.st_mtime).strftime("%d/%m/%Y %H:%M:%S"),
        "size": stat.st_size,
    }


def create_md_file(filename: str, content: str = ""):
    name = filename.strip()
    if not name:
        raise ValueError("Tên file không được để trống.")
    if not name.lower().endswith(".md"):
        name += ".md"
    # Disallow path separators inside filename
    if not re.match(r"^[A-Za-z0-9_\-\.\u00C0-\u1EF9 ]+\.md$", name):
        raise ValueError("Tên file chứa ký tự không hợp lệ.")
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    target = (DOCS_DIR / name).resolve()
    try:
        target.relative_to(DOCS_DIR.resolve())
    except ValueError:
        raise ValueError("Tên file không hợp lệ.")
    if target.exists():
        raise ValueError(f"File '{name}' đã tồn tại trong docs/.")
    initial = content if content else f"# {target.stem}\n\nNhập nội dung tại đây...\n"
    target.write_text(initial, encoding="utf-8")
    rel_id = target.relative_to(ROOT).as_posix()
    return read_md_file(rel_id)


APP_HTML = r"""<!DOCTYPE html>
<html lang="vi" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Trình đọc & sửa Markdown — Tài liệu Luận Văn</title>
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
    --danger: #cf222e;
    --editor-bg: #fcfcfd;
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
    --danger: #f85149;
    --editor-bg: #0d1117;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); }
  .app { display: grid; grid-template-columns: 280px 1fr; height: 100vh; }

  /* Sidebar */
  .sidebar { background: var(--sidebar-bg); border-right: 1px solid var(--border); display: flex; flex-direction: column; overflow: hidden; }
  .brand { padding: 14px 16px 10px; border-bottom: 1px solid var(--border); }
  .brand h1 { font-size: 15px; margin: 0 0 3px; }
  .brand p { font-size: 11.5px; margin: 0; color: var(--muted); }
  .tools { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; border-bottom: 1px solid var(--border); }
  .search-input {
    width: 100%; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px;
    background: var(--surface); color: var(--text); font-size: 13px; outline: none;
  }
  .search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .btn-row { display: flex; gap: 6px; }
  .btn {
    padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px;
    background: var(--surface); color: var(--text); font-size: 12px; cursor: pointer; font-weight: 500;
    display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap;
  }
  .btn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .btn-primary:hover:not(:disabled) { opacity: 0.9; color: #fff; }
  .btn-flex { flex: 1; }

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

  /* Main */
  .main { display: flex; flex-direction: column; overflow: hidden; }
  .topbar {
    min-height: 52px; padding: 6px 16px; border-bottom: 1px solid var(--border); background: var(--surface);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; flex-shrink: 0;
  }
  .title-block { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .topbar-title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 8px; }
  .topbar-meta { font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dirty-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #d4a72c; flex-shrink: 0; }
  .mode-group { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--bg); }
  .mode-btn {
    padding: 5px 11px; border: none; background: transparent; color: var(--text);
    font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .mode-btn.active { background: var(--accent); color: #fff; }
  .actions { display: flex; align-items: center; gap: 6px; }

  /* Formatting toolbar (editor/split) */
  .fmt-bar {
    padding: 6px 16px; border-bottom: 1px solid var(--border); background: var(--sidebar-bg);
    display: flex; align-items: center; gap: 4px; flex-wrap: wrap; flex-shrink: 0;
  }
  .fmt-bar.hidden { display: none; }
  .fmt-btn {
    padding: 4px 8px; border: 1px solid var(--border); border-radius: 5px;
    background: var(--surface); color: var(--text); font-size: 12px; cursor: pointer;
  }
  .fmt-btn:hover { border-color: var(--accent); color: var(--accent); }
  .fmt-sep { width: 1px; height: 18px; background: var(--border); margin: 0 4px; }

  /* Workspace panes */
  .workspace { flex: 1; display: grid; overflow: hidden; min-height: 0; }
  .workspace.mode-preview { grid-template-columns: 1fr; }
  .workspace.mode-edit { grid-template-columns: 1fr; }
  .workspace.mode-split { grid-template-columns: 1fr 1fr; }

  .pane-editor { display: flex; flex-direction: column; overflow: hidden; border-right: 1px solid var(--border); background: var(--editor-bg); }
  .workspace.mode-preview .pane-editor { display: none; }
  .workspace.mode-edit .pane-editor { border-right: none; }
  .workspace.mode-edit .pane-preview { display: none; }

  #editor {
    flex: 1; width: 100%; border: none; outline: none; resize: none;
    padding: 20px 24px; background: var(--editor-bg); color: var(--text);
    font-family: "Cascadia Code", "Consolas", "Courier New", monospace;
    font-size: 14px; line-height: 1.6; tab-size: 2;
  }

  .pane-preview { overflow-y: auto; padding: 24px 30px 60px; background: var(--bg); }
  .doc {
    max-width: 1060px; margin: 0 auto; background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 28px 34px; line-height: 1.65; font-size: 14.5px;
  }
  .doc h1 { font-size: 24px; margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid var(--border); }
  .doc h2 { font-size: 19px; margin: 24px 0 10px; padding-bottom: 5px; border-bottom: 1px solid var(--border); color: var(--accent); }
  .doc h3 { font-size: 15.5px; margin: 18px 0 8px; }
  .doc p { margin: 9px 0; }
  .doc ul, .doc ol { margin: 8px 0 12px; padding-left: 24px; }
  .doc li { margin: 3px 0; }
  .doc blockquote { margin: 12px 0; padding: 9px 14px; border-left: 4px solid var(--accent); background: var(--quote-bg); border-radius: 0 8px 8px 0; }
  .doc code { font-family: "Cascadia Code", "Consolas", monospace; font-size: 0.88em; background: var(--code-bg); padding: 2px 5px; border-radius: 5px; }
  .pre-wrap { position: relative; margin: 12px 0; }
  .doc pre { background: var(--pre-bg); color: var(--pre-text); padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-size: 13px; line-height: 1.5; margin: 0; }
  .doc pre code { background: transparent; padding: 0; color: inherit; }
  .copy-btn { position: absolute; top: 8px; right: 8px; font-size: 11px; padding: 3px 8px; border-radius: 5px; border: 1px solid #444c56; background: #2d333b; color: #e6edf3; cursor: pointer; }
  .table-wrap { overflow-x: auto; margin: 12px 0; border: 1px solid var(--border); border-radius: 9px; }
  .doc table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .doc th, .doc td { padding: 8px 11px; border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); text-align: left; vertical-align: top; }
  .doc th:last-child, .doc td:last-child { border-right: none; }
  .doc tr:last-child td { border-bottom: none; }
  .doc thead th { background: var(--sidebar-bg); font-weight: 700; }
  .doc tbody tr:nth-child(even) td { background: var(--row-alt); }
  .badge-todo { display: inline-block; background: var(--todo-bg); color: var(--todo-text); border: 1px solid var(--todo-border); padding: 0 5px; border-radius: 4px; font-size: 11.5px; font-weight: 600; }
  .badge-crud { display: inline-block; background: var(--ok-bg); color: var(--ok-text); padding: 0 5px; border-radius: 4px; font-size: 11.5px; font-weight: 600; }

  /* Toast */
  .toast {
    position: fixed; bottom: 20px; right: 20px; padding: 10px 16px; border-radius: 9px;
    background: #1f2328; color: #fff; font-size: 13px; font-weight: 500;
    box-shadow: 0 6px 20px rgba(0,0,0,.22); opacity: 0; transform: translateY(10px);
    transition: all .2s ease; pointer-events: none; z-index: 9999;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .toast.ok { background: #1a7f37; }
  .toast.err { background: #cf222e; }

  /* Modal */
  .modal-bg { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.45); align-items: center; justify-content: center; z-index: 1000; }
  .modal-bg.show { display: flex; }
  .modal { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px 22px; width: 380px; max-width: 92vw; }
  .modal h3 { margin: 0 0 10px; font-size: 16px; }
  .modal p { margin: 0 0 12px; font-size: 13px; color: var(--muted); }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }

  @media print {
    .sidebar, .topbar, .fmt-bar, .pane-editor { display: none !important; }
    .app, .workspace { display: block; height: auto; }
    .pane-preview { overflow: visible; padding: 0; }
    .doc { border: none; max-width: none; padding: 0; }
  }
</style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div class="brand">
      <h1>📝 Đọc & Sửa Markdown</h1>
      <p>Lưu trực tiếp vào file .md trên máy</p>
    </div>
    <div class="tools">
      <input type="text" class="search-input" id="searchInput" placeholder="🔎 Lọc nhanh tài liệu...">
      <div class="btn-row">
        <button class="btn btn-flex" id="newBtn">➕ File mới</button>
        <button class="btn btn-flex" id="themeBtn">🌙 Giao diện</button>
      </div>
    </div>
    <nav class="nav" id="nav"></nav>
  </aside>

  <main class="main">
    <header class="topbar">
      <div class="title-block">
        <div class="topbar-title">
          <span class="dirty-dot" id="dirtyDot" style="display:none" title="Có thay đổi chưa lưu"></span>
          <span id="topbarTitle">Đang tải...</span>
        </div>
        <div class="topbar-meta" id="topbarMeta">—</div>
      </div>

      <div class="mode-group">
        <button class="mode-btn" data-mode="preview" onclick="setMode('preview')">👁️ Đọc</button>
        <button class="mode-btn active" data-mode="split" onclick="setMode('split')">◫ Song song</button>
        <button class="mode-btn" data-mode="edit" onclick="setMode('edit')">✏️ Sửa</button>
      </div>

      <div class="actions">
        <button class="btn" id="reloadBtn" title="Tải lại nội dung mới nhất từ ổ đĩa">🔄 Tải lại</button>
        <button class="btn btn-primary" id="saveBtn" disabled title="Lưu vào file .md (Ctrl+S)">💾 Lưu (Ctrl+S)</button>
        <button class="btn" onclick="window.print()" title="In / Xuất PDF">🖨️</button>
      </div>
    </header>

    <div class="fmt-bar" id="fmtBar">
      <button class="fmt-btn" onclick="wrapSel('**','**','chữ đậm')" title="In đậm"><b>B</b></button>
      <button class="fmt-btn" onclick="wrapSel('*','*','chữ nghiêng')" title="In nghiêng"><i>I</i></button>
      <button class="fmt-btn" onclick="wrapSel('`','`','ten_cot')" title="Code inline">&lt;/&gt;</button>
      <div class="fmt-sep"></div>
      <button class="fmt-btn" onclick="insertLine('## ')" title="Tiêu đề cấp 2">H2</button>
      <button class="fmt-btn" onclick="insertLine('### ')" title="Tiêu đề cấp 3">H3</button>
      <button class="fmt-btn" onclick="insertLine('- ')" title="Danh sách">• List</button>
      <button class="fmt-btn" onclick="insertLine('> ')" title="Ghi chú">❝ Quote</button>
      <div class="fmt-sep"></div>
      <button class="fmt-btn" onclick="insertText('| Cột 1 | Cột 2 | Cột 3 |\n|---|---|---|\n| Nội dung | Nội dung | Nội dung |\n')" title="Chèn bảng">⊞ Bảng</button>
      <button class="fmt-btn" onclick="insertText('```sql\n\n```\n')" title="Chèn khối code">⌘ Code</button>
      <button class="fmt-btn" onclick="insertText('[TODO: nội dung cần chốt]')" title="Chèn thẻ TODO">⚑ TODO</button>
    </div>

    <div class="workspace mode-split" id="workspace">
      <section class="pane-editor">
        <textarea id="editor" spellcheck="false" placeholder="Chọn một file .md ở cột bên trái để bắt đầu chỉnh sửa..."></textarea>
      </section>
      <section class="pane-preview" id="previewScroll">
        <article class="doc" id="doc"></article>
      </section>
    </div>
  </main>
</div>

<div class="modal-bg" id="newModal">
  <div class="modal">
    <h3>Tạo file Markdown mới</h3>
    <p>File sẽ được tạo trong thư mục <code>docs/</code>.</p>
    <input type="text" class="search-input" id="newFileName" placeholder="Ví dụ: 05_api_endpoints.md">
    <div class="modal-actions">
      <button class="btn" onclick="closeNewModal()">Hủy</button>
      <button class="btn btn-primary" onclick="confirmNewFile()">Tạo file</button>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
let FILES = [];
let currentDoc = null;
let savedContent = "";
let isDirty = false;
let currentMode = localStorage.getItem("md_editor_mode") || "split";

const navEl = document.getElementById("nav");
const docEl = document.getElementById("doc");
const editorEl = document.getElementById("editor");
const titleEl = document.getElementById("topbarTitle");
const metaEl = document.getElementById("topbarMeta");
const dirtyDot = document.getElementById("dirtyDot");
const saveBtn = document.getElementById("saveBtn");
const reloadBtn = document.getElementById("reloadBtn");
const searchEl = document.getElementById("searchInput");
const workspaceEl = document.getElementById("workspace");
const fmtBar = document.getElementById("fmtBar");
const toastEl = document.getElementById("toast");

let toastTimer = null;
function showToast(msg, type = "") {
  toastEl.textContent = msg;
  toastEl.className = "toast show " + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
}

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
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, `<a href="$2" target="_blank" style="color:var(--accent)">$1</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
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
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      let code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) { code.push(lines[i]); i++; }
      i++;
      html += `<div class="pre-wrap"><button class="copy-btn" onclick="copyCode(this)">Copy</button><pre><code class="lang-${lang}">${escHtml(code.join("\n"))}</code></pre></div>`;
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const hm = line.match(/^(#{1,4})\s+(.*)$/);
    if (hm) { html += `<h${hm[1].length}>${renderInline(hm[2].trim())}</h${hm[1].length}>`; i++; continue; }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { html += `<hr style="border:none;border-top:1px solid var(--border);margin:18px 0">`; i++; continue; }
    if (line.includes("|") && i + 1 < lines.length && isSepRow(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      let rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) { rows.push(parseTableRow(lines[i])); i++; }
      html += `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join("")}</tr></thead><tbody>`;
      rows.forEach(r => { html += `<tr>${headers.map((_, ci) => `<td>${renderInline(r[ci] ?? "")}</td>`).join("")}</tr>`; });
      html += `</tbody></table></div>`;
      continue;
    }
    if (line.trim().startsWith(">")) {
      let bq = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) { bq.push(lines[i].trim().replace(/^>\s?/, "")); i++; }
      html += `<blockquote>${renderInline(bq.join(" "))}</blockquote>`;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      let items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const indent = lines[i].match(/^\s*/)[0].length;
        items.push(`<li style="margin-left:${indent > 0 ? 18 : 0}px">${renderInline(lines[i].replace(/^\s*[-*]\s+/, ""))}</li>`);
        i++;
      }
      html += `<ul>${items.join("")}</ul>`;
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      let items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i++;
      }
      html += `<ol>${items.join("")}</ol>`;
      continue;
    }
    let para = [];
    while (i < lines.length && lines[i].trim() && !lines[i].trim().startsWith("#") && !lines[i].trim().startsWith("```") && !lines[i].trim().startsWith(">") && !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && isSepRow(lines[i + 1]))) {
      para.push(lines[i].trim());
      i++;
    }
    html += `<p>${renderInline(para.join(" "))}</p>`;
  }
  return html;
}

window.copyCode = function(btn) {
  navigator.clipboard.writeText(btn.nextElementSibling.innerText).then(() => {
    btn.textContent = "Đã copy ✓";
    setTimeout(() => btn.textContent = "Copy", 1200);
  });
};

function updateDirty(flag) {
  isDirty = flag;
  dirtyDot.style.display = flag ? "inline-block" : "none";
  saveBtn.disabled = !flag || !currentDoc;
}

function setMode(mode) {
  currentMode = mode;
  localStorage.setItem("md_editor_mode", mode);
  workspaceEl.className = "workspace mode-" + mode;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  fmtBar.classList.toggle("hidden", mode === "preview");
  if (mode !== "edit") docEl.innerHTML = renderMarkdown(editorEl.value);
}

// Editor helpers
function wrapSel(before, after, placeholder) {
  const s = editorEl.selectionStart, e = editorEl.selectionEnd;
  const sel = editorEl.value.slice(s, e) || placeholder;
  editorEl.setRangeText(before + sel + after, s, e, "select");
  editorEl.focus();
  onEditorInput();
}
function insertText(txt) {
  const s = editorEl.selectionStart, e = editorEl.selectionEnd;
  editorEl.setRangeText(txt, s, e, "end");
  editorEl.focus();
  onEditorInput();
}
function insertLine(prefix) {
  const s = editorEl.selectionStart;
  const lineStart = editorEl.value.lastIndexOf("\n", s - 1) + 1;
  editorEl.setRangeText(prefix, lineStart, lineStart, "end");
  editorEl.focus();
  onEditorInput();
}

let previewTimer = null;
function onEditorInput() {
  updateDirty(editorEl.value !== savedContent);
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    if (currentMode !== "edit") docEl.innerHTML = renderMarkdown(editorEl.value);
  }, 60);
}
editorEl.addEventListener("input", onEditorInput);

// Tab inserts 2 spaces
editorEl.addEventListener("keydown", e => {
  if (e.key === "Tab") {
    e.preventDefault();
    insertText("  ");
  }
});

// Ctrl+S saves directly to disk
window.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    if (currentDoc && isDirty) saveCurrentDoc();
  }
});

// Warn before closing tab with unsaved changes
window.addEventListener("beforeunload", e => {
  if (isDirty) { e.preventDefault(); e.returnValue = ""; }
});

function renderNav(filter = "") {
  const q = filter.trim().toLowerCase();
  const groups = {};
  FILES.forEach(f => {
    if (q && !(f.title.toLowerCase().includes(q) || f.subtitle.toLowerCase().includes(q))) return;
    (groups[f.group] = groups[f.group] || []).push(f);
  });
  let html = "";
  Object.keys(groups).forEach(g => {
    html += `<div class="nav-group">${escHtml(g)}</div>`;
    groups[g].forEach(f => {
      const cls = currentDoc && currentDoc.id === f.id ? "nav-item active" : "nav-item";
      html += `<button class="${cls}" onclick="openDoc(${JSON.stringify(f.id).replace(/"/g, '&quot;')})">
        <span class="nav-title">${escHtml(f.title)}</span>
        <span class="nav-sub">${escHtml(f.subtitle)}</span>
      </button>`;
    });
  });
  navEl.innerHTML = html || `<p style="padding:12px;font-size:13px;color:var(--muted)">Không tìm thấy file.</p>`;
}

async function fetchList() {
  const res = await fetch("/api/files");
  const data = await res.json();
  FILES = data.files || [];
  renderNav(searchEl.value);
}

async function openDoc(id, skipConfirm = false) {
  if (!skipConfirm && isDirty && (!currentDoc || currentDoc.id !== id)) {
    if (!confirm("Bạn có thay đổi chưa lưu. Bỏ thay đổi và chuyển sang file khác?")) return;
  }
  const res = await fetch("/api/file?id=" + encodeURIComponent(id));
  if (!res.ok) { showToast("Lỗi mở file!", "err"); return; }
  const data = await res.json();
  currentDoc = data;
  savedContent = data.content;
  editorEl.value = data.content;
  docEl.innerHTML = renderMarkdown(data.content);
  titleEl.textContent = data.title;
  metaEl.textContent = `${data.path}  •  Sửa lần cuối: ${data.mtime}`;
  updateDirty(false);
  renderNav(searchEl.value);
  document.getElementById("previewScroll").scrollTop = 0;
}

async function saveCurrentDoc() {
  if (!currentDoc) return;
  saveBtn.disabled = true;
  const content = editorEl.value;
  const res = await fetch("/api/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: currentDoc.id, content })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    saveBtn.disabled = false;
    showToast("Lỗi lưu file: " + (data.error || "Không rõ"), "err");
    return;
  }
  savedContent = content.replace(/\r\n/g, "\n");
  currentDoc.mtime = data.mtime;
  currentDoc.title = data.title;
  titleEl.textContent = data.title;
  metaEl.textContent = `${currentDoc.path}  •  Đã lưu lúc: ${data.mtime}`;
  updateDirty(false);
  await fetchList();
  showToast("Đã lưu vào " + currentDoc.subtitle + " ✓", "ok");
}

saveBtn.addEventListener("click", saveCurrentDoc);
reloadBtn.addEventListener("click", () => {
  if (!currentDoc) return;
  if (isDirty && !confirm("Tải lại sẽ ghi đè nội dung chưa lưu. Tiếp tục?")) return;
  openDoc(currentDoc.id, true);
  showToast("Đã tải lại từ ổ đĩa");
});
searchEl.addEventListener("input", () => renderNav(searchEl.value));

// Theme
const savedTheme = localStorage.getItem("md_viewer_theme") || "light";
document.documentElement.setAttribute("data-theme", savedTheme);
document.getElementById("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("md_viewer_theme", next);
});

// New file modal
const newModal = document.getElementById("newModal");
const newFileName = document.getElementById("newFileName");
document.getElementById("newBtn").addEventListener("click", () => {
  newModal.classList.add("show");
  newFileName.value = "";
  newFileName.focus();
});
function closeNewModal() { newModal.classList.remove("show"); }
async function confirmNewFile() {
  const name = newFileName.value.trim();
  if (!name) return;
  const res = await fetch("/api/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
  const data = await res.json();
  if (!res.ok) { showToast(data.error || "Không tạo được file", "err"); return; }
  closeNewModal();
  await fetchList();
  await openDoc(data.id, true);
  setMode("split");
  showToast("Đã tạo file " + data.subtitle + " ✓", "ok");
}
newFileName.addEventListener("keydown", e => { if (e.key === "Enter") confirmNewFile(); if (e.key === "Escape") closeNewModal(); });

// Init
setMode(currentMode);
fetchList().then(() => {
  if (FILES.length) {
    const first = FILES.find(f => f.subtitle === "01_actors_permissions.md") || FILES[0];
    openDoc(first.id, true);
  }
});
</script>
</body>
</html>
"""


class MdEditorHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Quiet clean logging
        print(f"[{datetime.now().strftime('%H:%M:%S')}] " + (fmt % args))

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path in ("/", "/index.html"):
            body = APP_HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if parsed.path == "/api/files":
            self._send_json(200, {"files": list_md_files()})
            return

        if parsed.path == "/api/file":
            qs = parse_qs(parsed.query)
            rel_id = (qs.get("id") or [""])[0]
            try:
                data = read_md_file(rel_id)
                self._send_json(200, data)
            except FileNotFoundError as e:
                self._send_json(404, {"error": str(e)})
            except Exception as e:
                self._send_json(400, {"error": str(e)})
            return

        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            body = self._read_json()
            if parsed.path == "/api/save":
                rel_id = body.get("id", "")
                content = body.get("content", "")
                res = save_md_file(rel_id, content)
                self._send_json(200, res)
                return

            if parsed.path == "/api/create":
                name = body.get("name", "")
                content = body.get("content", "")
                res = create_md_file(name, content)
                self._send_json(200, res)
                return

            self._send_json(404, {"error": "Not found"})
        except Exception as e:
            self._send_json(400, {"error": str(e)})


def find_free_port(start: int = DEFAULT_PORT) -> int:
    for port in range(start, start + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex((HOST, port)) != 0:
                return port
    return 0


def main():
    port = find_free_port()
    server = ThreadingHTTPServer((HOST, port), MdEditorHandler)
    actual_port = server.server_address[1]
    url = f"http://{HOST}:{actual_port}"
    print("=" * 60)
    print(f"  Trinh doc & sua Markdown dang chay tai: {url}")
    print(f"  Thu muc tai lieu: {ROOT}")
    print("  Giu cua so nay mo khi dang sua file (bam Ctrl+C de dung).")
    print("=" * 60)
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDa dung server.")
        server.server_close()


if __name__ == "__main__":
    main()
