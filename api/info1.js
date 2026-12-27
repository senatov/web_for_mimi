const {parse} = require('node-html-parser');
const {fetchWithTimeout, readText} = require('./_utils');

const SOURCE_URL = 'https://www.wallstreet-online.de/statistik/top-aktien-performance';
const PERIODS = {
    '1d': 'performance1d',
    '7d': 'performance7d',
    '30d': 'performance30d',
    '1y': 'performance365d'
};

function germanNumber(value) {
    const normalized = value.replace(/\s/g, '').replace(/\./g, '').replace(',', '.').replace('%', '');
    if (!normalized) return null;
    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
}

function parsePerformancePage(html) {
    const root = parse(html);
    const periods = {};

    for (const [period, className] of Object.entries(PERIODS)) {
        const stocks = [];
        const rows = root.querySelectorAll(`.tabpane.${className} table.t-data tbody tr`);
        for (const row of rows) {
            const cells = row.children.filter(cell => cell.tagName === 'TD');
            if (cells.length < 9) continue; // The source also has mobile-only detail rows.

            const nameLink = cells[2].querySelectorAll('a')
                .find(link => link.getAttribute('href')?.startsWith('/aktien/'));
            const rank = Number.parseInt(cells[0].text.trim(), 10);
            const name = nameLink?.text.trim() || '';
            if (!name || !Number.isInteger(rank)) continue;

            stocks.push({
                rank,
                name,
                url: new URL(nameLink.getAttribute('href'), SOURCE_URL).href,
                isNew: cells[1].text.includes('Neu!'),
                price: germanNumber(cells[3].text),
                performance1dPercent: germanNumber(cells[4].text),
                performance7dPercent: germanNumber(cells[7].text),
                performance30dPercent: germanNumber(cells[6].text),
                performance1yPercent: germanNumber(cells[8].text)
            });
        }

        if (stocks.length === 0) {
            throw new Error(`Missing source table: ${period}`);
        }
        periods[period] = stocks;
    }

    return periods;
}

let pendingPeriodsRequest = null;

async function loadPeriods() {
    if (!pendingPeriodsRequest) {
        pendingPeriodsRequest = (async () => {
            const upstream = await fetchWithTimeout(SOURCE_URL, {
                timeoutMs: 12_000,
                headers: {'User-Agent': 'Mozilla/5.0 (compatible; MiMiInfo1/1.0)'}
            });
            if (!upstream.ok) throw new Error(`Source returned HTTP ${upstream.status}`);
            return parsePerformancePage(await readText(upstream, 2 * 1024 * 1024));
        })().finally(() => {
            pendingPeriodsRequest = null;
        });
    }
    return pendingPeriodsRequest;
}

async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');

    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({error: 'Method not allowed'});
    }

    try {
        const periods = await loadPeriods();
        return res.status(200).json({
            source: SOURCE_URL,
            generatedAt: new Date().toISOString(),
            periods
        });
    } catch (error) {
        console.error('Unable to generate /info1 JSON:', error);
        return res.status(502).json({error: 'Unable to load current stock performance data'});
    }
}

module.exports = handler;
module.exports.parsePerformancePage = parsePerformancePage;
