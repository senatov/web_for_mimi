//
//  commits.js
//  web_for_mimi
//
//  Vercel serverless function for loading recent product commits.
//

const {fetchWithTimeout, readJson, sendUpstreamError} = require('../_utils');

const GITHUB_ACCEPT_HEADER = 'application/vnd.github+json';
const PROJECT_REPOSITORIES = Object.freeze({
    navigator: 'senatov/MiMiNavigator',
    trendsios: 'senatov/mimiTrendsIOS'
});

function repositoryFor(project) {
    return typeof project === 'string' && Object.hasOwn(PROJECT_REPOSITORIES, project)
        ? PROJECT_REPOSITORIES[project]
        : null;
}

async function handler(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        res.status(405).json({error: 'Method not allowed'});
        return;
    }

    const project = typeof req.query.project === 'string' ? req.query.project : 'navigator';
    const repository = repositoryFor(project);
    if (!repository) {
        res.status(400).json({error: 'Unknown project'});
        return;
    }

    const monthly = req.query.period === 'month' && project === 'navigator';
    const page = Number(req.query.page || 1);
    if (monthly && (!Number.isSafeInteger(page) || page < 1 || page > 100)) {
        res.status(400).json({error: 'Invalid page'});
        return;
    }

    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 29);
    const query = monthly ? `per_page=50&page=${page}&since=${since.toISOString()}` : 'per_page=18';
    const headers = {
        Accept: GITHUB_ACCEPT_HEADER,
        'User-Agent': 'web_for_mimi'
    };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    try {
        const response = await fetchWithTimeout(`https://api.github.com/repos/${repository}/commits?${query}`, {headers});
        if (!response.ok) {
            const fallbackCommits = monthly ? [] : await loadFallbackCommits(headers, repository);
            if (fallbackCommits.length > 0) {
                // Fallback data must not hide an upstream outage behind a fresh cache entry.
                res.setHeader('Cache-Control', 'no-store');
                return res.status(200).json(fallbackCommits);
            }
            return sendUpstreamError(res, new Error(`GitHub returned HTTP ${response.status}`), 'Unable to load commits');
        }

        const payload = await readJson(response);
        if (!Array.isArray(payload)) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(502).json({error: 'Unexpected GitHub commits response format'});
        }

        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
        return res.status(200).json(mapCommits(payload, monthly));
    } catch (error) {
        return sendUpstreamError(res, error, 'Unable to load commits');
    }
}

async function loadFallbackCommits(headers, repository) {
    const releaseResponse = await fetchWithTimeout(`https://api.github.com/repos/${repository}/releases/latest`, {headers});
    if (releaseResponse.ok) {
        const release = await readJson(releaseResponse);
        const compareUrl = extractCompareApiUrl(typeof release?.body === 'string' ? release.body : '', repository);
        if (compareUrl) {
            const compareResponse = await fetchWithTimeout(compareUrl, {headers});
            if (compareResponse.ok) {
                const comparePayload = await readJson(compareResponse);
                if (Array.isArray(comparePayload?.commits)) {
                    return mapCommits([...comparePayload.commits].reverse()).slice(0, 18);
                }
            }
        }
    }

    const repositoryResponse = await fetchWithTimeout(`https://api.github.com/repos/${repository}`, {headers});
    if (!repositoryResponse.ok) return [];
    const repositoryPayload = await readJson(repositoryResponse);
    if (typeof repositoryPayload?.default_branch !== 'string' || !repositoryPayload.default_branch) return [];

    const branchResponse = await fetchWithTimeout(
        `https://api.github.com/repos/${repository}/branches/${encodeURIComponent(repositoryPayload.default_branch)}`,
        {headers}
    );
    if (!branchResponse.ok) return [];
    const branch = await readJson(branchResponse);
    return branch?.commit ? mapCommits([branch.commit]) : [];
}

function extractCompareApiUrl(body, repository) {
    if (!body) return null;
    const escapedRepository = repository.replace('/', '\\/');
    const match = body.match(new RegExp(`github\\.com\\/${escapedRepository}\\/compare\\/([^\\s)]+)`, 'i'));
    if (!match) return null;

    // Only simple tags/SHAs and one base...head refspec are accepted. This
    // prevents release-note text from changing the API path or adding query data.
    const ref = match[1];
    if (!/^[A-Za-z0-9._-]+(?:\.\.\.[A-Za-z0-9._-]+)?$/.test(ref)) return null;
    return `https://api.github.com/repos/${repository}/compare/${encodeURIComponent(ref)}`;
}

function mapCommits(commits, monthly = false) {
    return commits
        .filter(commit => typeof commit?.sha === 'string'
            && typeof commit.html_url === 'string'
            && typeof commit.commit?.message === 'string')
        .map(commit => ({
            hash: commit.sha,
            shortHash: commit.sha.slice(0, 8),
            url: commit.html_url,
            message: (monthly ? commit.commit.message.split('\n')[0] : commit.commit.message).replace(/\s+/g, ' ').trim(),
            time: (monthly ? commit.commit.committer?.date : commit.commit.author?.date) || ''
        }));
}

module.exports = handler;
