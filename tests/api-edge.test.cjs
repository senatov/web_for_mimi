const assert = require('node:assert/strict');
const {afterEach, test} = require('node:test');
const downloadHandler = require('../api/github/download.js');
const honeypotHandler = require('../api/honeypot.js');

const originalFetch = global.fetch;
const originalToken = process.env.GITHUB_TOKEN;
const originalConsoleError = console.error;
afterEach(() => {
    global.fetch = originalFetch;
    console.error = originalConsoleError;
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
});

function responseDouble() {
    return {
        headers: {},
        setHeader(name, value) {
            this.headers[name] = value;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
        redirect(code, location) {
            this.statusCode = code;
            this.location = location;
            return this;
        }
    };
}

test('download redirects only to approved GitHub hosts', async () => {
    process.env.GITHUB_TOKEN = 'test-token';
    global.fetch = async () => ({
        status: 302,
        headers: new Headers({location: 'https://objects.githubusercontent.com/signed-asset'})
    });
    const response = responseDouble();
    await downloadHandler({method: 'GET', query: {asset_id: '123', project: 'navigator'}}, response);
    assert.equal(response.statusCode, 302);
    assert.equal(response.location, 'https://objects.githubusercontent.com/signed-asset');
});

test('download rejects an unapproved redirect and does not expose upstream details', async () => {
    process.env.GITHUB_TOKEN = 'test-token';
    console.error = () => {};
    global.fetch = async () => ({
        status: 302,
        headers: new Headers({location: 'https://example.com/not-github'})
    });
    const response = responseDouble();
    await downloadHandler({method: 'GET', query: {asset_id: '123', project: 'navigator'}}, response);
    assert.equal(response.statusCode, 502);
    assert.equal(response.location, undefined);
    assert.deepEqual(response.body, {error: 'Unable to resolve release asset'});
});

test('404 responses are not cacheable and invalid reflected paths are bounded', () => {
    const response = responseDouble();
    honeypotHandler({url: '/api/honeypot?path=/new-route', method: 'GET'}, response);
    assert.equal(response.headers['Cache-Control'], 'no-store');
    assert.equal(response.body.requestedPath, '/new-route');

    const longResponse = responseDouble();
    honeypotHandler({url: `/api/honeypot?path=${'a'.repeat(3000)}`, method: 'GET'}, longResponse);
    assert.equal(longResponse.body.requestedPath, '/');
});
