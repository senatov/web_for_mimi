import screenshots from './trends-screenshots.json';

const pageUrl = 'https://miminavi.tech/mimitrendsios';
export const trendsRepositoryUrl = 'https://github.com/senatov/mimiTrendsIOS';
const iconUrl = 'https://miminavi.tech/images/trends/AppIcon-1024.png';
const title = 'mimiTrendsIOS — Stock Market Radar for iPad and Mac';
const description = 'Explore statistical price-movement signals, compare quotes and inspect disclosed insider purchase plans. An educational market-data demonstration for macOS 27+ and iPad.';

function readObject(element: HTMLScriptElement): Record<string, unknown> {
        try {
                const value: unknown = JSON.parse(element.text);
                return value && typeof value === 'object' && !Array.isArray(value)
                    ? value as Record<string, unknown>
                    : {};
        } catch {
                return {};
        }
}

export function applyTrendsMetadata(
        document: Document,
        latestVersion: string,
        latestDmgUrl: string,
        datePublished?: string
): void {
        document.title = title;
        const metas: Array<['name' | 'property', string, string]> = [
                ['name', 'description', description],
                ['name', 'application-name', 'mimiTrendsIOS'],
                ['name', 'apple-mobile-web-app-title', 'mimiTrendsIOS'],
                ['property', 'og:site_name', 'mimiTrendsIOS'],
                ['property', 'og:title', title],
                ['property', 'og:description', description],
                ['property', 'og:url', pageUrl],
                ['property', 'og:image', iconUrl],
                ['property', 'og:image:alt', 'mimiTrendsIOS application icon'],
                ['property', 'og:image:width', '1024'],
                ['property', 'og:image:height', '1024'],
                ['property', 'og:image:type', 'image/png'],
                ['name', 'twitter:title', title],
                ['name', 'twitter:description', description],
                ['name', 'twitter:image', iconUrl],
                ['name', 'twitter:image:alt', 'mimiTrendsIOS application icon']
        ];
        for (const [attribute, key, content] of metas) {
                document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)?.setAttribute('content', content);
        }
        document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', pageUrl);
        document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute('href', '/images/trends/AppIcon-1024.png');

        const scripts = Array.from(document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]'));
        let structuredDataElement = scripts.find(element => {
                const data = readObject(element);
                return data['@type'] === 'SoftwareApplication' && data['name'] === 'mimiTrendsIOS';
        });
        const existing = structuredDataElement ? readObject(structuredDataElement) : {};

        if (!structuredDataElement) {
                structuredDataElement = document.createElement('script');
                structuredDataElement.type = 'application/ld+json';
                document.head.appendChild(structuredDataElement);
        }
        for (const element of scripts) {
                if (element !== structuredDataElement) element.remove();
        }

        const structuredData = {
                ...existing,
                '@context': 'https://schema.org',
                '@type': 'SoftwareApplication',
                name: 'mimiTrendsIOS',
                applicationCategory: 'FinanceApplication',
                operatingSystem: ['iPadOS', 'macOS'],
                softwareRequirements: 'macOS 27 or newer for the downloadable DMG',
                ...(latestVersion === 'Latest release' ? {} : {softwareVersion: latestVersion}),
                ...(datePublished ? {datePublished: datePublished.slice(0, 10)} : {}),
                url: pageUrl,
                downloadUrl: latestDmgUrl,
                codeRepository: trendsRepositoryUrl,
                image: iconUrl,
                screenshot: screenshots.map(screenshot => `https://miminavi.tech${screenshot.src}`),
                programmingLanguage: 'Swift',
                description
        };
        structuredDataElement.text = JSON.stringify(structuredData)
            .replace(/</g, '\\u003c')
            .replace(/\u2028/g, '\\u2028')
            .replace(/\u2029/g, '\\u2029');
}
