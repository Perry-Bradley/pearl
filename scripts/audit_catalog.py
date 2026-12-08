import json
import os
import re
from collections import Counter, defaultdict

ROOT = "/Users/pro-3ies/Desktop/pearlreserves"
CATALOG_JSON = os.path.join(ROOT, "pearl_catalog", "all_pearls_catalog.json")
AUDIT_OUT = os.path.join(ROOT, "docs", "PHASE_1_AUDIT.md")


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def main():
    with open(CATALOG_JSON, encoding="utf-8") as f:
        products = json.load(f)

    title_groups = defaultdict(list)
    desc_groups = defaultdict(list)
    sku_groups = defaultdict(list)
    slug_groups = defaultdict(list)

    thin_descriptions = []
    missing_specs = Counter()
    price_issues = []

    for p in products:
        t_norm = norm(p.get("title"))
        d_norm = norm(p.get("description"))
        title_groups[t_norm].append(p)
        if d_norm:
            desc_groups[d_norm].append(p)
        if p.get("sku"):
            sku_groups[p["sku"].strip().lower()].append(p)
        slug_groups[p.get("slug", "")].append(p)

        word_cnt = len((p.get("description") or "").split())
        if word_cnt < 30:
            thin_descriptions.append((p["product_id"], p["title"], word_cnt))

        for field in ["pearl_size", "pearl_color", "pearl_shape", "pearl_quality", "metal_type"]:
            if not p.get(field):
                missing_specs[field] += 1

        if not p.get("price_usd") or p["price_usd"] <= 0:
            price_issues.append(p["product_id"])

    dup_titles = {k: v for k, v in title_groups.items() if len(v) > 1}
    dup_descs = {k: v for k, v in desc_groups.items() if len(v) > 1}
    dup_skus = {k: v for k, v in sku_groups.items() if len(v) > 1}
    dup_slugs = {k: v for k, v in slug_groups.items() if len(v) > 1}

    # Check near-duplicate titles (ignoring size/grade suffixes or punctuation)
    stem_groups = defaultdict(list)
    for p in products:
        stem = re.sub(r"\b(\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?\s*mm|aaaa|aaa|aa|hanadama|quality)\b", "", p["title"].lower())
        stem = norm(stem)
        stem_groups[stem].append(p)
    near_dup_titles = {k: v for k, v in stem_groups.items() if len(v) > 1}

    lines = [
        "# Phase 1 — Site & Catalog SEO Audit",
        "",
        "## 1. Current State & Crawlability Findings",
        "- **No live HTML storefront existed yet:** Only raw data files (`pearl_catalog/*.json`, `*.csv`, and local image directories) were present in the repository.",
        "- **Search engine & AI crawler gaps flagged prior to build:**",
        "  - Raw JSON/CSV files are not indexable storefront HTML pages for Google Search.",
        "  - No clean permanent URLs (`/collections/...`, `/products/...`, `/guides/...`) existed.",
        "  - No `sitemap.xml`, `robots.txt`, `llms.txt`, `rss.xml`, canonical tags, Open Graph/Twitter meta tags, or JSON-LD structured data existed.",
        "  - No dedicated category landing pages, buying guides, or crawlable mega menu existed.",
        "",
        "## 2. Product Catalog Audit (`450` Curated Products)",
        f"- **Total curated products:** {len(products)}",
        f"- **Exact duplicate normalized titles:** {len(dup_titles)}",
        f"- **Near-duplicate title stems (differing mainly by mm size or grade):** {len(near_dup_titles)} groups",
        f"- **Exact duplicate descriptions:** {len(dup_descs)} groups",
        f"- **Duplicate SKUs:** {len(dup_skus)}",
        f"- **Duplicate slugs:** {len(dup_slugs)}",
        f"- **Thin descriptions (< 30 words):** {len(thin_descriptions)}",
        f"- **Invalid/missing prices:** {len(price_issues)}",
        "",
        "### Missing Optional Spec Fields (need extraction or client confirmation)",
    ]
    for field, cnt in sorted(missing_specs.items(), key=lambda x: -x[1]):
        lines.append(f"- `{field}` missing on **{cnt}/{len(products)}** products")

    if dup_titles:
        lines.append("\n### Exact Duplicate Titles")
        for k, grp in list(dup_titles.items())[:15]:
            lines.append(f"- `{k}` ({len(grp)} items): IDs {[x['product_id'] for x in grp]}")

    if near_dup_titles:
        lines.append("\n### Sample Near-Duplicate Title Groups (to differentiate by size, color, grade, SKU, or model)")
        for k, grp in list(near_dup_titles.items())[:15]:
            lines.append(f"- Stem `{k}` ({len(grp)} items): " + "; ".join(f"{x['title']} (ID {x['product_id']})" for x in grp[:4]))

    if dup_descs:
        lines.append("\n### Duplicate Description Groups (to enrich with unique specs/copy)")
        for k, grp in list(dup_descs.items())[:15]:
            lines.append(f"- {len(grp)} items share description: " + ", ".join(x["title"] for x in grp[:4]))

    if thin_descriptions:
        lines.append("\n### Sample Thin Descriptions (< 30 words)")
        for pid, title, wc in thin_descriptions[:20]:
            lines.append(f"- `{pid}` ({wc} words): {title}")

    os.makedirs(os.path.dirname(AUDIT_OUT), exist_ok=True)
    with open(AUDIT_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"Audit complete -> {AUDIT_OUT}")
    print(f"dup_titles={len(dup_titles)}, near_dup={len(near_dup_titles)}, dup_descs={len(dup_descs)}, thin_descs={len(thin_descriptions)}, dup_skus={len(dup_skus)}")


if __name__ == "__main__":
    main()
