# Technical SEO

The compiled React app remains an SPA. Express reads the HTML template once at startup and replaces its marked head metadata before replying. Direct requests receive the route title, description, robots policy and, for shareable routes, canonical URL, Open Graph and Twitter card fields. The HTML defaults to German. React updates the document language and title when the user changes language or navigates. The canonical and social tags describe the initial HTTP document. English uses the same URLs and a local preference, so there are no alternate-language URLs or `hreflang` tags.

## Origin and indexation

`APP_PUBLIC_URL` supplies the exact configured public origin. `SESSION_ORIGIN` and `CLIENT_URL` are ordered fallbacks. Production accepts HTTPS origins with no credentials, path, query or fragment. The test harness also accepts HTTP on loopback. Missing or invalid configuration serves HTML with `noindex`, omits absolute metadata and returns 503 for the XML sitemap. Request Host and forwarded headers have no role in URL generation. `dentafinder.com` is planned. The owner's reported current origin is `https://dental-practices-info.onrender.com`.

| Route | Policy |
| --- | --- |
| `/`, `/praxen`, `/about`, `/faq`, `/accessibility`, `/sitemap` | Indexable, canonical clean URL |
| Filtered or paginated `/praxen` | `noindex, follow`, canonical to `/praxen`, no-store |
| Active synthetic practice profile | `noindex, follow` with shareable metadata for the public demo URL |
| Archived, invalid or missing practice | 404, generic metadata and noindex |
| Auth, settings, dashboards, legal drafts, contact, unknown or temporary pages | Noindex and no-store. Unknown routes return 404 |
| APIs, uploads and private media | Noindex and no-store, with server-side authorization or the public read-only restriction |

The public profile lookup requests only the title of an active record with a bounded database query. The server returns 503 without share metadata on a lookup failure. Metadata excludes contact information, descriptions, ownership, reviews, appointments and request query text. The existing public listing identifier remains in the profile URL.

`/robots.txt` lets crawlers read page directives and advertises the sitemap when it can generate its trusted URL. Neither robots directives nor the sitemap restrict access. `/sitemap.xml` uses the shared allowlist of six informational and directory entry points, escapes XML and caches for five minutes. It has no database dependency or identifier enumeration. All synthetic and archived profiles are excluded. [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) · [Robots directives](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag) · [Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Structured data

The homepage declares `WebSite` using the DentaFinder name, configured URL and supported languages. Active example profiles describe their navigation with `BreadcrumbList`. A static editorial image supplies the social preview. The app applies markup escaping to HTML attributes and text, length and control-character limits to practice names, and replaces literal less-than characters in serialized JSON-LD. Tests parse the resulting JSON, compare the decoded name and check that markup stays inert. The portfolio has no `Dentist` entity, verification signals, ratings markup or unconfirmed operator data. [Schema.org WebSite](https://schema.org/WebSite) · [Schema.org BreadcrumbList](https://schema.org/BreadcrumbList)
