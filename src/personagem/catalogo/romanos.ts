/**
 * O equipamento dos romanos (Júlio, o centurião da coorte Augusta, e os soldados da escolta de Paulo, At 27): a
 * túnica curta, a cota de malha (lorica hamata) com as ptérigas e o cinturão, as condecorações do centurião, a capa
 * militar, as cáligas e as grevas, o elmo (com a crista transversa do centurião), o pilo, a vara de videira e o
 * escudo. A roupa e o elmo entram também na criação; o que vai na mão, só nos NPCs (ver `doJogador`).
 */
import { sombra } from '../cor';
import { Mat, type Pintura } from '../Pintura';
import { abaixoDoQuadril, cinto, colarinho, corpete, fileira, frente, manga, meioX, saia, tras } from './molde';
import { chaoNoBraco, naMao } from './povo';
import type { DefPeca } from './tipos';

const VERMELHO = 0xa8262a;
const MALHA = 0x8a8c92;
const BRONZE = 0xc49a4a;
const OURO = 0xd9b24a;
const PRATA = 0xc8ccd2;
const COURO = 0x6a4428;
const FERRO = 0xb0a890;
const MADEIRA = 0x7a5a36;
const VIDEIRA = 0x6a4a2a;

/** A cota de malha: anéis miúdos, claro e escuro em xadrez. */
const anel = (cor: number) => (x: number, y: number, z: number) => ((x + y + z + 300) % 2 ? cor : sombra(cor, 0.2));

/** O voxel mais à frente em (x, y), ou o da fileira (para pôr coisas por cima da roupa). */
const frenteDe = (p: Pintura, x: number, y: number) => frente(p, x, y) ?? fileira(p, Math.max(0, y)).z1;

/**
 * A cota de malha por cima da túnica: do quadril aos ombros, as dobras sobre os ombros, as ptérigas (as tiras de
 * couro com as pontas de metal) e o cinturão de placas, com o gládio na bainha. O centurião leva o gládio do lado
 * esquerdo e as fáleras no peito; o soldado, o gládio do lado direito.
 */
function lorica(p: Pintura, [malha, couro, metal]: number[], centuriao: boolean) {
  const cota = anel(malha);
  // as dobras de malha nos ombros
  if (p.ehBraco) {
    const { comp } = p.m.braco;
    p.casca(cota, Mat.Metal, (_x, y) => y >= comp - 4);
  }
  if (p.parte !== 'tronco') return;
  const { corpo, cintura, peito } = p.m.tronco;
  p.casca(cota, Mat.Metal, (_x, y) => y >= 0 && y < corpo);
  // a malha desce um pouco abaixo do quadril
  saia(p, cota, 2, { folga: 1, mat: Mat.Metal });
  // as ptérigas: tiras de couro alternadas, as pontas de metal
  const ate = abaixoDoQuadril(p, 0.3);
  const tira = (x: number, _y: number, z: number) => ((x + z + 200) % 2 ? couro : sombra(couro, 0.3));
  saia(p, tira, ate, { folga: 2, barra: metal, mat: Mat.Couro });
  for (let k = 3; k <= ate; k++) p.g.cada((x, y, z) => void (y === -k && (x + z + 200) % 3 === 0 && p.apagar(x, y, z)));
  // o cinturão de placas de metal e o avental de tiras com rebites na frente
  cinto(p, (x) => ((x + 200) % 3 ? metal : sombra(metal, 0.3)), cintura - 1, 2, Mat.Metal);
  const c = meioX(p);
  for (let x = Math.floor(c) - 1; x <= Math.floor(c) + 1; x += 2)
    for (let y = -ate + 1; y < cintura - 1; y++) p.ponto(x, y, frenteDe(p, x, y) + 1, y % 3 === 0 ? metal : couro, Mat.Couro);
  // o gládio na bainha, preso ao cinturão
  const f = fileira(p, cintura);
  const xs = centuriao ? f.x0 - 3 : f.x1 + 3;
  const zs = Math.round((f.z0 + f.z1) / 2);
  for (let y = cintura - 12; y < cintura; y++) p.caixa(xs, y, zs, 1, 1, 2, y < cintura - 10 ? metal : sombra(couro, 0.35), Mat.Couro);
  p.caixa(xs, cintura, zs, 1, 2, 2, metal, Mat.Metal).ponto(xs, cintura + 2, zs, MADEIRA).ponto(xs, cintura + 3, zs, metal, Mat.Metal);
  if (centuriao) {
    // as fáleras: as condecorações de ouro e de prata presas numa grade de correias sobre o peito
    const xe = Math.floor(c) - 3, xd = Math.floor(c) + 2;
    for (let y = peito - 4; y < corpo - 1; y++) for (const x of [xe, xd]) p.ponto(x, y, frenteDe(p, x, y) + 1, couro, Mat.Couro);
    for (let x = xe; x <= xd; x++) for (const y of [peito - 4, corpo - 2]) p.ponto(x, y, frenteDe(p, x, y) + 1, couro, Mat.Couro);
    const discos: [number, number, number][] = [[xe, peito - 2, OURO], [xd, peito - 2, OURO], [Math.floor(c) - 1, peito, PRATA], [xe, peito + 1, PRATA], [xd, peito + 1, PRATA]];
    for (const [x, y, cor] of discos) p.caixa(x, y, frenteDe(p, x, y) + 1, 2, 2, 1, cor, Mat.Metal);
  }
}

