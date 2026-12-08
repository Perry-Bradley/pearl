import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getCategories, getGuides, getProducts, getSettings } from "./store";

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export async function getGoogleAccessToken(serviceAccountJson: string, scopes: string[]): Promise<string> {
  const sa = JSON.parse(serviceAccountJson) as {
    client_email: string;
    private_key: string;
    token_uri?: string;
  };
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: scopes.join(" "),
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  const sig = signer.sign(sa.private_key).toString("base64url");
  const assertion = `${unsigned}.${sig}`;

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const data = (await res.json()) as { access_token?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || "OAuth token exchange failed");
  }
  return data.access_token;
}

async function googlePost(url: string, token: string, payload: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data;
}

export async function fetchGscDashboard(saJson: string, gscProperty: string) {
  if (!saJson || !gscProperty) {
    return { connected: false, message: "Configure Service Account JSON and Search Console Property in Connections." };
  }
  try {
    const token = await getGoogleAccessToken(saJson, ["https://www.googleapis.com/auth/webmasters.readonly"]);
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const endCur = new Date(today.getTime() - 2 * 86400000);
    const startCur = new Date(endCur.getTime() - 27 * 86400000);
    const endPrev = new Date(startCur.getTime() - 86400000);
    const startPrev = new Date(endPrev.getTime() - 27 * 86400000);

    const propEnc = encodeURIComponent(gscProperty);
    const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${propEnc}/searchAnalytics/query`;

    const [curTot, prevTot, daily, topPages, topQueries] = await Promise.all([
      googlePost(endpoint, token, { startDate: fmt(startCur), endDate: fmt(endCur) }),
      googlePost(endpoint, token, { startDate: fmt(startPrev), endDate: fmt(endPrev) }),
      googlePost(endpoint, token, { startDate: fmt(startCur), endDate: fmt(endCur), dimensions: ["date"], rowLimit: 30 }),
      googlePost(endpoint, token, { startDate: fmt(startCur), endDate: fmt(endCur), dimensions: ["page"], rowLimit: 10 }),
      googlePost(endpoint, token, { startDate: fmt(startCur), endDate: fmt(endCur), dimensions: ["query"], rowLimit: 10 }),
    ]);

    return {
      connected: true,
      period: `${fmt(startCur)} to ${fmt(endCur)}`,
      current: (curTot.rows || [{}])[0],
      previous: (prevTot.rows || [{}])[0],
      daily: daily.rows || [],
      top_pages: topPages.rows || [],
      top_queries: topQueries.rows || [],
    };
  } catch (err) {
    return { connected: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function fetchGa4Dashboard(saJson: string, ga4PropId: string) {
  if (!saJson || !ga4PropId) {
    return { connected: false, message: "Configure Service Account JSON and GA4 Property ID in Connections." };
  }
  try {
    const token = await getGoogleAccessToken(saJson, ["https://www.googleapis.com/auth/analytics.readonly"]);
    const prop = ga4PropId.trim().startsWith("properties/") ? ga4PropId.trim() : `properties/${ga4PropId.trim()}`;
    const endpoint = `https://analyticsdata.googleapis.com/v1beta/${prop}:runReport`;

    const [summary, topPages, sources] = await Promise.all([
      googlePost(endpoint, token, {
        dateRanges: [
          { startDate: "28daysAgo", endDate: "today" },
          { startDate: "56daysAgo", endDate: "29daysAgo" },
        ],
        metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }],
      }),
      googlePost(endpoint, token, {
        dateRanges: [{ startDate: "28daysAgo", endDate: "today" }],
        dimensions: [{ name: "pagePath" }],
        metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
        limit: 10,
      }),
      googlePost(endpoint, token, {
        dateRanges: [{ startDate: "28daysAgo", endDate: "today" }],
        dimensions: [{ name: "sessionSourceMedium" }],
        metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }],
        limit: 10,
      }),
    ]);

    return {
      connected: true,
      summary: summary.rows || [],
      top_pages: topPages.rows || [],
      sources: sources.rows || [],
    };
  } catch (err) {
    return { connected: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function submitAllUrlsToIndexNow() {
  const settings = await getSettings();
  const domain = settings.domain.replace(/\/$/, "");
  const key = settings.indexnow_key;
  if (!key) return { ok: false, error: "IndexNow key is missing." };

  const [products, cats, guides] = await Promise.all([getProducts(), getCategories(), getGuides()]);
  const urlList = [
    `${domain}/`,
    `${domain}/about/`,
    `${domain}/faq/`,
    `${domain}/contact/`,
    `${domain}/guides/`,
    ...cats.pearl_categories.map((c) => `${domain}/collections/${c.slug}/`),
    ...cats.jewelry_categories.map((c) => `${domain}/jewelry/${c.slug}/`),
    ...guides.map((g) => `${domain}/guides/${g.slug}/`),
    ...products.map((p) => `${domain}/products/${p.url_slug}/`),
  ];

  const host = new URL(domain).hostname;
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `${domain}/${key}.txt`,
      urlList: urlList.slice(0, 10000),
    }),
  });
  return {
    ok: res.ok,
    status: res.status,
    submitted_urls: urlList.length,
    error: res.ok ? undefined : await res.text(),
  };
}

export async function computeSeoHealth() {
  const [products, cats, guides, settings] = await Promise.all([
    getProducts(),
    getCategories(),
    getGuides(),
    getSettings(),
  ]);

  const titleSet = new Set<string>();
  let dupTitles = 0;
  for (const p of products) {
    const key = p.seo_title.toLowerCase();
    if (titleSet.has(key)) dupTitles++;
    titleSet.add(key);
  }

  const indexablePages = 1 + 3 + 1 + cats.pearl_categories.length + cats.jewelry_categories.length + guides.length + products.length;
  const pubDir = path.join(process.cwd(), "public");
  const missingMedia = products.filter((p) => !p.images.length || !fs.existsSync(path.join(pubDir, p.images[0].src.replace(/^\//, "")))).length;

  const aiBots = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
    "Bingbot",
  ];
  const issues: string[] = [];
  if (dupTitles > 0) issues.push(`${dupTitles} duplicate product SEO titles`);
  if (missingMedia > 0) issues.push(`${missingMedia} products missing local image files`);
  if (!settings.prices_confirmed) issues.push("Catalog prices not yet marked confirmed in Site Settings");
  if (!settings.gsc_verification) issues.push("Google Search Console verification code not configured");
  if (!settings.ga4_id) issues.push("GA4 Measurement ID not configured");

  return {
    indexable_pages: indexablePages,
    sitemap_urls: indexablePages,
    sitemap_coverage_pct: 100,
    dup_titles: dupTitles,
    missing_media: missingMedia,
    prices_confirmed: settings.prices_confirmed,
    ai_bots: aiBots,
    issues,
  };
}
