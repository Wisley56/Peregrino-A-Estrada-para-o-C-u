import type * as THREE from 'three';
import type { Predefinicao } from './Preferencias';

/**
 * A predefinição sugerida na primeira vez que o jogo abre, antes de o jogador mexer nos Gráficos: o jogo mede uns
 * segundos da tela inicial na predefinição média e olha o nome da placa de vídeo.
 *
 * - Desenho por software (SwiftShader, llvmpipe, o "Basic Render" do Windows) ou menos de 35 qps: baixa.
 * - Menos de 52 qps: média (a resolução dinâmica cuida do resto).
 * - Placa dedicada folgada: alta. A ultra nunca é sugerida: é escolha de quem sabe que a máquina aguenta.
 *
 * Com a sincronia vertical os qps param no da tela, então a medida só diz se a média cabe; a placa decide se sobe.
 */
export function sugerirPredefinicao(qps: number, placa: string): Exclude<Predefinicao, 'personalizada' | 'ultra'> {
  if (SOFTWARE.test(placa) || qps < 35) return 'baixa';
  if (qps < 52) return 'media';
  return DEDICADA.test(placa) && !INTEGRADA.test(placa) ? 'alta' : 'media';
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|microsoft basic/i;
const DEDICADA = /nvidia|geforce|quadro|rtx|gtx|radeon\s*(rx|pro|r9|vii)|\brx\s*\d{3,4}|arc\s*a\d/i;
const INTEGRADA = /intel.*(hd|uhd|iris)|vega\s*\d+\s*graphics|radeon\(tm\) graphics|radeon graphics|mali|adreno|powervr/i;

/** O nome da placa de vídeo, quando o navegador conta (senão, vazio). */
export function nomeDaPlaca(renderer: THREE.WebGLRenderer): string {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  } catch {
    return '';
  }
}

/** Mede os quadros da tela inicial: 1,5 s de aquecimento e 3 s contados. */
export class Sondagem {
  private tempo = 0;
  private quadros = 0;
  private contado = 0;

  /** Conta um quadro; devolve os qps medidos quando a medida termina, senão `null`. */
  medir(intervalo: number): number | null {
    if (!(intervalo > 0) || intervalo > 0.25) return null;
    this.tempo += intervalo;
    if (this.tempo < 1.5) return null;
    this.quadros++;
    this.contado += intervalo;
    return this.contado >= 3 ? this.quadros / this.contado : null;
  }
}