export const ROUPAS_ROMANAS: DefPeca[] = [
  {
    id: 'tunica_curta', nome: 'Túnica curta', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', sugerido: 'm',
    cores: [{ nome: 'Túnica', padrao: VERMELHO }, { nome: 'Barra', padrao: sombra(VERMELHO, 0.25) }],
    pintar(p, [r, barra]) {
      // a túnica de lã do soldado e do trabalhador: manga curta, a barra acima do joelho
      manga(p, r, 'curta');
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, r, abaixoDoQuadril(p, 0.32), { roda: 1, barra, alturaBarra: 1 });
      colarinho(p, sombra(r, 0.15), Mat.Tecido, true);
    },
  },
  {
    id: 'lorica_hamata', nome: 'Cota de malha', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo', sugerido: 'm',
    cores: [{ nome: 'Malha', padrao: MALHA }, { nome: 'Couro', padrao: COURO }, { nome: 'Metal', padrao: BRONZE }],
    pintar: (p, cores) => lorica(p, cores, false),
  },
  {
    id: 'lorica_centuriao', nome: 'Cota de centurião', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo', sugerido: 'm',
    cores: [{ nome: 'Malha', padrao: MALHA }, { nome: 'Couro', padrao: COURO }, { nome: 'Metal', padrao: BRONZE }],
    pintar: (p, cores) => lorica(p, cores, true),
  },
  {
    id: 'capa_militar', nome: 'Capa militar', categoria: 'Costas', encaixe: 'costas', epoca: 'antigo',
    cores: [{ nome: 'Capa', padrao: 0x8e1a20 }, { nome: 'Fíbula', padrao: BRONZE }],
    pintar(p, [cor, fibula]) {
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      const f = fileira(p, corpo - 1);
      const ate = abaixoDoQuadril(p, 0.62);
      // o sago: caído reto nas costas, das dobras do ombro até o joelho; a fíbula no ombro direito
      for (let x = f.x0 - 1; x <= f.x1 + 1; x++) {
        const zt = Math.min(tras(p, x, corpo - 1) ?? f.z0, tras(p, x, 0) ?? f.z0) - 1;
        for (let y = -ate; y < corpo + 1; y++) p.ponto(x, y, zt - (y < 0 ? 1 : 0), y < 0 && (x + y) % 5 === 0 ? sombra(cor, 0.15) : cor);
        for (let z = zt; z <= Math.round((f.z0 + f.z1) / 2); z++) p.ponto(x, corpo, z, cor);
      }
      p.caixa(f.x1, corpo, f.z1 - 1, 2, 2, 1, fibula, Mat.Metal);
    },
  },
  {
    id: 'caligas', nome: 'Cáligas', categoria: 'Pés', encaixe: 'pes', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: COURO }, { nome: 'Grevas', padrao: COURO }],
    pintar(p, [couro, grevas]) {
      if (!p.ehCanela) return;
      const { pe, d } = p.m.perna;
      // a sola cravejada e as tiras abertas até o meio da canela, a pele por entre elas
      p.cobrir(couro, Mat.Couro, (x, y, z) => y === 0 || (y < pe && (x + z) % 2 === 0) || (y >= pe && y < pe + 5 && y % 2 === 0));
      p.cobrir(sombra(couro, 0.4), Mat.Liso, (_x, y) => y === 0);
      // as grevas (o centurião): a placa de metal na frente da canela, quando têm cor própria
      if (grevas !== couro) p.cobrir(grevas, Mat.Metal, (_x, y, z) => y >= pe + 1 && y < p.m.perna.canela - 1 && z >= Math.floor(d / 2));
    },
  },
];

