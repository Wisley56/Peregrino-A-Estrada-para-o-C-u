/**
 * Resolução dinâmica: baixa a resolução quando os quadros passam do tempo do alvo (60 ou 30 qps) e a devolve quando
 * sobra folga. A `escala` (de `ESCALA_MIN` a 1) multiplica a resolução escolhida na tela de Gráficos.
 *
 * Com sincronia vertical, o intervalo dos quadros nunca fica abaixo do da tela, então não dá para medir a folga
 * direto. Por isso a subida é uma tentativa: depois de um tempo bom, sobe um degrau; se o tempo piorar logo em
 * seguida, volta e espera o dobro antes de tentar de novo (até `ESPERA_MAX`). Uma tentativa que se sustenta devolve
 * a paciência.
 */
export const ESCALA_MIN = 0.6;
/** Quanto o tempo do quadro pode passar do alvo antes de baixar (15%). */
const FOLGA_ALTA = 1.15;
/** Até quanto acima do alvo ainda conta como tempo bom (a sincronia da tela oscila um pouco). */
const FOLGA_BOA = 1.05;
const DESCE = 0.9;
const SOBE = 1.08;
/** Segundos sem mexer depois de uma mudança (o tempo do quadro leva um pouco para assentar). */
const ASSENTAR = 1;
const ESPERA_MIN = 4;
const ESPERA_MAX = 60;
/** Uma descida até tantos segundos depois de uma subida desfaz a tentativa. */
const JANELA_TENTATIVA = 3;

export class ResolucaoDinamica {
  escala = 1;
  /** Média móvel do intervalo dos quadros (s). */
  private media = 0;
  private assentar = 0;
  private bom = 0;
  private espera = ESPERA_MIN;
  /** Segundos desde a última subida (Infinity: nenhuma tentativa em aberto). */
  private desdeSubida = Infinity;

  /** Volta à resolução cheia (a tela de Gráficos mudou). */
  reiniciar() {
    this.escala = 1;
    this.media = 0;
    this.assentar = ASSENTAR;
    this.bom = 0;
    this.espera = ESPERA_MIN;
    this.desdeSubida = Infinity;
  }

  /**
   * Conta um quadro que levou `intervalo` segundos. Devolve a escala nova quando ela muda, ou `null`.
   * Quadros muito longos (carregamento, aba escondida) são ignorados.
   */
  medir(intervalo: number, alvoQps: number): number | null {
    if (!(intervalo > 0) || intervalo > 0.1) return null;
    this.media = this.media ? this.media + (intervalo - this.media) * 0.1 : intervalo;
    this.desdeSubida += intervalo;
    if (this.desdeSubida > JANELA_TENTATIVA && this.desdeSubida - intervalo <= JANELA_TENTATIVA)
      this.espera = Math.max(ESPERA_MIN, this.espera / 2); // a tentativa se sustentou
    if ((this.assentar -= intervalo) > 0) return null;
    const alvo = 1 / alvoQps;
    if (this.media > alvo * FOLGA_ALTA) {
      this.bom = 0;
      if (this.escala <= ESCALA_MIN) return null;
      // desceu logo depois de subir: a subida não cabia
      if (this.desdeSubida <= JANELA_TENTATIVA) this.espera = Math.min(ESPERA_MAX, this.espera * 2);
      this.desdeSubida = Infinity;
      return this.mudar(Math.max(ESCALA_MIN, this.escala * DESCE));
    }
    if (this.media <= alvo * FOLGA_BOA) this.bom += intervalo;
    else this.bom = 0;
    if (this.escala < 1 && this.bom >= this.espera) {
      this.bom = 0;
      this.desdeSubida = 0;
      return this.mudar(Math.min(1, this.escala * SOBE));
    }
    return null;
  }

  private mudar(escala: number) {
    this.escala = Math.round(escala * 100) / 100;
    this.assentar = ASSENTAR;
    this.media = 0;
    return this.escala;
  }
}
