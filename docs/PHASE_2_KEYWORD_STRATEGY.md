# Phase 2 — Keyword Strategy & Unique URL Map (Pearl Reserves)

## Methodology & Tool Disclosure
- **Keyword tool status:** No third-party keyword volume tool (e.g., Ahrefs, Semrush, Google Keyword Planner API) is connected in this environment. **Zero search volumes are invented.**
- **How difficulty is judged:** Difficulty was assessed qualitatively by inspecting live SERP results across target queries:
  - **High difficulty:** Queries where top spots are held by established specialty pearl retailers (`pearlparadise.com`, `thepearlsource.com`, `pearlsofjoy.com`) and heritage houses (`mikimoto.com`, `jewelmer.com`).
  - **Medium difficulty:** Long-tail transactional specs (exact millimeter range, overtone, metal setting, or clasp type) and niche varieties (`edison`, `baroque keshi`, `mabe`, `loose pearls`) where marketplaces (`etsy.com`, `ebay.com`) or thin product filters appear.
  - **Low–Medium opportunity (weak SERPs):** Commercial-investigation and comparison queries where Reddit threads (`r/pearls`), `pearl-guide` forums, Medium posts, or thin blog articles currently rank in top positions.

## Core Positioning Strategy
1. **Capture low-competition commercial-investigation queries** via 10 authoritative, citation-ready buying guides (1,500–2,500 words each) with summary answers, comparison tables, cited sources, and internal links into category and product pages.
2. **Capture high-intent transactional queries** via 9 pearl-type collection pages, 8 jewelry-type landing pages, and 450 static product pages differentiated by millimeter size, overtone, grade, metal setting, and SKU.
3. **Zero keyword cannibalization:** Each indexable URL owns exactly one distinct primary keyword cluster.

---

## Primary Keyword Map (1 Primary Cluster per Page)

### 1. Core Brand & Storefront Pages
| URL | Page Type | Primary Keyword Cluster | Intent | Est. Difficulty |
|---|---|---|---|---|
| `/` | Homepage | `pearl reserves fine pearl jewelry online` | Brand / Commercial | Low (Brand) |
| `/about/` | About | `pearl reserves pearl sourcing grading standards` | Informational / Trust | Low |
| `/faq/` | FAQ Hub | `buying cultured pearls online shipping appraisal faq` | Commercial Investigation | Low–Med |
| `/contact/` | Contact | `contact pearl reserves custom pearl orders global shipping` | Transactional / Support | Low |

### 2. Pearl Variety Category Pages (9 Transactional Clusters)
| URL | Primary Keyword Cluster | Secondary Modifiers | Intent | Est. Difficulty |
|---|---|---|---|---|
| `/collections/akoya-pearls/` | `buy japanese akoya pearls price` | hanadama akoya necklaces earrings | Transactional | High |
| `/collections/freshwater-pearls/` | `buy freshwater pearl jewelry price` | natural pink lavender white strands | Transactional | High |
| `/collections/tahitian-pearls/` | `buy tahitian black pearls for sale` | peacock aubergine french polynesia | Transactional | High |
| `/collections/white-south-sea-pearls/` | `white south sea pearl jewelry price` | australian indonesian 10-15mm | Transactional | High |
| `/collections/golden-south-sea-pearls/` | `buy golden south sea pearls price` | 24k deep gold champagne strands | Transactional | High |
| `/collections/edison-pearls/` | `edison pearl jewelry for sale price` | bead nucleated giant freshwater | Transactional | Medium (Etsy/boutiques) |
| `/collections/baroque-and-keshi-pearls/` | `baroque and keshi pearl jewelry for sale` | freeform organic pearl necklaces | Transactional | Medium |
| `/collections/mabe-and-specialty-pearls/` | `mabe conch abalone pearl jewelry for sale` | blister mother of pearl rings | Transactional | Low–Med |
| `/collections/loose-pearls-and-strands/` | `loose pearls and unmounted strands for sale` | half drilled undrilled pairs | Transactional | Medium (niche dealers) |

### 3. Jewelry Type Category Pages (8 Transactional Clusters)
| URL | Primary Keyword Cluster | Intent | Est. Difficulty |
|---|---|---|---|
| `/jewelry/necklaces-and-strands/` | `buy cultured pearl necklaces and strands` | Transactional | High |
| `/jewelry/earrings/` | `cultured pearl stud and drop earrings for sale` | Transactional | High |
| `/jewelry/bracelets/` | `cultured pearl bracelets 14k gold silver price` | Transactional | Medium–High |
| `/jewelry/rings/` | `fine pearl rings gold and diamond settings` | Transactional | Medium |
| `/jewelry/pendants/` | `solitaire pearl pendants for sale` | Transactional | Medium |
| `/jewelry/sets/` | `matching pearl necklace earring bracelet sets` | Transactional | Medium |
| `/jewelry/brooches-and-pins/` | `cultured pearl brooches and lapel pins` | Transactional | Low–Med |
| `/jewelry/other-accessories/` | `specialty pearl hairpins and accessories` | Transactional | Low |

### 4. Long-Form Buying Guides (10 Commercial-Investigation & Informational Clusters)
| URL | Primary Keyword Cluster | SERP Gap Exploited |
|---|---|---|
| `/guides/pearl-prices-and-cost-guide/` | `how much do real pearls cost price guide` | Thin price lists & forum estimates |
| `/guides/akoya-vs-freshwater-pearls/` | `akoya vs freshwater pearls comparison` | Reddit & generic jewelry blurbs |
| `/guides/tahitian-vs-black-freshwater-pearls/` | `tahitian vs black freshwater pearls how to tell` | Forum Q&As lacking macro/dye checks |
| `/guides/edison-vs-south-sea-pearls/` | `edison vs south sea pearls comparison` | Medium & wholesale marketing copy |
| `/guides/pearl-size-and-length-guide/` | `pearl necklace length and millimeter size guide` | Static chart-only pages |
| `/guides/pearl-grading-and-luster-guide/` | `pearl grading system A AA AAA AAAA explained` | Inconsistent retailer self-claims |
| `/guides/how-to-spot-fake-or-dyed-pearls/` | `how to tell if pearls are real vs fake or dyed` | Outdated tooth-test myths on blogs |
| `/guides/pearl-buying-checklist/` | `first time pearl buying checklist best value` | Fragmented advice across blogs |
| `/guides/pearl-import-permits-cites-and-customs/` | `importing pearls international customs cites rules` | Dense regulatory PDFs; zero buyer guides |
| `/guides/pearl-care-cleaning-and-restringing/` | `how to clean store and restring pearl jewelry` | Short care-card snippets |

### 5. Individual Product Pages (`450` Unique Long-Tail Clusters)
- Pattern: `/products/<clean-title-slug>-<product_id>/`
- Primary cluster rule: `[pearl size mm] + [color/overtone] + [pearl variety] + [jewelry item] + [metal/grade] + price`
- Near-duplicate protection: Every product's `<title>`, `<h1>`, and meta description explicitly distinguishes model, millimeter size, overtone, quality grade, metal setting, and SKU so no two products compete for the exact same query string.
