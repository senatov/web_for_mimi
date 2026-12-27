//
//  download.js
//  web_for_mimi
//
//  Resolves a GitHub release asset without proxying the file.
//

const {fetchWithTimeout, sendUpstreamError} = require('../_utils');

const GITHUB_ACCEPT_HEADER = 'application/octet-stream';
const ASSET_ID_PATTERN = /^\d+$/;
const PROJECT_REPOSITORIES = Object.freeze({
    navigator: 'senatov/MiMiNavigator',
    trendsios: 'senatov/mimiTrendsIOS'
});
const REDIRECT_HOSTS = new Set(['github.com', 'objects.githubusercontent.com', 'media.githubusercontent.com']);

function repositoryFor(project) {
    return typeof project === 'string' && Object.hasOwn(PROJECT_REPOSITORIES, project)
        ? PROJECT_REPOSITORIES[project]
        : null;
}

function safeRedirectLocation(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && REDIRECT_HOSTS.has(url.hostname) ? url.href : null;
    } catch {
        return null;
    }
}

async function handler(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        res.status(405).json({error: 'Method not allowed'});
        return;
    }

    const assetID = typeof req.query.asset_id === 'string' ? req.query.asset_id : '';
    const project = typeof req.query.project === 'string' ? req.query.project : 'navigator';
    const repository = repositoryFor(project);
    if (!ASSET_ID_PATTERN.test(assetID)) {
        res.status(400).json({error: 'Invalid asset_id'});
        return;
    }
    if (!repository) {
        res.status(400).json({error: 'Unknown project'});
        return;
    }
    if (!process.env.GITHUB_TOKEN) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(503).json({error: 'Download service is not configured'});
        return;
    }

    const headers = {
        Accept: GITHUB_ACCEPT_HEADER,
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        'User-Agent': 'web_for_mimi'
    };

    try {
        const response = await fetchWithTimeout(
            `https://api.github.com/repos/${repository}/releases/assets/${assetID}`,
            {headers, redirect: 'manual'}
        );
        const location = response.headers.get('location');
        const redirectLocation = response.status === 302 && location ? safeRedirectLocation(location) : null;
        if (redirectLocation) {
            res.setHeader('Cache-Control', 'private, no-store');
            return res.redirect(302, redirectLocation);
        }
        return sendUpstreamError(res, new Error(`GitHub returned HTTP ${response.status}`), 'Unable to resolve release asset');
    } catch (error) {
        return sendUpstreamError(res, error, 'Unable to resolve release asset');
    }
}

module.exports = handler;