/** O elmo (galea): a calota, a pala, a proteção da nuca e as abas das faces; no alto, um botão ou a crista. */
function elmo(p: Pintura, [ferro, metal, crina]: number[], crista: boolean) {
  if (p.parte !== 'cabeca') return;
  const { w, h, d } = p.m.cabeca;
  const casco = (x: number, y: number, z: number) => ((x * 7 + y * 3 + z * 5) % 11 === 0 ? sombra(ferro, 0.1) : ferro);
  // a calota, por fora da cabeça, da testa para cima
  for (let y = 7; y <= h; y++)
    for (let x = -1; x <= w; x++)
      for (let z = -1; z <= d; z++) {
        const borda = x === -1 || x === w || z === -1 || z === d || y === h;
        if (borda && !(z === d && y < 9)) p.ponto(x, y, z, casco, Mat.Metal);
      }
  // a pala na testa e o reforço em cruz no alto
  for (let x = -1; x <= w; x++) p.ponto(x, 8, d, metal, Mat.Metal);
  for (let x = 0; x < w; x++) p.ponto(x, h + 1, Math.floor(d / 2), metal, Mat.Metal);
  for (let z = 0; z < d; z++) p.ponto(Math.floor(w / 2), h + 1, z, metal, Mat.Metal);
  // a proteção da nuca, larga e caída
  for (let y = 2; y < 7; y++) for (let x = -1; x <= w; x++) p.ponto(x, y, -1, casco, Mat.Metal);
  for (let x = -2; x <= w + 1; x++) p.ponto(x, 2, -2, casco, Mat.Metal).ponto(x, 1, -3, metal, Mat.Metal);
  // as abas das faces, com o rebite
  for (const x of [-1, w])
    for (let y = 1; y < 7; y++) for (let z = Math.floor(d / 2) - 1; z < d - 1; z++) p.ponto(x, y, z, casco, Mat.Metal);
  for (const x of [-2, w + 1]) p.ponto(x, 4, d - 3, metal, Mat.Metal);
  // o cabelo curto que aparece entre a aba e a nuca (o elmo corta o resto, para não vazar por fora do ferro)
  for (const x of [-1, w]) for (let y = 3; y < 7; y++) for (let z = 0; z < Math.floor(d / 2) - 1; z++) p.ponto(x, y, z, p.v.corCabelo, Mat.Cabelo);
  if (crista) {
    // a crista transversa de crina, de orelha a orelha: para os homens acharem o centurião no meio da batalha
    for (let x = -3; x <= w + 2; x++) {
      const alto = 6 - Math.round(Math.abs(x + 0.5 - w / 2) * 0.4);
      for (let y = h + 2; y < h + 2 + alto; y++)
        for (let z = Math.floor(d / 2) - 1; z <= Math.floor(d / 2) + 1; z++) p.ponto(x, y, z, (x + y + z) % 3 ? crina : sombra(crina, 0.2), Mat.Cabelo);
    }
    for (let x = -3; x <= w + 2; x++) p.ponto(x, h + 1, Math.floor(d / 2), metal, Mat.Metal);
  } else p.caixa(Math.floor(w / 2) - 1, h + 1, Math.floor(d / 2) - 1, 2, 2, 2, metal, Mat.Metal);
}

