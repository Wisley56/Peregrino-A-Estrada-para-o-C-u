import * as THREE from 'three';
import { aleatorio } from '../core/Ruido';
import { Modelo, variar } from '../voxel/Modelo';
import { materialVoxel } from '../voxel/Malha';

/**
 * A vegetação e as pedras que as regiões e a terra de ligação (o recheio do ermo) dividem: tamareiras, coqueiros,
 * oliveiras, ciprestes, arbustos secos, marcos e pedregulhos. Ficam aqui, fora das regiões, para o ermo não puxar o
 * código de região nenhuma para o pacote inicial.
 */

const v = (hex: number, k = 0.04) => (x: number, y: number, z: number) => variar(hex, x, y, z, k);

/** Tamareira: tronco anelado e levemente inclinado, folhas caídas e cachos de tâmaras. */
export function palmeira(semente: number, material: THREE.Material = materialVoxel) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const alt = 20 + Math.floor(rnd() * 6);
  const inc = (rnd() - 0.5) * 0.25;
  for (let y = 0; y < alt; y++) {
    const ox = Math.round(inc * y * y * 0.05);
    m.caixa(ox, y, 0, 2, 1, 2, y % 3 === 0 ? 0x6e5232 : 0x8a6a42);
  }
  const tx = Math.round(inc * alt * alt * 0.05);
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2 + rnd();
    for (let t = 0; t < 11; t++) {
      const x = tx + Math.round(Math.cos(a) * t), z = Math.round(Math.sin(a) * t);
      const y = alt + 1 - Math.round(t * t * 0.05);
      m.ponto(x, y, z, t % 2 ? 0x4f8a3a : 0x3f7a30).ponto(x + 1, y, z, 0x467f34);
    }
  }
  m.caixa(tx - 1, alt - 2, 0, 1, 2, 1, 0xb8692a).caixa(tx + 2, alt - 2, 1, 1, 2, 1, 0xa85a22);
  return m.malha(0.2, [1, 0, 1], material);
}

/** Marco de pedras empilhadas (o rastro dos peregrinos). */
export function marco(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const pedra = (x: number, y: number, z: number) => variar(0x9a8a74, x, y, z, 0.08);
  let y = 0;
  for (let n = 4; n >= 1; n--) {
    const off = Math.round((rnd() - 0.5) * 2);
    m.caixa(-n + off, y, -n, n * 2, 2, n * 2, pedra);
    y += 2;
  }
  return m.malha(0.15, [0, 0, 0]);
}

/** Pedregulho de arenito. */
export function pedregulho(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const r = 3 + rnd() * 3;
  for (let x = -6; x <= 6; x++)
    for (let y = 0; y <= 6; y++)
      for (let z = -6; z <= 6; z++) {
        const e = (x * x) / (r * r) + (y * y) / (r * r * 0.55) + (z * z) / (r * r * 0.8);
        if (e <= 1 + Math.sin(x * 1.7 + z) * 0.15) m.ponto(x, y, z, variar(y > 3 ? 0xc48a58 : 0xa86a40, x, y, z, 0.07));
      }
  return m.malha(0.25, [0, 0, 0]);
}

/** Arbusto seco. */
export function arbusto(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  for (let g = 0; g < 7; g++) {
    let x = 0, z = 0;
    const dx = rnd() - 0.5, dz = rnd() - 0.5;
    for (let y = 0; y < 5; y++) {
      x += dx * 1.4;
      z += dz * 1.4;
      m.ponto(Math.round(x), y, Math.round(z), y > 2 ? 0x8a7a4a : 0x6e5a36);
    }
  }
  return m.malha(0.15, [0, 0, 0]);
}

export function folhas(base: number, variacao: number) {
  const c = new THREE.Color(base);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // poucos tons (em manchas largas) para o greedy meshing conseguir juntar faces
  const tons = [-1, 0, 1].map((n) => new THREE.Color().setHSL(hsl.h + n * 0.015, hsl.s, hsl.l + n * variacao));
  return (x: number, y: number, z: number) => {
    const n = Math.sin(x * 0.9 + y * 0.5 + z * 0.7) * 0.6 + Math.sin(x * 0.35 - z * 0.45 + y * 0.8) * 0.6;
    return tons[n < -0.35 ? 0 : n > 0.35 ? 2 : 1];
  };
}

