import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToRgb, rgbToHex, rgbToOklch, contrastRatio, harmony } from '../src/lib/engines/colorScience.js';

test('hex conversion round trips',()=>{assert.equal(rgbToHex(hexToRgb('#3B82F6')),'#3B82F6');});
test('blue OKLCh reference stays in tolerance',()=>{const [L,C,h]=rgbToOklch(hexToRgb('#3B82F6'));assert.ok(Math.abs(L-.6232)<.003);assert.ok(Math.abs(C-.1883)<.004);assert.ok(Math.abs(h-259.8)<.5);});
test('black and white contrast',()=>assert.ok(Math.abs(contrastRatio('#000000','#FFFFFF')-21)<1e-9));
test('triadic harmony returns three hues',()=>assert.equal(harmony(30,'triadic').length,3));
