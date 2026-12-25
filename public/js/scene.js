import { paint } from './util.js';
// Ba cảnh tìm con vật: trên rừng, trên trời, dưới nước. Vẽ theo đúng khung màn hình đang có, nên điện thoại hay máy tính đều vừa.
const R = (s) => { let a = s * 7919 + 13; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const at = (x, y, s, b, flip) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip ? -s : s} ${s})">${b}</g>`;
const st = (c, w = 3) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const lg = (id, ...c) => `<linearGradient id="cn-${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;

/* Các mảnh hình. Gốc tọa độ ở giữa, sát đáy. */
const TREE = `<path d="M-13 0q7-44 1-92l24 0q-6 48 3 92 8 5 14 9h-56q8-3 14-9z" fill="url(#cn-go)" ${st('#6B4226')}/><path d="M-3-30q3 14 0 24M6-58q-3 12 0 20" fill="none" ${st('#6B4226', 2)} opacity=".5"/>
  <path d="M-62-84c-24-4-30-40-6-50-8-30 22-46 40-34 12-26 50-24 58 2 26-6 46 20 32 42 20 16 6 46-18 42-14 18-40 18-52 4-16 14-44 12-54-6z" fill="url(#cn-la)" ${st('#3E7A45')}/><path d="M-44-118q8-16 22-12M8-150q12-12 24-2M-10-100q12-12 26-4M36-112q8-10 18-6" fill="none" ${st('#BFE39A', 5)} opacity=".75"/>`;
const PINE = `<path d="M-9 0v-30h18V0z" fill="url(#cn-go)" ${st('#6B4226')}/><path d="M0-168l34 52-14-3 28 44-16-3 28 48H-60l28-48-16 3 28-44-14 3z" fill="url(#cn-th)" ${st('#2F6650')}/><path d="M-6-138l-12 20M-12-94l-16 24M-20-50l-14 16" fill="none" ${st('#A9DBB4', 4)} opacity=".6"/>`;
const BUSH = `<path d="M-78 6C-98-22-74-52-48-44-46-76-6-84 6-60 24-84 62-70 58-42 86-46 96-14 78 6z" fill="url(#cn-bui)" ${st('#3C7C46', 3.5)}/><path d="M-54-22q8-14 22-8M-12-44q10-14 24-6M30-26q10-12 22-6M-22-14q10-8 20-2" fill="none" ${st('#C6E89E', 5)} opacity=".8"/>`;
const BERRY = `${BUSH}<g fill="#E8574F" ${st('#A8332E', 2)}><circle cx="-42" cy="-10" r="6"/><circle cx="-4" cy="-26" r="6"/><circle cx="36" cy="-8" r="6"/><circle cx="54" cy="-26" r="6"/></g>`;
const LOG = `<path d="M-70 4v-34h122v34z" fill="url(#cn-go)" ${st('#6B4226', 3.5)}/><path d="M-60-20h40M-30-8h50M6-22h26" ${st('#6B4226', 2.5)} opacity=".45"/><ellipse cx="54" cy="-13" rx="13" ry="18" fill="#F1CF9B" ${st('#6B4226', 3.5)}/><ellipse cx="54" cy="-13" rx="6" ry="9" fill="none" ${st('#B07B47', 2.5)}/><path d="M-46-30q2-16 18-14 14-8 22 14z" fill="#8CC36A" ${st('#3C7C46', 2.5)}/>`;
const STONE = (a = '#C9CED6', b = '#6F7885') => `<path d="M-58 4c-10-22 6-48 32-46 14-18 50-14 58 10 24-2 34 22 24 36z" fill="${a}" ${st(b, 3.5)}/><path d="M-30-26q12-12 26-6M20-22q10-6 18 0" fill="none" ${st('#fff', 5)} opacity=".6"/>`;
const SHROOM = '<path d="M-7 0q3-12 0-20h14q-3 8 0 20z" fill="#FFF3DC" stroke="#9A6A48" stroke-width="2.500"/><path d="M-22-18c0-20 44-20 44 0q-22 7-44 0z" fill="#E8574F" stroke="#A8332E" stroke-width="2.500"/><circle cx="-8" cy="-24" r="3.500" fill="#fff"/><circle cx="6" cy="-27" r="3" fill="#fff"/><circle cx="13" cy="-20" r="2.500" fill="#fff"/>';
const FLOWER = (c) => `<path d="M0 0q-2-10 0-18" fill="none" ${st('#4B8F4F', 3)}/><g fill="${c}">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-25" rx="4.500" ry="6" transform="rotate(${r} 0 -19)"/>`).join('')}</g><circle cx="0" cy="-19" r="4" fill="#FFD75E"/>`;
const GRASS = `<path d="M-14 0q0-14-8-20 12 4 14 14 0-18 6-24 4 10 4 22 4-12 14-16-6 12-6 24z" fill="#6DB35C" ${st('#3C7C46', 2)}/>`;
const CLOUD = `<path d="M-84 6C-106 2-104-30-78-32-78-62-34-72-20-48-8-78 44-74 48-42 78-50 100-20 80 2 74 10-74 10-84 6z" fill="url(#cn-may)" ${st('#A9CDE0', 3)}/><path d="M-56-26q8-14 22-10M-2-44q12-12 26-4M44-20q10-8 20-2" fill="none" ${st('#fff', 6)}/>`;
const NEST = `<path d="M-200 -6q90 -18 150 -8 60 4 96 -14" fill="none" ${st('#6B4226', 17)}/><path d="M-200 -6q90 -18 150 -8 60 4 96 -14" fill="none" ${st('#A9744A', 11)}/><g fill="url(#cn-la)" ${st('#3E7A45', 2.5)}><path d="M40-26q26-26 44-6-22 18-44 6z"/><path d="M-6-8q-4 28 20 34 6-26-20-34z"/><path d="M-96-14q-12-30 12-38 14 24-12 38z"/><path d="M-130-8q4 26-16 32-10-22 16-32z"/></g>`;
const CORAL = (a, b) => `<path d="M-10 4C-14-20-46-18-50-54q-2-12 8-12t10 12c2 16 18 14 20 18-2-24-12-30-10-58q2-12 12-12t10 12C2-70 8-62 8-44c6-6 22-4 24-26q2-12 12-10t8 14C48-28 14-30 14 4z" fill="${a}" ${st(b, 3.5)}/><path d="M-41-54q2 14 12 20M-10-92q0 20 6 34M42-68q-2 16-14 22" fill="none" ${st('#fff', 4)} opacity=".45"/>`;
const WEED = (h = 120) => `<g class="weed"><path d="M-6 4C-22 ${-h * 0.3} 10 ${-h * 0.45}-8 ${-h * 0.7} -14 ${-h * 0.86}-4 ${-h} 2 ${-h}c8 ${h * 0.2} 10 ${h * 0.3} 8 ${h * 0.42}-4 ${h * 0.2} 8 ${h * 0.3} 0 ${h * 0.58}z" fill="url(#cn-rong)" ${st('#2E7C5C', 3)}/></g><g class="weed b"><path d="M16 4c-6-${h * 0.2} 14-${h * 0.3} 6-${h * 0.52} 12-${h * 0.1} 18-${h * 0.2} 16-${h * 0.32} 14 ${h * 0.24} 4 ${h * 0.4} 4 ${h * 0.5} 6 ${h * 0.16}-10 ${h * 0.2}-10 ${h * 0.34}z" fill="url(#cn-rong)" ${st('#2E7C5C', 3)}/></g>`;
const CLIFF = `<path d="M-150 60C-150 0-150-20-120-22-96-34-60-26-40-30-8-36 34-30 46-14 60 6 30 14 22 26 30 44-30 50-60 72-90 90-150 84-150 60z" fill="#5C93AE" ${st('#33637F', 3.5)}/><path d="M-110-10q26-10 50-4M-30-16q24-6 44 2M-90 26q26 4 44-6" fill="none" ${st('#A9D4E4', 5)} opacity=".6"/>`;
const SHELL = '<path d="M-18 0C-26-24 26-24 18 0q-18 8-36 0z" fill="#FFD0B8" stroke="#C97E62" stroke-width="2.500"/><path d="M0-17V2M-10-14l3 15M10-14L7 1" stroke="#C97E62" stroke-width="2" fill="none"/>';
const STAR = '<path d="M0-26l7 15 17 2-12 12 3 17L0 12l-15 8 3-17-12-12 17-2z" transform="translate(0 -6)" fill="#FFB65C" stroke="#C4701E" stroke-width="3" stroke-linejoin="round"/>';

