import {mkdir, readFile, unlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import htmlParser from './html-parser.cjs';

const {load} = htmlParser;
import trendsScreenshots from '../src/app/pages/trends/trends-screenshots.json' with {type: 'json'};
import releasePolicy from '../shared/release-policy.cjs';

const {navigatorMacOSRequirement} = releasePolicy;

const outputDirectory = join(process.cwd(), 'dist', 'web-for-mimi');
const sourcePath = join(outputDirectory, 'index.html');
const sitemapPath = join(outputDirectory, 'sitemap.xml');
const trendsDirectory = join(outputDirectory, 'mimitrendsios');
const trendsPath = join(trendsDirectory, 'index.html');

const repositories = {
    navigator: 'senatov/MiMiNavigator',
    trends: 'senatov/mimiTrendsIOS'
};

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function jsonString(value) {
    return JSON.stringify(String(value)).slice(1, -1).replace(/</g, '\\u003c');
}

function scriptJson(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

async function readJson(response) {
    const text = await response.text();
    if (text.length > 2 * 1024 * 1024) throw new Error('GitHub response is too large');
    return JSON.parse(text);
}

function githubUrl(value, label) {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com') {
        throw new Error(`Invalid ${label} URL`);
    }
    return url.href;
}

function replaceOnce(source, pattern, replacement, label) {
    if (!pattern.test(source)) {
        throw new Error(`Unable to render metadata: ${label} was not found in the built index.`);
    }
    return source.replace(pattern, replacement);
}

async function loadLatestRelease(repository) {
    const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'web_for_mimi-build'
    };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
        headers,
        signal: AbortSignal.timeout(15_000)
    });
    if (!response.ok) {
        throw new Error(`GitHub returned ${response.status} for ${repository}`);
    }

    const release = await readJson(response);
    const publishedAt = release?.published_at || release?.created_at;
    if (typeof release?.tag_name !== 'string' || !release.tag_name
        || typeof publishedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(publishedAt)
        || Number.isNaN(Date.parse(publishedAt))) {
        throw new Error(`Latest release metadata is incomplete for ${repository}`);
    }

    const assets = Array.isArray(release.assets) ? release.assets.filter(asset =>
        asset && typeof asset.name === 'string' && typeof asset.browser_download_url === 'string'
    ) : [];
    const dmg = assets.find(asset => asset.name.toLowerCase().endsWith('.dmg'));
    const htmlUrl = githubUrl(release.html_url || `https://github.com/${repository}/releases`, 'release');
    const downloadUrl = repository === repositories.trends
        ? dmg?.browser_download_url
        : dmg?.browser_download_url || htmlUrl;
    if (!downloadUrl) {
        throw new Error(`No downloadable Mac release asset for ${repository}`);
    }

    return {
        tagName: release.tag_name,
        version: release.tag_name.replace(/^v/, ''),
        datePublished: publishedAt.slice(0, 10),
        downloadUrl: githubUrl(downloadUrl, 'download'),
        htmlUrl
    };
}

function updateNavigatorReleaseMetadata(html, release) {
    const requirement = navigatorMacOSRequirement(release.tagName);
    if (requirement === null) {
        throw new Error(`Invalid Navigator release version: ${release.tagName}`);
    }

    const version = jsonString(release.version);
    const datePublished = jsonString(release.datePublished);
    const downloadUrl = jsonString(release.downloadUrl);
    let updated = replaceOnce(
        html,
        /("downloadUrl"\s*:\s*)/,
        (...args) => `"softwareVersion": "${version}",\n            "datePublished": "${datePublished}",\n            ${args[1]}`,
        'MiMiNavigator release metadata'
    );
    updated = replaceOnce(
        updated,
        /("softwareRequirements"\s*:\s*)"[^"]*"/,
        (...args) => `${args[1]}"macOS ${requirement} or newer"`,
        'MiMiNavigator softwareRequirements'
    );
    return replaceOnce(
        updated,
        /(\"downloadUrl\"\s*:\s*)\"[^\"]*\"/,
        (...args) => `${args[1]}"${downloadUrl}"`,
        'MiMiNavigator downloadUrl'
    );
}

function applyNavigatorStaticFallbacks(html, release) {
    const commitsUrl = `https://github.com/${repositories.navigator}/commits/main`;
    return html
        .replace(
            'Loading recent commits…',
            `Recent commits are available <a href="${escapeHtml(commitsUrl)}" target="_blank" rel="noopener noreferrer">on GitHub</a>.`
        )
        .replace(
            'Release changes are loading.',
            `Release notes are available <a href="${escapeHtml(release.htmlUrl)}" target="_blank" rel="noopener noreferrer">on GitHub</a>.`
        );
}

