import {readFileSync, writeFileSync} from 'node:fs';

const manifest = new URL('../src/app/pages/trends/trends-screenshots.json', import.meta.url);
const original = readFileSync(manifest, 'utf8');
const slides: {src: string; width: number; height: number}[] = JSON.parse(original);
for (const slide of slides) {
    if (!/^\/images\/trends\/\d{2,3}\.png$/.test(slide.src)) throw new Error(slide.src);
    const png = readFileSync(new URL('../public' + slide.src, import.meta.url));
    if (png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.toString('ascii', 12, 16) !== 'IHDR') {
        throw new Error('Invalid PNG header in ' + slide.src);
    }
    slide.width = png.readUInt32BE(16);
    slide.height = png.readUInt32BE(20);
    if (Math.min(slide.width, slide.height) < 1200) throw new Error('Use a full-resolution capture for ' + slide.src);
}
const updated = JSON.stringify(slides, null, 2) + '\n';
if (updated !== original) {
    if (process.argv.includes('--check')) throw new Error('Run npm run screenshots:trends to refresh image dimensions');
    writeFileSync(manifest, updated);
}
