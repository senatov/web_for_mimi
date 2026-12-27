# web_for_mimi

## Site https://miminavi.tech

Angular 22 presentation site for MiMiNavigator and the SwiftUI mimiTrendsIOS prototype.

## MiMiNavigator platform policy

MiMiNavigator v0.9.1.2 is the final release for macOS 26. Current source builds and subsequent releases require macOS 27 or newer. The
site keeps a direct link to v0.9.1.2 for macOS 26 users. The download requirement and JSON-LD `softwareRequirements` follow the latest
GitHub release version, so the site must not advertise a future macOS 27 build as compatible with macOS 26.

The `/api/github/release` endpoint returns v0.9.1.2 to legacy in-app updaters when the latest release requires macOS 27. The landing
page requests `channel=latest`; new app builds send their macOS major version. Keep the API and site changes deployed together before
publishing a macOS 27 release.
Since the published v0.9.1.2 updater cannot identify whether it runs on macOS 26 or 27, users already on macOS 27 must install the
latest compatible 27-only release manually. Later releases can update automatically through the OS-aware request.
Native updater responses bypass shared caches. The updater checks the latest compatible release again before downloading so an
open update panel can skip intermediate releases and pick up a newer DMG published under the same tag.

The macOS 27 roadmap evaluates native toolbar overflow, collection reordering, and item-bound dialogs. Those improvements are plans,
not claims about the published DMG. See the application's staged improvement plan for verification gates.

## What is inside

- Angular standalone application structure
- Dedicated `/mimitrendsios` page with the current Mac DMG, iPad and Mac screenshots, platform details, and FAQ. The former `/trends`
  URL redirects permanently.
- Standalone `/cleanup` user guide for automatic scan scope, saved progress, optional local AI, model updates and diagnostics
- Clean landing page inspired by the product-first layout rhythm of Fork
- Git-ready folder with `.gitignore`
- IntelliJ IDEA friendly project folder with minimal `.idea` metadata

## Run locally

Requires Node 24 (see `.nvmrc`) and npm 11 or newer.

```bash
npm ci
npm test
npm start
```

Localhost release and commit requests use GitHub directly. Production uses the Vercel `/api` functions.

## Build

```bash
npm run build
npm run build:production
```

`build:production` fetches current release metadata from GitHub and therefore needs network access. Set `GITHUB_TOKEN` in the deployment environment if unauthenticated GitHub rate limits are a concern. `SITE_URL` can override the canonical origin used by `npm run notify:indexnow`.

The portal's `package.json` version is independent of the application release. Increment it with
`npm version patch --no-git-tag-version` when publishing portal changes. The mimiTrendsIOS app version is advanced by its release
script; the site reads the latest app version from GitHub at build time and in the browser.

## Product content and screenshots

- Visible release, DMG, and commit timestamps use compact `DD.MM.YYYY HH:mm` formatting in the visitor’s browser time zone. The DMG
  release annotation uses smaller text; operation-feedback tags share equal dimensions.
- Release metadata comes from GitHub. Development commits are labelled separately because they may not be part of the downloadable
  release. The Navigator download card links directly to the current published release, and its DMG timestamp remains bound to the
  GitHub asset date.
- The What’s new timeline covers current file artwork, optional tools, editor inspection, GIF conversion, shared Mac permissions, the Shelf and file usage sheet,
  the attributes editor and the earlier drop target. The image
  in `public/images/navigator/drop-target.png` is a 2× SwiftUI rendering of the actual file table. Keep its intrinsic dimensions
  and alt text in sync when replacing it. The photo workflow remains available in the linked guide.
- The release card shows the GitHub introduction and bullet lists. Use headings such as `Changed`, `Fixed` and `Also included in recent builds` to
  distinguish new features from earlier rebuilds. Fallback metadata links to the latest release without pinning a version. Production rendering inserts the verified published version.
- The first Navigator screen links directly to the latest published DMG on Mac, while the release card supplies version and
  compatibility details.
- Share+Link uses Google Drive and Dropbox for provider view links. Optional Cloudflare R2 uploads image, video, and audio files to a
  user-owned public bucket and copies the direct URL without TinyURL shortening.
- The `/cleanup` guide describes the published review table and in-app folder links. Cleanup never moves a candidate to Trash without a
  user selection.
