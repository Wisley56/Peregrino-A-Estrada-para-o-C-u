/**
 * Tipos do personagem: o que o jogador escolhe na criação (a `Identidade`, que vai no save) e os nomes das peças do
 * boneco. Ver DEVELOPER.md, seção "Personagem".
 */
export type Genero = 'm' | 'f';
/** A criança só existe nos NPCs: o peregrino começa jovem e o jogo o envelhece. */
export type Idade = 'crianca' | 'jovem' | 'adulto' | 'idoso';
export type Compleicao = 'magro' | 'medio' | 'forte';
export type Epoca = 'antigo' | 'moderno' | 'atemporal';

/** Onde uma peça se veste. Cada encaixe leva no máximo uma peça. `maoE`/`maoD`: o que a mão segura; `aureola`: só santos. */
export type Encaixe = 'tronco' | 'porCima' | 'pernas' | 'pes' | 'cabeca' | 'olhos' | 'orelhas' | 'pescoco' | 'pulsoE' | 'pulsoD' | 'costas' | 'maoE' | 'maoD' | 'aureola';

/** As malhas do boneco, uma por articulação (o chapéu é à parte para balançar). */
export type Parte = 'coxaE' | 'canelaE' | 'coxaD' | 'canelaD' | 'tronco' | 'cabeca' | 'chapeu' | 'bracoE' | 'bracoD';

export const PARTES: Parte[] = ['coxaE', 'canelaE', 'coxaD', 'canelaD', 'tronco', 'cabeca', 'chapeu', 'bracoE', 'bracoD'];

export interface PecaVestida {
  id: string;
  /** As cores editáveis da peça, na ordem de `DefPeca.cores`. */
  cores: number[];
}

/** `estigma`: as chagas de São Francisco (só NPCs; o pincel da criação não oferece). */
export type TipoMarca = 'pinta' | 'sinal' | 'cicatriz' | 'estigma';
export type AreaSardas = 'nariz' | 'rosto' | 'rostoBracos';

/** Uma marca posta à mão na pele: a parte do corpo e o voxel (em coordenadas da parte). */
export interface Marca {
  tipo: TipoMarca;
  parte: Parte;
  x: number;
  y: number;
  z: number;
}

export interface Rosto {
  formato: string;
  olhos: string;
  corOlhos: number;
  sobrancelhas: string;
  /** `null` segue a cor do cabelo. */
  corSobrancelhas: number | null;
  nariz: string;
  boca: string;
  /** `null` é a cor natural, tirada da pele. */
  corLabios: number | null;
  orelhas: string;
  barba: string;
  bigode: string;
}

export interface Identidade {
  versao: 2;
  nome: string;
  genero: Genero;
  /** A idade não é escolhida: vem da história. Fica no save só por compatibilidade. */
  idade: Idade;
  corpo: { altura: number; compleicao: Compleicao };
  pele: number;
  rosto: Rosto;
  marcas: { sardas: number; areaSardas: AreaSardas; pontos: Marca[] };
  cabelo: { id: string; cor: number; mechas: number | null };
  pecas: Partial<Record<Encaixe, PecaVestida>>;
}
