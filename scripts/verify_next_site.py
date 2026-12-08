import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = "http://127.0.0.1:3100"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


no_redir_opener = urllib.request.build_opener(NoRedirect())


def fetch_raw(path, method="GET", body=None, headers=None, follow_redirects=False):
    url = BASE_URL + path
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        opener = urllib.request.urlopen if follow_redirects else no_redir_opener.open
        with opener(req, timeout=15) as resp:
            return resp.status, dict(resp.headers), resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", errors="replace")


def wait_for_server():
    for _ in range(40):
        try:
            st, _, _ = fetch_raw("/robots.txt")
            if st == 200:
                return True
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("Next.js server did not start in time")


def main():
    env = os.environ.copy()
    env["PATH"] = "/Users/pro-3ies/.local/bin:" + env.get("PATH", "")
    proc = subprocess.Popen(
        ["npx", "next", "start", "-p", "3100", "-H", "127.0.0.1"],
        cwd=ROOT_DIR,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        wait_for_server()
        # Clear any old login_attempts
        la = os.path.join(ROOT_DIR, "data", "store", "login_attempts.json")
        if os.path.exists(la):
            os.remove(la)

        # 1. Fetch robots.txt, llms.txt, rss.xml, sitemap.xml
        st_rob, _, rob_txt = fetch_raw("/robots.txt")
        st_llms, _, llms_txt = fetch_raw("/llms.txt")
        st_rss, _, rss_txt = fetch_raw("/rss.xml")
        st_sm, _, sm_xml = fetch_raw("/sitemap.xml")

        ET.fromstring(rss_txt)
        sm_tree = ET.fromstring(sm_xml)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "img": "http://www.google.com/schemas/sitemap-image/1.1"}
        sm_locs = [el.text.strip() for el in sm_tree.findall(".//sm:loc", ns) if el.text]
        sm_imgs = [el.text.strip() for el in sm_tree.findall(".//img:loc", ns) if el.text]

        # Crawl ALL indexable pages from sitemap.xml
        paths = [urllib.parse.urlparse(u).path or "/" for u in sm_locs]
        titles = defaultdict(list)
        descs = defaultdict(list)
        long_titles = []
        long_descs = []
        h1_issues = []
        bad_status = []
        missing_canonical = []
        missing_og = []
        invalid_jsonld = []
        fake_ratings = []
        broken_links = set()
        all_internal_links = set()

        def check_page(p):
            st, hdrs, html_doc = fetch_raw(p, follow_redirects=True)
            return p, st, html_doc

        with ThreadPoolExecutor(max_workers=12) as pool:
            futs = [pool.submit(check_page, p) for p in paths]
            for fut in as_completed(futs):
                p, st, doc = fut.result()
                if st != 200:
                    bad_status.append((p, st))
                    continue

                tm = re.search(r"<title>(.*?)</title>", doc, re.I | re.S)
                t_val = tm.group(1).strip() if tm else ""
                titles[t_val].append(p)
                if len(t_val) > 75:  # raw escaped title check
                    long_titles.append((p, len(t_val), t_val))

                dm = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', doc, re.I)
                d_val = dm.group(1).strip() if dm else ""
                descs[d_val].append(p)
                if not d_val or len(d_val) > 175:
                    long_descs.append((p, len(d_val)))

                h1s = re.findall(r"<h1[\s>]", doc, re.I)
                if len(h1s) != 1:
                    h1_issues.append((p, len(h1s)))

                if 'rel="canonical"' not in doc:
                    missing_canonical.append(p)
                if 'property="og:image"' not in doc or "https://" not in doc:
                    missing_og.append(p)

                lds = re.findall(r'<script\s+type="application/ld\+json">(.*?)</script>', doc, re.I | re.S)
                for raw_ld in lds:
                    try:
                        json.loads(raw_ld)
                        if "aggregateRating" in raw_ld or '"review"' in raw_ld:
                            fake_ratings.append(p)
                    except Exception:
                        invalid_jsonld.append(p)

                for href in re.findall(r'href="(/[^"]*)"', doc):
                    clean = href.split("#")[0].split("?")[0]
                    if clean and not clean.startswith(("/_next", "/media", "/og-cover")):
                        all_internal_links.add(clean)

        # Verify sample non-sitemap internal links resolve cleanly
        path_set = set(paths) | {"/cart/", "/checkout/", "/search/", "/rss.xml", "/llms.txt", "/sitemap.xml"}
        for lnk in all_internal_links:
            if lnk not in path_set:
                st_l, _, _ = fetch_raw(lnk, follow_redirects=True)
                if st_l != 200:
                    broken_links.add((lnk, st_l))

        # Check sample media images exist
        pub_dir = os.path.join(ROOT_DIR, "public")
        missing_media = 0
        for im in sm_imgs:
            im_path = urllib.parse.urlparse(im).path.lstrip("/")
            if not os.path.isfile(os.path.join(pub_dir, im_path)):
                missing_media += 1

        # Redirects, 404, noindex, & admin security checks
        st_pcat_redir, h_pcat_redir, _ = fetch_raw("/pearl_catalog/akoya_pearls/")
        st_qredir, h_qredir, _ = fetch_raw("/?id=10392296784004")
        st_404, _, _ = fetch_raw("/nonexistent-pearl-999/")
        st_cart, h_cart, _ = fetch_raw("/cart/")
        st_adm_anon, h_adm_anon, _ = fetch_raw("/admin/")
        st_cross, _, _ = fetch_raw(
            "/api/admin/login/", method="POST",
            body=b'{"password":"x"}',
            headers={"Content-Type": "application/json", "Origin": "https://evil.example", "Host": "127.0.0.1:3100"},
        )
        for _ in range(5):
            fetch_raw(
                "/api/admin/login/", method="POST",
                body=b'{"password":"wrong"}',
                headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3100", "Host": "127.0.0.1:3100", "X-Forwarded-For": "10.0.0.77"},
            )
        st_ratelim, _, _ = fetch_raw(
            "/api/admin/login/", method="POST",
            body=b'{"password":"wrong"}',
            headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3100", "Host": "127.0.0.1:3100", "X-Forwarded-For": "10.0.0.77"},
        )
        st_login, h_login, _ = fetch_raw(
            "/api/admin/login/", method="POST",
            body=b'{"password":"PearlAdmin2026!"}',
            headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3100", "Host": "127.0.0.1:3100", "X-Forwarded-For": "10.0.0.88"},
        )
        sess_cookie = (h_login.get("set-cookie") or h_login.get("Set-Cookie") or "").split(";")[0]
        st_adm_ok, h_adm_ok, _ = fetch_raw("/admin/", headers={"Cookie": sess_cookie})
        st_no_csrf, _, _ = fetch_raw(
            "/api/admin/products/", method="POST",
            body=b'{"action":"republish"}',
            headers={"Content-Type": "application/json", "Cookie": sess_cookie, "Origin": "http://127.0.0.1:3100", "Host": "127.0.0.1:3100"},
        )

        dup_titles = {k: v for k, v in titles.items() if len(v) > 1}
        dup_descs = {k: v for k, v in descs.items() if len(v) > 1}

        report = {
            "robots_status": st_rob,
            "ai_bots_in_robots": all(b in rob_txt for b in ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "Bingbot"]),
            "llms_txt_status": st_llms,
            "rss_xml_status": st_rss,
            "sitemap_status": st_sm,
            "sitemap_urls_crawled": len(paths),
            "sitemap_image_tags": len(sm_imgs),
            "bad_http_status_pages": len(bad_status),
            "duplicate_titles": len(dup_titles),
            "duplicate_descriptions": len(dup_descs),
            "h1_issues": len(h1_issues),
            "missing_canonical": len(missing_canonical),
            "missing_og": len(missing_og),
            "invalid_jsonld": len(invalid_jsonld),
            "fake_ratings_in_jsonld": len(fake_ratings),
            "broken_internal_links": len(broken_links),
            "missing_media_files": missing_media,
            "legacy_redirect": f"{st_pcat_redir} -> {h_pcat_redir.get('location') or h_pcat_redir.get('Location')}",
            "query_redirect": f"{st_qredir} -> {h_qredir.get('location') or h_qredir.get('Location')}",
            "not_found_status": st_404,
            "cart_x_robots": f"{st_cart} | {h_cart.get('x-robots-tag') or h_cart.get('X-Robots-Tag')}",
            "admin_anon_redirect": f"{st_adm_anon} -> {h_adm_anon.get('location') or h_adm_anon.get('Location')} | {h_adm_anon.get('x-robots-tag') or h_adm_anon.get('X-Robots-Tag')}",
            "admin_cross_origin_block": st_cross,
            "admin_rate_limit": st_ratelim,
            "admin_login": f"{st_login} | HttpOnly={'HttpOnly' in (h_login.get('set-cookie') or h_login.get('Set-Cookie') or '')}",
            "admin_authenticated": f"{st_adm_ok} | {h_adm_ok.get('x-robots-tag') or h_adm_ok.get('X-Robots-Tag')}",
            "admin_missing_csrf_block": st_no_csrf,
        }
        print(json.dumps(report, indent=2))
        if bad_status:
            print("Bad status sample:", bad_status[:10])
        if broken_links:
            print("Broken links sample:", list(broken_links)[:10])
        if h1_issues:
            print("H1 issues sample:", h1_issues[:10])
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
