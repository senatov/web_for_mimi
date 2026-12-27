const assert = require('node:assert/strict');
const {afterEach, test} = require('node:test');
const releaseHandler = require('../api/github/release.js');

const originalFetch = global.fetch;
const originalConsoleError = console.error;
afterEach(() => {
    global.fetch = originalFetch;
    console.error = originalConsoleError;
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
        }
    };
}

test('an invalid Navigator tag fails closed instead of serving it to macOS 26', async () => {
    global.fetch = async () => ({
        ok: true,
        json: async () => ({tag_name: 'v1.0.0', assets: []})
    });
    const response = responseDouble();
    await releaseHandler({method: 'GET', query: {project: 'navigator', channel: 'latest', macos: '26'}}, response);
    assert.equal(response.statusCode, 502);
    assert.equal(response.body.error, 'Invalid Navigator release version');
    assert.equal(response.headers['Cache-Control'], 'no-store');
});

test('inherited object keys are not accepted as repository names', async () => {
    let called = false;
    global.fetch = async () => {
        called = true;
        throw new Error('must not fetch');
    };
    for (const project of ['__proto__', 'constructor', 'toString']) {
        const response = responseDouble();
        await releaseHandler({method: 'GET', query: {project}}, response);
        assert.equal(response.statusCode, 400);
        assert.equal(response.body.error, 'Unknown project');
    }
    assert.equal(called, false);
});

test('upstream errors do not expose response bodies or cacheable error responses', async () => {
    console.error = () => {};
    global.fetch = async () => ({
        ok: false,
        status: 500,
        text: async () => 'private upstream detail'
    });
    const response = responseDouble();
    await releaseHandler({method: 'GET', query: {project: 'navigator', channel: 'latest'}}, response);
    assert.equal(response.statusCode, 502);
    assert.deepEqual(response.body, {error: 'Unable to load latest release'});
    assert.equal(response.headers['Cache-Control'], 'no-store');
    assert.doesNotMatch(JSON.stringify(response.body), /private upstream detail/);
});