const DEFS = `<defs>${lg('go', '#B98252', '#8E5C36')}${lg('la', '#9BD27A', '#5DA65A')}${lg('th', '#7CC08F', '#3F8763')}${lg('bui', '#8FCB6B', '#4F9C55')}${lg('may', '#FFFFFF', '#E3F1F9')}${lg('rong', '#7CD19A', '#37936C')}${lg('troiR', '#BFE6F5', '#EAF7E4')}${lg('troi', '#7CC4EC', '#BFE4F6', '#FFF1D2')}${lg('nuoc', '#8FDCEB', '#3FA9D2', '#23749F')}${lg('cat', '#FBE3AE', '#E5BE7A')}${lg('dat', '#B7DE8A', '#74B765')}</defs>`;
const strip = (W, H, y, a, fill, line, seed) => { const r = R(seed), n = Math.max(3, Math.round(W / 130)), p = Array.from({ length: n + 1 }, (_, i) => [i * W / n, y + (r() - 0.5) * a]); return `<path d="M${p[0]}${p.slice(1).map(([x, v], i) => `C${p[i][0] + W / n / 2} ${p[i][1]} ${x - W / n / 2} ${v} ${x} ${v}`).join('')}V${H + 9}H0z" fill="${fill}" ${line ? st(line, 3) : ''}/>`; };

