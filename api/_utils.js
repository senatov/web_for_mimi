'use strict';

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

async function fetchWithTimeout(url, options = {}) {
    const {timeoutMs = DEFAULT_TIMEOUT_MS, ...fetchOptions} = options;
    return fetch(url, {
        ...fetchOptions,
        signal: AbortSignal.timeout(timeoutMs)
    });
}

async function readText(response, maxBytes = DEFAULT_MAX_RESPONSE_BYTES) {
    if (!response.body || typeof response.body.getReader !== 'function') {
        const text = await response.text();
        if (text.length > maxBytes) throw new Error('Upstream response is too large');
        return text;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = '';
    try {
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > maxBytes) {
                await reader.cancel();
                throw new Error('Upstream response is too large');
            }
            text += decoder.decode(value, {stream: true});
        }
        text += decoder.decode();
        return text;
    } finally {
        reader.releaseLock?.();
    }
}

async function readJson(response, maxBytes = DEFAULT_MAX_RESPONSE_BYTES) {
    // Small test doubles and some Vercel response wrappers only expose json().
    if ((!response.body || typeof response.body.getReader !== 'function') && typeof response.json === 'function') {
        return response.json();
    }
    return JSON.parse(await readText(response, maxBytes));
}

function sendUpstreamError(res, error, message = 'Upstream request failed') {
    const detail = error instanceof Error ? error.message : 'Unknown upstream error';
    console.error(`[api] ${message}: ${detail}`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({error: message});
}

module.exports = {
    DEFAULT_TIMEOUT_MS,
    fetchWithTimeout,
    readJson,
    readText,
    sendUpstreamError
};
