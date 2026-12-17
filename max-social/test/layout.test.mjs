import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
const KITIMG = await loadImage('/home/claude/hi-live/static/images/rg-force-impulse-gundam-spec-ii-md.webp');
import { buildLayout, toSvg, drawCanvas, tableMeasure, numberTokens, MAX_H } from '../public/layout.js';
import { WIDTHS } from '../public/widths.js';
import { SAMPLES } from './samples.mjs';

GlobalFonts.registerFromPath('public/fonts/Inter_400Regular.ttf', 'Inter');
GlobalFonts.registerFromPath('public/fonts/Inter_500Medium.ttf', 'Inter');
const measure = tableMeasure(WIDTHS);

for (const [name, content] of Object.entries(SAMPLES)) {
  test(`layout ${name} has no errors and fits 4:5`, () => {
    const L = buildLayout(content, measure);
    assert.deepEqual(L.errors, []);
    assert.ok(L.height <= MAX_H && L.height >= 380, `height ${L.height}`);
    // svg backend via resvg
    const svg = toSvg(L);
    const r = new Resvg(svg, { fitTo: { mode: 'width', value: 1080 }, font: { fontFiles: ['public/fonts/Inter_400Regular.ttf', 'public/fonts/Inter_500Medium.ttf'], loadSystemFonts: false, defaultFontFamily: 'Inter' } });
    const png = r.render().asPng();
    fs.writeFileSync(`test/out/${name}-svg.png`, png);
    // canvas backend
    const scale = 1080 / 380;
    const cv = createCanvas(1080, Math.round(L.height * scale));
    if (name === 'kitpic') { L.images = { [content.data.image]: KITIMG }; }
    drawCanvas(L, cv.getContext('2d'), scale, globalThis.Path2D || (await_path2d()));
    fs.writeFileSync(`test/out/${name}-canvas.png`, cv.toBuffer('image/png'));
    console.log(name, 'height', L.height, 'png px', 1080, Math.round(L.height * scale));
  });
}
import * as napi from '@napi-rs/canvas';
function await_path2d() { return napi.Path2D; }

test('too long text is rejected, not cut', () => {
  const bad = structuredClone(SAMPLES.didyouknow);
  bad.data.rows[1].text = 'Noxious liquid substances carried in bulk by sea in tankers';
  const L = buildLayout(bad, measure);
  assert.ok(L.errors.some((e) => e.includes('too long')));
});
test('too tall is rejected', () => {
  const bad = structuredClone(SAMPLES.didyouknow);
  for (let i = 0; i < 4; i++) bad.data.rows.push({ key: 'X', text: 'More' });
  const L = buildLayout(bad, measure);
  assert.ok(L.errors.length >= 1);
});
test('caption rules', () => {
  const bad = structuredClone(SAMPLES.timeline);
  bad.caption = 'Get it at https://navigator-isle.github.io/ now';
  assert.ok(buildLayout(bad, measure).errors.some((e) => e.includes('navigator-isle')));
  bad.caption = 'https://play.google.com/apps/internaltest/123 Share with your crew';
  assert.ok(buildLayout(bad, measure).errors.some((e) => e.includes('internal test')));
});
test('numberTokens', () => {
  const t = numberTokens(SAMPLES.keyfacts);
  assert.ok(t.includes('2006') && t.includes('33%') && t.includes('5'));
});
