const assert = require('node:assert/strict');
const {test} = require('node:test');
const {extractReleaseNoteSections, extractReleaseSummary} = require('../src/app/pages/navigator/navigator-release-notes.ts');

test('Navigator v0.9.3.4 keeps the introduction and recent builds', () => {
    const body = `# MiMiNavigator v0.9.3.4

Distinct file-format icons.
Requires macOS 27 or later.

## Changed
- Icons
- Guides

## Also included in recent builds
- Setup
- Open With
- GIF conversion
- Context menus`;
    assert.equal(extractReleaseSummary(body), 'Distinct file-format icons. Requires macOS 27 or later.');
    assert.deepEqual(extractReleaseNoteSections(body), [
        {title: 'Changed', items: ['Icons', 'Guides']},
        {title: 'Also included in recent builds', items: ['Setup', 'Open With', 'GIF conversion', 'Context menus']}
    ]);
});

test('dated notes without an introduction do not repeat the first item', () => {
    const body = '## Also included since May\n- Preview\n---\n## Changed\n- Older';
    assert.equal(extractReleaseSummary(body), '');
    assert.deepEqual(extractReleaseNoteSections(body), [{title: 'Also included since May', items: ['Preview']}]);
});
