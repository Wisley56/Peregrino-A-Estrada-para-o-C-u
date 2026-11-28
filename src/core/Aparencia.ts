/**
 * A aparência do peregrino mora em `src/personagem/`; este módulo só reexporta o que o resto do jogo usa.
 * `TONS_PELE` continua sendo a paleta antiga de 8 tons, que os NPCs usam (eles não mudam com a criação nova).
 */
export {
  type Genero, type Idade, type Identidade, type Visual,
  NOMES_IDADE, NOMES_SUGERIDOS, TAMANHO_NOME, corCabeloNaIdade, identidadePadrao, normalizar, visualDe,
} from '../personagem/Identidade';
export { misturar } from '../personagem/cor';
export { PELES_V1 as TONS_PELE } from '../personagem/catalogo/cores';