function updateSitemapDate(sitemap, pageUrl, datePublished) {
    const escapedUrl = pageUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return replaceOnce(
        sitemap,
        new RegExp(`(<loc>${escapedUrl}</loc>\\s*<lastmod>)[^<]+`),
        `$1${datePublished}`,
        `sitemap lastmod for ${pageUrl}`
    );
}

const [navigatorRelease, trendsRelease] = await Promise.all([
    loadLatestRelease(repositories.navigator),
    loadLatestRelease(repositories.trends)
]);

let navigatorHtml = await readFile(sourcePath, 'utf8');
navigatorHtml = updateNavigatorReleaseMetadata(navigatorHtml, navigatorRelease);
navigatorHtml = applyNavigatorStaticFallbacks(navigatorHtml, navigatorRelease);
await writeFile(sourcePath, navigatorHtml);

let sitemap = await readFile(sitemapPath, 'utf8');
sitemap = updateSitemapDate(sitemap, 'https://miminavi.tech/', navigatorRelease.datePublished);
sitemap = updateSitemapDate(sitemap, 'https://miminavi.tech/mimitrendsios', trendsRelease.datePublished);
await writeFile(sitemapPath, sitemap);

const browserShellPath = join(outputDirectory, 'index.csr.html');
const $trends = load(await readFile(browserShellPath, 'utf8'));
// A direct visit to this static route must still restore Navigator metadata
// when the visitor switches projects without a full page reload.
const $navigator = load(navigatorHtml);
const navigatorSnapshot = {
    title: $navigator('title').text(),
    canonical: $navigator('link[rel="canonical"]').attr('href'),
    favicon: $navigator('link[rel="icon"]').attr('href'),
    meta: $navigator('meta[name], meta[property]').toArray().map(element => ({
        attribute: element.attribs.name ? 'name' : 'property',
        key: element.attribs.name || element.attribs.property,
        content: element.attribs.content || ''
    })),
    structuredData: $navigator('script[type="application/ld+json"]').toArray().map(element => $navigator(element).html())
};
const navigatorSnapshotTag = `<script id="navigator-metadata" type="application/json">${scriptJson(navigatorSnapshot)}</script>`;
const title = 'mimiTrendsIOS — Stock Market Radar for iPad and Mac';
const description = 'Explore statistical price-movement signals, compare quotes and inspect disclosed insider purchase plans. An educational market-data demonstration for macOS 27+ and iPad.';
const imageUrl = 'https://miminavi.tech/images/trends/AppIcon-1024.png';
const pageUrl = 'https://miminavi.tech/mimitrendsios';
function requiredElement(selector) {
    const element = $trends(selector);
    if (element.length !== 1) throw new Error(`Expected one ${selector} in the browser shell`);
    return element;
}

