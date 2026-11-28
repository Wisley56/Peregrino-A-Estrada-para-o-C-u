# ![Peregrino: A Estrada para o Céu](docs/imagens/banner.jpg)

[![Estrelas no GitHub](https://img.shields.io/github/stars/Wisley56/Peregrino-A-Estrada-para-o-C-u?style=flat&logo=github&label=estrelas)](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u/stargazers)
[![Issues abertas](https://img.shields.io/github/issues/Wisley56/Peregrino-A-Estrada-para-o-C-u?label=issues)](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u/issues)
![Último commit](https://img.shields.io/github/last-commit/Wisley56/Peregrino-A-Estrada-para-o-C-u?label=%C3%BAltimo%20commit)
![Licença: GPL-3.0-or-later](https://img.shields.io/badge/licen%C3%A7a-GPL--3.0--or--later-blue)
![Versão](https://img.shields.io/badge/vers%C3%A3o-0.1.0-orange)
![Plataforma: navegador](https://img.shields.io/badge/plataforma-navegador-6e4aff)
![Three.js](https://img.shields.io/badge/Three.js-0.180-black?logo=three.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)

## Bem-vindo ao Peregrino!

**Peregrino: A Estrada para o Céu** é uma aventura de ação em 3D, no estilo voxel, que roda direto no navegador.
Você é um peregrino que atravessa um mundo sem cor, vence as sombras com o cajado, a luz e a oração, e devolve as
cores a cada região. Pelo caminho, encontra santos que ensinam os Sete Dons do Espírito Santo e enfrenta os vícios
em forma de chefões.

O jogo é inspirado em Zelda, nos metroidvanias e na longa tradição das peregrinações cristãs. Toda a arte é feita
por código, o som é sintetizado na hora e o projeto inteiro é software livre.

## O que você encontra

<p>
  <img src="docs/imagens/vale.jpg" alt="O Vale, com o cruzeiro e a capela no alto do monte" width="49%">
  <img src="docs/imagens/cripta.jpg" alt="A luta contra Mamom, o Guardião da Avareza, na Cripta" width="49%">
  <img src="docs/imagens/deserto.jpg" alt="O peregrino encontra Santo Antão na caverna do Deserto das Vozes" width="49%">
  <img src="docs/imagens/acidia.jpg" alt="A Acídia e seus reflexos no Poço do Meio-Dia" width="49%">
  <img src="docs/imagens/dons.jpg" alt="A rosácea de vitral dos Sete Dons" width="49%">
  <img src="docs/imagens/criacao.jpg" alt="A criação do personagem, com as abas de corpo, rosto, marcas, cabelo, roupas e acessórios" width="49%">
</p>

- **O Vale**: estrada de terra, lago, pasto, pinheiros e a capela no alto do monte. Cada sombra vencida devolve um
  pouco de cor ao mundo.
- **A Cripta dos Primeiros Peregrinos**: braseiros para acender e **Mamom, o Guardião da Avareza**, que guarda a
  Lamparina da Fé.
- **O Deserto das Vozes**: miragens que tentam o peregrino, vozes ao vento e Santo Antão, que dá o dom da Ciência.
  Perto do poço, uma capela de cúpulas brancas, como as dos mosteiros do Egito, onde um monge confessa.
- **O Poço do Meio-Dia**: a **Acídia**, o demônio do meio-dia, escondida entre reflexos de si mesma.
- **Conversas encenadas**: ao falar com alguém, a câmera passa a planos de cinema (o rosto de quem fala e, nas
  escolhas, o seu), e os personagens gesticulam: acenam, abrem os braços, abençoam, baixam a cabeça.
- **Os Sete Dons**: uma rosácea de vitral onde as graças conquistadas fortalecem cada dom.
- **Seu peregrino**: corpo masculino ou feminino, altura e compleição, rosto traço a traço, sardas, pintas e sinais
  postos à mão, 28 cabelos, 42 peças de roupa e 30 acessórios, antigos e modernos (da túnica e da batina ao tênis e
  ao moletom), em cores livres. Há visuais prontos para começar, e ele envelhece ao longo da história.

## Jogar

O jogo roda em qualquer navegador moderno com WebGL 2, no Windows, no macOS e no Linux. Para rodar a partir do
código:

1. Instale o [Node.js](https://nodejs.org) (18 ou mais novo) e o [Git](https://git-scm.com).
2. Baixe o projeto e instale as dependências:

   ```bash
   git clone https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u.git
   cd Peregrino-A-Estrada-para-o-C-u
   npm install
   npm run dev
   ```

3. Abra <http://localhost:5180>.

O progresso fica salvo no próprio navegador, em 3 espaços de jogo. Em **Configurações → Gráficos** há predefinições
de Baixa a Ultra, para ajustar o visual ao seu computador.

### Controles

Dá para jogar no teclado e mouse ou num controle (Xbox, PlayStation e a maioria dos compatíveis, por USB ou
Bluetooth). O navegador só mostra o controle ao jogo depois que você aperta um botão nele. As dicas da tela trocam
sozinhas para os botões do aparelho que você está usando.

| Ação | Teclado e mouse | Controle (Xbox / PlayStation) |
|---|---|---|
| Andar / correr | WASD / Shift | Analógico esquerdo / apertar o analógico (L3) |
| Girar a câmera e mirar | Mouse (clique para prender o ponteiro) | Analógico direito |
| Pular / esquivar | Espaço / C | A / B · ✕ / ○ |
| Travar a mira | Q, Tab ou botão do meio | RB ou R3 · R1 ou R3 |
| Golpe de cajado | Clique esquerdo ou J | X · □ |
| Luz | Botão direito ou K | RT · R2 |
| Rezar (parado) | Segurar R | Segurar LB · L1 |
| Interagir e avançar diálogo | F ou Enter | Y ou A · △ ou ✕ |
| Lamparina da Fé | L | Direcional ← |
| Dom da Ciência | E | Direcional → ou LT · L2 |
| Os Sete Dons | G | View · Create |
| Pausa | Esc ou P | Menu · Options |

Nos menus, o direcional ou o analógico escolhem, A/✕ confirma, B/○ volta, e LB/RB trocam de aba. Em
**Configurações → Controles** ficam a sensibilidade da câmera no controle, inverter o eixo vertical e a vibração.

## Desenvolvimento

Toda ajuda é bem-vinda, e não é preciso programar para ajudar. Quem joga e conta o que achou, quem desenha, quem
compõe ou quem revisa os textos já faz o caminho andar.

Achou um bug ou teve uma ideia? [Abra uma issue](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u/issues/new).
Se o projeto te tocou, deixe uma ⭐ no [repositório](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u): ajuda
mais gente a encontrar o caminho.

Para quem quer mexer no código, o [guia do desenvolvedor](DEVELOPER.md) explica:

- como rodar e gerar o build;
- a arquitetura e a estrutura de pastas;
- os saves e as preferências;
- as malhas voxel e o pipeline gráfico;
- as regras do jogo e como incluir assets novos.

## Links úteis

- [Repositório no GitHub](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u): o código-fonte.
- [Issues](https://github.com/Wisley56/Peregrino-A-Estrada-para-o-C-u/issues): bugs, sugestões e ideias.
- [Guia do desenvolvedor](DEVELOPER.md): a parte técnica do projeto.
- [Créditos](CREDITOS.md): a origem e a licença de cada asset.
- [Fontes de assets](docs/FONTES-DE-ASSETS.md): onde buscar assets livres e quais licenças são aceitas.
- [Licença](LICENSE): o texto completo da GNU GPL 3.0.

## FAQ

### **P:** Qual é a licença do jogo?

**R:** O Peregrino é livre para jogar, estudar, modificar e distribuir, sob a
[GNU General Public License 3.0 ou posterior](LICENSE).

### **P:** Em quais plataformas ele roda?

**R:** Em qualquer navegador moderno com WebGL 2, no Windows, no macOS e no Linux. Joga-se com teclado e
mouse ou com um controle.

### **P:** Meu computador é fraco. Consigo jogar?

**R:** Sim. Em **Configurações → Gráficos**, a predefinição **Baixa** desliga os efeitos pesados. A tela mostra os
quadros por segundo, para você ver o custo de cada ajuste.

## Créditos

Os modelos voxel dos bichos, árvores, flores, grama, pedras e fogueira vêm do [Veloren](https://veloren.net) (GPL-3.0),
o RPG voxel livre feito pela comunidade. As fontes são Cinzel e EB Garamond (SIL Open Font License). O detalhe de cada
obra está em [CREDITOS.md](CREDITOS.md).

Obrigado:

- à comunidade do software livre, que torna projetos como este possíveis;
- aos contribuidores do Veloren, pelos modelos e pela inspiração;
- a quem joga, testa e dá sugestões;
- aos peregrinos de todos os caminhos.

> "Eu sou o Caminho, a Verdade e a Vida." (João 14,6)
