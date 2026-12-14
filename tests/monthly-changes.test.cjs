const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/github/commits.js');

test('monthly activity uses UTC day boundaries, pagination and committer dates', async t => {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - 29);
    let params;
    t.mock.method(global, 'fetch', async url => {
        params = new URL(url).searchParams;
        return Response.json([{sha: '123456789', html_url: 'https://github.com/senatov/MiMiNavigator/commit/123456789',
            commit: {message: 'Fix file selection\n\nDetails', author: {date: 'old'}, committer: {date: date.toISOString()}}}]);
    });
    const res = {setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; }};
    await handler({method: 'GET', query: {period: 'month', page: '2'}}, res);
    assert.equal(params.get('since'), date.toISOString());
    assert.equal(params.get('page'), '2');
    assert.equal(res.data[0].message, 'Fix file selection');
    assert.equal(res.data[0].time, date.toISOString());
    await handler({method: 'GET', query: {}}, res);
    assert.equal(params.toString(), 'per_page=18');
    assert.equal(res.data[0].time, 'old');
    assert.equal(res.data[0].message, 'Fix file selection Details');
});