requiredElement('title').text(title);
requiredElement('link[rel="canonical"]').attr('href', pageUrl);
requiredElement('link[rel="icon"]').attr('href', '/images/trends/AppIcon-1024.png');
const metadata = {
    description,
    'application-name': 'mimiTrendsIOS',
    'apple-mobile-web-app-title': 'mimiTrendsIOS',
    'og:site_name': 'mimiTrendsIOS',
    'og:title': title,
    'og:description': description,
    'og:url': pageUrl,
    'og:image': imageUrl,
    'og:image:alt': 'mimiTrendsIOS application icon',
    'og:image:width': '1024',
    'og:image:height': '1024',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': imageUrl,
    'twitter:image:alt': 'mimiTrendsIOS application icon'
};
for (const [key, content] of Object.entries(metadata)) {
    const attribute = key.startsWith('og:') ? 'property' : 'name';
    requiredElement(`meta[${attribute}="${key}"]`).attr('content', content);
}
const structuredData = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    name: 'mimiTrendsIOS', applicationCategory: 'FinanceApplication',
    operatingSystem: ['iPadOS', 'macOS'],
    softwareRequirements: 'macOS 27 or newer for the downloadable DMG',
    softwareVersion: trendsRelease.version,
    datePublished: trendsRelease.datePublished,
    downloadUrl: trendsRelease.downloadUrl,
    url: pageUrl, codeRepository: 'https://github.com/senatov/mimiTrendsIOS',
    image: imageUrl,
    screenshot: trendsScreenshots.map(({src}) => new URL(src, pageUrl).href),
    programmingLanguage: 'Swift', description,
    offers: {'@type': 'Offer', price: '0', priceCurrency: 'EUR'},
    author: {'@type': 'Person', name: 'Iakov Senatov', url: 'https://www.linkedin.com/in/iakov-senatov-07060765/'}
};
$trends('script[type="application/ld+json"]').remove();
const structuredDataTag = `<script type="application/ld+json">${scriptJson(structuredData)}</script>`;
requiredElement('script[src="/analytics.js"][defer]').before(navigatorSnapshotTag + structuredDataTag);
const staticFallback = `<main class="seo-static-fallback">
    <h1>mimiTrendsIOS — Stock Market Radar for iPad and Mac</h1>
    <p>${escapeHtml(description)}</p>
    <p>The radar checks TradingView candidates against EIX observations and completed Yahoo minute candles. Review observed price moves and check announced insider trading plans for selected US tickers. EIX source data are fetched locally, not bundled or redistributed. No orders are placed.</p>
    <p>Choose Settings → Chart links to set the default site. <a href="https://github.com/senatov/mimiTrendsIOS/blob/main/Docs/ChartLinks.md">Read the chart guide</a>.</p>
    <p>The iPad App Store release is in preparation.</p>
    <p><a href="${escapeHtml(trendsRelease.downloadUrl)}">Download the Mac release</a> · <a href="https://github.com/senatov/mimiTrendsIOS">View the source code</a></p>
    <nav aria-label="Product pages"><a href="/">MiMiNavigator dual-pane file manager for Mac</a></nav>
</main>`;
requiredElement('app-root').html(staticFallback);
$trends('<meta name="trends-download">').attr('content', trendsRelease.downloadUrl).appendTo('head');
$trends('<meta name="trends-version">').attr('content', trendsRelease.version).appendTo('head');
$trends('<meta name="trends-release-url">').attr('content', trendsRelease.htmlUrl).appendTo('head');
await mkdir(trendsDirectory, {recursive: true});
await writeFile(trendsPath, $trends.html());
await unlink(browserShellPath);
console.log(`Rendered current release metadata: ${sourcePath}`);
console.log(`Rendered current release metadata: ${trendsPath}`);
console.log(`Updated release dates: ${sitemapPath}`);

const $sitemap = load(sitemap, {xml: true});
for (const location of $sitemap('url > loc').toArray()) {
    const url = new URL($sitemap(location).text().trim());
    const html = await readFile(join(outputDirectory, url.pathname, 'index.html'), 'utf8');
    const $page = load(html);
    const headings = $page('body h1');
    if (headings.length !== 1 || !headings.text().trim()) {
        throw new Error(`Expected one non-empty <h1> in the HTML body for ${url.href}; found ${headings.length}.`);
    }
}

const $home = load(navigatorHtml);
if ($home('app-root[ng-server-context="ssg"] main').length !== 1
    || $home('.seo-static-fallback').length
    || $home('link[rel="canonical"]').attr('href') !== 'https://miminavi.tech/'
    || $home('main a.mac-download-button[href^="https://github.com/"]').length !== 2
    || ['/photo-metadata', '/media-converter', '/cleanup', '/share-link', '/developers']
        .some(path => !$home(`main a[href="${path}"]`).length)) {
    throw new Error('Expected the prerendered Navigator page and its guide links in the homepage HTML.');
}

const homepageSectionLinks = $home('header nav.topnav a').toArray()
    .map(element => $home(element).attr('href'));
for (const section of ['features', 'preview', 'faq', 'download']) {
    if (!homepageSectionLinks.includes(`/#${section}`) || $home(`main section#${section} h2`).length === 0) {
        throw new Error(`Expected homepage navigation and readable content for #${section} in the prerendered HTML.`);
    }
}

const homeStructuredData = $home('script[type="application/ld+json"]').toArray()
    .map(element => JSON.parse($home(element).text()));
if (!homeStructuredData.some(data => [data['@type']].flat().includes('SoftwareApplication')
    && data.name === 'MiMiNavigator' && data.softwareVersion === navigatorRelease.version
    && data.description === $home('meta[name="description"]').attr('content'))) {
    throw new Error('Expected current MiMiNavigator structured data matching the homepage description.');
}
