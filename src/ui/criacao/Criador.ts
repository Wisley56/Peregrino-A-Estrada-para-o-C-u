import type * as THREE from 'three';
import { CABELOS, TRACOS, pecasDoJogador as pecasDo, peca as defPeca, type DefPeca, type Traco } from '../../personagem/catalogo';
import { CORES_CABELO, CORES_LABIOS, CORES_OLHOS, CORES_TECIDO, PELES, type CorNomeada } from '../../personagem/catalogo/cores';
import {
  ALTURAS, COMPLEICOES, MAX_MARCAS, NOMES_IDADE, NOMES_SUGERIDOS, TAMANHO_NOME, copiar, identidadePadrao, normalizar, visualDe, type Visual,
} from '../../personagem/Identidade';
import { PARTES_MARCAVEIS, marcaEm } from '../../personagem/Marcas';
import { ENCAIXES_ACESSORIO, sortear, type ParteDoSorteio } from '../../personagem/Sorteio';
import { VISUAIS, aplicarVisual } from '../../personagem/catalogo/visuais';
import type { AreaSardas, Compleicao, Encaixe, Epoca, Genero, Idade, Identidade, Parte, TipoMarca } from '../../personagem/tipos';
import { moverFoco } from '../NavegacaoControle';
import { rubiSVG } from '../Vitral';
import { Miniaturas, type Foco } from './Miniaturas';
import { corLivre } from './SeletorCor';

/** O que a câmera da criação enquadra. */
export type Enquadre = 'corpo' | 'rosto' | 'busto' | 'tronco' | 'pernas' | 'pes' | 'pulsoE' | 'pulsoD' | 'costas';

/** O que a criação pede ao jogo: o boneco, a câmera e o fim. */
export interface PalcoCriacao {
  renderer: THREE.WebGLRenderer | null;
  vestir(id: Identidade, idadePrevia: Idade): void;
  enquadrar(e: Enquadre): void;
  zoom(fator: number): void;
  andar(sim: boolean): void;
  /** O voxel do boneco sob o ponto da tela (para o pincel de marcas), e se ali é pele à mostra. */
  apontar(cx: number, cy: number): { parte: Parte; x: number; y: number; z: number; pele: boolean } | null;
  confirmar(id: Identidade): void;
  voltar(): void;
}

type Aba = 'corpo' | 'rosto' | 'marcas' | 'cabelo' | 'roupas' | 'acessorios';
const ABAS: { id: Aba; nome: string; sorteio: ParteDoSorteio[] }[] = [
  { id: 'corpo', nome: 'Corpo', sorteio: ['corpo'] },
  { id: 'rosto', nome: 'Rosto', sorteio: ['rosto'] },
  { id: 'marcas', nome: 'Marcas', sorteio: ['marcas'] },
  { id: 'cabelo', nome: 'Cabelo', sorteio: ['cabelo'] },
  { id: 'roupas', nome: 'Roupas', sorteio: ['roupas'] },
  { id: 'acessorios', nome: 'Acessórios', sorteio: ['acessorios'] },
];

