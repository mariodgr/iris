// node prueba.mjs: comprueba las cuentas de color con valores de referencia
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const f = readFileSync(new URL('iris.js', import.meta.url), 'utf8'), trozo = f.slice(f.indexOf('const rad ='), f.indexOf('/* ---------- 2.'));
const { oklch, color, hex, lectura, cabe, ver, VISTA } = new Function(`${trozo}; return { oklch, color, hex, lectura, cabe, ver, VISTA };`)();
assert.equal(hex(color(1, 0, 0)), '#FFFFFF'); assert.equal(hex(color(0, 0, 0)), '#000000');
for (const [L, C, h, x] of [[.62796, .25768, 29.234, '#FF0000'], [.86644, .29483, 142.495, '#00FF00'], [.45201, .31321, 264.052, '#0000FF']]) assert.equal(hex(oklch(L, C, h).map(v => Math.min(1, Math.max(0, v)))), x);
assert.deepEqual(lectura([1, 1, 1]).map(String), ['#000', '21']); assert.equal(Math.round(lectura([0, 0, 0])[1]), 21);
for (let h = 0; h < 360; h += 3) for (const L of [.16, .5, .72, .97]) assert.ok(cabe(color(L, .21, h)));
for (const m of Object.values(VISTA)) assert.ok(ver([1, 1, 1], m).every(v => Math.abs(v - 1) < .001));   // el blanco sigue siendo blanco
console.log('Todo bien');
