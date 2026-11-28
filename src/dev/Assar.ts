/**
 * O forno do mundo leve (só no desenvolvimento; o jogo publicado não o importa). Constrói as regiões ao ar livre
 * sozinhas, como na largada, e assa o chão e os marcos delas (`MundoLeve.ts`). Quem chama é o teste
 * `testes/fumaca/mundo-leve.spec.ts`: com `npm run assar` ele grava o arquivo; no teste de fumaça, confere que o
 * arquivo do repositório ainda é o que as regiões dão.
 */
import { Mundo } from '../mundo/Mundo';
import { Deserto } from '../mundo/Deserto';
import { Cidade } from '../mundo/Cidade';
import { BahiaAlta, BahiaBaixa } from '../mundo/Bahia';
import { Creta } from '../mundo/Creta';
import { Naufragio } from '../mundo/Naufragio';
import { Malta } from '../mundo/Malta';
import type { Area } from '../mundo/Area';
import { assarMundo, desserializar, diferencas, serializar, type IdRegiaoAberta } from '../mundo/aberto/MundoLeve';

const nada = () => {};

function construir(): Record<IdRegiaoAberta, Area> {
  return {
    vale: new Mundo(),
    deserto: new Deserto({ sussurro: nada, miragemDesfeita: nada }),
    cidade: new Cidade(),
    bahiaalta: new BahiaAlta({ lutaComecou: nada, socorrido: nada, petrificou: nada }),
    bahiabaixa: new BahiaBaixa(),
    creta: new Creta(),
    naufragio: new Naufragio({ lutaComecou: nada }),
    malta: new Malta(),
  };
}

const paraBase64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const deBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Assa agora e devolve o arquivo em base64. */
export function assarAgora(): string {
  const areas = construir();
  return paraBase64(serializar(assarMundo((id) => areas[id])));
}

/** O que mudou entre o arquivo (em base64) e o que as regiões dão agora (vazio: está em dia). */
export function conferir(arquivo: string): string[] {
  const areas = construir();
  const agora = assarMundo((id) => areas[id]);
  const bytes = deBase64(arquivo);
  try {
    return diferencas(desserializar(bytes.buffer), agora);
  } catch (e) {
    return [String(e)];
  }
}