/** Coqueiro: tronco anelado e um pouco inclinado, palmas caídas e cocos. */
export function coqueiro(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const alt = 22 + Math.floor(rnd() * 10);
  const incl = (rnd() - 0.5) * 0.25, inclZ = (rnd() - 0.5) * 0.25;
  let x = 0, z = 0;
  for (let y = 0; y < alt; y++) {
    const nx = Math.round(incl * y * y * 0.05), nz = Math.round(inclZ * y * y * 0.05);
    const cor = y % 3 ? 0x8a7a62 : 0x6a5a48;
    // o tronco é contínuo: quando ele se desloca, a fiada cobre a posição velha e a nova
    m.caixa(Math.min(x, nx), y, Math.min(z, nz), 2 + Math.abs(nx - x), 1, 2 + Math.abs(nz - z), cor);
    x = nx;
    z = nz;
  }
  const fol = (k: number) => (k % 2 ? 0x4a8a3a : 0x5a9a42);
  for (let f = 0; f < 9; f++) {
    const a = (f / 9) * Math.PI * 2 + rnd() * 0.3;
    for (let t = 1; t < 13; t++) {
      const px = x + Math.round(Math.cos(a) * t), pz = z + Math.round(Math.sin(a) * t);
      const py = alt + 2 - Math.round((t * t) / 18);
      m.ponto(px, py, pz, fol(t)).ponto(px + 1, py, pz, fol(t + 1));
    }
  }
  m.caixa(x - 1, alt - 1, z - 1, 4, 3, 4, v(0x6a8a3a));
  m.ponto(x - 1, alt - 2, z, 0x6a4a22).ponto(x + 2, alt - 2, z + 1, 0x7a5a2a).ponto(x, alt - 2, z + 2, 0x6a4a22);
  return m.malha(0.25, [1, 0, 1]);
}

/** Oliveira: tronco retorcido e oco, copa larga verde-prateada, com azeitonas. */
export function oliveira(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const casca = v(0x6a5a4a, 0.08);
  let x = 0, z = 0;
  for (let y = 0; y < 9; y++) {
    x += Math.round((rnd() - 0.5) * 1.4);
    z += Math.round((rnd() - 0.5) * 1.4);
    m.caixa(x - 1, y, z - 1, 3, 1, 3, casca);
    if (y < 3) m.ponto(x, y, z, null); // o oco do tronco velho
  }
  for (let g = 0; g < 4; g++) {
    const a = rnd() * Math.PI * 2;
    for (let t = 1; t < 5; t++) m.ponto(x + Math.round(Math.cos(a) * t), 9 + Math.floor(t / 2), z + Math.round(Math.sin(a) * t), 0x5a4a3a);
  }
  const folha = [0x8a9a62, 0x7a8c58, 0x9aa874, 0x6e8050];
  for (let i = -7; i <= 7; i++)
    for (let k = -7; k <= 7; k++)
      for (let y = 9; y <= 15; y++) {
        const e = (i * i + k * k) / 46 + ((y - 12) * (y - 12)) / 9 + (rnd() - 0.5) * 0.35;
        if (e < 1) m.ponto(x + i, y, z + k, rnd() < 0.04 ? 0x3a3a2a : folha[Math.floor(rnd() * 4)]);
      }
  return m.malha(0.2, [x + 0.5, 0, z + 0.5]);
}

/** Cipreste: alto, estreito e escuro, como os das estradas da Úmbria. */
export function cipreste(semente: number) {
  const rnd = aleatorio(semente);
  const m = new Modelo();
  const alt = 26 + Math.floor(rnd() * 8);
  m.caixa(0, 0, 0, 1, 3, 1, 0x4a3a2a);
  for (let y = 2; y < alt; y++) {
    const r = Math.max(0, Math.round(Math.sin((y / alt) * Math.PI) * 2.6 - (y > alt * 0.7 ? 0.6 : 0)));
    for (let i = -r; i <= r; i++)
      for (let k = -r; k <= r; k++)
        if (i * i + k * k <= r * r + 1) m.ponto(i, y, k, variar(rnd() < 0.5 ? 0x2e4a2a : 0x26402a, i, y, k, 0.06));
  }
  return m.malha(0.2, [0.5, 0, 0.5]);
}
