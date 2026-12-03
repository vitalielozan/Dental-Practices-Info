# Web performance report

## Reproduce the measurement

```powershell
npm.cmd run build --prefix frontend
npm.cmd run measure:performance --prefix frontend
```

The harness compares the compiled frontend through Express on loopback. It uses Chromium Headless Shell 159.0.8154.6 through Playwright 1.65.1 on Windows and MongoDB 9.0.8. Each median uses three cold 1440 × 900 browser contexts with default networking and CPU, synthetic data and a controlled mail adapter. The dashboard scenarios establish synthetic sessions before timing navigation. For comparability, the homepage and search use the account-enabled test mode and the harness suppresses the retired baseline notice. The before build is `2ab63cf2c0769147f9db490edb47f741c64997f2` and the after build is TASK 09–10.

Web Performance observers record LCP, cumulative layout shift in the largest session window and FCP. Resource Timing reports same-origin transferred bytes and the number of main-document and subresource entries. The blocking-time sample sums the portion above 50 ms for long tasks starting after FCP within the sample window. It is an approximation of TBT. Lighthouse was evaluated and the existing Chromium tooling met the measurement needs without adding a performance dependency. Speed Index and real-user INP were not measured. [Chrome performance tooling](https://developer.chrome.com/docs/devtools/performance) · [Lighthouse scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) · [Field Core Web Vitals](https://web.dev/articles/vitals)

## Laboratory medians

Every cell displays before → after. Transfer sizes are bytes.

| Route | LCP ms | FCP ms | CLS | Blocking ms | JS | CSS | Images | Requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 1060 → 768 | 424 → 124 | 0.9633 → 0 | 0 → 0 | 492722 → 167217 | 110212 → 15017 | 128266 → 128266 | 54 → 43 |
| Directory search | 1084 → 764 | 424 → 124 | 0.4118 → 0 | 0 → 0 | 488094 → 164503 | 110212 → 15017 | 19788 → 19788 | 48 → 37 |
| Patient dashboard | 740 → 428 | 740 → 428 | 0 → 0 | 0 → 0 | 550078 → 189863 | 116253 → 16921 | 794 → 794 | 59 → 48 |
| Dentist dashboard | 1068 → 768 | 736 → 436 | 0 → 0 | 0 → 0 | 552947 → 192042 | 116253 → 16921 | 794 → 794 | 64 → 53 |

| Generated assets, uncompressed decimal kB | Before | After |
| --- | ---: | ---: |
| Largest JS chunk | 288.442 | 269.148 |
| Initial JS including preload | 470.448 | 451.240 |
| Total JS | 614.889 | 598.481 |
| Initial CSS | 109.912 | 81.852 |
| Total CSS | 115.653 | 87.637 |

## Implementation and cache policy

- The route spinner is positioned out of normal flow. Chromium shift attribution identified the footer as the visible shifting element when the directory suspended and then filled. Shared directory layout reserves at least the viewport height until the content loads. Set `DENTAL_PERF_SHIFT_SOURCES=1` to print the first sample's shift attribution per route.
- Vite bundles five initial namespaces using the existing DE and EN translation files. Remaining namespaces keep HTTP loading. Redux language persistence and the unused consent UI were removed. DaisyUI emits only the used component families. Lazy routes and the existing Vite chunk-warning limit remain in place.
- The homepage response preloads the responsive 720/1440 WebP hero using the same source-set and sizes as its eager, high-priority image. Existing image dimensions, lazy editorial/practice images and system fonts keep the image and font path simple. Source assets and public editorial WebP files were inventoried. Non-rendered legacy images do not affect these transfers.
- Vite writes gzip and Brotli variants from the final fingerprinted JS and CSS bytes after bundling. Express negotiates against `Accept-Encoding`, sends the original MIME type, sets `Vary: Accept-Encoding` and preserves an identity fallback. Only fingerprinted assets get one year of immutable caching. Unversioned editorial, localization and brand assets revalidate. Indexable HTML revalidates. Filtered search, API responses, drafts, private media and auth use no-store. Robots and the static sitemap cache for five minutes.
- Future Cloudflare cache rules should honor origin policy, preserve encoding negotiation and bypass all private endpoints and filtered search URLs. Production transfer sizes and field metrics require real HTTPS validation after authorization. [Cloudflare origin cache control](https://developers.cloudflare.com/cache/concepts/cache-control/)
