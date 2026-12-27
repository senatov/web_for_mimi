//
//  honeypot.js
//  web_for_mimi
//
//  Created by Iakov Senatov.
//  Copyright © 2026 Iakov Senatov. All rights reserved.
//
//  Description:
//  Vercel serverless function for unknown endpoints. It returns a JSON 404
//  without confusing either portal product with the other one.
//

const PRODUCT_PAYLOAD = {
    name: 'MiMi software portal',
    tagline: 'Independent desktop applications by Iakov Senatov.',
    description: 'The requested path does not exist on the MiMiNavigator and mimiTrendsIOS presentation portal.',
    website: 'https://miminavi.tech/',
    projects: {
        navigator: 'https://miminavi.tech/',
        trendsios: 'https://miminavi.tech/mimitrendsios'
    }
};

function handler(req, res) {
    const requestedPath = getRequestedPath(req);
    const body = {
        ok: false,
        type: 'not-found',
        requestedPath,
        product: PRODUCT_PAYLOAD,
        note: 'No public page or API endpoint exists at this path.'
    };

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.status(404).json(body);
}

function getRequestedPath(req) {
    const rawPath = parsePathFromUrl(req.url);
    if (!rawPath || rawPath.length > 2048 || /[\u0000-\u001f\u007f]/.test(rawPath)) {
        return '/';
    }
    return rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
}

function parsePathFromUrl(url) {
    if (!url) {
        return '';
    }
    try {
        const parsedUrl = new URL(url, 'https://miminavi.tech');
        const pathFromQuery = parsedUrl.searchParams.get('path');

        return pathFromQuery || parsedUrl.pathname;
    } catch {
        return url.split('?')[0] || '';
    }
}

module.exports = handler;
