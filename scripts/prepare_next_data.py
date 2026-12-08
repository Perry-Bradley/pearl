import hashlib
import json
import os
import re
import secrets
import shutil
import sys
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT_DIR)

from content.categories_meta import JEWELRY_CATEGORIES, PEARL_CATEGORIES
from content.guides_data import ALL_GUIDES
from data.db import get_all_products, get_conn, get_settings, init_db
from scripts.seo_helpers import get_image_size, make_unique_product_seo

STORE_DIR = os.path.join(ROOT_DIR, "data", "store")
CATALOG_MEDIA_ROOT = os.path.join(ROOT_DIR, "pearl_catalog")
PUBLIC_MEDIA_ROOT = os.path.join(ROOT_DIR, "public", "media")


def main():
    init_db()
    conn = get_conn()
    products = get_all_products(conn)
    settings = get_settings(conn)
    c_row = conn.execute("SELECT gsc_property, ga4_property_id, service_account_json FROM connections WHERE id=1").fetchone()
    conn.close()

    os.makedirs(STORE_DIR, exist_ok=True)
    os.makedirs(PUBLIC_MEDIA_ROOT, exist_ok=True)

    used_titles = set()
    used_descs = set()
    og_cover_src = None
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    out_products = []
    for p in products:
        web_imgs = []
        for rel_path in p.get("local_images") or []:
            src_abs = os.path.join(CATALOG_MEDIA_ROOT, rel_path)
            if not os.path.isfile(src_abs):
                continue
            fname = os.path.basename(rel_path)
            rel_dest = os.path.join(p["pearl_category"], p["jewelry_category"], p["url_slug"], fname)
            dest_abs = os.path.join(PUBLIC_MEDIA_ROOT, rel_dest)
            os.makedirs(os.path.dirname(dest_abs), exist_ok=True)
            if not os.path.exists(dest_abs):
                try:
                    os.link(src_abs, dest_abs)
                except OSError:
                    shutil.copy2(src_abs, dest_abs)
            w, h = get_image_size(src_abs)
            web_imgs.append({"src": "/media/" + rel_dest.replace(os.sep, "/"), "w": w, "h": h})
            if og_cover_src is None and p["pearl_category"] == "akoya_pearls":
                og_cover_src = src_abs

        seo_title, seo_desc = make_unique_product_seo(p, used_titles, used_descs)
        out_products.append({
            "product_id": p["product_id"],
            "sku": p.get("sku") or "",
            "url_slug": p["url_slug"],
            "pearl_category": p["pearl_category"],
            "jewelry_category": p["jewelry_category"],
            "title": p["title"],
            "seo_title": seo_title,
            "seo_description": seo_desc,
            "description": p.get("description") or "",
            "price_usd": float(p["price_usd"]),
            "max_price_usd": float(p.get("max_price_usd") or p["price_usd"]),
            "original_price_usd": float(p["original_price_usd"]) if p.get("original_price_usd") else None,
            "currency": "USD",
            "in_stock": bool(p["in_stock"]),
            "pearl_type_raw": p.get("pearl_type_raw") or "",
            "pearl_size": p.get("pearl_size") or "",
            "pearl_color": p.get("pearl_color") or "",
            "pearl_shape": p.get("pearl_shape") or "",
            "pearl_quality": p.get("pearl_quality") or "",
            "pearl_luster": p.get("pearl_luster") or "",
            "metal_type": p.get("metal_type") or "",
            "origin": p.get("origin") or "",
            "length": p.get("length") or "",
            "dimensions": p.get("dimensions") or "",
            "tags": p.get("tags") or [],
            "variants": p.get("variants") or [],
            "images": web_imgs,
            "updated_at": p.get("updated_at") or now_iso,
        })

    if og_cover_src:
        shutil.copy2(og_cover_src, os.path.join(ROOT_DIR, "public", "og-cover.jpg"))

    with open(os.path.join(STORE_DIR, "products.json"), "w", encoding="utf-8") as f:
        json.dump(out_products, f, indent=2, ensure_ascii=False)

    settings_out = {
        "site_name": settings.get("site_name", "Pearl Reserves"),
        "domain": settings.get("domain", "https://pearlreserves.com"),
        "business_address": settings.get("business_address", "[CONFIRM CLIENT ADDRESS]"),
        "business_phone": settings.get("business_phone", "[CONFIRM CLIENT PHONE]"),
        "business_email": settings.get("business_email", "concierge@pearlreserves.com"),
        "business_hours": settings.get("business_hours", "[CONFIRM BUSINESS HOURS]"),
        "same_as": json.loads(settings.get("same_as_json") or "[]"),
        "ga4_id": settings.get("ga4_id", ""),
        "gsc_verification": settings.get("gsc_verification", ""),
        "bing_verification": settings.get("bing_verification", ""),
        "indexnow_key": settings.get("indexnow_key") or secrets.token_hex(16),
        "prices_confirmed": settings.get("prices_confirmed") == "1",
        "cookie_secret": settings.get("cookie_secret") or secrets.token_hex(32),
        "admin_password_hash": settings.get("admin_password_hash"),
    }
    with open(os.path.join(STORE_DIR, "settings.json"), "w", encoding="utf-8") as f:
        json.dump(settings_out, f, indent=2, ensure_ascii=False)

    conn_out = {
        "gsc_property": c_row["gsc_property"] if c_row else "",
        "ga4_property_id": c_row["ga4_property_id"] if c_row else "",
        "service_account_json": c_row["service_account_json"] if c_row else "",
        "updated_at": now_iso,
    }
    with open(os.path.join(STORE_DIR, "connections.json"), "w", encoding="utf-8") as f:
        json.dump(conn_out, f, indent=2, ensure_ascii=False)

    with open(os.path.join(STORE_DIR, "categories.json"), "w", encoding="utf-8") as f:
        json.dump({"pearl_categories": PEARL_CATEGORIES, "jewelry_categories": JEWELRY_CATEGORIES}, f, indent=2, ensure_ascii=False)

    with open(os.path.join(STORE_DIR, "guides.json"), "w", encoding="utf-8") as f:
        json.dump(ALL_GUIDES, f, indent=2, ensure_ascii=False)

    # IndexNow key file in public/
    in_key = settings_out["indexnow_key"]
    with open(os.path.join(ROOT_DIR, "public", f"{in_key}.txt"), "w", encoding="utf-8") as f:
        f.write(in_key)

    print(f"Prepared Next.js data store: {len(out_products)} products, {len(ALL_GUIDES)} guides, media in public/media/")


if __name__ == "__main__":
    main()