export const ELMOS: DefPeca[] = [
  {
    id: 'galea', nome: 'Elmo romano', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo', sugerido: 'm', cortaCabelo: 12,
    cores: [{ nome: 'Ferro', padrao: FERRO }, { nome: 'Bronze', padrao: BRONZE }],
    pintar: (p, [ferro, metal]) => elmo(p, [ferro, metal, 0], false),
  },
  {
    id: 'galea_crista', nome: 'Elmo de centurião', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo', sugerido: 'm', cortaCabelo: 12,
    cores: [{ nome: 'Ferro', padrao: FERRO }, { nome: 'Bronze', padrao: BRONZE }, { nome: 'Crista', padrao: 0xb8202a }],
    pintar: (p, cores) => elmo(p, cores, true),
  },
];

export const MAOS_ROMANAS: DefPeca[] = [
  naMao({
    id: 'pilo', nome: 'Pilo', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Haste', padrao: MADEIRA }, { nome: 'Ferro', padrao: 0x9a9ca2 }],
    pintar(p, [haste, ferro]) {
      // a lança de arremesso: a haste de madeira, o peso de chumbo e a ponta comprida e fina de ferro
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      const topo = p.m.braco.comp + 14;
      for (let y = chaoNoBraco(p) + 1; y < topo; y++) p.ponto(x, y, z, haste, Mat.Couro);
      p.caixa(x - 1, topo - 1, z - 1, 3, 2, 3, ferro, Mat.Metal);
      for (let y = topo + 1; y < topo + 11; y++) p.ponto(x, y, z, ferro, Mat.Metal);
      p.ponto(x, topo + 11, z, sombra(ferro, -0.3), Mat.Metal);
    },
  }),
  naMao({
    id: 'vara_videira', nome: 'Vara de videira', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Videira', padrao: VIDEIRA }],
    pintar(p, [cor]) {
      // o sinal do centurião (com ela comandava e castigava): curta, nodosa, segura de pé
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      for (let y = -10; y < p.m.braco.comp - 3; y++) p.ponto(x + (y % 7 === 0 ? 1 : 0), y, z, y % 7 === 0 ? sombra(cor, 0.25) : cor, Mat.Couro);
    },
  }),
  naMao({
    id: 'escudo', nome: 'Escudo', categoria: 'Mãos', epoca: 'antigo', mao: 'E',
    cores: [{ nome: 'Escudo', padrao: VERMELHO }, { nome: 'Bronze', padrao: BRONZE }, { nome: 'Raios', padrao: OURO }],
    pintar(p, [cor, metal, raio]) {
      // o escudo grande, curvo, preso ao braço por fora: as bordas e o umbo de metal, os raios pintados
      const { comp, d } = p.m.braco;
      const y0 = -12, y1 = comp - 2, z0 = Math.floor(d / 2) - 8, z1 = Math.floor(d / 2) + 8;
      const zc = (z0 + z1) / 2, yc = Math.round((y0 + y1) / 2);
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++) {
          const borda = y === y0 || y === y1 || z === z0 || z === z1;
          const curva = Math.abs(z - zc) > 5 ? 1 : 0;
          const desenho = Math.abs(Math.abs(z - zc) - Math.abs(y - yc) * 0.6) < 0.6 && Math.abs(y - yc) > 2;
          p.ponto(-2 + curva, y, z, borda ? metal : desenho ? raio : cor, borda ? Mat.Metal : Mat.Couro);
        }
      p.caixa(-4, yc - 1, Math.round(zc) - 1, 2, 3, 3, metal, Mat.Metal);
    },
  }),
];
