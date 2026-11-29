import type { Pintura } from '../Pintura';
import type { Encaixe, Epoca, Genero } from '../tipos';

export interface CorItem {
  nome: string;
  padrao: number;
}

interface ItemBase {
  id: string;
  nome: string;
  epoca: Epoca;
  /** Agrupa o seletor (por exemplo "Curtos" ou "Presos"). */
  categoria: string;
  /** Para qual corpo o item aparece primeiro no seletor (sem isso, os dois). Nada é proibido a nenhum corpo. */
  sugerido?: Genero;
}

/** Uma peça de roupa ou um acessório. `pintar` é chamada uma vez para cada parte do boneco. */
export interface DefPeca extends ItemBase {
  encaixe: Encaixe;
  cores: CorItem[];
  /** Encaixes que a peça ocupa também (o vestido e a batina ocupam as pernas). */
  ocupa?: Encaixe[];
  /** Quantos voxels do alto da cabeça a peça cobre (o cabelo ali some). 0 = só acima da cabeça. */
  cortaCabelo?: number;
  /** A peça vai na parte `chapeu` e balança no passo (chapéus de aba). */
  mola?: boolean;
  /** Só para NPCs (auréola, mitra, báculo, os atributos de um santo): fica fora da criação e do sorteio. */
  soNpc?: boolean;
  /** Objeto de mão que não acompanha os gestos (o cajado, o báculo): a outra mão é a que gesticula. */
  firme?: boolean;
  pintar(p: Pintura, cores: number[]): void;
}

export interface DefCabelo extends ItemBase {
  pintar(p: Pintura): void;
}

/** Uma opção de um traço do rosto (formato, olhos, nariz…). */
export interface OpcaoRosto {
  id: string;
  nome: string;
  pintar(p: Pintura): void;
}