const ENCAIXES_ROUPA: Encaixe[] = ['tronco', 'porCima', 'pernas', 'pes'];
/** Encaixes que podem ficar vazios. */
const OPCIONAL = new Set<Encaixe>(['porCima', ...ENCAIXES_ACESSORIO]);
const NOME_ENCAIXE: Record<Encaixe, string> = {
  tronco: 'Tronco', porCima: 'Por cima', pernas: 'Pernas', pes: 'Pés', cabeca: 'Cabeça', olhos: 'Olhos', orelhas: 'Orelhas',
  pescoco: 'Pescoço', pulsoE: 'Pulso esq.', pulsoD: 'Pulso dir.', costas: 'Costas', maoE: 'Mão esq.', maoD: 'Mão dir.', aureola: 'Auréola',
};
const FOCO_ENCAIXE: Record<Encaixe, Foco> = {
  tronco: 'tronco', porCima: 'tronco', pernas: 'pernas', pes: 'pes', cabeca: 'cabeca', olhos: 'cabeca', orelhas: 'cabeca',
  pescoco: 'busto', pulsoE: 'pulsoE', pulsoD: 'pulsoD', costas: 'costas', maoE: 'pulsoE', maoD: 'pulsoD', aureola: 'cabeca',
};
const ENQUADRE_ENCAIXE: Record<Encaixe, Enquadre> = {
  tronco: 'tronco', porCima: 'tronco', pernas: 'pernas', pes: 'pes', cabeca: 'rosto', olhos: 'rosto', orelhas: 'rosto',
  pescoco: 'busto', pulsoE: 'pulsoE', pulsoD: 'pulsoD', costas: 'costas', maoE: 'pulsoE', maoD: 'pulsoD', aureola: 'rosto',
};
const NOME_TRACO: Record<Traco, string> = {
  formato: 'Formato', olhos: 'Olhos', sobrancelhas: 'Sobrancelhas', nariz: 'Nariz', boca: 'Boca', orelhas: 'Orelhas', barba: 'Barba', bigode: 'Bigode',
};
const NOME_EPOCA: Record<Epoca, string> = { antigo: 'Antigo', moderno: 'Moderno', atemporal: '' };
const IDADES: Idade[] = ['jovem', 'adulto', 'idoso'];
const NOMES_ALTURA = ['Bem baixa', 'Baixa', 'Média', 'Alta', 'Bem alta'];
const NOMES_COMPLEICAO: Record<Compleicao, string> = { magro: 'Magra', medio: 'Média', forte: 'Forte' };
/** Encaixes cuja cor principal passa para a peça nova ao trocar (escolhe o azul, percorre os cortes em azul). */
const MANTEM_COR = new Set<Encaixe>(['tronco', 'porCima', 'pernas']);
const MAX_HISTORICO = 80;
const NOMES_SARDAS = ['Nenhuma', 'Poucas', 'Algumas', 'Muitas'];
const AREAS_SARDAS: { id: AreaSardas; nome: string }[] = [
  { id: 'nariz', nome: 'Nariz e bochechas' },
  { id: 'rosto', nome: 'Rosto inteiro' },
  { id: 'rostoBracos', nome: 'Rosto e braços' },
];
type Pincel = TipoMarca | 'borracha';
const PINCEIS: { id: Pincel; nome: string }[] = [
  { id: 'pinta', nome: 'Pinta' },
  { id: 'sinal', nome: 'Sinal' },
  { id: 'cicatriz', nome: 'Cicatriz' },
  { id: 'borracha', nome: 'Borracha' },
];
const MIRAS: { id: Enquadre; nome: string }[] = [
  { id: 'rosto', nome: 'Rosto' },
  { id: 'busto', nome: 'Pescoço e colo' },
  { id: 'pulsoE', nome: 'Braço esq.' },
  { id: 'pulsoD', nome: 'Braço dir.' },
];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

interface ItemGrade {
  id: string | null;
  nome: string;
  epoca?: Epoca;
  categoria?: string;
  mini?: { chave: string; foco: Foco; visual: () => Visual };
}

/**
 * A criação do peregrino: um painel de vitral com abas (Corpo, Rosto, Marcas, Cabelo, Roupas, Acessórios) sobre a cena 3D.
 * Toda a tela sai do catálogo (`src/personagem/catalogo`): um item novo aparece nela sem mexer aqui.
 * Teclado e controle andam pelo foco como nas outras telas; Q/E (LB/RB) trocam de aba; Ctrl+Z desfaz.
 */
export class Criador {
  private raiz: HTMLDivElement;
  private conteudo: HTMLDivElement;
  private id: Identidade;
  private readonly inicial: Identidade;
  private aba: Aba = 'corpo';
  private encaixeRoupa: Encaixe = 'tronco';
  private encaixeAcessorio: Encaixe = 'cabeca';
  private categoriaCabelo = 'Todos';
  private epoca: 'todas' | Exclude<Epoca, 'atemporal'> = 'todas';
  private idadePrevia: Idade;
  private andando = false;
  /** A linha de cor com o seletor livre aberto. */
  private corAberta: string | null = null;
  private historico: string[] = [];
  private futuro: string[] = [];
  /** Junta mudanças seguidas do mesmo controle (arrastar um seletor) num passo só do desfazer. */
  private ultimaMudanca = { chave: '', quando: 0 };
  private miniaturas: Miniaturas;
  /** Enquanto se arrasta um controle deslizante, a tela não se redesenha (o controle sumiria debaixo do dedo). */
  private adiarDesenho = false;
  private pincel: Pincel = 'pinta';
  private mira: Enquadre = 'rosto';
  /** Onde o botão do mouse desceu na cena (um clique sem arrastar é uma pincelada). */
  private toque: { x: number; y: number } | null = null;
  private apertar = (e: PointerEvent) => {
    const naCena = this.aba === 'marcas' && e.button === 0 && !this.raiz.contains(e.target as Node);
    this.toque = naCena ? { x: e.clientX, y: e.clientY } : null;
  };
  private soltar = (e: PointerEvent) => {
    const t = this.toque;
    this.toque = null;
    if (t && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) this.pincelar(e.clientX, e.clientY);
  };
  private teclado = (e: KeyboardEvent) => this.tecla(e);
  private roda = (e: WheelEvent) => this.rodar(e);

