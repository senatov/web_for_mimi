const {load} = require('cheerio');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function pngSize(relativePath) {
    const file = fs.openSync(path.join(root, 'public', 'images', relativePath), 'r');
    try {
        const header = Buffer.alloc(24);
        assert.equal(fs.readSync(file, header, 0, header.length, 0), header.length, relativePath);
        assert.equal(header.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', relativePath);
        assert.equal(header.subarray(12, 16).toString(), 'IHDR', relativePath);
        return [header.readUInt32BE(16), header.readUInt32BE(20)];
    } finally {
        fs.closeSync(file);
    }
}

function checkImages(images) {
    assert.ok(images.length > 0, 'gallery must contain screenshots');
    const seen = new Set();
    for (const [file, width, height] of images) {
        assert.ok(!seen.has(file), `duplicate gallery image: ${file}`);
        seen.add(file);
        assert.deepEqual(pngSize(file), [Number(width), Number(height)], file);
    }
}

test('Navigator gallery dimensions match the PNG files', () => {
    const source = fs.readFileSync(path.join(root, 'src/app/pages/navigator/navigator-gallery.ts'), 'utf8');
    const images = [...source.matchAll(/\['(navigator\/gallery\/\d+\.png)',\s*'[^']+',\s*(\d+),\s*(\d+)\]/g)]
        .map(([, file, width, height]) => [file, width, height]);
    checkImages(images);
    const galleryFiles = fs.readdirSync(path.join(root, 'public/images/navigator/gallery'))
        .filter(file => /^\d+\.png$/.test(file) && file !== '000.png')
        .map(file => `navigator/gallery/${file}`).sort();
    assert.deepEqual(images.map(([file]) => file).sort(), galleryFiles, 'all published Navigator screenshots appear in the gallery');
});

test('static screenshot metadata and guide dimensions match their PNG files', () => {
    const home = load(fs.readFileSync(path.join(root, 'src/index.html'), 'utf8'));
    const meta = key => home(`meta[property="og:image${key}"]`).attr('content');
    const image = meta('');
    assert.match(image, /^https:\/\/miminavi\.tech\/images\//);
    assert.deepEqual(pngSize(image.slice('https://miminavi.tech/images/'.length)),
        [Number(meta(':width')), Number(meta(':height'))]);

    const guide = load(fs.readFileSync(path.join(root, 'public/share-link/index.html'), 'utf8'));
    const screenshot = guide('figure img[src^="/images/"][src$=".png"]');
    assert.equal(screenshot.length, 1);
    assert.ok(screenshot.attr('alt')?.trim());
    assert.deepEqual(pngSize(screenshot.attr('src').slice('/images/'.length)),
        [Number(screenshot.attr('width')), Number(screenshot.attr('height'))]);
});

test('mimiTrends gallery includes every numbered PNG in order and uses its actual dimensions', () => {
    const screenshots = require('../src/app/pages/trends/trends-screenshots.json');
    const images = screenshots.map(({src, width, height}) => [src.replace('/images/', ''), width, height]);
    checkImages(images);

    const galleryFiles = fs.readdirSync(path.join(root, 'public/images/trends'))
        .filter(file => /^\d+\.png$/.test(file))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    assert.deepEqual(images.map(([file]) => file), galleryFiles.map(file => `trends/${file}`));
    const redirects = require('../vercel.json').redirects;
    screenshots.forEach(({src}, index) => {
        assert.equal(parseInt(galleryFiles[index], 10), index + 1);
        assert.ok(!redirects.some(rule => rule.source === src), src);
    });
});

test('drop target example links to the full SwiftUI rendering with the correct aspect ratio', () => {
    const page = load(fs.readFileSync(path.join(root, 'public/whats-new/index.html'), 'utf8'));
    const image = page('.drop-target-example img');
    assert.equal(image.length, 1);
    assert.ok(image.attr('alt')?.trim());
    assert.equal(image.parent('a').attr('href'), image.attr('src'));
    assert.deepEqual(pngSize(image.attr('src').slice('/images/'.length)),
        [Number(image.attr('width')), Number(image.attr('height'))]);
});

test('Navigator 0.9.3.0 highlights link to the original menu and settings screenshots', () => {
    const page = load(fs.readFileSync(path.join(root, 'public/whats-new/index.html'), 'utf8'));
    for (const name of ['quick-actions', 'finder-tags', 'window-materials']) {
        const file = 'navigator/' + name + '.png';
        const image = page(`[data-day="2026-12-16"] img[src="/images/${file}"]`);
        assert.equal(image.length, 1, file);
        assert.equal(image.parent('a').attr('href'), image.attr('src'));
        assert.ok(image.attr('alt')?.trim());
        assert.deepEqual(pngSize(file), [Number(image.attr('width')), Number(image.attr('height'))]);
    }
});
