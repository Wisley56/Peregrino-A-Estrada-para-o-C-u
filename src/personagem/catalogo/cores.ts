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
