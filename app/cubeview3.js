import { facelets } from './cube3.js';

export const COLORS3 = Object.freeze({ U: '#efcd53', D: '#faf9f5', F: '#54a487', B: '#6089cf', R: '#db7161', L: '#eeab5b' });
const point = (q, u, v) => [0, 1].map(i => q[0][i] * (1 - u) * (1 - v) + q[1][i] * u * (1 - v) + q[2][i] * u * v + q[3][i] * (1 - u) * v);
const face = (f, name, quad) => f[name].map((color, index) => {
  const u = index % 3 / 3, v = Math.floor(index / 3) / 3;
  const points = [[u, v], [u + 1 / 3, v], [u + 1 / 3, v + 1 / 3], [u, v + 1 / 3]].map(([a, b]) => point(quad, a, b).map(n => n.toFixed(2)).join(',')).join(' ');
  return `<polygon data-sticker="${name}-${index}" data-color="${color}" points="${points}" fill="${COLORS3[color]}" stroke="#29463b" stroke-width="1" stroke-linejoin="round"/>`;
}).join('');
const square = (x, y, side) => [[x, y], [x + side, y], [x + side, y + side], [x, y + side]];
const text = (x, y, label, size = 14) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${size}" fill="#526b60">${label}</text>`;

/** Actual 3×3 stickers, plus an above view that exposes rear/left corner
 * orientation. The surrounding strips are adjacent top rows, not extra faces.
 */
export function cubeSVG3(state, { size = 460, net = false } = {}) {
  const f = facelets(state);
  if (net) {
    const positions = { U: [70, 4], L: [4, 70], F: [70, 70], R: [136, 70], B: [202, 70], D: [70, 136] };
    return `<svg class="cube3-diagram" width="${size}" style="width:${size}px;max-width:100%;height:auto" viewBox="0 0 268 202" role="img" aria-label="3 by 3 cube, all six faces viewed from outside">${Object.entries(positions).map(([name, [x, y]]) => face(f, name, square(x, y, 60)) + text(x + 30, y + 35, name)).join('')}</svg>`;
  }
  const main = [['U', [[93, 17], [171, 60], [93, 105], [15, 60]]], ['F', [[15, 60], [93, 105], [93, 202], [15, 155]]], ['R', [[93, 105], [171, 60], [171, 155], [93, 202]]]];
  const strips = [
    ['B', [2, 1, 0], (i) => [227 + 24 * i, 43, 24, 12]],
    ['R', [2, 1, 0], (i) => [299, 55 + 24 * i, 12, 24]],
    ['F', [0, 1, 2], (i) => [227 + 24 * i, 127, 24, 12]],
    ['L', [0, 1, 2], (i) => [215, 55 + 24 * i, 12, 24]],
  ];
  const top = face(f, 'U', square(227, 55, 72));
  const sides = strips.map(([name, indices, location]) => indices.map((index, i) => {
    const [x, y, width, height] = location(i);
    return `<rect data-top-strip="${name}-${index}" data-color="${f[name][index]}" x="${x}" y="${y}" width="${width}" height="${height}" fill="${COLORS3[f[name][index]]}" stroke="#29463b" stroke-width="1"/>`;
  }).join('')).join('');
  return `<svg class="cube3-diagram" width="${size}" style="width:${size}px;max-width:100%;height:auto" viewBox="0 0 340 226" role="img" aria-label="3 by 3 Winter Variation state: top, front and right faces, with an above view and adjacent side stickers"><title>Actual scrambled stickers</title>${main.map(([name, quad]) => face(f, name, quad)).join('')}${top}${sides}${text(263, 32, 'Back')}${text(263, 156, 'Front')}${text(93, 220, 'Front · right')}${text(263, 183, 'Top + side stickers')}${text(263, 201, 'Yellow top colour')}</svg>`;
}
