// 周年記念の水引（2027-01-01 清水さんと決めた形）。創立から10年ごとの年だけ、道場のカードの上辺に留める。
// ひもの本数＝十年の数（五本まで。60年から上は50年と同じ結びで、数字だけが変わる）。配色は外側から内側へ：G金 S銀 R紅
const PALETTE = ['G', 'GR', 'GSR', 'RGSR', 'RSGSR']; // 10金／20金紅／30金銀紅／40紅金銀紅／50紅銀金銀紅
// カードの見出しを基準にした高さ。左右の花びらの上端がカードの上辺に揃い、「Anniversary」との間がどの年も同じになる値
const TOP = [-36.7, -36.1, -35.3, -34, -33.2], WORD = [76.6, 77.2, 78.1, 78.7, 79.6];

// 今年が区切りの年なら何周年か、そうでなければ 0。「n年創立」と言えない道場（foundedText のある道場）には付けない
export function annivOf(d, year) {
  if (!d || d.founded == null || d.foundedText || d.foundedTextEn) return 0;
  const n = year - d.founded;
  return n > 0 && n % 10 === 0 ? n : 0;
}

export function annivHead(n, en) {
  const k = Math.min(5, n / 10), W = 76, H = 76, gap = 1.75, cx = 38, cy = 39.5, N = 360; let s = '';
  const pts = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 4, r = (k > 3 ? 24 : 23) + (k > 3 ? 7 : 8.5) * Math.cos(2.5 * a); return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; });
  const at = i => pts[(i + N * 2) % N], nrm = i => { const q = at(i + 1), r = at(i - 1), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const INK = { G: ['#b98a35', '#f4d488', '#fff3cb'], S: ['#7f8d9b', '#c6d0da', '#ffffff'], W: ['#cfc8ba', '#f7f3ea', '#ffffff'], R: ['#98342c', '#dd5a4c', '#f59a8b'] }, COL = PALETTE[k - 1].split('');
  const seg = (d, a, b) => { let o = ''; for (let i = a; i <= b; i++) { const p = at(i), v = nrm(i); o += (o ? 'L' : 'M') + (p[0] + v[0] * d).toFixed(2) + ' ' + (p[1] + v[1] * d).toFixed(2); } return o; };
  const cords = (a, b) => COL.map((c, j) => { const d = (j - (k - 1) / 2) * gap, L = (dd, col, w) => `<path d="${seg(d + dd, a, b)}" fill="none" stroke="${col}" stroke-width="${(w * (k < 2 ? 1.4 : 1)).toFixed(2)}"/>`; return L(0, INK[c][0], 1.65) + L(-.12, INK[c][1], 1.15) + L(-.3, INK[c][2], .38); }).join(''); // 影・地・光の三度塗りで、金銀のひもに見せる
  const X = []; for (let i = 0; i < N; i++) for (let j = i + 5; j < N; j++) { if (i + N - j < 5) continue;
    const [a, b, c, d] = [at(i), at(i + 1), at(j), at(j + 1)], D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!D) continue;
    const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D, v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D;
    if (u >= 0 && u < 1 && v >= 0 && v < 1) X.push(i, j); }
  X.sort((a, b) => a - b); const h = 7 + k;
  s += cords(0, N);
  X.forEach((i, m) => { if (m % 2) s += `<path d="${seg(0, i - h + 2, i + h - 2)}" fill="none" stroke="#0a101a" stroke-width="${gap * (k - 1) + 4}"/>` + cords(i - h, i + h); }); // 上を通る側
  s += `<text x="${cx}" y="${cy + 6.2}" text-anchor="middle" font-family="Georgia,'Yu Mincho',serif" font-size="${n > 99 ? 13 : 17}" fill="#f6ecd2" style="font-variant-numeric:lining-nums">${n}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${en ? n + 'th anniversary' : n + '周年'}">${s}</svg>`;
  return `<span class="am" style="top:${TOP[k - 1]}px">${svg}</span><span class="aw" style="top:${(TOP[k - 1] + WORD[k - 1]).toFixed(1)}px" aria-hidden="true">Anniversary</span>`;
}
