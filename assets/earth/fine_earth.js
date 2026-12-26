// 細かい地球：寄ったときだけ、見えている升（10度ごと）を読み、いまの地球の上に薄くかぶせる。
// 元の地球はそのまま残るので、読めなくても画面は変わらない。どの地球からでも使える：
//   const fine = fineEarth(THREE, 地球を置いた scene, 地球の半径);  毎コマ fine.update(camera, 高さpx, dt)
// 向きは three-globe と同じ（北が +y、経度0が +z、東経90が +x）
const STEP = 10, COLS = 36, KEEP = 48, AT_ONCE = 6, D = Math.PI / 180;
const DIR = new URL('./bm200410/', import.meta.url).href;
export const CREDIT = 'NASA Blue Marble: Next Generation';

// 画面の升目状の点から地球へ線を引き、当たった所の升を、真ん中に近い順に返す
export function seen(T, cam, R) {
  const o = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), v = new T.Vector3(), out = new Map();
  for (let i = -8; i <= 8; i++) for (let j = -6; j <= 6; j++) {
    v.set(i / 8, j / 6, .5).unproject(cam).sub(o).normalize(); const b = o.dot(v), q = b * b - o.lengthSq() + R * R; if (q < 0) continue;
    v.multiplyScalar(-b - Math.sqrt(q)).add(o).divideScalar(R); const lat = Math.asin(Math.max(-1, Math.min(1, v.y))) / D, lng = Math.atan2(v.x, v.z) / D;
    const r = Math.min(17, Math.floor((90 - lat) / STEP)), c = Math.floor((lng + 180) / STEP) % COLS, k = r * COLS + c, d = Math.hypot(i / 8, j / 6); if (!(out.get(k) <= d)) out.set(k, d);
  }
  return [...out].sort((a, b) => a[1] - b[1]).map(a => a[0]);
}

export function fineEarth(T, scene, R, { sharp = 20, paint = map => new T.MeshLambertMaterial({ map }) } = {}) { // sharp: 1度が何px を超えたら読み始めるか（元の画像は 11.4px）
  const all = new Map(), group = new T.Group(), loader = new T.TextureLoader(); loader.setCrossOrigin('anonymous'); scene.add(group); let busy = 0, wait = [], clock = 9, on = false, use = true;
  const patch = (r, c) => {
    const N = 10, P = [], U = [], I = [], n = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = (90 - (r + i / N) * STEP) * D, g = ((c + j / N) * STEP - 180) * D, x = Math.cos(a) * Math.sin(g), y = Math.sin(a), z = Math.cos(a) * Math.cos(g); n.push(x, y, z); P.push(x * R * 1.0008, y * R * 1.0008, z * R * 1.0008); U.push(j / N, 1 - i / N); if (i < N && j < N) { const k = i * (N + 1) + j; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); b.setIndex(I); return b;
  };
  const pump = () => { while (busy < AT_ONCE && wait.length) { const k = wait.shift(); if (!all.has(k)) load(k); } };
  function load(k) {
    const r = Math.floor(k / COLS), c = k % COLS, a = { used: performance.now(), mesh: null, op: 0 }; all.set(k, a); busy++;
    const p = s => String(s).padStart(2, '0'), done = () => { busy--; pump(); };
    loader.load(`${DIR}${p(r)}_${p(c)}.webp`, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = paint(t); m.transparent = true; m.opacity = 0; m.depthWrite = false; a.mesh = new T.Mesh(patch(r, c), m); a.mesh.renderOrder = -1; group.add(a.mesh); done(); },
      undefined, () => { a.failed = true; done(); }); // 読めない升は、元の地球のまま
  }
  const drop = (k, a) => { if (a.mesh) { group.remove(a.mesh); a.mesh.geometry.dispose(); a.mesh.material.map.dispose(); a.mesh.material.dispose(); } all.delete(k); };
  return {
    get use() { return use; }, set use(v) { if (v !== use) { use = v; clock = 9; } }, // 切ると、元の地球だけになる
    update(cam, height, dt) {
      clock += dt;
      if (clock > .15) {
        clock = 0; const far = cam.position.length() / R - 1, px = height * Math.min(globalThis.devicePixelRatio || 1, 2) / 2 / Math.tan(cam.fov * D / 2) / far * D; on = use && px > sharp * (on ? .85 : 1);
        if (on) { const S = seen(T, cam, R), now = performance.now(); for (const k of S) if (all.has(k)) all.get(k).used = now; wait = S.filter(k => !all.has(k)); pump(); } else wait = [];
        if (all.size > KEEP) for (const [k, a] of [...all].filter(e => (e[1].mesh || e[1].failed) && performance.now() - e[1].used > 1000).sort((x, y) => x[1].used - y[1].used).slice(0, all.size - KEEP)) drop(k, a);
      }
      group.visible = false; for (const a of all.values()) if (a.mesh) { a.op += ((on ? 1 : 0) - a.op) * (1 - Math.exp(-dt * 6)); a.mesh.material.opacity = a.op > .98 ? 1 : a.op; a.mesh.visible = a.op > .01; group.visible ||= a.mesh.visible; }
    },
    state: () => ({ on, tiles: all.size, shown: group.children.filter(m => m.visible).length, busy, wait: wait.length, failed: [...all.values()].filter(a => a.failed).length })
  };
}

// globe.gl の地球（人物地球など）につなぐ。地の層（深さ・高さなど）が地球の絵を替えている間は、かぶせない
export async function fineOnGlobe(world, { paused = () => false } = {}) {
  const T = await import('https://esm.sh/three@>=0.179%20<1?target=es2022'); // globe.gl が読むのと同じ住所。二つめの three を読まない
  // 地球の素材は写せない（three-globe が色を null にする）ので、光り方だけ合わせて作る
  const base = world.globeImageUrl(), look = world.globeMaterial(), fine = fineEarth(T, world.scene(), world.getGlobeRadius(), { paint: map => new T.MeshPhongMaterial({ map, shininess: look.shininess, specular: look.specular?.clone() ?? 0x111111 }) });
  let last = performance.now(); (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; if (paused()) return; fine.use = world.globeImageUrl() === base; fine.update(world.camera(), world.height(), dt); })(last);
  return fine;
}
