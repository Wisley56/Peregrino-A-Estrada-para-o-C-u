/** As paletas da criação. As cores livres (seletor de matiz) aceitam qualquer outra. */
export interface CorNomeada {
  valor: number;
  nome: string;
}

/** Os 8 tons da primeira versão, na ordem antiga (o save antigo guardava o índice). */
export const PELES_V1 = [0xf4d6c0, 0xe8bc9c, 0xd6a47e, 0xc28a62, 0x9a6a46, 0x7e5236, 0x603e2a, 0x45291c];

export const CABELOS_V1: CorNomeada[] = [
  { valor: 0x231a17, nome: 'Preto' },
  { valor: 0x3b2618, nome: 'Castanho-escuro' },
  { valor: 0x6e4628, nome: 'Castanho' },
  { valor: 0x9c4822, nome: 'Ruivo' },
  { valor: 0xd0a865, nome: 'Loiro' },
];

export const ROUPAS_V1: CorNomeada[] = [
  { valor: 0xd8cdb4, nome: 'Linho cru' },
  { valor: 0x6a84b4, nome: 'Azul do manto' },
  { valor: 0xa65448, nome: 'Barro' },
  { valor: 0x83905a, nome: 'Oliveira' },
  { valor: 0x8a74a8, nome: 'Violeta' },
  { valor: 0xa4805a, nome: 'Couro' },
];

/** Cores fixas da primeira versão (o padrão de várias peças). */
export const FIXAS = {
  calca: 0x5b4a3a,
  meia: 0x6b5444,
  sandalia: 0x5a3a1e,
  corda: 0xd8c79a,
  cordaBranca: 0xeee8d8,
  chapeu: 0x7a5a36,
  vieira: 0xf2eee0,
  galao: 0xc9a24a,
  cajado: 0x8b6a3c,
  cabaca: 0xd89a3a,
  olho: 0x2a1a12,
  estola: 0xb8333a,
};

/** 16 tons de pele, do mais claro ao mais escuro (inclui os 8 antigos). */
export const PELES: number[] = [
  0xfbe3d3, 0xf4d6c0, 0xeec6a8, 0xe8bc9c, 0xdcaa86, 0xd6a47e, 0xc9966e, 0xc28a62,
  0xb07a52, 0x9a6a46, 0x8a5c3c, 0x7e5236, 0x6e4630, 0x603e2a, 0x523422, 0x45291c,
];

export const CORES_CABELO: CorNomeada[] = [
  ...CABELOS_V1,
  { valor: 0x8a5a32, nome: 'Mel' },
  { valor: 0xe6cf98, nome: 'Loiro claro' },
  { valor: 0x6a2418, nome: 'Acaju' },
  { valor: 0xc9c5bd, nome: 'Grisalho' },
  { valor: 0xf2efe8, nome: 'Branco' },
  { valor: 0x3a5aa8, nome: 'Azul' },
  { valor: 0xd06a9a, nome: 'Rosa' },
  { valor: 0x6a3a9a, nome: 'Roxo' },
  { valor: 0x3a8a5a, nome: 'Verde' },
];

export const CORES_TECIDO: CorNomeada[] = [
  ...ROUPAS_V1,
  { valor: 0xf2eee4, nome: 'Branco' },
  { valor: 0x9a9890, nome: 'Cinza' },
  { valor: 0x2a2a2e, nome: 'Preto' },
  { valor: 0x2c3a5c, nome: 'Marinho' },
  { valor: 0x4a6a9a, nome: 'Jeans' },
  { valor: 0xa83030, nome: 'Vermelho' },
  { valor: 0x6a2232, nome: 'Vinho' },
  { valor: 0xd8a83a, nome: 'Mostarda' },
  { valor: 0xd8743a, nome: 'Laranja' },
  { valor: 0x4a5a32, nome: 'Musgo' },
  { valor: 0xb8a47a, nome: 'Cáqui' },
  { valor: 0xe08aa8, nome: 'Rosa' },
  { valor: 0x5aa8a0, nome: 'Turquesa' },
  { valor: 0x5a3a24, nome: 'Café' },
];

export const CORES_OLHOS: CorNomeada[] = [
  { valor: 0x2a1a12, nome: 'Castanho-escuro' },
  { valor: 0x5a3a1e, nome: 'Castanho' },
  { valor: 0x8a6a2a, nome: 'Mel' },
  { valor: 0x4a6a3a, nome: 'Verde' },
  { valor: 0x3a6a9a, nome: 'Azul' },
  { valor: 0x6a7a8a, nome: 'Cinza' },
  { valor: 0x111111, nome: 'Preto' },
];

export const CORES_LABIOS: CorNomeada[] = [
  { valor: 0xc07a6a, nome: 'Rosado' },
  { valor: 0xa84a4a, nome: 'Vermelho' },
  { valor: 0x8a3a4a, nome: 'Vinho' },
  { valor: 0x9a6a5a, nome: 'Nude' },
];