  constructor(inicial: Identidade | null, private palco: PalcoCriacao) {
    this.id = normalizar(inicial ?? undefined);
    this.inicial = copiar(this.id);
    this.idadePrevia = this.id.idade;
    this.miniaturas = new Miniaturas(palco.renderer);

    this.raiz = document.createElement('div');
    this.raiz.id = 'criacao';
    this.raiz.innerHTML = `
      <div class="rubi">${rubiSVG(15)}</div>
      <div class="painel">
        <h2></h2>
        <div class="linha nome">
          <label for="criacao-nome">Nome</label>
          <div class="campo-nome"><input id="criacao-nome" maxlength="${TAMANHO_NOME}" spellcheck="false" /><button class="sortear vb" title="Sortear um nome de santo">Sortear</button></div>
        </div>
        <nav class="abas">${ABAS.map((a) => `<button data-aba="${a.id}">${a.nome}</button>`).join('')}</nav>
        <div class="conteudo"></div>
        <div class="ferramentas">
          <button data-acao="sortear-aba" title="Sortear só esta aba">🎲 Aba</button>
          <button data-acao="sortear-tudo" title="Sortear tudo (menos nome e corpo)">🎲 Tudo</button>
          <button data-acao="desfazer" title="Desfazer (Ctrl+Z)">↶</button>
          <button data-acao="refazer" title="Refazer (Ctrl+Y)">↷</button>
          <button data-acao="restaurar" title="Voltar ao que era ao abrir">Restaurar</button>
        </div>
        <button class="confirmar vb rubi">Começar a peregrinação</button>
        <button class="voltar">‹ Voltar ao início</button>
        <div class="ajuda" data-controle="{LB}{RB} abas · {A} escolher · {B} voltar · analógico direito gira">Q/E abas · setas e Enter escolhem · Ctrl+Z desfaz · arraste a cena para girar, roda aproxima</div>
      </div>`;
    document.body.appendChild(this.raiz);
    this.conteudo = this.raiz.querySelector('.conteudo')!;

    const nome = this.raiz.querySelector<HTMLInputElement>('#criacao-nome')!;
    nome.value = this.id.nome;
    nome.addEventListener('input', () => {
      this.id.nome = nome.value;
      this.atualizarTitulo();
    });
    nome.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        nome.blur();
        moverFoco('ArrowDown');
        e.preventDefault();
      }
      e.stopPropagation();
    });
    this.raiz.querySelector('.sortear')!.addEventListener('click', () => this.sortearNome());
    this.raiz.querySelectorAll<HTMLButtonElement>('[data-aba]').forEach((b) => b.addEventListener('click', () => this.irPara(b.dataset.aba as Aba)));
    this.raiz.querySelector('.ferramentas')!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-acao]');
      if (b) this.acao(b.dataset.acao!);
    });
    this.raiz.querySelector('.confirmar')!.addEventListener('click', () => this.confirmar());
    this.raiz.querySelector('.voltar')!.addEventListener('click', () => this.voltar());
    window.addEventListener('keydown', this.teclado);
    window.addEventListener('wheel', this.roda, { passive: true });
    window.addEventListener('pointerdown', this.apertar);
    window.addEventListener('pointerup', this.soltar);

    this.atualizarTitulo();
    this.irPara('corpo');
    this.palco.vestir(copiar(this.id), this.idadePrevia);
  }

  // ——— estado ———

  /**
   * Muda a identidade, guarda o passo anterior para o desfazer e remonta o boneco. `chave` identifica o controle:
   * mudanças seguidas do mesmo controle em menos de 0,6 s viram um passo só.
   */
  private mudar(chave: string, f: (id: Identidade) => void) {
    const agora = performance.now();
    const juntar = chave === this.ultimaMudanca.chave && agora - this.ultimaMudanca.quando < 600;
    this.ultimaMudanca = { chave, quando: agora };
    if (!juntar) {
      this.historico.push(JSON.stringify(this.id));
      if (this.historico.length > MAX_HISTORICO) this.historico.shift();
      this.futuro.length = 0;
    }
    f(this.id);
    const nome = this.id.nome; // o campo do nome pode estar vazio ou com espaço no meio da digitação
    this.id = normalizar(this.id);
    this.id.nome = nome;
    this.aplicar();
  }

  private aplicar() {
    this.palco.vestir(copiar(this.id), this.idadePrevia);
    this.desenhar();
    this.atualizarFerramentas();
  }

  private acao(a: string) {
    const parar = () => (this.ultimaMudanca = { chave: '', quando: 0 });
    if (a === 'desfazer' || a === 'refazer') {
      const de = a === 'desfazer' ? this.historico : this.futuro;
      const para = a === 'desfazer' ? this.futuro : this.historico;
      const s = de.pop();
      if (!s) return;
      para.push(JSON.stringify(this.id));
      const nome = this.id.nome;
      this.id = normalizar(JSON.parse(s));
      this.id.nome = nome; // o nome tem o próprio campo e não entra no desfazer
      parar();
      this.aplicar();
      return;
    }
    if (a === 'restaurar') {
      this.mudar('restaurar', (id) => Object.assign(id, copiar(this.inicial), { nome: id.nome, genero: id.genero }));
      return parar();
    }
    const partes = a === 'sortear-tudo' ? ABAS.flatMap((x) => x.sorteio) : ABAS.find((x) => x.id === this.aba)!.sorteio;
    this.mudar('sortear', (id) => Object.assign(id, sortear(id, partes)));
    parar();
  }

  private atualizarFerramentas() {
    const b = (a: string) => this.raiz.querySelector<HTMLButtonElement>(`[data-acao="${a}"]`)!;
    b('desfazer').disabled = !this.historico.length;
    b('refazer').disabled = !this.futuro.length;
    this.raiz.querySelector<HTMLButtonElement>('.confirmar')!.disabled = !this.id.nome.trim();
  }

  private atualizarTitulo() {
    this.raiz.querySelector('h2')!.textContent = `Quem é você, peregrin${this.id.genero === 'f' ? 'a' : 'o'}?`;
    this.atualizarFerramentas();
  }

  private sortearNome() {
    const l = NOMES_SUGERIDOS[this.id.genero].filter((n) => n !== this.id.nome);
    this.id.nome = l[Math.floor(Math.random() * l.length)];
    this.raiz.querySelector<HTMLInputElement>('#criacao-nome')!.value = this.id.nome;
    this.atualizarFerramentas();
  }

  /**
   * Troca o corpo. O que ainda está no padrão do corpo antigo (o rosto, o cabelo, a saia ou a calça) vai para o padrão
   * do novo; o que o jogador já escolheu fica.
   */
  private trocarGenero(g: Genero) {
    const de = identidadePadrao(this.id.genero), para = identidadePadrao(g);
    const nomeEraSugestao = NOMES_SUGERIDOS[this.id.genero].includes(this.id.nome);
    this.mudar('genero', (id) => {
      for (const t of ['olhos', 'sobrancelhas', 'boca', 'barba'] as const) if (id.rosto[t] === de.rosto[t]) id.rosto[t] = para.rosto[t];
      if (id.cabelo.id === de.cabelo.id) id.cabelo.id = para.cabelo.id;
      if (id.pecas.pernas?.id === de.pecas.pernas?.id) id.pecas.pernas = para.pecas.pernas;
      id.genero = g;
      if (nomeEraSugestao) {
        id.nome = NOMES_SUGERIDOS[g][Math.floor(Math.random() * NOMES_SUGERIDOS[g].length)];
        this.raiz.querySelector<HTMLInputElement>('#criacao-nome')!.value = id.nome;
      }
    });
    this.atualizarTitulo();
  }

  private vestirPeca(e: Encaixe, def: DefPeca | null) {
    this.mudar(`peca-${e}`, (id) => {
      if (!def) {
        delete id.pecas[e];
        return;
      }
      const antes = id.pecas[e];
      const cores = def.cores.map((c) => c.padrao);
      if (antes && MANTEM_COR.has(e) && antes.id !== def.id) cores[0] = antes.cores[0];
      id.pecas[e] = { id: def.id, cores };
      // o vestido e a batina tiram a calça; a calça nova tira o vestido
      if (def.ocupa) for (const o of def.ocupa) delete id.pecas[o];
      const tronco = defPeca(id.pecas.tronco?.id);
      if (e === 'pernas' && tronco?.ocupa?.includes('pernas')) id.pecas.tronco = identidadePadrao(id.genero).pecas.tronco;
    });
  }

  // ——— desenho das abas ———

  private irPara(aba: Aba) {
    this.aba = aba;
    this.corAberta = null;
    this.miniaturas.limparFila();
    this.raiz.querySelectorAll<HTMLButtonElement>('[data-aba]').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === aba));
    if (this.palco.renderer) this.palco.renderer.domElement.style.cursor = aba === 'marcas' ? 'crosshair' : '';
    this.desenhar();
    this.conteudo.scrollTop = 0;
    this.atualizarFerramentas();
  }

  private enquadreDaAba(): Enquadre {
    switch (this.aba) {
      case 'corpo':
        return 'corpo';
      case 'rosto':
        return 'rosto';
      case 'marcas':
        return this.mira;
      case 'cabelo':
        return 'busto';
      case 'roupas':
        return ENQUADRE_ENCAIXE[this.encaixeRoupa];
      case 'acessorios':
        return ENQUADRE_ENCAIXE[this.encaixeAcessorio];
    }
  }

  /** Redesenha a aba atual, devolvendo o foco ao mesmo controle. */
  private desenhar() {
    if (this.adiarDesenho) return;
    const focado = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-k]')?.dataset.k;
    const rolagem = this.conteudo.scrollTop;
    this.conteudo.innerHTML = '';
    const linhas: HTMLElement[] = [];
    switch (this.aba) {
      case 'corpo':
        linhas.push(...this.abaCorpo());
        break;
      case 'rosto':
        linhas.push(...this.abaRosto());
        break;
      case 'marcas':
        linhas.push(...this.abaMarcas());
        break;
      case 'cabelo':
        linhas.push(...this.abaCabelo());
        break;
      case 'roupas':
        linhas.push(...this.abaPecas(ENCAIXES_ROUPA, this.encaixeRoupa, (e) => (this.encaixeRoupa = e)));
        break;
      case 'acessorios':
        linhas.push(...this.abaPecas(ENCAIXES_ACESSORIO, this.encaixeAcessorio, (e) => (this.encaixeAcessorio = e)));
        break;
    }
    this.conteudo.append(...linhas);
    this.conteudo.scrollTop = rolagem;
    if (focado) this.conteudo.querySelector<HTMLElement>(`[data-k="${CSS.escape(focado)}"]`)?.focus({ preventScroll: true });
    this.palco.enquadrar(this.enquadreDaAba());
  }

  private abaCorpo() {
    return [
      this.linha('visuais-titulo', 'Visuais prontos'),
      this.fichas('visual', VISUAIS, '', (v) => this.mudar('visual', (id) => aplicarVisual(id, VISUAIS.find((x) => x.id === v)!))),
      this.nota('Um ponto de partida: troca a roupa e os acessórios; o corpo, o rosto e as marcas ficam.'),
      this.escolha('genero', 'Corpo', [{ id: 'm', nome: 'Masculino' }, { id: 'f', nome: 'Feminino' }], this.id.genero, (g) => this.trocarGenero(g as Genero)),
      this.escolha('altura', 'Altura', ALTURAS.map((a) => ({ id: String(a), nome: NOMES_ALTURA[a + 2] })), String(this.id.corpo.altura), (a) =>
        this.mudar('altura', (id) => (id.corpo.altura = Number(a))),
      ),
      this.escolha('compleicao', 'Compleição', COMPLEICOES.map((c) => ({ id: c, nome: NOMES_COMPLEICAO[c] })), this.id.corpo.compleicao, (c) =>
        this.mudar('compleicao', (id) => (id.corpo.compleicao = c as Compleicao)),
      ),
      this.cores('pele', 'Pele', PELES.map((valor) => ({ valor, nome: '' })), this.id.pele, (c) => this.mudar('pele', (id) => (id.pele = c!))),
      this.escolha('idade', 'Prévia do caminho', IDADES.map((i) => ({ id: i, nome: NOMES_IDADE[i] })), this.idadePrevia, (i) => {
        this.idadePrevia = i as Idade;
        this.aplicar();
      }),
      this.escolha('pose', 'Pose', [{ id: 'parado', nome: 'Parado' }, { id: 'andando', nome: 'Andando' }], this.andando ? 'andando' : 'parado', (p) => {
        this.andando = p === 'andando';
        this.palco.andar(this.andando);
        this.desenhar();
      }),
      this.nota('A idade não se escolhe: ela vem com o caminho. A prévia mostra como você ficará.'),
    ];
  }

  private abaRosto() {
    const r = this.id.rosto;
    const l: HTMLElement[] = [];
    for (const t of Object.keys(TRACOS) as Traco[]) {
      if (TRACOS[t].length < 2) continue;
      l.push(this.escolha(`traco-${t}`, NOME_TRACO[t], TRACOS[t], r[t], (v) => this.mudar(`traco-${t}`, (id) => (id.rosto[t] = v))));
      if (t === 'olhos') l.push(this.cores('olhos', 'Cor dos olhos', CORES_OLHOS, r.corOlhos, (c) => this.mudar('cor-olhos', (id) => (id.rosto.corOlhos = c!))));
      if (t === 'sobrancelhas' && r.sobrancelhas !== TRACOS.sobrancelhas[0].id)
        l.push(this.cores('sobrancelhas', 'Cor das sobrancelhas', CORES_CABELO, r.corSobrancelhas, (c) => this.mudar('cor-sobr', (id) => (id.rosto.corSobrancelhas = c)), 'Do cabelo'));
      if (t === 'boca') l.push(this.cores('labios', 'Cor dos lábios', CORES_LABIOS, r.corLabios, (c) => this.mudar('cor-labios', (id) => (id.rosto.corLabios = c)), 'Natural'));
    }
    return l;
  }

  private abaMarcas() {
    const m = this.id.marcas;
    const l: HTMLElement[] = [];
    const sardas = NOMES_SARDAS.map((nome, i) => ({ id: String(i), nome }));
    l.push(this.escolha('sardas', 'Sardas', sardas, String(m.sardas), (v) => this.mudar('sardas', (id) => (id.marcas.sardas = Number(v)))));
    if (m.sardas)
      l.push(this.escolha('area-sardas', 'Onde', AREAS_SARDAS, m.areaSardas, (v) => this.mudar('area-sardas', (id) => (id.marcas.areaSardas = v as AreaSardas))));
    l.push(this.linha('pincel-titulo', 'Pintas, sinais e cicatrizes'));
    l.push(this.fichas('pincel', PINCEIS, this.pincel, (v) => {
      this.pincel = v as Pincel;
      this.desenhar();
    }));
    l.push(this.fichas('mira', MIRAS, this.mira, (v) => {
      this.mira = v as Enquadre;
      this.desenhar();
    }));
    const cheio = m.pontos.length >= MAX_MARCAS;
    l.push(this.nota(
      cheio
        ? `Chegou ao limite de ${MAX_MARCAS} marcas: tire alguma para pôr outra.`
        : `Clique na pele do modelo para pôr a marca; clique nela de novo para tirar. ${m.pontos.length} de ${MAX_MARCAS}.`,
    ));
    if (m.pontos.length)
      l.push(this.linha('limpar-marcas', '', this.botao('limpar-marcas', 'Tirar todas as marcas', () => this.mudar('limpar-marcas', (id) => (id.marcas.pontos = [])))));
    return l;
  }

  /** Põe ou tira uma marca no voxel sob o ponto da tela. */
  private pincelar(cx: number, cy: number) {
    const a = this.palco.apontar(cx, cy);
    if (!a || !PARTES_MARCAVEIS.includes(a.parte)) return;
    const chave = `marca:${a.parte}:${a.x},${a.y},${a.z}`;
    const i = marcaEm(this.id.marcas.pontos, a);
    if (i >= 0) return this.mudar(chave, (id) => void id.marcas.pontos.splice(i, 1));
    if (this.pincel === 'borracha' || !a.pele || this.id.marcas.pontos.length >= MAX_MARCAS) return;
    const tipo = this.pincel;
    this.mudar(chave, (id) => void id.marcas.pontos.push({ tipo, parte: a.parte, x: a.x, y: a.y, z: a.z }));
  }

  private abaCabelo() {
    const cats = ['Todos', ...new Set(CABELOS.map((c) => c.categoria))];
    const lista = CABELOS.filter((c) => this.categoriaCabelo === 'Todos' || c.categoria === this.categoriaCabelo);
    const ordenada = [...lista].sort((a, b) => +(b.sugerido === this.id.genero) - +(a.sugerido === this.id.genero));
    const ca = this.id.cabelo;
    return [
      this.fichas('cat-cabelo', cats.map((c) => ({ id: c, nome: c })), this.categoriaCabelo, (c) => {
        this.categoriaCabelo = c;
        this.desenhar();
      }),
      this.grade(
        'cabelo',
        ordenada.map((c) => ({ id: c.id, nome: c.nome, categoria: c.categoria, mini: this.miniCabelo(c.id) })),
        ca.id,
        (v) => this.mudar('cabelo', (id) => (id.cabelo.id = v!)),
      ),
      this.cores('cor-cabelo', 'Cor do cabelo', CORES_CABELO, ca.cor, (c) => this.mudar('cor-cabelo', (id) => (id.cabelo.cor = c!))),
      this.cores('mechas', 'Mechas', CORES_CABELO, ca.mechas, (c) => this.mudar('mechas', (id) => (id.cabelo.mechas = c)), 'Sem mechas'),
    ];
  }

  private abaPecas(encaixes: Encaixe[], atual: Encaixe, escolher: (e: Encaixe) => void) {
    const l: HTMLElement[] = [
      this.fichas('encaixe', encaixes.map((e) => ({ id: e, nome: NOME_ENCAIXE[e], marcado: !!this.id.pecas[e] })), atual, (e) => {
        escolher(e as Encaixe);
        this.desenhar();
      }),
      this.fichas('epoca', [{ id: 'todas', nome: 'Todas as épocas' }, { id: 'antigo', nome: 'Antigas' }, { id: 'moderno', nome: 'Modernas' }], this.epoca, (e) => {
        this.epoca = e as typeof this.epoca;
        this.desenhar();
      }),
    ];
    const tronco = defPeca(this.id.pecas.tronco?.id);
    if (atual === 'pernas' && tronco?.ocupa?.includes('pernas')) l.push(this.nota(`${tronco.nome} já cobre as pernas. Escolher uma peça aqui troca o tronco.`));
    const doEncaixe = pecasDo(atual).filter((p) => this.epoca === 'todas' || p.epoca === this.epoca || p.epoca === 'atemporal');
    const ordenada = [...doEncaixe].sort((a, b) => +(b.sugerido === this.id.genero) - +(a.sugerido === this.id.genero));
    const itens: ItemGrade[] = ordenada.map((p) => ({ id: p.id, nome: p.nome, epoca: p.epoca, mini: this.miniPeca(p) }));
    if (OPCIONAL.has(atual)) itens.unshift({ id: null, nome: 'Nenhum' });
    const vestida = this.id.pecas[atual];
    l.push(this.grade(`peca-${atual}`, itens, vestida?.id ?? null, (v) => this.vestirPeca(atual, v ? defPeca(v)! : null)));
    const def = defPeca(vestida?.id);
    if (def && vestida)
      def.cores.forEach((c, i) =>
        l.push(
          this.cores(`peca-${atual}-${i}`, c.nome, CORES_TECIDO, vestida.cores[i], (cor) =>
            this.mudar(`cor-${atual}-${i}`, (id) => (id.pecas[atual]!.cores[i] = cor!)),
          ),
        ),
      );
    return l;
  }

  // ——— miniaturas ———

  /** Um boneco neutro com o corpo, a pele e o rosto do jogador, para vestir um item só. */
  private manequim(): Identidade {
    const b = identidadePadrao(this.id.genero);
    return { ...b, corpo: { ...this.id.corpo }, pele: this.id.pele, rosto: { ...this.id.rosto }, cabelo: { ...this.id.cabelo }, pecas: {} };
  }

  private chaveBase() {
    const i = this.id;
    return `${i.genero}:${i.pele}:${i.corpo.altura}:${i.corpo.compleicao}:${this.idadePrevia}`;
  }

  private miniCabelo(id: string): ItemGrade['mini'] {
    const ca = this.id.cabelo, ro = this.id.rosto;
    return {
      chave: `cab:${id}:${this.chaveBase()}:${ca.cor}:${ca.mechas}:${ro.formato}:${ro.orelhas}`,
      foco: 'cabeca',
      visual: () => {
        const m = this.manequim();
        m.cabelo.id = id;
        return visualDe(m, this.idadePrevia);
      },
    };
  }

  private miniPeca(p: DefPeca): ItemGrade['mini'] {
    const naCabeca = FOCO_ENCAIXE[p.encaixe] === 'cabeca';
    const ca = this.id.cabelo;
    return {
      chave: `pc:${p.id}:${this.chaveBase()}${naCabeca ? `:${ca.id}:${ca.cor}:${this.id.rosto.formato}` : ''}`,
      foco: FOCO_ENCAIXE[p.encaixe],
      visual: () => {
        const m = this.manequim();
        m.pecas = { [p.encaixe]: { id: p.id, cores: p.cores.map((c) => c.padrao) } };
        if (!naCabeca) m.cabelo.id = 'raspado';
        return visualDe(m, this.idadePrevia);
      },
    };
  }

  // ——— controles ———

  private linha(k: string, rotulo: string, ...filhos: HTMLElement[]) {
    const el = document.createElement('div');
    el.className = 'linha';
    el.dataset.linha = k;
    if (rotulo) {
      const lb = document.createElement('label');
      lb.textContent = rotulo;
      el.appendChild(lb);
    }
    el.append(...filhos);
    return el;
  }

  private botao(k: string, html: string, clique: () => void, classe = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.k = k;
    b.className = classe;
    b.innerHTML = html;
    b.addEventListener('click', clique);
    return b;
  }

  private nota(texto: string) {
    const p = document.createElement('p');
    p.className = 'nota';
    p.textContent = texto;
    return p;
  }

  /** Seletor ‹ valor ›. */
  private escolha(k: string, rotulo: string, opcoes: { id: string; nome: string }[], atual: string, escolher: (id: string) => void) {
    const i = Math.max(0, opcoes.findIndex((o) => o.id === atual));
    const ir = (d: number) => escolher(opcoes[(i + d + opcoes.length) % opcoes.length].id);
    const caixa = document.createElement('div');
    caixa.className = 'seletor';
    const valor = document.createElement('span');
    valor.textContent = opcoes[i].nome;
    caixa.append(this.botao(`${k}-`, '‹', () => ir(-1)), valor, this.botao(`${k}+`, '›', () => ir(1)));
    return this.linha(k, rotulo, caixa);
  }

  /** Amostras de cor, a opção "nenhuma" (quando houver) e a cor livre. */
  private cores(k: string, rotulo: string, paleta: CorNomeada[], atual: number | null, escolher: (c: number | null) => void, semCor?: string) {
    const caixa = document.createElement('div');
    caixa.className = 'cores';
    if (semCor) {
      const b = this.botao(`${k}:nenhuma`, '', () => escolher(null), `sem-cor${atual === null ? ' ativa' : ''}`);
      b.title = semCor;
      caixa.appendChild(b);
    }
    for (const c of paleta) {
      const b = this.botao(`${k}:${c.valor}`, '', () => escolher(c.valor), c.valor === atual ? 'ativa' : '');
      b.style.background = hex(c.valor);
      if (c.nome) b.title = c.nome;
      caixa.appendChild(b);
    }
    const fora = atual !== null && !paleta.some((c) => c.valor === atual);
    const livre = this.botao(`${k}:livre`, '+', () => {
      this.corAberta = this.corAberta === k ? null : k;
      this.desenhar();
    }, `livre${fora ? ' ativa' : ''}${this.corAberta === k ? ' aberta' : ''}`);
    livre.title = 'Cor livre';
    if (fora) livre.style.background = hex(atual!);
    caixa.appendChild(livre);
    const el = this.linha(k, rotulo, caixa);
    el.classList.add('linha-cores');
    if (this.corAberta === k)
      el.appendChild(
        corLivre(k, atual ?? paleta[0].valor, (c, fim) => {
          this.adiarDesenho = !fim;
          escolher(c);
          this.adiarDesenho = false;
        }),
      );
    return el;
  }

  /** Fichas de filtro (categoria, encaixe, época). */
  private fichas(k: string, opcoes: { id: string; nome: string; marcado?: boolean }[], atual: string, escolher: (id: string) => void) {
    const caixa = document.createElement('div');
    caixa.className = 'fichas';
    for (const o of opcoes)
      caixa.appendChild(this.botao(`${k}:${o.id}`, esc(o.nome), () => escolher(o.id), `${o.id === atual ? 'ativa' : ''}${o.marcado ? ' marcada' : ''}`));
    return this.linha(k, '', caixa);
  }

  /** A grade de cartões com miniatura. */
  private grade(k: string, itens: ItemGrade[], atual: string | null, escolher: (id: string | null) => void) {
    const caixa = document.createElement('div');
    caixa.className = 'grade';
    for (const it of itens) {
      const b = this.botao(`${k}:${it.id ?? 'nenhum'}`, '', () => escolher(it.id), it.id === atual ? 'ativa' : '');
      b.title = it.nome;
      const img = document.createElement('img');
      img.alt = '';
      if (it.mini) this.miniaturas.pedir(img, it.mini.chave, it.mini.foco, it.mini.visual);
      else b.classList.add('vazio');
      const nome = document.createElement('span');
      nome.textContent = it.nome;
      b.append(img, nome);
      if (it.epoca && NOME_EPOCA[it.epoca]) {
        const tag = document.createElement('i');
        tag.className = `epoca ${it.epoca}`;
        tag.textContent = NOME_EPOCA[it.epoca];
        b.appendChild(tag);
      }
      caixa.appendChild(b);
    }
    if (!itens.length) caixa.appendChild(this.nota('Nada desta época aqui ainda.'));
    return this.linha(k, '', caixa);
  }

  // ——— entrada ———

  private tecla(e: KeyboardEvent) {
    const alvo = document.activeElement;
    if (alvo instanceof HTMLInputElement && alvo.type === 'text') {
      if (e.key === 'Escape') {
        alvo.blur();
        e.preventDefault();
      }
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (e.key === 'z' || e.key === 'Z')) this.acao(e.shiftKey ? 'refazer' : 'desfazer');
    else if (ctrl && (e.key === 'y' || e.key === 'Y')) this.acao('refazer');
    else if (e.key === 'Escape') this.voltar();
    else if (e.key === 'q' || e.key === 'Q' || e.key === 'e' || e.key === 'E') {
      const i = ABAS.findIndex((a) => a.id === this.aba);
      this.irPara(ABAS[(i + (e.key.toLowerCase() === 'q' ? -1 : 1) + ABAS.length) % ABAS.length].id);
    } else if (e.key.startsWith('Arrow')) {
      // os controles deslizantes usam ←/→ sozinhos
      if (alvo instanceof HTMLInputElement && alvo.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      moverFoco(e.key as 'ArrowUp');
    } else return;
    e.preventDefault();
  }

  private rodar(e: WheelEvent) {
    if (this.raiz.contains(e.target as Node)) return; // rolando o painel
    this.palco.zoom(Math.exp(e.deltaY * 0.0012));
  }

  private fechar() {
    window.removeEventListener('keydown', this.teclado);
    window.removeEventListener('wheel', this.roda);
    window.removeEventListener('pointerdown', this.apertar);
    window.removeEventListener('pointerup', this.soltar);
    if (this.palco.renderer) this.palco.renderer.domElement.style.cursor = '';
    this.miniaturas.descartar();
    this.raiz.remove();
    this.palco.andar(false);
  }

  /** Desiste da criação e volta à tela inicial (nada é salvo). */
  private voltar() {
    this.fechar();
    this.palco.voltar();
  }

  private confirmar() {
    if (!this.id.nome.trim()) return;
    this.fechar();
    this.palco.confirmar(normalizar(this.id)); // a idade real continua a do save
  }
}
