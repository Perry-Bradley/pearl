import hashlib
import html
import json
import os
import re
import struct

SITE_CSS = """
:root {
  --bg: #faf8f5;
  --surface: #ffffff;
  --surface-alt: #f2ede4;
  --ink: #16181c;
  --ink-muted: #52565e;
  --accent: #9c7a44;
  --accent-dark: #7a5d2e;
  --border: #e4ddd0;
  --success: #1f6f4a;
  --warn-bg: #fff8e6;
  --warn-border: #e6c677;
  --max-w: 1280px;
  --serif: "Georgia", "Times New Roman", serif;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
a { color: var(--accent-dark); text-decoration: none; }
a:hover { text-decoration: underline; }
img { max-width: 100%; height: auto; display: block; }
.container { max-width: var(--max-w); margin: 0 auto; padding: 0 20px; }

/* Announcement Bar */
.top-notice {
  background: var(--ink);
  color: #f4efe6;
  font-size: 13px;
  text-align: center;
  padding: 8px 16px;
}
.top-notice strong { color: #e2c58e; }

/* Header & Mega Menu */
.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.97);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(8px);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 70px;
}
.brand-logo {
  font-family: var(--serif);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--ink);
  white-space: nowrap;
}
.brand-logo:hover { text-decoration: none; }
.brand-sub { display: block; font-family: var(--sans); font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent-dark); }

.main-nav { display: flex; align-items: center; gap: 6px; }
.nav-list { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 4px; }
.nav-item { position: relative; }
.nav-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 10px 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  border-radius: 6px;
}
.nav-trigger:hover { background: var(--surface-alt); text-decoration: none; }

/* Mega Menu Panel */
.mega-panel {
  display: none;
  position: absolute;
  left: 0;
  top: 100%;
  width: 720px;
  max-width: 92vw;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 18px 42px rgba(20, 22, 25, 0.12);
  padding: 22px 24px;
  z-index: 200;
}
.nav-item:hover .mega-panel,
.nav-item:focus-within .mega-panel { display: grid; }
.mega-cols-3 { grid-template-columns: repeat(3, 1fr); gap: 20px; }
.mega-cols-2 { grid-template-columns: repeat(2, 1fr); gap: 20px; width: 520px; }
.mega-heading {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent-dark);
  margin: 0 0 10px 0;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border);
}
.mega-links { list-style: none; margin: 0; padding: 0; }
.mega-links li { margin-bottom: 6px; }
.mega-links a { font-size: 13.5px; color: var(--ink); display: block; padding: 3px 0; }
.mega-links a:hover { color: var(--accent-dark); }

.header-actions { display: flex; align-items: center; gap: 10px; }
.search-form { display: flex; align-items: center; border: 1px solid var(--border); border-radius: 999px; background: var(--bg); padding: 4px 12px; }
.search-form input { border: none; background: transparent; outline: none; font-size: 13px; width: 150px; color: var(--ink); }
.search-form button { border: none; background: transparent; cursor: pointer; font-size: 13px; font-weight: 600; color: var(--accent-dark); }
.bag-link {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 999px;
  background: var(--ink); color: #fff; font-size: 13px; font-weight: 600;
}
.bag-link:hover { text-decoration: none; background: #2a2d33; }
.mobile-toggle { display: none; border: 1px solid var(--border); background: var(--surface); padding: 8px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; }

@media (max-width: 980px) {
  .mobile-toggle { display: inline-flex; }
  .main-nav { display: none; width: 100%; }
  .main-nav.open { display: block; position: absolute; top: 100%; left: 0; right: 0; background: var(--surface); border-bottom: 1px solid var(--border); padding: 16px 20px; }
  .nav-list { flex-direction: column; align-items: flex-start; }
  .mega-panel { position: static; box-shadow: none; border: none; padding: 8px 0 12px 14px; width: 100%; grid-template-columns: 1fr !important; }
  .nav-item .mega-panel { display: block; }
  .search-form input { width: 100px; }
}

/* Breadcrumbs */
.breadcrumbs { font-size: 13px; color: var(--ink-muted); padding: 16px 0 8px; }
.breadcrumbs a { color: var(--ink-muted); }

/* Hero */
.hero {
  background: linear-gradient(135deg, #1b1d22 0%, #2f2820 100%);
  color: #faf7f0;
  padding: 56px 0;
}
.hero-grid { display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 36px; align-items: center; }
.hero h1 { font-family: var(--serif); font-size: clamp(30px, 4vw, 46px); line-height: 1.16; margin: 0 0 16px; }
.hero p { font-size: 17px; color: #e6dfd2; margin: 0 0 24px; max-width: 620px; }
.hero-cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
.btn {
  display: inline-block; padding: 12px 22px; border-radius: 6px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid transparent;
}
.btn-primary { background: var(--accent); color: #fff; }
.btn-primary:hover { background: var(--accent-dark); text-decoration: none; }
.btn-outline { border-color: #d6c8ad; color: #faf7f0; background: transparent; }
.btn-outline:hover { background: rgba(255,255,255,0.08); text-decoration: none; }
.btn-dark { background: var(--ink); color: #fff; }
.btn-dark:hover { background: #2c3037; text-decoration: none; }
.hero-card { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); border-radius: 12px; padding: 18px; }
.hero-card img { border-radius: 8px; width: 100%; aspect-ratio: 4/3; object-fit: cover; }

@media (max-width: 820px) { .hero-grid { grid-template-columns: 1fr; } }

/* Sections & Grids */
.section { padding: 48px 0; }
.section-alt { background: var(--surface-alt); }
.section-header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
.section-header h2 { font-family: var(--serif); font-size: 28px; margin: 0; }
.grid-3 { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
.grid-4 { display: grid; grid-template-columns: repeat(auto-fill, minmax(245px, 1fr)); gap: 20px; }

/* Category & Product Cards */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(20, 22, 25, 0.08); }
.card-img-wrap { aspect-ratio: 1 / 1; background: #f9f7f3; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.card-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
.card-body { padding: 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.card-kicker { font-size: 11px; text-transform: uppercase; letter-spacing: 0.09em; color: var(--accent-dark); font-weight: 700; }
.card-title { font-size: 15px; font-weight: 600; color: var(--ink); margin: 0; line-height: 1.35; }
.card-meta { font-size: 13px; color: var(--ink-muted); }
.card-price { margin-top: auto; font-size: 16px; font-weight: 700; color: var(--ink); }
.price-old { font-size: 13px; color: var(--ink-muted); text-decoration: line-through; margin-left: 8px; font-weight: 400; }

/* Category Quick Pills (Sitelinks friendly) */
.sitelink-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 14px; }
.sitelink-box {
  background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
  padding: 16px; display: block;
}
.sitelink-box:hover { border-color: var(--accent); text-decoration: none; }
.sitelink-box strong { display: block; font-size: 15px; color: var(--ink); margin-bottom: 4px; }
.sitelink-box span { font-size: 13px; color: var(--ink-muted); }

/* Product Detail Page */
.pdp-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; padding: 20px 0 44px; }
@media (max-width: 860px) { .pdp-layout { grid-template-columns: 1fr; } }
.pdp-main-img { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; aspect-ratio: 1 / 1; }
.pdp-main-img img { width: 100%; height: 100%; object-fit: cover; }
.pdp-thumbs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 12px; }
.pdp-thumb { border: 1px solid var(--border); border-radius: 6px; overflow: hidden; cursor: pointer; background: var(--surface); padding: 0; aspect-ratio: 1/1; }
.pdp-thumb img { width: 100%; height: 100%; object-fit: cover; }
.pdp-info h1 { font-family: var(--serif); font-size: clamp(24px, 3vw, 34px); line-height: 1.22; margin: 6px 0 12px; }
.pdp-price-row { display: flex; align-items: baseline; gap: 12px; margin: 12px 0 18px; }
.pdp-price { font-size: 26px; font-weight: 700; }
.badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: var(--surface-alt); color: var(--ink); }
.badge-stock { background: #e6f4ec; color: var(--success); }
.notice-box {
  background: var(--warn-bg); border: 1px solid var(--warn-border); border-radius: 8px;
  padding: 12px 14px; font-size: 13px; margin: 14px 0;
}

/* Tables & Articles */
table { width: 100%; border-collapse: collapse; margin: 18px 0; background: var(--surface); border: 1px solid var(--border); }
th, td { padding: 10px 14px; border-bottom: 1px solid var(--border); text-align: left; font-size: 14px; vertical-align: top; }
th { background: var(--surface-alt); font-weight: 700; color: var(--ink); }

.article-layout { display: grid; grid-template-columns: 260px 1fr; gap: 36px; padding: 24px 0 56px; }
@media (max-width: 900px) { .article-layout { grid-template-columns: 1fr; } }
.toc-box { position: sticky; top: 92px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 18px; align-self: start; }
.toc-box ul { margin: 8px 0 0; padding-left: 18px; font-size: 13.5px; }
.toc-box li { margin-bottom: 6px; }
.quick-answer { background: #f5efe4; border-left: 4px solid var(--accent); padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 18px 0 26px; }
.article-body h1 { font-family: var(--serif); font-size: clamp(28px, 3.5vw, 38px); line-height: 1.2; margin: 0 0 12px; }
.article-body h2 { font-family: var(--serif); font-size: 24px; margin: 32px 0 12px; padding-top: 8px; border-top: 1px solid var(--border); }

/* Filter Bar */
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 18px 0 24px; background: var(--surface); padding: 14px 16px; border: 1px solid var(--border); border-radius: 8px; }
.filter-bar select, .filter-bar input { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13.5px; background: var(--bg); }

/* FAQ Accordion */
.faq-item { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 16px 18px; margin-bottom: 12px; }
.faq-item h3 { margin: 0 0 8px; font-size: 16px; }
.faq-item p { margin: 0; font-size: 14.5px; color: var(--ink-muted); }

/* Footer */
.site-footer { background: var(--ink); color: #d8d2c7; padding: 48px 0 28px; margin-top: 48px; }
.footer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 28px; }
.footer-grid h3 { color: #fff; font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 12px; }
.footer-grid ul { list-style: none; padding: 0; margin: 0; font-size: 13.5px; }
.footer-grid li { margin-bottom: 6px; }
.footer-grid a { color: #d8d2c7; }
.footer-bottom { border-top: 1px solid rgba(255,255,255,0.12); margin-top: 32px; padding-top: 18px; font-size: 12.5px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
"""


