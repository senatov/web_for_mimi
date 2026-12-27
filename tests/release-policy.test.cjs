const assert = require('node:assert/strict');
const {test} = require('node:test');
const {
    FINAL_MACOS_26_RELEASE_TAG,
    navigatorMacOSRequirement,
    parseNavigatorVersion
} = require('../shared/release-policy.cjs');

test('Navigator version policy accepts the final macOS 26 release and later four-part releases', () => {
    assert.equal(FINAL_MACOS_26_RELEASE_TAG, 'v0.9.1.2');
    assert.equal(navigatorMacOSRequirement('v0.9.1.2'), 26);
    assert.equal(navigatorMacOSRequirement('0.9.1.2'), 26);
    assert.equal(navigatorMacOSRequirement('v0.9.1.3'), 27);
    assert.equal(navigatorMacOSRequirement('v1.0.0.0'), 27);
    assert.deepEqual(parseNavigatorVersion('v0.9.1.3'), [0, 9, 1, 3]);
});

test('Navigator version policy rejects malformed and prerelease tags', () => {
    for (const version of ['v1.0.0', 'v0.9.1.2-beta', 'latest', '', null, 'v0.9.1']) {
        assert.equal(navigatorMacOSRequirement(version), null, String(version));
        assert.equal(parseNavigatorVersion(version), null, String(version));
    }
});
