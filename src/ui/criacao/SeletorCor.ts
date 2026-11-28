/** A cor livre da criação: matiz, saturação e brilho em três controles deslizantes (funcionam no teclado e no controle). */

export function paraHsv(c: number): [number, number, number] {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max];
}

export function deHsv(h: number, s: number, v: number): number {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const q = (n: number) => Math.round((n + m) * 255);
  return (q(r) << 16) | (q(g) << 8) | q(b);
}

const css = (c: number) => '#' + c.toString(16).padStart(6, '0');

/**
 * Monta o painel. `escolher(cor, fim)` é chamado ao arrastar (fim = false) e ao soltar (fim = true), para a tela
 * só se redesenhar no fim e não tirar o controle debaixo do dedo.
 */
export function corLivre(k: string, atual: number, escolher: (c: number, fim: boolean) => void) {
  let [h, s, v] = paraHsv(atual);
  const el = document.createElement('div');
  el.className = 'cor-livre';
  const amostra = document.createElement('div');
  amostra.className = 'amostra';
  const faixas: HTMLInputElement[] = [];
  const pintar = () => {
    const cor = deHsv(h, s, v);
    amostra.style.background = css(cor);
    amostra.textContent = css(cor).toUpperCase();
    amostra.style.color = v > 0.6 && s < 0.6 ? '#2a1a10' : '#f8efd8';
    faixas[0].style.background = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((x) => css(deHsv(x, Math.max(0.5, s), Math.max(0.6, v)))).join(',')})`;
    faixas[1].style.background = `linear-gradient(90deg, ${css(deHsv(h, 0, v))}, ${css(deHsv(h, 1, v))})`;
    faixas[2].style.background = `linear-gradient(90deg, #000, ${css(deHsv(h, s, 1))})`;
    return cor;
  };
  const faixa = (nome: string, max: number, valor: number, mudar: (n: number) => void) => {
    const lb = document.createElement('label');
    lb.textContent = nome;
    const i = document.createElement('input');
    i.type = 'range';
    i.min = '0';
    i.max = String(max);
    i.step = '1';
    i.value = String(Math.round(valor));
    i.dataset.k = `${k}:${nome}`;
    i.addEventListener('input', () => {
      mudar(Number(i.value));
      escolher(pintar(), false);
    });
    i.addEventListener('change', () => escolher(pintar(), true));
    faixas.push(i);
    el.append(lb, i);
  };
  el.appendChild(amostra);
  faixa('Matiz', 359, h, (n) => (h = n));
  faixa('Saturação', 100, s * 100, (n) => (s = n / 100));
  faixa('Brilho', 100, v * 100, (n) => (v = n / 100));
  pintar();
  return el;
}