- The mimiTrendsIOS page presents the active SwiftUI project in the same card-based design as the Navigator page. Its release center
  shows recent development commits separately from the complete, script-generated commit list in the published release notes. The
  previous Kotlin prototype is linked only as an archived reference. The current notarized Mac DMG requires macOS 27+, the mobile
  design targets iPad, and an iPad App Store release is pending.
- Current source filters TradingView Radar candidates by ISIN against public EIX pre-trade observations before filling a pool of up to
  255 shares. Present this as a conservative exchange observation, not Scalable order eligibility or a complete EIX catalogue. The
  EIX files are streamed on-device, not bundled; only distinct ISINs remain in an expiring local cache. Events searches targeted SEC filings for announced plans, not proof of executed trades. Optional Scalable quotes are read-only and distinct from candle histories. Keep these released features distinct from later development commits.
- The page images were captured from an earlier running iPad Simulator and macOS build. The gallery says so because the current source
  uses an EIX candidate label and filter that those images do not show. Refresh images from actual builds when the next product
  screenshot set is prepared.
- Production builds fetch the latest MiMiNavigator and mimiTrendsIOS releases and write their versions, publication dates, and release
  URLs into route-specific JSON-LD. The same release dates are written to the product URLs in `sitemap.xml`.
- Successful Vercel Git deployments that GitHub records as Production trigger `.github/workflows/notify-indexnow.yml`, which submits
  the canonical URLs in the sitemap to IndexNow once per deployment. After a direct Vercel CLI deployment, run
  `npm run notify:indexnow` once the production site is live, or dispatch the workflow from the deployed branch. The verification key
  is served from the site root. Google discovery continues through the sitemap declared in `robots.txt`.
- On the production host, `analytics.js` starts GA4, StatCounter, and Microsoft Clarity. Angular sends one explicit GA4 page view for
  each route navigation. The standalone guides use GA4’s automatic initial page view. The loader skips all three counters when
  JavaScript is disabled or the browser reports Do Not Track. In the GA4 web stream, disable “Page changes based on browser history
  events” to avoid duplicating the Angular page views.

### Register release-triggered metadata refreshes

The public page loads release details dynamically, but search crawlers also need a newly rendered HTML document after a release.
Connect GitHub Releases to the production deployment once:

1. In the Vercel project, open **Settings → Git → Deploy Hooks**.
2. Create a hook named `MiMi release metadata`, targeting the `master` branch, and copy its URL.
3. In each product repository (`senatov/MiMiNavigator` and `senatov/mimiTrendsIOS`), open **Settings → Webhooks → Add webhook**.
4. Paste the Vercel Deploy Hook URL as the payload URL, select `application/json`, choose **Let me select individual events**, enable
   **Releases**, and save the active webhook.

GitHub will then call the private Deploy Hook URL when release state changes. Vercel rebuilds the site, the build reads the current
release metadata, and the successful production deployment triggers a single IndexNow notification. Treat the Deploy Hook URL as a
secret and do not commit it to either repository.

- MiMiNavigator screenshots and tips open in anchored PrimeNG popovers. The mimiTrendsIOS gallery uses PhotoSwipe.
- Both product pages share subtly rounded, raised content cards with a soft gradient, inset highlight, and restrained shadow.
  Improvement icons use centered flex containers and Material Icons Outlined glyph names.
- Screenshots retain their original proportions and colors. Preview cards use a consistent media area without cropping the image.
- Local and supported cloud-provider recycling is distinguished from potentially permanent protocol-based remote deletion.

## Deployment checks

Run `npm run build:production` to validate the production bundle and route-specific static metadata. Before publishing, inspect `/` and
`/mimitrendsios` at desktop and mobile widths, test screenshot zoom, and confirm the download link against the GitHub release.
### mimiTrends Mac gallery

Save Mac windows at native resolution using two-digit PNG filenames in display order. Check the image for personal data before placing it in `public/images/trends/`. Keep the original PNG and update its title, alt text and caption in `src/app/pages/trends/trends-screenshots.json`. Run `npm run screenshots:trends` with Node 24 to read width and height from each PNG. The build checks these dimensions and requires at least 1,200 pixels on the shorter side. PhotoSwipe opens the same file and uses the screen pixel ratio for its first zoom step.
