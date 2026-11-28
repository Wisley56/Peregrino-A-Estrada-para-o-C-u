import { misturar } from '../cor';
import type { Pintura } from '../Pintura';
import type { DefCabelo } from './tipos';

/** Um voxel grosso de cabelo (bloco 2 × 2 × 2), para os modelos portados da primeira versão. */
function grosso(p: Pintura, x: number, y: number, z: number, cor = p.v.corCabelo) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) p.cabelo(2 * x + i, 2 * y + j, 2 * z + k, cor);
}

/** A base de quase todos os cortes antigos: topo, nuca e lados da cabeça 6 × 6 × 6 (rosto em z = 5). */
function capaAntiga(p: Pintura) {
  const c = (x: number, y: number, z: number) => grosso(p, x, y, z);
  for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) c(x, 5, z);
  for (let x = 0; x < 6; x++) for (let z = 0; z < 5; z++) c(x, 4, z);
  for (let x = 0; x < 6; x++) for (let y = 1; y < 5; y++) for (let z = 0; z < 2; z++) c(x, y, z);
  for (const x of [0, 5]) for (let y = 2; y < 5; y++) for (let z = 2; z < 4; z++) c(x, y, z);
}

export const CABELOS: DefCabelo[] = [
  {
    id: 'raspado', nome: 'Raspado', categoria: 'Raspados', epoca: 'atemporal',
    pintar(p) {
      const ralo = misturar(p.v.corCabelo, p.v.corPele, 0.35);
      for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) grosso(p, x, 5, z, ralo);
      for (let x = 0; x < 6; x++) for (let y = 3; y < 5; y++) grosso(p, x, y, 0, ralo);
    },
  },
  { id: 'social', nome: 'Social', categoria: 'Curtos', epoca: 'atemporal', pintar: capaAntiga },
  {
    id: 'cachos_curtos', nome: 'Cachos curtos', categoria: 'Cacheados e crespos', epoca: 'atemporal',
    pintar(p) {
      const c = (x: number, y: number, z: number) => grosso(p, x, y, z);
      capaAntiga(p);
      for (let x = -1; x < 7; x++) for (let z = -1; z < 6; z++) if ((x + z) % 2 === 0) c(x, 6, z);
      for (const x of [-1, 6]) for (let y = 2; y < 6; y++) for (let z = 0; z < 4; z++) if ((y + z) % 2 === 0) c(x, y, z);
      for (let x = 0; x < 6; x++) for (let y = 1; y < 6; y++) if ((x + y) % 2) c(x, y, -1);
    },
  },
  {
    id: 'black_power', nome: 'Black power', categoria: 'Cacheados e crespos', epoca: 'atemporal',
    pintar(p) {
      for (let x = -1; x < 7; x++)
        for (let y = 2; y < 9; y++)
          for (let z = -2; z < 6; z++) {
            const dx = (x - 2.5) / 4.1, dy = (y - 5) / 3.4, dz = (z - 2) / 4.1;
            if (dx * dx + dy * dy + dz * dz > 1) continue;
            if (z >= 4 && y <= 4 && x >= 0 && x <= 5) continue; // rosto livre
            grosso(p, x, y, z);
          }
    },
  },
  {
    id: 'liso_solto', nome: 'Liso solto', categoria: 'Longos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const c = (x: number, y: number, z: number) => grosso(p, x, y, z);
      capaAntiga(p);
      for (let x = 0; x < 6; x++) for (let y = -4; y < 5; y++) c(x, y, -1);
      for (const x of [-1, 6]) for (let y = -2; y < 5; y++) for (let z = -1; z < 3; z++) c(x, y, z);
    },
  },
  {
    id: 'tranca', nome: 'Trança', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      capaAntiga(p);
      const escuro = misturar(p.v.corCabelo, 0x000000, 0.2);
      for (let y = -7; y < 3; y++) for (let x = 2; x < 4; x++) grosso(p, x, y, -1, (y + x) % 2 ? escuro : p.v.corCabelo);
      grosso(p, 2, -8, -1, 0xb8333a);
      grosso(p, 3, -8, -1, 0xb8333a);
    },
  },
  {
    id: 'coque_baixo', nome: 'Coque baixo', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      capaAntiga(p);
      for (let x = 1; x < 5; x++) for (let y = 3; y < 7; y++) for (let z = -3; z < -1; z++) if (!(x % 3 === 1 && y === 6)) grosso(p, x, y, z);
    },
  },
];
