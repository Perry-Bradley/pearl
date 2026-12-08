import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(ROOT_DIR, "data", "pearl_reserves.db")
CATALOG_JSON = os.path.join(ROOT_DIR, "pearl_catalog", "all_pearls_catalog.json")

DEFAULT_SETTINGS = {
    "site_name": "Pearl Reserves",
    "domain": "https://pearlreserves.com",
    "business_address": "[CONFIRM CLIENT ADDRESS: Street, City, State/Country, Postal Code]",
    "business_phone": "[CONFIRM CLIENT PHONE]",
    "business_email": "concierge@pearlreserves.com",
    "business_hours": "[CONFIRM BUSINESS HOURS, e.g. Mon-Fri 09:00-18:00 UTC]",
    "same_as_json": json.dumps([]),
    "ga4_id": "",
    "gsc_verification": "",
    "bing_verification": "",
    "indexnow_key": secrets.token_hex(16),
    "prices_confirmed": "0",
    "cookie_secret": secrets.token_hex(32),
    # Default initial admin password: "PearlAdminChangeMe2026!" (documented in HANDOVER.md)
    "admin_password_hash": "",
}


def hash_password(password: str, salt: str = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        alg, salt, hexdigest = stored_hash.split("$", 2)
        if alg != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), hexdigest)
    except Exception:
        return False


def get_conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def slugify(text: str, max_len: int = 64) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return s[:max_len].strip("-") or "pearl-item"


def compute_product_hash(p: dict) -> str:
    payload = json.dumps({
        "title": p.get("title"),
        "description": p.get("description"),
        "price_usd": p.get("price_usd"),
        "original_price_usd": p.get("original_price_usd"),
        "in_stock": p.get("in_stock"),
        "pearl_size": p.get("pearl_size"),
        "pearl_color": p.get("pearl_color"),
        "pearl_shape": p.get("pearl_shape"),
        "pearl_quality": p.get("pearl_quality"),
        "metal_type": p.get("metal_type"),
    }, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]


def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript("""
        CREATE TABLE IF NOT EXISTS products (
            product_id TEXT PRIMARY KEY,
            sku TEXT,
            url_slug TEXT UNIQUE NOT NULL,
            pearl_category TEXT NOT NULL,
            jewelry_category TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            price_usd REAL NOT NULL,
            max_price_usd REAL,
            original_price_usd REAL,
            currency TEXT DEFAULT 'USD',
            in_stock INTEGER DEFAULT 1,
            pearl_type_raw TEXT,
            pearl_size TEXT,
            pearl_color TEXT,
            pearl_shape TEXT,
            pearl_quality TEXT,
            pearl_luster TEXT,
            metal_type TEXT,
            origin TEXT,
            length TEXT,
            dimensions TEXT,
            tags_json TEXT,
            variants_json TEXT,
            local_images_json TEXT,
            content_hash TEXT,
            updated_at TEXT
        );

        CREATE TABLE IF NOT EXISTS site_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS connections (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            gsc_property TEXT DEFAULT '',
            ga4_property_id TEXT DEFAULT '',
            service_account_json TEXT DEFAULT '',
            updated_at TEXT
        );

        CREATE TABLE IF NOT EXISTS login_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ip TEXT NOT NULL,
            attempted_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT NOT NULL,
            details TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS page_hashes (
            url_path TEXT PRIMARY KEY,
            content_hash TEXT NOT NULL,
            lastmod TEXT NOT NULL
        );
    """)

    # Seed settings if absent
    defaults = dict(DEFAULT_SETTINGS)
    env_pw = os.environ.get("PEARL_ADMIN_PASSWORD", "PearlAdmin2026!")
    defaults["admin_password_hash"] = hash_password(env_pw)
    for k, v in defaults.items():
        cur.execute("INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)", (k, v))

    cur.execute("INSERT OR IGNORE INTO connections (id, updated_at) VALUES (1, ?)", (datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),))

    # Seed products if empty
    count = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if count == 0 and os.path.isfile(CATALOG_JSON):
        with open(CATALOG_JSON, encoding="utf-8") as f:
            items = json.load(f)
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        used_slugs = set()
        for it in items:
            pid = str(it["product_id"])
            base_slug = slugify(it["title"], 58)
            url_slug = f"{base_slug}-{pid}"
            if url_slug in used_slugs:
                url_slug = f"{base_slug}-{pid}-{len(used_slugs)}"
            used_slugs.add(url_slug)
            chash = compute_product_hash(it)
            cur.execute("""
                INSERT INTO products (
                    product_id, sku, url_slug, pearl_category, jewelry_category,
                    title, description, price_usd, max_price_usd, original_price_usd,
                    currency, in_stock, pearl_type_raw, pearl_size, pearl_color,
                    pearl_shape, pearl_quality, pearl_luster, metal_type, origin,
                    length, dimensions, tags_json, variants_json, local_images_json,
                    content_hash, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                pid,
                it.get("sku") or "",
                url_slug,
                it["pearl_category"],
                it["jewelry_category"],
                it["title"],
                it.get("description") or "",
                float(it["price_usd"]),
                float(it.get("max_price_usd") or it["price_usd"]),
                float(it["original_price_usd"]) if it.get("original_price_usd") is not None else None,
                it.get("currency") or "USD",
                1 if it.get("in_stock", True) else 0,
                it.get("pearl_type_raw") or "",
                it.get("pearl_size") or "",
                it.get("pearl_color") or "",
                it.get("pearl_shape") or "",
                it.get("pearl_quality") or "",
                it.get("pearl_luster") or "",
                it.get("metal_type") or "",
                it.get("origin") or "",
                it.get("length") or "",
                it.get("dimensions") or "",
                json.dumps(it.get("tags") or [], ensure_ascii=False),
                json.dumps(it.get("variants") or [], ensure_ascii=False),
                json.dumps(it.get("local_images") or [], ensure_ascii=False),
                chash,
                now_iso,
            ))
    conn.commit()
    conn.close()


def get_settings(conn=None) -> dict:
    own = conn is None
    if own:
        conn = get_conn()
    rows = conn.execute("SELECT key, value FROM site_settings").fetchall()
    if own:
        conn.close()
    return {r["key"]: r["value"] for r in rows}


def get_all_products(conn=None) -> list:
    own = conn is None
    if own:
        conn = get_conn()
    rows = conn.execute("SELECT * FROM products ORDER BY pearl_category, jewelry_category, title").fetchall()
    if own:
        conn.close()
    out = []
    for r in rows:
        d = dict(r)
        d["tags"] = json.loads(d.pop("tags_json") or "[]")
        d["variants"] = json.loads(d.pop("variants_json") or "[]")
        d["local_images"] = json.loads(d.pop("local_images_json") or "[]")
        d["in_stock"] = bool(d["in_stock"])
        out.append(d)
    return out


if __name__ == "__main__":
    init_db()
    prods = get_all_products()
    settings = get_settings()
    print(f"DB initialized: {len(prods)} products, domain={settings['domain']}, indexnow={settings['indexnow_key'][:8]}...")