def get_image_size(path: str) -> tuple:
    """Read actual image width and height from JPEG, PNG, or WebP headers without external libs."""
    try:
        with open(path, "rb") as f:
            data = f.read(65536)
        if len(data) < 24:
            return (800, 800)
        # PNG
        if data[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", data[16:24])
            return (w, h)
        # WebP
        if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            chunk = data[12:16]
            if chunk == b"VP8X" and len(data) >= 30:
                w = int.from_bytes(data[24:27], "little") + 1
                h = int.from_bytes(data[27:30], "little") + 1
                return (w, h)
            if chunk == b"VP8 " and len(data) >= 30:
                w, h = struct.unpack("<HH", data[26:30])
                return (w & 0x3FFF, h & 0x3FFF)
            if chunk == b"VP8L" and len(data) >= 25:
                b0, b1, b2, b3 = data[21:25]
                w = 1 + (((b1 & 0x3F) << 8) | b0)
                h = 1 + (((b3 & 0xF) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
                return (w, h)
        # JPEG
        if data[:2] == b"\xff\xd8":
            idx = 2
            while idx < len(data) - 9:
                if data[idx] != 0xFF:
                    idx += 1
                    continue
                marker = data[idx + 1]
                if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack(">HH", data[idx + 5 : idx + 9])
                    return (w, h)
                if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                    idx += 2
                    continue
                seg_len = struct.unpack(">H", data[idx + 2 : idx + 4])[0]
                idx += 2 + seg_len
    except Exception:
        pass
    return (800, 800)


def esc(val) -> str:
    return html.escape(str(val or ""), quote=True)


def trim_len(text: str, max_len: int) -> str:
    text = re.sub(r"\s+", " ", (text or "").strip())
    while len(html.escape(text, quote=True)) > max_len and len(text) > 10:
        cut = text[: max_len - 1].rsplit(" ", 1)[0]
        if len(cut) >= len(text):
            cut = text[:-2]
        text = (cut or text[:-2]).rstrip(" ,-–—|") + "…"
        if len(html.escape(text, quote=True)) > max_len:
            text = text[:-2].rsplit(" ", 1)[0].rstrip(" ,-–—|") + "…"
    return text


def make_unique_product_seo(p: dict, used_titles: set, used_descs: set) -> tuple:
    """Create a keyword-first <=65-char unique title and <=160-char unique meta description."""
    raw_title = re.sub(r"\s+", " ", p["title"]).strip()
    specs_bits = [x for x in [p.get("pearl_size"), p.get("pearl_color"), p.get("pearl_quality"), p.get("metal_type")] if x]
    suffix = " | Pearl Reserves"

    # Candidate title within 65 chars (including HTML escaping)
    max_body = 65 - len(suffix)
    title_body = trim_len(raw_title, max_body)
    title = title_body + suffix
    if title.lower() in used_titles:
        extra = " ".join(specs_bits[:2]) or f"SKU {p.get('sku') or p['product_id']}"
        title_body = trim_len(f"{raw_title} ({extra})", max_body)
        title = title_body + suffix
    if title.lower() in used_titles:
        pid_tag = str(p["product_id"])[-6:]
        title_body = trim_len(raw_title, max_body - len(pid_tag) - 3) + f" #{pid_tag}"
        title = title_body + suffix
    used_titles.add(title.lower())

    # Unique meta description within 160 chars (including HTML escaping)
    price_str = f"${p['price_usd']:,.2f}"
    spec_line = ", ".join(specs_bits[:3])
    lead = f"{raw_title} — {price_str}."
    if spec_line:
        lead += f" Specs: {spec_line}."
    desc_clean = re.sub(r"\s+", " ", (p.get("description") or "")).strip()
    candidate = trim_len(f"{lead} {desc_clean}", 158)
    if candidate.lower() in used_descs:
        candidate = trim_len(f"{lead} Item #{p.get('sku') or p['product_id']}. {desc_clean}", 158)
    if candidate.lower() in used_descs:
        candidate = trim_len(f"{lead} ID {p['product_id']}. {desc_clean}", 158)
    used_descs.add(candidate.lower())
    return title, candidate


def json_ld_script(data_obj) -> str:
    payload = json.dumps(data_obj, ensure_ascii=False).replace("</", "<\\/")
    return f'<script type="application/ld+json">{payload}</script>'


def content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