/** Chỗ nấp: x, y là chân con vật (0 đến 1 theo khung), c là vật che phía trước, k là phần bị che. */
const CHO = {
  rung: [{ x: 0.24, y: 0.52, c: BUSH }, { x: 0.74, y: 0.48, c: STONE() }, { x: 0.5, y: 0.68, c: LOG }, { x: 0.2, y: 0.88, c: BERRY }, { x: 0.79, y: 0.86, c: BUSH }],
  troi: [{ x: 0.26, y: 0.27, c: CLOUD }, { x: 0.74, y: 0.36, c: CLOUD, f: 1 }, { x: 0.25, y: 0.55, c: '' }, { x: 0.72, y: 0.66, c: CLOUD }, { x: 0.27, y: 0.84, c: CLOUD, f: 1 }],
  nuoc: [{ x: 0.27, y: 0.26, c: '' }, { x: 0.74, y: 0.36, c: '' }, { x: 0.22, r: 0.1, y: 0.6, c: CORAL('#F58A8A', '#B24A55'), side: 1 }, { x: 0.75, r: 0.9, y: 0.7, c: STONE('#9FB7C9', '#4E6B80') }, { x: 0.3, y: 0.93, c: CORAL('#C79BE8', '#7A4BA3'), side: 1 }],
};
function nen(k, W, H, s) {
  const n = Math.round(W / 95), r = R(W % 97 + 5); let o = '';
  if (k === 'rung') {
    o += `<rect width="${W}" height="${H}" fill="url(#cn-troiR)"/><circle cx="${W * 0.84}" cy="${H * 0.1}" r="${26 * s}" fill="#FFE38A"/><circle cx="${W * 0.84}" cy="${H * 0.1}" r="${40 * s}" fill="#FFE38A" opacity=".3"/>` + at(W * 0.3, H * 0.13, 0.62 * s, CLOUD);
    o += strip(W, H, H * 0.27, H * 0.09, '#B9DDB4', '', 3);
    for (let i = 0; i <= n + 1; i++) o += at((i - 0.3) * W / n, H * (0.33 + r() * 0.03), (0.62 + r() * 0.16) * s, i % 3 === 1 ? TREE : PINE, i % 2);
    o += strip(W, H, H * 0.33, H * 0.04, '#A5D48C', '#6FAE6B', 8);
    o += at(W * 0.02, H * 0.47, 1.05 * s, TREE) + at(W * 0.99, H * 0.43, 1.0 * s, TREE, 1);
    if (W > 600) o += at(W * 0.42, H * 0.41, 0.9 * s, TREE) + at(W * 0.6, H * 0.42, 0.86 * s, PINE);
    o += strip(W, H, H * 0.55, H * 0.05, 'url(#cn-dat)', '#6FAE6B', 12) + strip(W, H, H * 0.76, H * 0.05, '#8CCB74', '#5C9E58', 21);
    for (let i = 0; i < n * 2; i++) o += at(W * (i + 0.5) / (n * 2), H * (0.62 + r() * 0.36), (0.7 + r() * 0.3) * s, i % 4 === 1 ? FLOWER(['#FF9DBB', '#FFFFFF', '#FFC44D'][i % 3]) : i % 4 === 3 ? SHROOM : GRASS);
  } else if (k === 'troi') {
    o += `<rect width="${W}" height="${H}" fill="url(#cn-troi)"/><g fill="#FFE07A"><circle cx="${W * 0.9}" cy="${H * 0.07}" r="${70 * s}" opacity=".25"/><circle cx="${W * 0.9}" cy="${H * 0.07}" r="${52 * s}" opacity=".4"/><circle cx="${W * 0.9}" cy="${H * 0.07}" r="${36 * s}" fill="#FFD75E"/></g><g opacity=".55">`;
    for (let i = 0; i < n + 3; i++) o += at(W * r(), H * (0.08 + 0.74 * (i + 0.5) / (n + 3)), (0.3 + r() * 0.25) * s, CLOUD);
    o += '</g>' + strip(W, H, H * 0.9, H * 0.07, '#A9D7A8', '', 4) + strip(W, H, H * 0.95, H * 0.04, '#7FBF78', '#5C9E58', 9);
    for (let i = 0; i < n + 2; i++) o += at(W * (i + 0.3) / (n + 1), H * 0.985, 0.34 * s, i % 2 ? TREE : PINE);
  } else {
    o += `<rect width="${W}" height="${H}" fill="url(#cn-nuoc)"/><g fill="#fff" opacity=".13">${[0.08, 0.32, 0.56, 0.8].map((x, i) => `<path d="M${W * x} 0h${W * 0.09}l${-W * 0.12} ${H * 0.8}h${-W * 0.16}z"/>`).join('')}</g><path d="M0 0H${W}V${H * 0.03}${Array.from({ length: n * 2 }, () => `q${-W / n / 4} ${10 * s} ${-W / n / 2} 0`).join('')}z" fill="#fff" opacity=".5"/>`;
    o += strip(W, H, H * 0.8, H * 0.1, '#3B8FB4', '', 5) + `<g opacity=".5">${at(W * 0.06, H * 0.84, 1.1 * s, WEED(150))}${at(W * 0.93, H * 0.84, 1.1 * s, WEED(170))}${at(W * 0.52, H * 0.84, 0.8 * s, CORAL('#4FA3C4', '#2F7FA3'))}</g>`;
    o += at(W * 0.13, H * 0.62, 1.15 * s, CLIFF) + at(W * 0.87, H * 0.72, 1.15 * s, CLIFF, 1);
    o += strip(W, H, H * 0.9, H * 0.04, 'url(#cn-cat)', '#C99B57', 11) + at(W * 0.56, H * 0.97, 0.9 * s, STAR) + at(W * 0.9, H * 0.97, 0.9 * s, SHELL) + at(W * 0.07, H * 0.98, 0.7 * s, SHELL);
    o += `<g fill="#fff" fill-opacity=".35" ${st('#fff', 2)}>${Array.from({ length: n * 3 }, () => `<circle cx="${(W * r()).toFixed(0)}" cy="${(H * (0.05 + r() * 0.75)).toFixed(0)}" r="${((3 + r() * 6) * s).toFixed(1)}"/>`).join('')}</g>`;
  }
  return o;
}
export const CANH = Object.keys(CHO);
/** Vẽ cảnh vào box. con: [{ id, word, pic }] tối đa 5 con. */
export function canh(box, k, con, top = 0) {
  const W = box.clientWidth, H = box.clientHeight, s = Math.min(1.5, W / 390, H / 540), size = Math.min(W * 0.31, (H - top) * 0.25, 190);
  // Dồn các chỗ nấp xuống dưới khung câu hỏi (top), màn hình thấp cũng không con nào bị che.
  const ys = CHO[k].map((c) => c.y), y0 = Math.min(...ys), y1 = Math.max(...ys), from = Math.max(y0 * H, top + size * 1.02);
  box.innerHTML = `<svg class="cn" width="${W}" height="${H}" aria-hidden="true">${DEFS}${nen(k, W, H, s)}</svg>` + CHO[k].map((c, i) => {
    const a = con[i], x = (W > 600 && c.r ? c.r : c.x) * W, y = from + ((c.y - y0) / (y1 - y0)) * (y1 * H - from), to = k === 'troi' ? 0.8 : c.side ? 0.72 : 0.86;
    return `${a ? `<button class="thing an${c.c ? '' : ' free'}" data-id="${a.id}" aria-label="${a.word}" data-css="left:${x - size / 2}px;top:${y - size * (c.c ? 0.92 : 1)}px;width:${size}px;height:${size}px;--d:${-(i * 1.3).toFixed(1)}s"><i>${a.pic}</i></button>` : ''}${c.c ? `<svg class="che" aria-hidden="true" data-css="left:${x}px;top:${y}px">${at(c.side ? size * 0.42 : 0, size * (k === 'troi' ? 0.24 : 0.16), size / 118 * to, c.c, c.f)}</svg>` : ''}`;
  }).join('');
  paint(box);
}
