// Geometría que comparten la maqueta (app.js) y el editor de plano (editor.js).
//
// La planta vive en plan.json. Cada espacio es un rectángulo c = [oeste, sur, este, norte], en metros,
// dentro de uno de dos marcos:
//   W  ala occidental, alineada con el catastro: [este, norte] desde la esquina suroccidental del lote.
//   E  bloque oriental, girado 10,4° como en el predio: [a, b] desde su esquina frontal occidental;
//      a corre a lo largo de la fachada y b hacia el fondo.
// Lados: s = frente (Calle 125), n = fondo, w = occidente, e = oriente.

export const THETA_DEG = 10.4;
export const THETA = (THETA_DEG * Math.PI) / 180, COS = Math.cos(THETA), SIN = Math.sin(THETA);
export const E0 = [12.54, 4.42]; // esquina frontal occidental del bloque oriental, en el catastro
export const MID = [13.7, 13]; // centro del lote: ahí queda el origen de cada piso de la maqueta

export const E2C = (a, b) => [E0[0] + a * COS + b * SIN, E0[1] - a * SIN + b * COS]; // marco E → catastro
export const C2E = (e, n) => [(e - E0[0]) * COS - (n - E0[1]) * SIN, (e - E0[0]) * SIN + (n - E0[1]) * COS];
// Punto de la línea b (marco E) que cae sobre el borde oriental del ala occidental (este = 12,5).
export const seam = (b) => E2C((12.5 - E0[0] - b * SIN) / COS, b);

// Catastro de Bogotá, lote 008413009020 (ver ../referencia/huella-catastral.json).
export const LOT = [[23.19, 0.77], [22.74, -1.55], [18.31, -0.33], [11.65, -0.11], [0, 0], [0.89, 26.98], [7.88, 26.87],
  [18.86, 26.65], [23.3, 26.54], [27.51, 24.99], [26.96, 21.56], [26.07, 16.81], [25.3, 12.49], [23.41, 2.43]];
export const BUILT = [
  { pisos: 2, ring: [[26.96, 21.45], [26.07, 16.81], [19.42, 18.02], [18.75, 14.93], [25.52, 13.71], [25.3, 12.49], [23.41, 2.43], [12.54, 4.42], [12.43, 3.65], [0.11, 3.43], [0.22, 7.08], [0.44, 14.82], [5.21, 14.71], [5.1, 12.83], [12.87, 12.61], [13.2, 16.14], [14.09, 23.22]] },
  { pisos: 1, ring: [[18.86, 26.65], [23.3, 26.54], [27.51, 24.99], [26.96, 21.45], [14.09, 23.22], [14.42, 26.65]] },
  { pisos: 1, ring: [[13.2, 16.14], [12.87, 12.61], [5.1, 12.83], [5.21, 14.71], [5.21, 16.37], [5.44, 16.37]] },
  { pisos: 1, ring: [[7.88, 26.87], [7.77, 23.33], [0.78, 23.55], [0.89, 26.98]] },
  { pisos: 1, ring: [[26.07, 16.81], [25.52, 13.71], [18.75, 14.93], [19.42, 18.02]] },
];

// Borde de un espacio: [eje, coordenada fija, desde, hasta]. 'h' corre de occidente a oriente; 'v', de sur a norte.
export function sideLine(c, k) {
  const [w, s, e, n] = c;
  return k === 's' ? ['h', s, w, e] : k === 'n' ? ['h', n, w, e] : k === 'w' ? ['v', w, s, n] : ['v', e, s, n];
}
export function subtract(segs, cuts) {
  let out = segs;
  for (const [c0, c1] of cuts) {
    const next = [];
    for (const [a, b] of out) {
      if (c1 <= a || c0 >= b) { next.push([a, b]); continue; }
      if (c0 > a) next.push([a, c0]);
      if (c1 < b) next.push([c1, b]);
    }
    out = next;
  }
  return out.filter(([a, b]) => b - a > 0.05);
}

// Muros de un piso. En un borde que comparten dos espacios hay muro salvo que alguno de los dos lo declare
// abierto; las puertas de ambos se suman; es de vidrio si alguno lo pide; y el color y la altura los pone
// el primero de la lista que tenga muros de color.
export function wallSegments(rooms) {
  const lines = new Map();
  for (const p of rooms) {
    if (p.solid) continue;
    for (const k of 'snwe') {
      const [axis, c, a, b] = sideLine(p.c, k);
      const key = `${p.f}|${p.fr}|${axis}|${c.toFixed(2)}`;
      if (!lines.has(key)) lines.set(key, { f: p.f, fr: p.fr, axis, c, sides: [] });
      lines.get(key).sides.push({ a, b, p, open: (p.open || '').includes(k), glass: (p.glass || '').includes(k), doors: (p.doors && p.doors[k]) || [] });
    }
  }
  const out = [];
  for (const L of lines.values()) {
    const cuts = [...new Set(L.sides.flatMap((s) => [s.a, s.b]))].sort((x, y) => x - y);
    const doors = L.sides.flatMap((s) => s.doors);
    let run = null;
    const flush = () => {
      if (run) for (const [a, b] of subtract([[run.a, run.b]], doors)) out.push({ ...run, a, b });
      run = null;
    };
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1];
      const cover = L.sides.filter((s) => s.a <= a + 1e-6 && s.b >= b - 1e-6);
      if (!cover.length || cover.some((s) => s.open)) { flush(); continue; }
      const own = cover.find((s) => s.p.wall) || cover[0];
      const seg = { f: L.f, fr: L.fr, axis: L.axis, c: L.c, glass: cover.some((s) => s.glass), wall: own.p.wall || null, wallH: own.p.wallH || null, raise: !!cover[0].p.raise };
      if (run && Math.abs(run.b - a) < 1e-6 && run.glass === seg.glass && run.wall === seg.wall && run.wallH === seg.wallH && run.raise === seg.raise) run.b = b;
      else { flush(); run = { ...seg, a, b }; }
    }
    flush();
  }
  return out;
}
