//
//  release.js
//  web_for_mimi
//
//  Vercel serverless function for loading the latest product release.
//

const {fetchWithTimeout, readJson, sendUpstreamError} = require('../_utils');
const {
    FINAL_MACOS_26_RELEASE_TAG,
    navigatorMacOSRequirement
} = require('../../shared/release-policy.cjs');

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

function validRelease(release) {
    return release && typeof release === 'object' && typeof release.tag_name === 'string' && release.tag_name.length > 0;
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

    const macOSParameter = req.query.macos;
    if (macOSParameter !== undefined
        && (typeof macOSParameter !== 'string' || !/^\d+$/.test(macOSParameter) || Number(macOSParameter) < 26)) {
        res.status(400).json({error: 'Invalid macOS version'});
        return;
    }

    const headers = {
        Accept: GITHUB_ACCEPT_HEADER,
        'User-Agent': 'web_for_mimi'
    };

    // A native updater may confirm an offer long after the panel first appeared.
    const updater = project === 'navigator' && (macOSParameter !== undefined || req.query.channel !== 'latest');
    if (updater) {
        headers['Cache-Control'] = 'no-cache';
        res.setHeader('Cache-Control', 'private, no-store');
    }

    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    try {
        const response = await fetchWithTimeout(`https://api.github.com/repos/${repository}/releases/latest`, {headers});
        if (!response.ok) {
            return sendUpstreamError(res, new Error(`GitHub returned HTTP ${response.status}`), 'Unable to load latest release');
        }

        let release = await readJson(response);
        if (!validRelease(release)) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(502).json({error: 'Invalid GitHub release response'});
        }

        if (project === 'navigator') {
            const requirement = navigatorMacOSRequirement(release.tag_name);
            if (requirement === null) {
                res.setHeader('Cache-Control', 'no-store');
                return res.status(502).json({error: 'Invalid Navigator release version'});
            }

            if (requirement > 26) {
                const requestedMacOS = macOSParameter === undefined ? null : Number(macOSParameter);
                const isCurrentClient = req.query.channel === 'latest';
                if (!isCurrentClient || (macOSParameter !== undefined && requestedMacOS < 27)) {
                    const compatibleResponse = await fetchWithTimeout(
                        `https://api.github.com/repos/${repository}/releases/tags/${FINAL_MACOS_26_RELEASE_TAG}`,
                        {headers}
                    );
                    if (!compatibleResponse.ok) {
                        res.setHeader('Cache-Control', 'no-store');
                        return res.status(503).json({error: 'Compatible macOS 26 release is unavailable'});
                    }
                    const compatibleRelease = await readJson(compatibleResponse);
                    if (!validRelease(compatibleRelease)
                        || (navigatorMacOSRequirement(compatibleRelease.tag_name) || 27) > 26) {
                        res.setHeader('Cache-Control', 'no-store');
                        return res.status(503).json({error: 'Compatible macOS 26 release is unavailable'});
                    }
                    release = compatibleRelease;
                }
            }
        }

        const assets = Array.isArray(release.assets) ? release.assets : [];
        if (!updater) res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
        return res.status(200).json({...release, assets});
    } catch (error) {
        return sendUpstreamError(res, error, 'Unable to load latest release');
    }
}

module.exports = handler;
