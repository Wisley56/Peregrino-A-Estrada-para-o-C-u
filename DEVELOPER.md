# Peregrino: guia do desenvolvedor

Este documento reúne a parte técnica do projeto: como rodar, como o código está organizado e como cada sistema
funciona. Para a apresentação do jogo, veja o [README](README.md).

- [Requisitos e comandos](#requisitos-e-comandos)
- [Arquitetura](#arquitetura)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Saves e preferências](#saves-e-preferências)
- [Voxels e malhas](#voxels-e-malhas)
- [Render e gráficos](#render-e-gráficos)
- [Regras do jogo](#regras-do-jogo)
- [Áreas e chefões](#áreas-e-chefões)
- [Diálogos](#diálogos)
- [NPCs e retratos](#npcs-e-retratos)
- [Interface](#interface)
- [Assets e licenças](#assets-e-licenças)
- [Próximos passos](#próximos-passos)

## Requisitos e comandos

- Node.js 18 ou mais novo.
- Pilha: **Three.js 0.180**, **TypeScript 5.9** (modo `strict`) e **Vite 6**.

```bash
npm install
npm run dev        # servidor de desenvolvimento em http://localhost:5180
npm run typecheck  # só checa os tipos
npm run build      # tsc + vite build + verificação de que o modo dev não vazou: gera dist/ (site estático)
npm run preview    # serve o dist/ para conferir o build
npm run fauna      # baixa do Veloren os .vox dos bichos e regenera src/fauna/especies.gerado.json
npm run lint       # ESLint (typescript-eslint recomendado)
npm test           # testes unitários (Vitest); npm run test:watch fica observando
npm run test:fumaca # teste de fumaça (Playwright): abre cada região com ?teste= e confere que o jogo anda
npm run assar      # refaz src/mundo/aberto/mundo-leve.bin (o chão das regiões), ao mudar o chão de uma região
```

O `dist/` é um site estático e pode ser publicado em qualquer hospedagem de arquivos. O build sai em pedaços
(`manualChunks` no `vite.config.ts`): o do jogo (~350 KB, ~115 KB comprimido), o three.js, o Ink com o roteiro
(baixado por `Dialogos.carregar`, junto com o mundo leve) e um por pacote de região. Código que o ermo usa não pode
importar de uma região, senão ela vai para o pedaço do jogo (por isso a vegetação comum fica em `Vegetacao.ts`).

Parâmetros de URL para testes:

- `?idade=jovem|adulto|idoso` força a idade do peregrino (teste do envelhecimento).
- `?teste` abre uma sessão de teste sem save, pulando o menu; `?teste=palacio` (ou `cripta`, `deserto`, `meiodia`,
  `cidade`, `bahiabaixa`, `bahiaalta`, `creta`) já começa na área. Só no modo dev.

O protótipo 2D anterior (Phaser) continua em `../jogo`, como referência de sistemas e de narrativa.

### Testes e CI

- **Unitários (Vitest):** ficam ao lado do código, como `*.test.ts` (save e migração, dons, queda, geografia,
  passo fixo, agenda). Rodam em Node, com um `localStorage` em memória (`tools/testes/armazenamento.ts`), então
  nunca tocam nos saves reais.
- **Fumaça (Playwright, `testes/fumaca/`):** sobe o Vite na porta 5190 (o `?teste=` só existe no modo dev),
  abre cada área, aplica uma a uma as etapas de progresso do modo dev (do começo a Malta), confere que todo ponto
  de viagem tem lugar de chegada, e falha se o tempo do jogo parar, se o WebGL cair ou se houver erro no console. Localmente usa o
  Edge instalado; na CI, o Chromium. Não é teste de jogabilidade: serve para pegar quebras grosseiras. Também
  confere que o mundo leve (`mundo-leve.bin`) está em dia com as regiões: se falhar, rode `npm run assar`.
  `criacao.spec.ts` abre a criação pela tela inicial, passa por todas as abas, aplica um visual pronto, sorteia,
  desfaz e confere que o jogo começa com a identidade escolhida.
- **Memória (`testes/fumaca/memoria.spec.ts`):** dá duas voltas iguais pelas regiões (Deserto, Bahia, Malta e de volta
  ao Vale) e falha se, no fim, ficar outra região carregada além do Vale ou se a segunda volta subir as geometrias
  ou as texturas do `renderer.info.memory` além de uma folga. A primeira volta é aquecimento: o three.js conta o que
  já foi desenhado uma vez, e isso depende do caminho.
- **CI (`.github/workflows/ci.yml`):** a cada PR e a cada push na `main`. Três trabalhos em paralelo: typecheck,
  lint, testes e build; a fumaça de memória (pelo título, `--grep "memória"`); e o resto da fumaça. Um teste de
  fumaça novo entra no terceiro sozinho; se for longo, ganha um trabalho próprio na matriz.

### Tempo do jogo

- **Passo fixo (`src/core/PassoFixo.ts`):** a física do peregrino anda em passos de 1/60 s (no máximo 5 por
  quadro), então o pulo e a queda dão o mesmo resultado a 30, 60 ou 144 qps. O peregrino e a câmera são desenhados
  interpolados entre os dois últimos passos (`Peregrino.interpolar`, `posVisual`). Um pulo apertado num quadro
  sem passo espera o passo seguinte. O resto do jogo ainda segue o quadro.
- **Agenda (`src/core/Agenda.ts`):** cenas com atraso usam `this.ctx.agenda.depois(seg, fn)`, nunca `setTimeout`. A
  agenda conta o tempo do jogo: para na pausa, obedece à câmera lenta do modo dev e é limpa ao voltar ao título e
  ao abrir outro jogo. (Ainda há dois `setTimeout` curtos, em `Deserto.ts` e `Tempestade.ts`, dentro das próprias regiões.)

## Modo desenvolvedor

Com `npm run dev`, o jogo carrega `src/dev/`: um painel para testar regiões, chefões e progresso sem jogar
até lá.

| Tecla | O que faz |
|---|---|
| F9 | Abre e fecha o painel (Esc também fecha). Aberto, o ponteiro fica solto e o jogo não pausa. |
| F3 | Overlay de depuração: qps, draw calls e triângulos por quadro, posição, câmera, mira, chefão da área; no mundo aberto, os ladrilhos do chão e o recheio do ermo. |
| F6 | Teleporta para onde a mira aponta (1 m antes do ponto). |
| F7 | Congela e solta o tempo (a câmera continua livre). |
| F8 | Avança um quadro com o tempo congelado. |

Abas do painel:

- **Ir**: os pontos de cada área (chegadas, arenas, NPCs), a posição atual (copia como `THREE.Vector3`), pular o
  diálogo aberto e começar uma sessão de teste numa área. "Descobrir todos os pontos" libera a viagem rápida pelo
  mapa (M) para todo lugar; "Esquecer todos" volta ao zero para testar a descoberta.
- **Chefões**: lutar agora (desfaz a vitória, cumpre o que a arena pede e põe o peregrino na entrada), reiniciar a
  luta, ir para a fase 2 e vencer. Vencer passa pelo mesmo caminho de uma vitória de verdade (`Sombra.derrotar()`
  e `SistemaCombate.sombraVencida`): graças, coração e diálogo. Também vence as sombras comuns da área.
- **Peregrino**: invencível, energia infinita, velocidade, curar, +10 graças e o nível de cada dom.
- **Progresso**: etapas da história (`src/dev/Progresso.ts`, cumulativas: do começo até a partida de Malta), cor do
  Vale, flags (as do registro `src/historia/Flags.ts` e as ligadas no save, com filtro) e sombras vencidas (clique
  para reviver).
- **Tempo**: câmera lenta (×0,1 a ×4), tempo parado e avanço de 1, 10 ou 60 quadros.
- **Ajustes**: os números de `src/config/ajustes.ts` (pulo, gravidade, dano, oração, câmera, fauna, chefões), editáveis
  com o jogo rodando; os mudados ficam em destaque. "Copiar os mudados" põe na área de transferência a lista
  `caminho: antes → depois` para levar ao arquivo. Nada disso é salvo.

As opções de trapaça, a aba aberta e o overlay ficam lembrados em `localStorage` (`peregrino.dev`).

**Segurança**

- Só existe no modo dev. O `main.ts` importa `src/dev/Dev.ts` dentro de `if (import.meta.env.DEV)`; o Vite troca
  isso por `false` no build e o módulo some, e com ele `src/dev/Ganchos.ts`.
- O `npm run build` termina com `tools/verificar-build.mjs`, que falha se achar algum texto do painel em `dist/`.
- O save fica protegido. A primeira ação do painel num espaço de jogo liga `Estado.semSalvar`: nada mais é gravado
  até alguém clicar em "liberar" no selo DEV (canto inferior direito), com confirmação. A sessão de teste (`?teste`
  ou o botão do painel) não tem espaço de jogo e nunca salva.
- O painel não mexe direto nos sistemas. Ele usa `ganchosDoJogo(ctx, jogo)` (`src/dev/Ganchos.ts`), um contrato
  pequeno descrito em `src/dev/tipos.ts`. Para um chefão ou área nova, acrescente-o lá (pontos em `areas`, luta em
  `chefes`) e, se mudar a história, a etapa em `Progresso.ts`.

## Arquitetura

- **`src/main.ts`** cria o `Jogo` e o `Menu` da tela inicial.
- **`src/Jogo.ts`** é o orquestrador. Cria o renderizador e o `Contexto`, liga a tela e o controle e, a cada
  quadro, roda os sistemas numa ordem explícita (`Jogo.ordem`). Não conhece nenhuma região.
- **`Contexto`** (`src/jogo/Contexto.ts`): o que todos compartilham. São os serviços (estado, HUD, som, diálogos,
  câmera, agenda, eventos), as áreas, o estado do momento (a área atual, `transitando`, `morrendo`, `parado`) e os
  próprios sistemas (`ctx.combate`, `ctx.regioes`…). Cada sistema e cada módulo recebe o mesmo `ctx`.
- **Sistemas** (`src/sistemas/`): cada um cuida de uma parte do jogo. São eles: o controle do peregrino, o combate,
  as regiões (qual está acordada e a troca de área), o ambiente, as interações, a conversa com o Ink, a viagem, o
  barco, a oração, a graça, os sacramentos, os dons, os mapas, a fauna, os menus e as câmeras. Os que têm algo a
  desfazer numa queda ou na volta ao título implementam `aoMorrer` / `aoVoltarAoTitulo` (`interface Sistema`) e
  entram em `ctx.sistemas`.
- **Módulos de região** (`src/regioes/<id>/historia.ts`, interface `ModuloRegiao` em `src/regioes/Modulo.ts`):
  a história de cada região. Cada módulo traz as interações, os eventos e os valores do Ink, as cenas de cada
  etapa, o chefão (a barra, o que ele sente, o desfecho da vitória), a cor, o rumo do Conselho e o que se desfaz
  numa queda. Os sistemas percorrem `ctx.modulos` e perguntam; todos os ganchos são opcionais. Os que dependem
  da área (`cor`, `chefe`, `rumo`, `oracaoDobrada`) só são chamados quando ela é uma das `areas` do módulo.
- **Regiões sob demanda (`src/regioes/Carga.ts`):** o conteúdo das regiões (construções, NPCs, chefões, bichos e o
  módulo de história) vem em **pacotes**, um por pasta de `src/regioes/`, cada um com as áreas que andam juntas
  (`PACOTES`: o Vale com a cripta, o Deserto com o poço do meio-dia, a Cidade com o palácio, as duas Bahias, e Creta,
  o navio, o naufrágio e Malta sozinhos). O `index.ts` do pacote exporta `montar(ctx)`, que constrói as áreas e
  devolve `{ areas, criarModulo }`; ele é importado com `import()`, então cada pacote é um pedaço à parte do build.
  - `ctx.carga.garantir(id)` carrega o pacote de uma área (numa fila, um por vez) e resolve quando ele está pronto.
    `carregar` põe as áreas na cena, cria o módulo, chama `carregar()` ou `reiniciar()` dele (o estado vem das flags),
    povoa a fauna e refaz as interações.
  - `revisar()` (a cada meio segundo, por `SistemaRegioes`) carrega o que está a menos de `CARREGAR` (300 m) do
    peregrino e libera o que passou de `LIBERAR` (500 m). Nunca libera o pacote da área atual, o do checkpoint, um que
    ainda está chegando, nem durante uma troca de área ou uma luta. O navio vai embora junto com Creta.
  - Liberar tira os grupos da cena e chama `liberarMemoria`, que faz `dispose` só das geometrias, materiais e
    texturas que o resto da cena não usa (os modelos compartilhados ficam), e `Npc.descartarDe` esquece os NPCs.
  - Os getters de área do `Contexto` (`ctx.creta`, `ctx.cidade`…) chamam `carga.exigir` e **lançam erro** se a área
    não estiver carregada. Código que pode rodar longe da região pergunta antes: `ctx.carga.area(id)` (ou `null`),
    `SistemaRegioes.ehAberta(id)`, `idDaRegiao()`. Uma cena que leva a outra região chama `garantir` antes
    (`garantir('navio').then(embarcar)`).
  - `ctx.historias` e `ctx.modulos` só têm os módulos carregados (os módulos na ordem dos pacotes).
  - Se o peregrino chega à borda de uma região que ainda não carregou, `SistemaRegioes` segura com o véu e "O caminho
    se abre…". `trocarArea` aceita a área ou o id e espera o pacote; `irAoCheckpoint` leva ao checkpoint de um save.
  - Fora da região carregada, o que se precisa dela vem do **mundo leve** (o chão assado e os marcos, `ctx.marco`).
- **Região nova**: a ficha em `src/historia/Regioes.ts`, a pasta `src/regioes/<id>/` com o módulo e o `index.ts`
  (`montar`), a entrada em `PACOTES` e o getter em `Contexto` se outros precisarem dela; depois `npm run assar`. O
  `Jogo.ts` não muda.
- Ainda há casos de região dentro dos sistemas: o telhado do galinheiro e o balanço do navio na câmera, o jardim
  do Vale no controle e o saveiro no barco. Todos perguntam se a região está carregada antes.
- Toda região implementa a interface **`Area`** (`src/mundo/Area.ts`): terreno, colisão, pontos de descanso,
  sombras, saídas e `fonteMapa()`, que alimenta o minimapa.
- Todo chefão implementa **`Chefe`** (`src/entidades/Guardiao.ts`). O jogo só conversa com essa interface:
  vida, fase, ataques ativos e a dica mostrada na barra do chefão.
- Os ataques devolvem um **`Impacto`** com `dano` medido em corações (`0.5` = meio coração).

### Dados da história e da jogabilidade

O que é conteúdo ou número fica em dados tipados, não espalhado pelo código:

- **Flags (`src/historia/Flags.ts`)**: o registro de todas as flags da história. As fixas ficam listadas por região;
  as famílias são prefixos com um id depois (`dom_ciencia`, `navio_cabo_2`). O tipo `Flag` só aceita o que está no
  registro: `Contexto.marcar`, `primeiraVez` e `estado.flags` não compilam com um erro de digitação. **Nunca renomeie
  uma flag**: ela está gravada nos saves.
- **Eventos do Ink (`src/historia/EventosInk.ts`)**: o mesmo para os `~ evento("nome")` dos roteiros.
- **O build confere o Ink**: o plugin `tools/vite-plugin-ink.ts` passa cada `.ink` por `foraDosRegistros`
  (`src/historia/ConferirInk.ts`); uma flag ou um evento fora dos registros derruba o build com arquivo e linha. Os
  testes fazem a mesma conferência.
- **Regiões (`src/historia/Regioes.ts`)**: a ficha de cada área: nome, rótulo da barra de cor, ambiente (luz,
  névoa e céu, das predefinições `AMBIENTES`), tempestade, som de fundo, quando a história acorda (`acorda`, um
  `Requisito` de flags, chefões vencidos ou o véu), a flag de entrada, a fala de chegada a pé e a flag que pinta a
  região no mapa-múndi. Região nova = ficha nova aqui.
- **Ajustes (`src/config/ajustes.ts`)**: os números de jogabilidade. O código lê `AJUSTES` na hora de usar, por
  isso o painel do modo dev muda o jogo ao vivo. A vida e a escala dos chefões valem quando eles são criados.
- **Pontos de viagem (`PONTOS_DE_VIAGEM`, `Geografia.ts`)**: cada um diz onde se chega (`lugar`: um marco da área,
  um desvio e o rumo). Os da beira das estradas do ermo vêm da própria beira.
- **Interações**: cada uma traz o `tipo` da marca no minimapa (`MARCA.lugar`, `pessoa`, `saida`, `descanso` ou
  `nenhum`).
- **Eventos do jogo (`src/core/Eventos.ts`)**: um barramento tipado (`ctx.eventos`) com `flagMarcada`,
  `sombraVencida`, `entrouNaArea`, `eventoInk`, `morreu` e `voltouAoTitulo`. É por ele que os sistemas podem se
  falar sem se conhecer. Por enquanto só `Contexto.marcar` emite `flagMarcada`: as flags gravadas direto em
  `estado.flags` ainda não passam por ele.

## Estrutura de pastas

```
src/
  voxel/     Malha (greedy meshing e AO embutido), Vox (leitor .vox do MagicaVoxel/Veloren), Modelo (voxels por código)
  dialogos/  roteiros Ink (.ink): peregrino.ink inclui um arquivo por região
  dialogo/   Dialogos (executa o Ink), Falantes (quem fala e com que estilo), Retratos (rostos da caixa de diálogo)
  mundo/     Area (interface comum), Terreno, Oceano, Mundo (o Vale), Creta (com CretaModelos e NavioModelos), Cripta, Deserto, PocoMeioDia, Cidade (a Cidade Dourada),
             CidadeModelos (casas, palácio, São Damião, iscas), Vegetacao (palmeiras, coqueiros, oliveiras, ciprestes,
             arbustos, marcos e pedregulhos que as regiões e o ermo dividem), Capela (capela de região com interior, confessionário
             e CapelaRegional), Cenario (cruzeiro, céu, entrada da cripta, véu, lamparina)
  mundo/aberto/ o mundo aberto: Geografia (onde fica cada região, estradas, pontos de viagem), TerrenoMundo (chão,
             biomas e estradas de todo o mundo), Chunks/Ladrilho/Obra (o chão do ermo em ladrilhos, feito em workers),
             MundoAberto (o Ermo e a física do mundo), Recheio (vegetação, capelinhas e bichos do ermo), ErmoModelos
  fauna/     Especies (fichas), Corpo (esqueletos do Veloren), Animal (comportamento), Fauna (povoamento por área)
  entidades/ Peregrino, Npc (base de quem conversa), Sombra, Guardiao (Mamom e a interface Chefe),
             Acedia, Antao e Francisco (fichas de NPC com modelo próprio), Romanos, Companheiros e GenteDeCreta, Pomba
  personagem/ o peregrino do jogador: Identidade, Medidas, Corpo, Pintura, Marcas, Montagem, Sorteio e o catalogo/
             (cabelos, rosto, roupas, acessórios, cores, visuais prontos); veja Personagem
  core/      Aparencia (reexporta a identidade), Camera, Entrada (teclado, mouse e controle), Controle (gamepad),
             Estado (save), Dons, Preferencias, Ruido, Som, PassoFixo, Agenda, Eventos
  historia/  registros da história: Flags, EventosInk, ConferirInk (conferência dos .ink) e Regioes (fichas)
  config/    ajustes (os números de jogabilidade)
  fx/        Efeitos (pós-processamento)
  ui/        Hud, criacao/ (Criador, Miniaturas, SeletorCor), Menu, Minimapa, Pausa, Configuracoes, Dons (rosácea), IconesDons, Vitral, creditos,
             NavegacaoControle (menus pelo controle), Rotulos (nomes dos botões e troca das dicas)
  dev/       modo desenvolvedor (só no npm run dev): Dev (painel F9, overlay F3), Ganchos (o que o painel usa do jogo),
             Progresso (etapas), tipos
  jogo/      Contexto (os serviços, as áreas e os sistemas que todos compartilham)
  sistemas/  Sistema (a base), Controle, Combate, Regioes, Ambiente, Interacoes, Conversa, Viagem, Navegacao (o barco),
             Oracao, Graca, Sacramentos, Dons, Mapas, Fauna, Menus, Cameras
  regioes/   Modulo (a interface ModuloRegiao), Carga (os pacotes sob demanda) e uma pasta por pacote, com o index.ts
             (montar) e a história (historia.ts): vale, deserto, cidade, bahia, creta, navio, naufragio, malta
  Jogo.ts    o orquestrador: cria o Contexto e roda os sistemas a cada quadro
public/assets/veloren/   modelos .vox do Veloren (GPL-3.0)
docs/FONTES-DE-ASSETS.md sites com assets livres e regras de licença
docs/imagens/            banner e capturas de tela do README (1920×1080, gráficos no Ultra)
tools/vite-plugin-ink.ts compila os roteiros Ink no build
tools/fauna-veloren.mjs  importa a fauna do Veloren (modelos e montagem)
tools/verificar-build.mjs confere que o modo dev não foi para o build
tools/capturar-criacao.mjs tira a foto da criação para o README
tools/capturar-deserto.mjs tira a foto do deserto (com Santo Antão) para o README
```

## Saves e preferências

**Jogos salvos** (`src/core/Estado.ts`) ficam no `localStorage`:

- Chaves: `peregrino3d.slot.1`, `peregrino3d.slot.2` e `peregrino3d.slot.3`. O save antigo
  (`peregrino3d.save.v1`) é migrado automaticamente para o espaço 1.
- O save guarda a identidade do peregrino, a área e o checkpoint, as graças, os níveis dos dons (`dons`), as
  sombras vencidas (`sombrasVencidas`) e as flags da história (`cripta_portao`, `lamparina`, `veu_oeste`,
  `dom_ciencia`, `deserto_parede`, `meiodia_vencido` e outras).
- `coracoesMax` é calculado: 5, mais 1 por chefão vencido (lista `CHEFOES`).
- `energiaMax` é calculada: 100, ou 130 com o Temor de Deus no nível 5.
- Migração: um save com chefão vencido e sem a flag `graca_grande_<id>` recebe a diferença da graça grande.
- `versao`: 2 desde o mapa único. Um save sem `versao` (a 1) tem o checkpoint no lugar antigo da área: ao carregar,
  `pontoDaV1` (`Geografia.ts`) o traz para o lugar novo, e uma cópia do save original fica em
  `peregrino3d.slot.<n>.v1`.
- **Descoberta do mundo** (separada das flags `*_entrou` da história): `visitadas` (áreas por onde se passou,
  marcadas em `SistemaRegioes.visitar`), `pontos` (pontos de viagem descobertos) e `mapaVisto` (quadras de `QUADRA_MAPA` =
  64 m pisadas no mundo aberto, chave `quadraDoMapa(x, z)`, para o mapa-múndi). Um save sem esses campos recebe as
  `visitadas` deduzidas das flags de entrada (`entrou` na ficha de cada região, mais a área do checkpoint) e o ponto `principal`
  de cada região visitada. `mapaVisto` começa vazio. A `versao` continua 2: os campos ausentes bastam para saber.

**Preferências** (`src/core/Preferencias.ts`) valem para todos os saves e ficam em `peregrino-preferencias`:
`{ sensibilidade, mira, graficos, sensibilidadeControle, inverterY, vibracao }`. Os valores lidos são validados; o que vier inválido volta ao padrão.

## Voxels e malhas

- **`Vox.ts`** lê arquivos `.vox` (MagicaVoxel e Veloren), inclusive a paleta.
- **`Modelo.ts`** monta modelos voxel por código: o peregrino, a pomba, as sombras, os santos, os chefões e os
  prédios. As células ficam num `Map` de chave numérica, e o `Volume` que ele entrega tem `cada()`, que percorre só
  as células cheias: a malha não varre a caixa inteira (as igrejas são quase todas vazio por dentro).
- **`Malha.ts`** gera a geometria com **greedy meshing**: faces vizinhas da mesma cor viram um só quadrilátero.
- **Oclusão de ambiente embutida**, no estilo Minecraft:
  - `ocluir()` calcula, para cada vértice, um nível de 0 a 3 a partir dos três vizinhos do canto.
  - A luz do canto vem de `LUZ_DO_CANTO = [0.56, 0.73, 0.87, 1]` e é gravada na cor do vértice.
  - O quadrilátero escolhe a diagonal que não passa pelo canto escuro, para o degradê não "quebrar".
  - A chave do greedy inclui o AO (`cor*256 + ao0 + ao1*4 + ao2*16 + ao3*64`). Por isso só se juntam faces com
    a mesma sombra nos cantos, o que dá cerca de 23% a mais de triângulos.
  - Não custa nada no shader e fica sempre ligado.
- **Terreno** (`Terreno.ts`): colunas de altura geradas por ruído. O AO usa `cheio(i, y, j)`
  (`y < altura(i, j)`; fora do mapa, só abaixo de 0).
  - `malhaDeColunas` faz uma malha única (as áreas pequenas). `blocosDeColunas` faz o mesmo terreno partido em
    blocos de 48 × 48 colunas, com material compartilhado e esfera envolvente própria: o renderizador descarta os
    blocos fora da câmera. É o padrão das regiões grandes (cerca de 3× a Bahia). Em Creta (320 × 320 m), cerca de
    60% dos triângulos do terreno ficam visíveis por quadro.
- **Oceano** (`Oceano.ts`): uma grade de 640 m que segue o jogador (presa a passos de 4 m), com as ondas no vertex
  shader (quatro senoides) e sombreamento facetado (`flatShading`). As cristas clareiam em espuma conforme a
  amplitude. `Oceano.altura(x, z)` repete a conta em TypeScript, para quem nada boiar na onda certa. `intensidade`
  vai de 0 (calmaria) a 1 (tempestade).
- **Física das árvores**: troncos e raízes dos pinheiros grandes têm pegada sólida em células de 0,5 m.

## Render e gráficos

O pós-processamento fica em `src/fx/Efeitos.ts`. `configurar(cfg)` remonta toda a cadeia de passes quando um ajuste
muda e descarta os passes antigos.

Ordem dos passes:

1. `RenderPass`, num alvo `HalfFloat`. O MSAA vem das `samples` do próprio alvo.
2. `GTAOPass` (opcional): raio 0,7, 8 amostras, `blendIntensity` 0,85.
3. `UnrealBloomPass` (opcional): força 0,32, raio 0,55, limiar 0,92.
4. `ShaderCor`: a saturação da região ("do cinza às cores"), o véu dourado das graças, o véu do dano e o frio do dom
   da Ciência. Com a **cor de cinema**, soma tons divididos, curva em S, aberração cromática nas bordas e grão de filme.
5. `OutputPass` (tone mapping e sRGB).
6. `FXAAPass` ou `SMAAPass` (opcional), sobre a imagem final.

Predefinições (`PREDEFINICOES`):

| | Resolução | Sombras | Antisserrilhado | Bloom | GTAO | Cinema | Distância | Miúdo |
|---|---|---|---|---|---|---|---|---|
| Baixa | 75% | simples | FXAA | não | não | não | curta | pouco |
| **Média** (padrão) | 100% | suaves | FXAA | sim | não | sim | média | muito |
| Alta | 100% | suaves | MSAA 4× | sim | não | sim | longa | muito |
| Ultra | 150% | detalhadas (4096) | MSAA 4× | sim | sim | sim | longa | muito |

Notas:

- `Jogo.aplicarGraficos()` acerta o pixel ratio, o tipo e o tamanho do mapa de sombra (1024, 2048 ou 4096; PCF ou
  PCFSoft) e marca os materiais com `needsUpdate` quando o tipo de sombra muda.
- O GTAO renderiza a cena de novo para tirar as normais. Por isso o custo acompanha a geometria, não os pixels:
  numa GPU integrada (Iris Xe), passa de 60 ms por quadro. Fica só na Ultra.

Além do render, a tela de Gráficos tem:

- **Distância de visão** e **vegetação miúda** (`src/config/qualidade.ts`, `QUALIDADE`), que fazem parte das
  predefinições (baixa: curta e pouca; média: média e muita; alta e ultra: longa e muita).
  - A distância (0,6, 0,8 ou 1) multiplica:
    - os raios dos níveis do chão do ermo (`Chunks`);
    - o alcance das árvores e do miúdo (`Recheio`);
    - a distância em que os bichos aparecem e os bandos nascem (`Fauna`).
  - A névoa nunca passa de 90% do alcance do chão (`limiteDaNevoa`, em `Ambiente`).
  - A vegetação miúda só rareia o capim, as flores e as pedrinhas, por um sorteio à parte. As árvores e as pedras
    grandes têm colisão e são as mesmas em qualquer máquina.
  - Mudar uma das duas refaz o chão e a vegetação do ermo (`reconfigurar`).
- **Resolução dinâmica** (`src/core/ResolucaoDinamica.ts`), fora das predefinições: desligada, ou com o alvo de 60 ou
  30 qps (o padrão é 60).
  - Baixa a resolução em degraus de 10% quando a média do quadro passa 15% do alvo, até 60% da resolução escolhida.
  - Com a sincronia vertical não dá para medir a folga, então a subida (8%) é uma tentativa depois de um tempo bom.
    Se o quadro piorar em seguida, a resolução volta e a próxima tentativa espera o dobro (de 4 s até 60 s).
  - Quadros de mais de 0,1 s (carregamento, aba escondida) não contam.
  - O F3 e a tela de Gráficos mostram a resolução em uso.
- **Predefinição pela máquina** (`src/core/SugestaoGraficos.ts`): na primeira vez (nada salvo em
  `peregrino-preferencias`), a tela inicial mede 3 s na média e escolhe pelo resultado e pelo nome da placa de vídeo:
  - desenho por software ou menos de 35 qps: baixa;
  - menos de 52 qps: média;
  - placa dedicada folgada: alta. A ultra nunca é escolhida sozinha.

  Abrir as Configurações ou começar a jogar durante a medida a cancela, sem salvar nada; ela se repete na próxima
  vez. A sessão `?teste` começa direto, então os testes de fumaça nunca medem. A escolha sai no console (`Gráficos: predefinição …`).

### Transparência

O pós-processamento não deixa o fundo vazar: um objeto `transparent` com opacidade 1 cobre tudo atrás dele (conferido
na névoa do Vale). Duas coisas fazem um transparente parecer mais ralo do que a opacidade diz:

- **A mistura é em luz linear** (o alvo `HalfFloat`), e só depois vira sRGB. Um transparente escuro sobre um fundo
  claro deixa passar muito mais do que parece: 12% de céu sobre a névoa preta do véu aparecem como uma faixa clara.
  Para escurecer o que está atrás, use opacidade alta (0,97 ou mais), ou um material opaco que só fica transparente
  numa transição.
- **Só a face da frente é desenhada** (`FrontSide`): um volume transparente tem uma camada só, não duas. Para
  névoa, vidro grosso e água vista de cima, a espessura tem de vir da opacidade (ou de `DoubleSide`, com o custo de
  ordenar as faces).

## Regras do jogo

**Corações e dano**

- Começa com 5. Um golpe comum tira meio coração; a Corrente da Cobiça tira um inteiro.
- Cada chefão vencido dá +1 coração e cura tudo.
- **Queda:** o `Peregrino` mede a altura de cada queda (do ponto mais alto desde que saiu do chão até onde pousa) em
  `queda`, e o `Jogo` (`cairDeAltura`) aplica `danoDeQueda`: até `QUEDA_SEGURA` (5 m, um pulo de um barranco de
  3,5 m) não fere; acima, meio coração a cada `QUEDA_POR_MEIO` (2,5 m); de `QUEDA_FATAL` (30 m) para cima, mata.
  Fere mesmo no tempo de graça de um golpe. Água funda freia a queda; descer degraus andando e encostas (cada
  pouso zera a conta) e teleportes não contam. O modo invencível do painel dev também protege.

**Sacramentos** (cada capela de região tem os dois)

- **Confissão** (confessionário): o peregrino entra no lado do penitente, ajoelha-se diante da grade e conversa
  com o padre (nó `capela_confissao`, com escolhas). A absolvição (`~ evento("absolvicao")`) guarda o caminho como
  um descanso, restaura tudo e põe o peregrino em estado de graça (`Estado.confessado`). Desistir no meio não vale.
- **Eucaristia** (altar): só em estado de graça. Dá um coração dourado a mais (`Estado.comungou`, somado em
  `coracoesMax`) e restaura tudo. Sem confissão, o Espírito Santo lembra, uma vez, que ela vem antes.
- A queda (`Estado.cair()`) tira os dois, e o save é gravado na hora.

**Graças**

- Uma sombra comum dá 1 graça e um chefão dá 3. As ajudantes do Mamom (`cripta_ajudante*`) não dão nenhuma.
- O custo dos dons segue a curva do GDD (1·2·3·5·8) dobrada: `CUSTO_NIVEL = [0, 2, 4, 6, 10, 16]`.

**Os Sete Dons** (`src/core/Dons.ts`)

Os dons seguem a ordem de Is 11,2. O nível 1 vem do santo da região. Por enquanto, só dois têm níveis:

| Nível | Temor de Deus | Ciência (Santo Antão) |
|---|---|---|
| 2 | +30% de energia na oração | dura 11 s |
| 3 | sombras notam o peregrino a 70% da distância (`Sombra.percepcao`) | custa 10 de energia |
| 4 | rezando, meio coração a cada 4 s (depois de 4 s) | alcance de 45 m |
| 5 | energia 130; torpor some duas vezes mais rápido | com a Ciência ativa, cajado e luz tiram +1 |

| Nível | Piedade (São Francisco planta, Irmã Dulce faz florescer) |
|---|---|
| 1 | Mãos que servem: socorrer alguém custa 20 de energia |
| 2 | Partilha: socorrer custa 12, e o ouro da Gula pesa a metade |
| 3 | Misericórdia: cada ato de piedade devolve um coração |
| 4 | Carregar o fardo: quem vai nas costas pesa a metade, e as sombras comuns hesitam (`Sombra.percepcao` × 0,5) |
| 5 | Coração de carne: a oração rende o dobro junto de quem você ajudou; o olhar da indiferença não prende mais |

Os níveis 4 e 5 da Piedade têm `trava` (`NivelDom.trava`, `Estado.travado`): só se compram depois da cena com Irmã
Dulce no hospital (`bahia_piedade_aperfeicoada`). Na árvore aparecem com cadeado. Quem já os tinha num save antigo
os mantém (o save guarda o número do nível, não o nome).

**Peso** (`Estado.peso`, gravado no save)

- Cada isca da Gula pega soma 1. A pedra de São Damião no ombro soma 2 (`SistemaControle.pesoEfetivo`).
- A velocidade cai 10% por ponto (até 45%) e o pulo, 12% (até 55%). Com a pedra, não há pulo.
- O peso aparece num saco de ouro na cintura (`Peregrino.mostrarPeso`) e no HUD (`#peso`).
- Dar o ouro a um pobre (`~ evento("doar_x")`) tira 1 de peso.

**Oração**

- Rende 5, depois 8, depois 12 de energia por segundo (depois de 3 s e de 6 s).
- Rende o dobro junto ao cruzeiro, na capela e nos outros lugares santos.

## Áreas e chefões

| Área | Arquivo | Destaques técnicos |
|---|---|---|
| O Vale | `mundo/Mundo.ts` | Terreno gerado, capela com interior, cruzeiro, fauna pastoril, jardim de Agostinho (`mundo/Jardim.ts`); a névoa a oeste exige a lamparina acesa: é um banco que enche a garganta do desfiladeiro e as bordas dela (`VOLUME_VEU`, em `Cenario.ts`), com a caixa de choque muito acima de onde se chega escalando e pulando |
| Cripta dos Primeiros Peregrinos | `mundo/Cripta.ts` | Braseiros com chama de 14 s; arena de Mamom (`entidades/Guardiao.ts`) |
| Deserto das Vozes | `mundo/Deserto.ts` | Miragens que viram sombras, vozes, rocha falsa revelada pela Ciência, capela de cúpulas |
| Poço do Meio-Dia | `mundo/PocoMeioDia.ts` | A Acídia (`entidades/Acedia.ts`), reflexos que só a Ciência desfaz, torpor |
| Cidade Dourada | `mundo/Cidade.ts` | Cidade murada na Úmbria, peso, atos de piedade, São Damião reconstruída pedra a pedra, o lobo de Gubbio |
| Palácio da Gula | `mundo/Banquete.ts` | Salão do Banquete; a Gula (`entidades/Gula.ts`), travessas como alvos, peso repartido com os pobres |
| Bahia: Cidade Baixa | `mundo/Bahia.ts` (`BahiaBaixa`) | Comércio, Mercado Modelo, Elevador Lacerda, Largo de Roma (convento e galinheiro), o Bonfim, os Alagados |
| Bahia: Cidade Alta | `mundo/Bahia.ts` (`BahiaAlta`) | Praça Tomé de Sousa, Terreiro de Jesus, Largo do Cruzeiro (arena), ladeira e Largo do Pelourinho |
| Creta: Bons Portos | `mundo/Creta.ts` | Mar da Tempestade, 1ª parte (em construção): costa sul de Creta em blocos, enseada com ilhotas, mar aberto com o `Oceano`; o cais com o navio de Alexandria atracado, a vila de Bons Portos, a estrada das colinas até Laseia (murada, com praça, fonte e pórtico), o farol e a cabana do pastor |
| O Mar da Tempestade | `mundo/Tempestade.ts` | Mar da Tempestade, 2ª parte: o convés do navio de Alexandria no Euroaquilão, de noite e sob chuva, com mar alto, relâmpagos e ondas que varrem o convés (At 27,14-38) |
| O Naufrágio | `mundo/Naufragio.ts` | Mar da Tempestade, 3ª parte: o navio encalhado no banco de areia com a popa desfeita, a água rasa até a praia de Malta e a arena da Ira (`entidades/Ira.ts`) (At 27,39-44) |
| Malta | `mundo/Malta.ts` | Mar da Tempestade, 4ª parte: a praia do fogo, a garriga com os gravetos, a estrada até a casa de campo de Públio (pátio com pórtico, quartos, o leito do pai), o povoado com o poço, o porto com o cais e o navio dos Dióscuros, e Melite murada (At 28,1-11) |

**A natação** (`entidades/Peregrino.ts`)

- A física da área diz onde há água: `Fisica.nivelAgua(x, z)` devolve a superfície com as ondas (ou `null`); sem
  ela, vale `nivelMinimo`. A Bahia devolve o nível da baía (lá o fundo do vau deixa a água pela cintura).
- Vadeando (o corpo abaixo da superfície), a velocidade cai para 55%. Onde a água passa de `PROFUNDIDADE_NADO`
  (1,3 m), o peregrino nada (`nadando`): boia com a onda (uma mola amortecida puxa os pés para 1,3 m abaixo da
  superfície parado e 0,95 m nadando), anda a 50%, não pula e não usa o cajado, que vai pendurado nas costas (`cajadoCostas`, em diagonal; some se houver alguém carregado).
- Nadando, ele sobe na margem que fique até 0,6 m acima da água. Parado, fica de pé na água, pedalando e remando;
  andando, deita em nado de peito. As duas poses se misturam por `nadoK`. Os sons são `respingo` ao cair na água
  funda e `bracada` no ritmo do nado.
- Não há afogamento nem parede invisível no mar: fora do mapa de Creta é mar aberto e se nada para onde quiser.
  O lago do Vale também deixa nadar no meio.

**Creta: Bons Portos e Laseia** (Mar da Tempestade, At 27,8-12)

- Chega-se pelo saveiro da Bahia depois do Coração de Pedra (`bahia_coracao_vencido`): o nó `bahia_saveiro` oferece
  Creta sempre (é a viagem da história) e os outros portos já descobertos. O roteiro marca a escolha com
  `~ evento("viajar_<ponto>")` (`viajar_creta_praia`, `viajar_cidade_estrada`…), e `SistemaViagem.fazerViagem` chama
  `viajarPara` quando a conversa fecha. A primeira chegada (`creta_entrou`) toca `creta_chegada`. O barco de pesca
  no fim da praia leva de volta aos portos descobertos. As opções desses menus são `+` (ficam para sempre); com `*`
  o Ink as gastaria na primeira escolha.
- Todo o desenho fica em constantes no topo de `Creta.ts` (coordenadas locais; x para leste, +z para o mar):
  `CAIS`, `BACIA`, `NAVIO`, `CASAS`, `ESTRADA`, `LASEIA`, `CASAS_LASEIA`, `FAROL`, `CABANA`. O chão (`gerar`) aplaina
  as plataformas das casas e de Laseia, pinta a estrada de terra, draga a bacia e levanta o cais.
- Os objetos de voxel vão para um `Juntador` (blocos de 40 m). As casas são física por `altura`: o terraço é um
  piso com a mureta em volta, e a escada de fora é uma rampa de degraus de 0,25 m. Muralhas e muros são caixas;
  árvores, postes e gente são círculos.
- **O navio** (`mundo/NavioModelos.ts`): o cargueiro de trigo de Alexandria (30 × 8,5 m), com casco de olhos pintados,
  pescoço de cisne na popa, cabine, escotilha, mastro e verga, artemão, cordame e os dois remos de governo.
  `navioAlexandrino(aberta)` serve ao porto (vela recolhida) e à tempestade (vela aberta). Para a física,
  `convesEm`, `meiaLarguraConves`, `bordaEm`, `MASTRO` e `CABINE`; `Creta.alturaNavio` faz do convés um chão, da
  borda falsa uma parede (aberta onde chega a prancha) e da cabine um bloco. A borda tem só 0,75 m e o peregrino
  sobe degraus de até 1,05 m, por isso as três áreas do navio somam `BORDA_PAREDE` (0,35 m) à altura física dela:
  a borda vista continua baixa, mas não se passa por cima andando.
- **A gente** (`Creta.npcs`, interações em `HistoriaDeCreta.interacoesDeCreta`): Júlio, o centurião, e os soldados
  (`entidades/Romanos.ts`, modelo próprio: crista transversa, fáleras, grevas, vara de videira; pilo e escudo);
  São Lucas e Santo Aristarco (`entidades/Companheiros.ts`, `montarApostolico`, que também servirá a São Paulo);
  o piloto, o dono do navio, marinheiros, presos, o pescador, a mulher do forno, a gente de Laseia e o pastor
  (`entidades/GenteDeCreta.ts`). Os diálogos estão em `dialogos/creta.ink`; a tripulação e o dono do navio já
  mostram a impaciência que vira Ira na tempestade.
- **São Paulo** (`PAULO` em `entidades/Companheiros.ts`): calvo na frente, com a ruga da testa, barba comprida
  castanha, túnica clara e himácio vermelho-terra, descalço, espada na direita e livro na esquerda, auréola e a
  corrente do preso no pulso (as opções `descalco`, `rugas` e `corrente` da `FichaApostolica`).
- **A história em Creta** (At 27,9-13), guardada em flags, com cada um posto no lugar por `Creta.arrumar` ao entrar
  na área e depois do conselho:
  1. Paulo reza na casa da praia. Quem bate à porta (`creta_casa_paulo`) o faz sair; o encontro (`creta_paulo`)
     marca `creta_paulo_conheceu` e o evento `paulo_ao_cais` o faz descer andando (`Creta.levarPauloAoCais`).
  2. Ao chegar à prancha, `creta_paulo_no_cais`. Falar com ele abre o conselho (`creta_conselho`): o aviso de
     Paulo (At 27,10), e o peregrino escolhe apoiá-lo com mansidão, responder ao dono do navio no mesmo tom (a Ira)
     ou calar (`creta_conselho_manso`, `_ira`, `_calado`, para usar adiante). O desfecho é o de Atos: o centurião
     confia no piloto e no dono, e partem com o vento sul brando.
  3. O evento `conselho` marca `creta_conselho`; Paulo, Lucas e Aristarco passam para o convés, e a prancha
     oferece "embarcar com Paulo" (`creta_embarcar`), e `HistoriaDoNavio.embarcar` leva à área `navio`.

**O navio na tempestade** (Mar da Tempestade, At 27,14-38; `mundo/Tempestade.ts`, `dialogos/navio.ink`)

- **A ilusão do mar**: o navio fica parado no mundo (`ORIGEM_NAVIO`, longe de tudo) e o mar passa por ele.
  `Oceano.deriva` (m/s) acumula um deslocamento que o shader soma às ondas (`uDesloc`) e que `Oceano.altura`
  repete, para a física e a natação baterem com o que se vê. A câmera joga e arfa com o mar
  (`Tempestade.balancar(cam)`, chamado depois de `atualizarConversa`).
- **O céu**: `Tempestade.escuridao` (0 a 1, por etapa) e `relampago` (o clarão que decai) entram no ramo
  `noNavio` de `SistemaAmbiente.aplicarAmbiente`, que mistura névoa, luz e céu. A chuva é um `LineSegments` de 1400 gotas
  que segue o jogador (`mundo/Chuva.ts`, a mesma do naufrágio). Som: `Som.ambienteDe('tempestade')` (drones graves e vento com rajadas), `trovao()` e
  `vagalhao()`.
- **As ondas no convés**: de 16 a 28 s, com aviso 2,2 s antes (`aoAvisarOnda`), uma onda quebra de um bordo
  (`aoQuebrarOnda(lado)`) e empurra o peregrino por `Peregrino.empurrao`, uma velocidade de fora que se desfaz
  sozinha e passa pela colisão normal (a borda falsa o segura). Agarrado ao mastro (até 2,4 m) não é empurrado.
  Quem cai no mar é tirado da água depois de 1,6 s (`HistoriaDoNavio.atualizarNavio`). Nada disso corre durante conversa
  ou transição (`Tempestade.pausa`).
- **As etapas** (`EtapaNavio`, `etapaDoNavio(tem)` lê as flags em ordem), e `Tempestade.arrumar` põe cada um no
  lugar quando `HistoriaDoNavio.navioArrumado` cai para `false`:
  1. `bote`: puxar o bote que vem a reboque (`navio_bote`, At 27,16).
  2. `cintar`: passar os três cabos por baixo do casco (`navio_cintado`, At 27,17).
  3. `carga`: levar os cinco sacos de trigo (`CARGAS`) até a borda e lançá-los (`navio_carga`, At 27,18-19).
  4. `brigas`: três pares de marinheiros brigam pelo medo. A resposta mansa apazigua; a ríspida (`navio_gritou`)
     não resolve. Os três apaziguados marcam `navio_brigas`; é o primeiro contato com a Ira.
  5. `anjo`: Paulo de pé no meio deles conta a visão do anjo (`navio_anjo`, At 27,21-26), tocado sozinho.
  6. `sonda`: lançar a sonda duas vezes, 20 e 15 braças (`navio_sonda`, At 27,27-28).
  7. `ancoras`: soltar as quatro âncoras da popa (`navio_ancoras`, At 27,29).
  8. `fuga`: os marinheiros descem o bote para fugir; falar com Paulo leva ao aviso a Júlio e aos soldados que
     cortam os cabos (`Tempestade.soltarBote`, `navio_fuga`, At 27,30-32).
  9. `pao`: todos em roda do mastro; Paulo dá graças e parte o pão (`navio_pao`, At 27,33-38), que restaura a vida.
  10. `amanhecer`: com o pão partido, `HistoriaDoNaufragio.encalhar` marca `naufragio_encalhou` e leva à área `naufragio`.
- Os nós que tocam sozinhos (`navio_anjo`, `navio_fuga_vista`, `navio_pao`) tocam uma vez cada
  (`primeiraVez(no + '_tocou')`). Os eventos do roteiro chegam a `HistoriaDoNavio.eventoDoNavio`.

**O naufrágio e a Ira** (Mar da Tempestade, At 27,39-44; `mundo/Naufragio.ts`, `entidades/Ira.ts`, `dialogos/naufragio.ink`)

- **O lugar**: o navio fica encalhado (`NAVIO`, inclinado `INCLINACAO` e com a proa enterrada) num banco de areia
  entre dois mares. A popa se desfaz (`POPA_QUEBRADA`) e solta tábuas que derivam (40 instâncias). A borda tem uma
  brecha (`BRECHA`) por onde se desce à água. Entre o navio e a praia de Malta (`costa(x)`) ficam a água rasa da
  arena (`ARENA`), baixios, um poço e uma ilhota. Todo o desenho está em constantes no topo do arquivo, em
  coordenadas locais a partir de `ORIGEM_NAUFRAGIO`.
- **As etapas** (`EtapaNaufragio`, lidas das flags), com `Naufragio.arrumar` pondo cada um no lugar:
  1. `presos`: todos na proa. O encalhe (`naufragio_encalhe`, At 27,40-42) e a cena dos soldados que querem matar
     os presos (`naufragio_presos`). O peregrino responde com mansidão, com raiva ou cala (`naufragio_presos_manso`,
     `_ira`, `_calado`); Júlio os poupa por causa de Paulo, e todos se lançam ao mar (At 27,43-44).
  2. `ira`: a gente vai para a praia e os náufragos derivam em tábuas. A luta começa quando o peregrino entra na
     arena fora do navio (`naArena`).
  3. `praia`: depois da vitória (`naufragio_ira_vencida`), todos em roda de Paulo na praia (`naufragio_praia`,
     At 28,1). O mar se acalma e a chuva afina. Ao fechar a conversa, `HistoriaDeMalta.irParaMalta` leva à área `malta`; depois,
     a praia tem também "F: subir ao fogo dos moradores".
- **A brasa da ira** (`HistoriaDoNaufragio.brasa`, 0 a 100, barra "Brasa da ira" no HUD): sobe quando o peregrino bate na Ira
  fora da hora (+8, a luz +5), quando é atingido (o `Impacto.brasa` de cada ataque) e quando a Ira o provoca sem
  que ele esteja rezando. Esfria 2,5 por segundo sozinha e 22 rezando (R). Cheia, deixa o peregrino `irado` até
  baixar de 50: cada golpe seu cura a Ira. A luta começa com +15 para cada vez que ele respondeu com raiva antes
  (`creta_conselho_ira`, `navio_gritou`, `naufragio_presos_ira`).
- **A Ira** (`Ira extends Sombra`, 60 de vida): uma tromba d'água com cara, braços de espuma e uma brasa no peito.
  Ataques: `punho` (o mar sobe em punhos nas marcas, com empurrão), `vagalhao` (um anel que se pula),
  `provocar` (sussurros que acendem a brasa, desarmados pela oração), `raios` (só na fase 2) e a `furia`.
  A fúria são três punhos seguidos. Se o peregrino não revida, não é pego, não está irado e tem a brasa abaixo de
  `BRASA_MANSA` (70), a Ira se cansa (Pr 15,1) e fica exposta 5 s (`TEMPO_CANSADA`), com a brasa acesa. Só então
  o cajado e a luz a ferem. Revidar durante a fúria a cura. Na metade da vida ela cresce (fase 2, Ef 4,26), a
  exposição acaba na hora e as fúrias vêm mais cedo.
- **Efeitos**: as marcas e os punhos usam material aditivo claro, para que leiam no mundo ainda dessaturado.
- **Ganchos no Jogo**: `atualizarNaufragio` (etapa, brasa e HUD), `acenderBrasa`, `lutaDaIraComecou`,
  `iraVencida` (diálogo, praia e checkpoint), `sombraVencida` (+1 coração pela lista `CHEFOES`) e `morrer`
  (`reiniciarLuta`, brasa zerada). No modo desenvolvedor, o chefão "A Ira" prepara as flags e leva à arena, e a
  área "O Naufrágio" tem os pontos da proa, da arena e da praia. `?teste=naufragio` abre direto na área.

**Malta e o dom do Conselho** (Mar da Tempestade, At 28,1-11; `mundo/Malta.ts`, `mundo/MaltaModelos.ts`,
`entidades/GenteDeMalta.ts`, `dialogos/malta.ink`)

- **O lugar**: a ilha em coordenadas locais a partir de `ORIGEM_MALTA`, com a terra em `z < costa(x)`. A baía do
  naufrágio fica em x≈0 (o fogo em `FOGO`, os oito montes de gravetos em `GRAVETOS`), a casa de Públio em
  `CASA_PUBLIO` (desenho em `VILLA`), o povoado em `CASAS` e `POCO_ALDEIA`, o porto em `CAIS`/`NAVIO` e Melite em
  `MELITE`. As estradas (`ESTRADAS`) são polilinhas, e os NPCs que andam seguem por elas (`Malta.levar`, com
  `espera` para saírem um depois do outro e o ponto `PATIO` para entrarem pela porta).
- **As etapas** (`EtapaMalta`, lidas das flags por `etapaDeMalta`), com `Malta.arrumar` pondo cada um no lugar:
  1. `fogo`: juntar os feixes (`malta_feixe_<i>`) e lançá-los ao fogo (`malta_lancou_1..5`). No quinto, `malta_fogo`.
  2. `vibora`: a cena `malta_vibora` (At 28,3-6). Os eventos `vibora_lanca`, `vibora_prende` e `vibora_sacode`
     animam a víbora na mão direita de Paulo (`Malta.cenaDaVibora`). O peregrino julga, corre ou espera
     (`malta_vibora_julgou`, `_correu`, `_esperou`). `dom_conselho` dá o dom, e `vibora_fim` marca
     `malta_vibora`. A cena põe o peregrino do outro lado do fogo, de frente para Paulo, para a roda não tapar a
     víbora. Se o jogo for salvo no meio, falar com Paulo recomeça a cena.
  3. `boatos`: o ancião, a mulher, o pescador e o rapaz tiraram cada um a sua conclusão da víbora. A resposta certa
     marca `malta_boato_<id>` e o evento `boato`; no quarto, `malta_boatos`, e Públio desce (`malta_publio_chega`).
  4. `publio`: `hospedar` marca `malta_publio` e leva Públio, o criado, Paulo e os companheiros pela estrada até
     a casa (`Malta.subirParaACasa`).
  5. `pai`: `rezar_pai` marca `malta_pai_rezar`. Segurar R a até 3,4 m do leito enche a barra "Rezando com Paulo"
     (`Hud.mostrarOracao`) em 6 s, e ela baixa sozinha. Cheia, `HistoriaDeMalta.paiCurado` marca `malta_pai_curado` (+1 graça).
  6. `enfermos`: a mulher do poço, o pescador da muleta, o velho cego de Melite e a mãe do menino (`ENFERMOS_MALTA`).
     Convidados, vão à casa (`enfermo_<id>`, `malta_enfermo_<id>`, `Malta.mandarParaACasa`). Com os quatro no
     pátio (`valorDialogo('malta_no_patio')`), falar com Paulo toca `malta_curas`, e o evento `curas` marca
     `malta_curas` e `mar_restaurado` (+2 graças): a cor volta ao mar.
  7. `honras`: Júlio espera no porto. `tres_meses` escurece a tela e leva ao cais (checkpoint e `malta_partida`).
  8. `partida`: todos no cais com as provisões. A prancha (`malta_embarque`) diz que Roma é a próxima região.
- **O clima** (`Malta.clima`): chuva até a víbora, nublado até as curas, e depois a luz de Creta.
  `SistemaAmbiente.aplicarAmbiente` roda de novo quando o clima muda (`climaDeMalta`).
- **Viagens**: o barqueiro (`malta_barco`) leva à Bahia, a Creta e à Cidade Dourada, e o saveiro da Bahia leva a
  Malta depois de `mar_restaurado`. O barqueiro fica fora da lista genérica de conversas, senão a conversa sem
  viagem tomaria a vez.
- **O Conselho** (`core/Dons.ts`):
  - nível 1, discernir os caminhos: nas conversas, a escolha marcada mostra o fruto dela (`Hud.caixaFruto`). O
    roteiro põe a tag dentro dos colchetes, `* [Texto #fruto: o fruto]`. `Dialogos.frutos` só a lê com
    `nivel('conselho') >= 1`;
  - nível 2, a rosa dos ventos: o minimapa marca o próximo passo com uma estrela azul (`SistemaMapas.rumoDoCaminho`, para
    Malta, o naufrágio, o navio e Creta);
  - nível 3, prudência: o minimapa enxerga 60 m;
  - níveis 4 e 5 (conselho ao irmão, luz para os passos) ficam travados até o Mundo Digital (`PELO_CARLO`, flag
    `digital_conselho_aperfeicoado`).
- **Deitados**: `deitar` põe o pai de Públio no leito por um grupo entre o NPC e o corpo, porque os gestos de
  conversa mexem a cada quadro na raiz do corpo. `Npc.fixo` faz o NPC não virar o corpo para ninguém.
- **Ganchos no Jogo**: `irParaMalta`, `atualizarMalta` (arrumação, `aposDialogo`, clima e oração), `paiCurado`,
  `eventoDeMalta`, `interacoesDeMalta` e `cenaDaVibora`. No modo desenvolvedor, a área "Malta" tem os pontos da
  praia, da casa de Públio, do povoado, do porto e de Melite. `?teste=malta` abre direto na área.

**O jardim de Santo Agostinho e a porta estreita** (Vale; o dom do Temor de Deus)

- `JARDIM` em `mundo/Terreno.ts` aplaina o chão do jardim (12 × 12 m, à direita da estrada) e abre uma trilha até a
  porta. Os modelos ficam em `mundo/JardimModelos.ts` (muro com hera e roseiras, canteiros, figueira, banco de pedra,
  livro aberto); a montagem, a colisão e o santo, em `mundo/Jardim.ts` (`JardimDeAgostinho`).
- A porta estreita (1 m × 1,75 m) só se atravessa de joelhos: segurar Z (↓ no direcional) liga
  `Peregrino.ajoelhado`, que anda devagar, com as mãos postas e sem pulo nem ataque. O jogo copia isso em
  `Mundo.pequeno`, e a colisão ignora as caixas `baixa` quando ele está pequeno. Debaixo da verga
  (`JardimDeAgostinho.tetoBaixo`) ninguém se levanta; a margem é menor que o raio do peregrino, para que ele não
  fique de joelhos sem querer.
- Ao entrar pela primeira vez (`vale_porta_estreita`), recebe uma graça (`SistemaGraca.receberGraca`) e ouve o "Toma e lê".
- **Santo Agostinho** (`entidades/Agostinho.ts`): bispo, de hábito agostiniano preto, capa pluvial dourada, mitra,
  báculo e o coração em chamas trespassado por uma seta. As falas (`dialogos/vale.ink`, nós `agostinho*` e
  `vale_livro`) são traduções nossas das Confissões e de Rm 13,13-14.

**A idade do peregrino**: `SistemaRegioes.idadeDaHistoria` decide pela história. O peregrino é jovem até embarcar na estrada do
mar para a Bahia (flag `peregrino_adulto`, ou `bahia_entrou` em saves antigos), e adulto daí em diante. A troca é
feita em `trocarArea`. O idoso fica para o final. `?idade=` continua forçando a idade em teste.

**A Cidade Dourada** (fase 2)

- Fica em (500, 0, 0). A estrada velha ao sul do Deserto (`Deserto.estradaSul`) só abre com `meiodia_vencido`.
- Dentro dos muros: praça dourada com fonte (descanso), 21 casas, o mercado, a capela da cidade (Frei Leão) e o
  palácio da Gula (o Salão do Banquete, abaixo). Fora: olivais, trigo, São Damião em ruínas, a pedreira, o casebre do
  leproso e a toca do lobo.
- A cor da cidade volta com as 4 sombras (`cidade_sombra_N`) e os 6 atos de piedade (`ATOS_CIDADE` em `regioes/cidade/historia.ts`):
  - curar o leproso;
  - ajudar Tomás, Rita e Beppo (socorrer ou dar o ouro);
  - fazer as pazes com o lobo;
  - reconstruir São Damião.
- Quem foi ajudado volta a falar com o peregrino uma vez e retribui (`evento("retribuir_x")`), restaurando tudo.
- São Damião: depois do leproso, Francisco pede as pedras. São 4 viagens da pedreira (`cidade_pedra_1..4`), e
  `Cidade.definirEstagioDamiao` troca a malha e a colisão a cada pedra.
- O lobo (`Animal` com `semFuga` e `seguir`) segue o peregrino depois do pacto. Quando os dois estão dentro dos
  muros, ele passa a morar na praça (`mudarCasa`).
- As iscas da Gula (cálice, prato, moedas, taça e coroa) dão um alívio na hora (coração ou energia) e 1 de peso.
- Os nós Ink ficam em `dialogos/cidade.ink`, e os efeitos em `HistoriaDaCidade.eventoDaCidade`.

**Mamom, o Guardião da Avareza**

- 30 de vida. A couraça só deixa o cajado ferir quando ele está atordoado pela luz.
- Ataques:
  - investida em série;
  - golpe sísmico com onda;
  - Corrente da Cobiça: o aviso trava em 0,85 s e o disparo sai em 1,3 s;
  - na fase 2, chuva de moedas, que caem em 1,45 s.
- Na metade da vida ele se enfurece e chama duas ajudantes.

**Acídia, o demônio do meio-dia**

- Cria 2 reflexos (3 na fase 2).
- Raios de sol caem 1,35 s depois da marca no chão.
- A névoa do torpor só se desfaz com oração.
- Também ataca com o mormaço em anel.

**Gula, o Banquete sem fim** (`entidades/Gula.ts`, arena `mundo/Banquete.ts`)

- O Salão do Banquete fica em (500, 0, -330), área `'palacio'`. As portas de ouro da cidade abrem com
  `cidade_damiao` e `cidade_lobo`. Quem o peregrino ajudou na cidade vem com ele (`Banquete.ajudantes`,
  `valor("ajudantes")` no Ink).
- 32 de vida. Enquanto há travessas na mesa (`Travessa`, alvos da mira), ela está saciada e nada a fere.
  Derrubadas todas (luz ou cajado, via `Area.atingirLuz`/`Area.golpear`), ela fica faminta por 7,5 s
  (estado `atordoada`) e aí o cajado fere. Depois o banquete volta; na fase 2 entra uma quarta travessa.
- Ataques:
  - iguarias: pratos caem 1,3 s depois da marca. Não ferem, mas dão peso (`Impacto.peso`, até 8);
  - devorar: aspira o peregrino para a boca por 2,6 s (`Impacto.arrasto`, mais forte quanto mais peso), e morde de perto;
  - barrigada: salta e solta um anel de vinho que se pula.
- O peso (`HistoriaDaCidade.pesoBanquete`) some ao repartir com um pobre (F perto dele; com Piedade 3, cada um devolve um
  coração uma vez por luta) ou rezando (jejum: −1 a cada 2,2 s).
- Vencida: as travessas viram pão, os pobres sentam à mesa (descanso) e conta como mais um passo na cor da cidade.
- Os nós Ink ficam em `dialogos/palacio.ink`.

**As Ruas da Bahia** (região 1; design completo em `docs/regioes/01-ruas-da-bahia.md`)

- Duas áreas ligadas pelo Elevador Lacerda: a Cidade Baixa em (0, 0, 700), `'bahiabaixa'`, e a Cidade Alta em
  (0, 0, 1000), `'bahiaalta'`. Chega-se pela estrada do mar da Cidade Dourada (`Cidade.estradaDoMar`), que só abre
  com a Gula vencida; volta-se de saveiro.
- O mapa é uma grade de colunas de 1 m por tipo de chão (`MapaDaBahia`, enum `T`). Nada de parede invisível:
  na água (e no mar aberto, fora do mapa da Cidade Baixa) o peregrino vadeia, com o fundo em `FUNDO_VAU` (a água
  pela cintura) até haver natação. Só a faixa da Cidade Baixa vista do alto devolve `PAREDE`; pinguelas, varandas das palafitas, a ladeira e a
  escadaria do Bonfim são `pisos` com altura própria.
- Os prédios ficam em `mundo/BahiaModelos.ts`: casario colonial em fileiras (`fileira`, com casa de esquina),
  palafitas, as igrejas parametrizadas por `EstiloIgreja` (Bonfim, São Francisco, Rosário, Catedral), o elevador,
  o Mercado Modelo, o convento e o galinheiro. A colina do Bonfim tem o gradil de fitas em toda a volta e o paredão
  coberto de fitas (`muroDeFitas`). Tudo é juntado em blocos de 40 m (`Juntador`). Paredes de cor lisa,
  para o greedy juntar as faces (cerca de 470 mil triângulos na Baixa).
- **Irmã Dulce** (`entidades/Dulce.ts`): a ficha dela no sistema do personagem (hábito com escapulário, véu de
  freira com a touca, medalha, o rosto com o sorriso, a altura mais baixa). Sem o menino, as mãos ficam juntas com
  o crucifixo e gesticulam; com ele, os braços seguram o menino no colo (`bracosFixos`) e só a cabeça e o tronco
  gesticulam. São dois `Npc` no mesmo lugar (`DULCE` e `DULCE_COM_MENINO`); `BahiaBaixa.dulceEmCena` diz
  qual está visível (o menino sai do colo com `bahia_menino_abrigado`).
- A primeira cena: na calçada da avenida, diante de uma porta fechada. Ela chama o peregrino quando ele chega a
  6,5 m (`HistoriaDaBahia.atualizarBahia`, flag `bahia_dulce_chamou`); o nó `dulce` marca `bahia_dulce_conheceu`.
- Os diálogos ficam em `dialogos/bahia.ink`. A cor volta com a flag `bahia_restaurada`.
- **A procura do abrigo** (o primeiro ato de piedade). As flags, na ordem: `bahia_casa_aberta` (o peregrino força a
  porta pregada da casa abandonada junto ao cais, `casaAbandonada(aberta)` em `BahiaModelos.ts`; a porta é a caixa
  `portaCasa`, aberta com `topo = -PAREDE`), `bahia_casa_expulsos` (ele deita o menino na esteira, o dono chega,
  nó `bahia_dono`, e os põe para fora) e `bahia_menino_abrigado` (o menino dorme na esteira à porta do Convento de
  Santo Antônio, nó `bahia_convento`; dá uma graça via `HistoriaDaBahia.atoDaBahia`). `BahiaBaixa.reiniciar(flags)` põe
  Dulce, o menino, o dono e a porta no lugar de cada etapa ao carregar o jogo.
- **Carregar alguém**: `Peregrino.carregar(obj, 'costas')` (a pedra de São Damião usa `'ombro'`). Com carga o
  peregrino fica mais lento e não pula; com o menino (`HistoriaDaBahia.meninoComPeregrino`) também não usa o cajado, mas reza.
  O menino não vai para o save: se a carga cai (troca de área, recarga), ele volta para os braços de Dulce.
  `menino('costas' | 'deitado')` em `Dulce.ts` monta o menino em cada pose. Os eventos Ink são
  `carregar_menino` e `expulsos` (`HistoriaDaBahia.eventoDaBahia`).
- **NPCs que andam**: `Npc.andarPara(destino, dt, chao, vel)` anda em linha reta (quem chama escolhe um caminho livre)
  e `Npc.colocar(p, rumo)` teletransporta. Dulce segue `CAMINHOS_DULCE` (`BahiaBaixa.dulceIr`), mais depressa
  quando está longe do peregrino, para nunca deixar o jogador esperando.
- **Os esquecidos** (`entidades/Enfermos.ts`): seis enfermos com nome e história (`ENFERMOS`): Dona Zefa e Lúcia nas
  varandas das palafitas, Seu Bento numa canoa que a maré levou (vai-se vadeando), Raimundo junto ao Mercado, Dona
  Ana nos degraus do Rosário dos Pretos e João no beco ao lado (Cidade Alta). Cada área põe os seus com
  `porEnfermos()`. F socorre (nó `bahia_enfermo_<id>`, que termina em `~ evento("carregar_enfermo")`) e põe a
  pessoa nas costas; à porta do convento, F a deita numa esteira (`bahia_entrega_<id>`, flag
  `bahia_recolhido_<id>`, uma graça). As esteiras do abrigo ficam ao longo da parede do convento (`ABRIGO`). Com os
  seis, `bahia_esquecidos_todos` (Dulce fala do galinheiro). Antes de `bahia_menino_abrigado`, o Espírito Santo só
  aponta para eles. O elevador leva junto quem vai nas costas (`trocarArea(..., manterCarga)`); qualquer outra troca de
  área devolve o enfermo ao lugar dele. `nasCostas(h, f)` e `deitado(h, f)` são as poses de qualquer humano (o menino
  também usa); adultos vão nas costas a 0,8 da escala.
- **Os que passam** (`entidades/Passantes.ts`): vultos de pedra de chapéu e guarda-chuva, em `FilaDePassantes`. Com
  velocidade, andam em fila por um caminho (aberto: vão e voltam como uma corrente, a volta 0,6 m ao lado; fechado: em
  laço); sem velocidade, ficam parados fechando uma passagem (a boca do beco de João). São sólidos e empurram
  (`colidir`); a luz desfaz um por 30 s (`atingirLuz`, e a mira trava neles por `alvos()`); com alguém nas costas do
  peregrino (`alguemNasCostas`, que o Jogo avisa a cada quadro), a fila a menos de 7 m para, dá um passo para o lado e
  levanta a cabeça. Somem com `bahia_coracao_vencido` (a flag virá com o chefão). Filas: em volta do Mercado e na
  avenida (Baixa), em volta do Terreiro e no beco (Alta).
- **O comerciante** (pedir pelos pobres): com os seis no abrigo, Dulce manda o peregrino ao armazém da avenida
  (`ARMAZEM`, modelo `armazem()`; flag `bahia_comerciante_pedido`). No nó `bahia_comerciante` ele cospe na mão
  estendida, e há três respostas: a mansa (`bahia_comerciante_manso`, evento `comerciante_sai`: ele vai para a porta do
  convento), a raiva (`bahia_comerciante_raiva`: a porta bate; pode-se voltar, e no `de_novo` ele não cospe mais) e ir
  embora. No convento, ele fala sozinho quando o peregrino chega a 6,5 m (`bahia_comerciante_doacao`, evento `doacao`:
  flag `bahia_comerciante_doou`, uma graça, os `mantimentos()` à porta) e, longe dos olhos, volta para a loja. As falas
  do episódio são do roteiro, não citações de Dulce.
- **O galinheiro** (`mundo/Hospital.ts`): o galinheiro do convento cresce em estágios, todos vindos das flags
  (`Hospital.aplicar`). Depois da doação, Dulce pede à madre superiora (`SUPERIORA` em `entidades/Dulce.ts`, à porta
  do convento) e ganha a licença (`bahia_galinheiro_licenca`; evento `dulce_galinheiro`: ela vai a pé para lá). O
  peregrino tira as quatro sujeiras (`SUJEIRAS`, flags `bahia_galinheiro_<id>`, e no fim `bahia_galinheiro_limpo`),
  estende as seis esteiras (`bahia_esteira_<id>`, e `bahia_galinheiro_esteiras`) e leva cada um do abrigo para a sua
  (`bahia_leito_<id>`). Com os seis, `bahia_galinheiro_pronto` pede o evento `passagem`: a tela escurece e,
  "semanas depois", vem a enfermaria (`bahia_enfermaria`, uma graça): paredes caiadas com barra azul, catres de
  ferro (os seis e o menino), lamparinas com luz e a bacia. Com o peregrino dentro, o telhado some e a câmera
  passa por cima das paredes, como na capela (`dentro`, `alturaCamera`). O Hospital Irmã Dulce (o terceiro
  estágio) vem com a vitória sobre o Coração de Pedra (abaixo, "A cor volta").
- **O Bonfim por dentro** (`mundo/Capela.ts`, `mundo/SalaDosMilagres.ts`): a fachada (`igreja(IGREJA_BONFIM, true)`,
  com a porta central aberta) é um objeto à parte que some com o peregrino dentro; a nave é uma `CapelaRegional`
  com `ESTILO_BONFIM` (`embutida`: sem adro, campanário nem telhado; `interiorBonfim`: barra de azulejo, retábulo e
  altares laterais de talha dourada com colunas torsas, tribunas, lustres e o teto pintado, visto só de baixo). O
  `CAPELAO` confessa (o roteiro `capela_confissao` de sempre: confissão, comunhão, descanso e *checkpoint*). Na parede
  direita, a porta da Sala dos Milagres (`Capela.anexos`, `CapelaRegional.naSala`): a parede de fotos, a cortiça com
  bilhetes, a cascata de fitinhas, o nicho das velas e a grade dos corações de prata. Com `bahia_coracao_vencido`,
  cada `bahia_leito_<id>` deixa ali uma foto e uma carta que se lê (`bahia_milagre_<id>`). Primeira entrada:
  `bahia_bonfim_entrada`; primeira vez na sala: `bahia_sala_milagres`; no altar: `bahia_altar`.
- **O Coração de Pedra** (`entidades/CoracaoDePedra.ts`, `mundo/LargoDoCruzeiro.ts`; id `bahiaalta_coracao`): o
  chefão da Bahia, no Largo do Cruzeiro, só depois da enfermaria (`bahia_enfermaria`). Um colosso de calçamento de
  sobrecasaca e cartola, máscara lisa sem boca, que não olha para ninguém; o coração de pedra fica atrás de uma
  grade de ferro colonial no peito. Ele não sente golpe (`ferir` devolve `bloqueado`) enquanto a grade estiver
  fechada. Cinco enfermos no largo viram pedra aos poucos (`TEMPO_PEDRA`); socorrer um (F) o põe de pé, rezando,
  com um raio de oração no peito do colosso. Com três orações a grade cai e o coração fica exposto por 8 s (o
  estado `atordoada`); depois todos voltam ao chão. Um enfermo que petrifica cura o chefe (+3). Ataques: o
  **olhar cinzento** (um cone; quem é pego fica *indiferente* por 4 s: anda devagar e não socorre, salvo se estiver
  atrás de alguém que socorreu), as **pedras rolando** (fileiras com vãos) e as **portas batendo** (uma onda que se
  pula). Na segunda fase ele leva a mão ao ouvido ("Não é comigo."): fica surdo, os olhos aparecem e tudo acelera.
  Vencido: a pedra desmorona, sobra um coração de carne batendo, `bahia_coracao_vencido`, o diálogo
  `bahia_coracao_vencido` (Ez 36,26) e o largo se esvazia. Diálogo de entrada: `bahia_coracao`.
- **A cor volta** (passo 9; `mundo/HospitalModelos.ts`): com `bahia_coracao_vencido`, o galinheiro vira o Hospital
  Irmã Dulce (`Hospital.estagio` 3; as paredes que colidem trocam em `BahiaBaixa.reiniciar`). Por fora: dois
  andares caiados com barra verde-água, a entrada curva de vidro (`materialVidro`) sob a marquise em arco, as
  colunas, os vasos com palmeirinhas, o letreiro em letras verdes (só as letras, sem o logotipo) e o pátio com a
  mangueira. Por dentro: a enfermaria com os seis, o menino e, na frente, os cinco do Largo; a capelinha a oeste
  (altar, sacrário, bancos; a oração rende em dobro, `naCapelinha`) e o quarto de Irmã Dulce a leste, com a
  cadeira (`bahia_cadeira`). Cada catre conversa (`Hospital.leitos`, nós `bahia_leito_<id>`, `bahia_leito_menino`,
  `bahia_leito_largo`), e há o médico voluntário (`bahia_medico`). Na primeira entrada, Irmã Dulce chama
  (`bahia_hospital_entrou`; o nó `dulce` vai para `no_hospital` e `o_dom`): o evento `piedade_aperfeicoada` abre a
  Piedade 4 e 5, marca `bahia_restaurada` (uma graça), o sino do Bonfim toca três vezes (`Som.sino`) e vem
  `bahia_restaurada`. A **cor da Bahia** (`HistoriaDaBahia.corDaBahia`) volta aos poucos com a provação (até a metade: os
  recolhidos, o menino, a doação, a enfermaria) e toda com a vitória; a cor na tela segue o alvo devagar
  (`SistemaAmbiente.corVisivel`). As galinhas foram para o quintal, a oeste. Com a vitória a cidade também se enfeita:
  as mesinhas com guarda-sol vermelho nos dois lados do Largo do Pelourinho (`mesaComGuardaSol`) e, nas
  palafitas dos Alagados, os varais de roupa e os vasos de flor (`enfeitesDaPalafita`). O que só aparece depois
  da cor fica em `MapaDaBahia.depoisDaCor`, e as caixas que vêm com ele em `caixasDaCor` (desligadas antes, com
  `topo = -PAREDE`); as duas listas são acertadas em `reiniciar`.

## Mundo aberto

O jogo passou de áreas isoladas para um mundo único e contínuo, em oito fases: 0 (bordas), 1 (geografia e terreno
global), 2 (chunks e passagem livre), 3 (história adormecida), 4 (save da descoberta e viagem rápida), 5 (mapa-múndi
e minimapa do mundo), 6 (barco) e 7 (recheio do ermo e desempenho). **Anda-se de uma região a
outra a pé, a nado ou de barco**, e não há mais troca por F entre regiões ao ar livre: uma região a que se chega
antes da hora fica com a história adormecida. Pelo mapa (M) viaja-se aos lugares já descobertos.

- **Geografia** (`src/mundo/aberto/Geografia.ts`): a tabela `ORIGENS` diz onde fica cada área no mapa único (+x é
  o leste, +z é o sul). As constantes `ORIGEM_*` de cada área vêm dela. O Vale fica na origem; o Deserto a oeste; a
  Cidade Dourada ao sul do Deserto; a Bahia na baía, mais ao sul e a leste; Creta, o naufrágio e Malta são ilhas no
  mar do sul. As regiões vizinhas ficam a mais de 1 km uma da outra. Os interiores e as cenas à parte (cripta, Poço
  do Meio-Dia, palácio, o navio na tempestade) ficam numa faixa distante (`z = -9000`) e não têm lugar no mapa.
- **Nível do mar**: `NIVEL_MAR = 2`, um só para o mundo. Creta, o naufrágio e Malta desceram 6 m (o mar delas era
  no nível 8) e a baía da Bahia desceu de 2,6 para 2. O navio na tempestade continua no nível 8 (é uma cena à parte).
  O fundo do mar pode ter altura negativa.
- **Terreno global** (`src/mundo/aberto/TerrenoMundo.ts`): `altura(x, z)` e `cor(x, z)` para qualquer ponto do
  mundo. Cada região ao ar livre é um **carimbo**: dentro do retângulo dela vale o chão feito à mão; numa faixa em
  volta (80 a 120 m) ele se desfaz no terreno procedural: a borda da região desce (ou sobe) em encosta de
  `ENCOSTA` m por m até o chão do mundo. Uma serra de borda vira morro e um corte (estrada, fenda) vira rampa que se
  abre na planície; a borda não é esticada faixa afora (era isso que fazia paredões e colunas soltas no ar). O procedural usa simplex (`Ruido.simplex`,
  `fbmSimplex`, `cristas`): a terra firme é a vizinhança da `ESPINHA` (trechos entre as regiões), com a costa
  recortada por ruído; os `BIOMAS` dão as cores da terra de ligação conforme a região mais próxima.
- **Chunks** (`src/mundo/aberto/Chunks.ts`): o chão do ermo em ladrilhos de 32 × 32 células, feitos por distância
  em três níveis (`NIVEIS`): células de 1 m até 128 m, de 4 m até 640 m e de 16 m até 1700 m. Cada ladrilho se
  parte em 16 do nível mais fino e só cede o lugar quando os 16 estão prontos. As células inteiras dentro de uma
  região não são desenhadas (a região tem a sua malha); na borda do ladrilho a parede desce uma célula a mais (a
  saia), para esconder a fresta entre níveis. A montagem de um ladrilho (`Ladrilho.ts`, código puro) é feita fora
  do thread do jogo, pela **obra**.
- **Obra** (`src/mundo/aberto/Obra.ts` e `obra.worker.ts`): de 1 a 3 Web Workers que fazem os ladrilhos (até
  `NA_OBRA` pedidos de uma vez, os grosseiros primeiro) e o minimapa do ermo (um quadrado de 192 m, pedido de novo
  quando o peregrino se afasta 30 m do centro; o antigo fica na tela até o novo chegar). O thread do jogo só põe em
  cena o que chegou (`ORCAMENTO` ms por quadro). As áreas não vão para o worker: cada região vai **assada**
  (`Assado.ts`), com a volta de 1 m da borda exata e o miolo numa grade de 4 m. Se uma região mudar o chão perto da
  borda durante o jogo, os ladrilhos de ligação não veem a mudança.
- **Mundo leve** (`src/mundo/aberto/MundoLeve.ts` e `mundo-leve.bin`): o que se sabe das regiões ao ar livre sem
  construí-las. É o chão assado de cada uma (o que vai para a obra) e os marcos (`<área>.<marco>`: os lugares dos
  pontos de viagem, as chegadas e o início do Vale). O arquivo (~240 KB, ~50 KB comprimido) é feito por
  `npm run assar`, que constrói as regiões no navegador (`src/dev/Assar.ts`, pelo teste
  `testes/fumaca/mundo-leve.spec.ts`) e grava o resultado; o teste de fumaça falha se ele ficar desatualizado. O jogo
  o baixa no começo de `Jogo.carregar`. Sem suporte a workers, tudo é feito no thread
  principal. O build precisa de `worker: { format: 'es' }` no `vite.config.ts`.
- **Ermo** (`src/mundo/aberto/MundoAberto.ts`): a área `ermo` ("O Caminho") é a terra de ligação e o mar aberto
  (os chunks, o `Oceano` do mundo e um anel de mar liso até o horizonte). É também a **física do mundo aberto**:
  `SistemaRegioes.fisica` devolve o ermo sempre que se está ao ar livre, e ele responde altura, água e colisão pela região
  que manda em cada ponto ou pelo terreno procedural. Por isso o peregrino cruza a borda sem trocar de chão.
- **Região atual**: no mundo aberto, `Jogo.area` é a região sob o peregrino (ou o ermo) e muda sozinha em
  `reverRegiao`, sem véu: manda a primeira região da lista de carimbos que tem o ponto; a atual segura até 3 m
  fora dela e as outras só tomam 3 m para dentro. `entrarEm` troca a luz, a névoa e o céu aos poucos (3 s,
  `misturarAmbiente`) e a cor não salta. `verRegioes` decide o que se vê: a região atual, as vizinhas até onde
  a névoa alcança, e o ermo. `Area.presente(sim)` liga o mar e a chuva próprios de uma região só com o peregrino
  dentro dela. No ermo, a barra de cor é a da região mais próxima (`areaDaRegiao`).
- **O que ficou aberto**: o Vale perdeu a parede invisível (`Mundo.colidir`) e o desfiladeiro do oeste agora
  corta a serra até a borda; nenhuma região devolve mais altura 99 para o mundo aberto (o ermo nunca pergunta
  fora do retângulo dela). A câmera enxerga até 2600 m.
- **História adormecida** (`SistemaRegioes.acordada`, `revisarSono`): cada região ao ar livre tem um pré-requisito (o
  Deserto, o véu do Vale aberto; a Cidade, `meiodia_vencido`; as duas Bahias, a Gula vencida; Creta,
  `bahia_coracao_vencido`; o naufrágio, `naufragio_encalhou`; Malta, `naufragio_ira_vencida`; o Vale está sempre
  acordado). Antes dele a região **dorme**: os santos dela somem (e voltam a sumir se ela se rearrumar), não há
  chefão, sombras, cenas nem gatilhos de fala, as capelas não contam história, e F perto de qualquer pessoa é só
  "cumprimentar". `Area.dormir?(sim)` é o gancho de cada região: o Deserto apaga as miragens, a Cidade Alta para
  o Largo, o naufrágio vira uma enseada calma (sem navio, sem gente, sem chuva, com o tempo claro do Mediterrâneo),
  e Malta dormindo também fica sem a garoa. A região acorda sozinha quando a flag chega (o tempo de lá é refeito
  se o peregrino estiver dentro). Entrar a pé numa região dormindo mostra o aviso; numa acordada, `chegouAndando`
  faz o que a troca por F fazia na chegada (a fala de chegada na primeira vez, a `chegada` vira checkpoint, e na
  Bahia os anos passam: `peregrino_adulto`). Um checkpoint fora do carimbo da área volta para a `chegada` dela.
- **Trocas por F que saíram**: Vale ⇄ Deserto, Deserto ⇄ Cidade, Cidade → Bahia, o fogo dos moradores do
  naufrágio ⇄ Malta. Ficaram as portas dos interiores, os barcos (`fazerViagem`), o Elevador Lacerda e a ida
  roteirizada do naufrágio a Malta depois da Ira.
- **A Bahia é um lugar só**: a Cidade Alta fica sobre a escarpa, a leste da Baixa (o elevador de cima cai sobre o
  de baixo). A Baixa desenha tudo menos o que fica debaixo da Alta (`MapaDaBahia.desenha`), e o carimbo dela é
  inteiro: a Alta vem antes na lista e manda onde as duas se sobrepõem. Só a Baixa põe a baía. A **Ladeira da
  Montanha** sobe a pé da Baixa (ao sul do elevador, junto à escarpa) até um patamar na Praça Tomé de Sousa, em
  degraus de 1 m; a balaustrada tem a abertura dela. O chão da Alta a oeste da beira fica embaixo, para a parede
  da escarpa descer inteira.
- **O naufrágio fica junto a Malta**: a enseada está a oeste da ilha, com a praia na mesma linha, separada por um
  estreito de 24 m que se atravessa a nado. O navio encalhado que Malta tinha "lá fora" saiu (é o da enseada).
- **Pontos de viagem** (`PONTOS_DE_VIAGEM` em `Geografia.ts`; o lugar no chão em `Jogo.lugarDoPonto`): capelas
  (diante da porta), o cruzeiro do Vale, os cais e alguns lugares de cada região. Descobre-se um chegando a 14 m
  dele no mundo aberto (`descobrirPelaVolta`, a cada meio segundo, também numa região adormecida), com aviso.
- **Viagem rápida** (`Jogo.viajarPara(id, { forcar, anuncio })`): escurece (`trocarArea`) e leva ao ponto, que vira
  checkpoint; chegando a uma região acordada, `chegouAndando` toca a fala de chegada se for a primeira vez. Sem
  `forcar`, recusa ponto não descoberto e `motivoParaNaoViajar`: passagem em curso, conversa aberta, luta com
  chefão, alguém (ou algo) nas costas, o navio na tempestade e o naufrágio antes da Ira. `forcar` é para a viagem
  da história e os barcos, que o Ink já filtrou com `descobriu("<ponto>")`. Fora dos barcos, ela é pedida pelo
  mapa-múndi.
- **Mapa-múndi** (`src/ui/MapaMundi.ts`; tecla M, ou "Mapa do mundo" na pausa, que é o caminho do controle): pausa
  o jogo como a rosácea dos dons. É um pergaminho com o chão do mundo (`PASSO` = 10 m por pixel, o relevo sombreado
  como em `pintarMapa`), pintado aos poucos desde o começo do jogo (`trabalhar`, 2 ms por quadro; abrindo antes,
  termina de uma vez). Só aparece o que o peregrino conhece (`compor`): região não visitada, encoberta, com o
  contorno tracejado e "?"; visitada, em sépia; restaurada (`RESTAURACAO`, a flag `*_restaurad*` de cada região),
  em cor; o ermo, nas quadras pisadas (`mapaVisto`: `descobrirPelaVolta` marca uma roda de raio 2 quadras em volta
  do peregrino). Marcas: os pontos de viagem descobertos, o peregrino (só no mundo aberto) e a estrela do Conselho
  (nível 2). Ao lado, a lista dos pontos por região: focar um leva a vista até ele; escolher (na lista ou clicando
  no mapa) pede confirmação, e "Viajar" chama `viajarPara` (a recusa aparece ali mesmo). Arrastar e a roda do mouse
  movem e aproximam; W A S D, + − (ou Q E) também. M ou Esc fecham. Os dados vêm de `FonteMapaMundi`, que o
  `Jogo` monta (o mapa só é criado na primeira vez, porque precisa do terreno do mundo).
- **Minimapa do mundo**: no mundo aberto, o minimapa tem um **fundo**, o quadrado de 192 m do chão do mundo em volta
  do peregrino que a obra pinta (`Minimapa.definirFundo`, pedido de novo a cada 30 m), e a região vai por cima.
  A terra e o mar de fora da região aparecem, e no ermo só o fundo (`soFundo`). Num interior não há fundo.
- **Barco** (`src/entidades/Barco.ts`): um saveiro pequeno, de 6,75 m, modelado à parte (voxel de 0,1875 m), que o peregrino conduz. Fica
  ancorado no cais da Bahia até ser usado; a posição vai para o save (`Estado.barco`, `[x, z, rumo]`; `null` = no
  cais da Bahia). Flutua no `nivelAgua` com arfagem e adernamento tirados das ondas e encalha onde a água tem menos
  que `CALADO` (0,7 m): `cabe` olha só o meio e a ponta para onde ele anda, para uma ponta no raso não prendê-lo.
  Conduz-se com as teclas de andar, relativas à câmera (vira devagar para o pedido; para trás, de ré; Shift, vela
  cheia); a câmera fica mais longe (10,5 m). Interações, nesta ordem, antes das da área: a bordo, "desembarcar"
  (`lugarDeDesembarque`, terra firme a 3–9 m) ou, sem terra perto, "pular na água"; perto do casco, "embarcar"
  (recusado carregando alguém); num dos `CAIS_DO_BARCO` (Bahia, Creta, Malta), "chamar o barco", que o põe no
  ancoradouro do cais (`ancoradouro`: o primeiro lugar com calado numa roda em volta do ponto de viagem). A bordo
  não há combate nem dons. Não colide com píeres nem com os navios grandes, só com o raso. Aparece no mapa-múndi
  (⛵) e no minimapa.
  - *O peregrino a bordo* vai sentado no banco da popa (`Peregrino.timoneiro`, que mistura a pose aos poucos): a mão
    do cajado segue a cana do leme, a outra segura a escota e dá puxões, o corpo pende contra o adernamento e a
    cabeça às vezes sobe para a vela; o cajado vai nas costas. O `Jogo` prende o boneco ao banco
    (`prenderAoAssento`), e ele arfa e aderna com o casco.
  - *Animação de navegação*: o vento muda devagar (`rumoDoVento`; serve só para o visual, a velocidade não depende
    dele). A vela é feita de colunas que enfunam para sotavento ou panejam (aproado ao vento, ou sem ninguém no
    leme); a retranca é uma mola que vai ao bordo de sotavento e cruza no jaibe; a escota estica entre a retranca e o
    bordo; a cana do leme vai contra a curva; a flâmula do mastro aponta o vento aparente. O casco aderna com a vela
    e na curva e ergue a proa com a velocidade. A água (`Espuma`, um `InstancedMesh` no mundo, em `Barco.efeitos`):
    a esteira em V, a espuma da proa, os borrifos (correndo, ou ao encalhar) e a marola no costado do barco parado.
  - *Som* (`Som.navegar`, `panejar`, `jaibe`, `rangido`): a água correndo no casco conforme a velocidade, a vela
    batendo, o tranco do jaibe e o casco rangendo de vez em quando.
- **Estradas** (`ESTRADAS` em `Geografia.ts`; `TerrenoMundo.estrada` e `distEstrada`): três estradas de terra
  batida ligam as saídas das regiões: Vale (a passagem do oeste) → Deserto (o corredor do leste); Deserto (o
  corredor do sul) → diante da porta da Cidade Dourada, contornando a muralha; e a estrada do mar, da porta da
  Cidade à Cidade Alta da Bahia pelo norte da baía. O eixo é a linha das `ESTRADAS` entortada por ruído (até 9 m),
  menos perto das pontas, que caem certinho no corte de cada região. Na estrada o chão perde os calombos miúdos e
  ganha a cor de terra do bioma (vermelha na mata da Bahia), com a beira pontilhada sobre o mato; ela aparece no
  minimapa e no mapa-múndi. Só pinta e alisa: não prende ninguém.
- **Biomas** (`TerrenoMundo.bioma`): `prado` (vizinhança do Vale), `deserto`, `campos` (da Cidade Dourada),
  `mata` (do litoral da Bahia), `praia`, `rocha` (acima de 46 m) e `mar`. O mesmo sorteio de fronteira dá a cor
  do chão e o que nasce e vive ali.
- **Recheio do ermo** (`src/mundo/aberto/Recheio.ts`, dono do `Ermo.recheio`):
  - *Vegetação*, sorteada por célula de 48 m (semente = o lugar, sempre igual) numa grade de 4 m, conforme a
    `receita` de cada bioma: no prado, árvores pequenas, álamos e pinheiros no alto, capim e flores; no deserto,
    arbustos secos, pedregulhos, uma tamareira de vez em quando e os marcos de pedras empilhadas dos peregrinos à
    beira da estrada; nos campos, oliveiras e ciprestes (em fila na beira da estrada, como na Úmbria); na mata,
    árvores densas e coqueiros perto da costa; na praia, coqueiros e pedras; na rocha, pinheiros. Nada nasce dentro
    das regiões (elas têm a sua), na estrada, na água, a menos de `CLAREIRA` m dos monumentos, nem (árvore) em chão
    inclinado. Os modelos são os das regiões (`Deserto`, `CidadeModelos`, `BahiaModelos`) e os .vox do Veloren.
  - *Desenho*: uma `InstancedMesh` por variante e por distância, refeitas de uma vez (`recompor`) quando as
    células mudam: até `RAIO_PERTO` (36 m) com todos os voxels e sombra; até `RAIO_MEIO` (80 m) as árvores do
    Veloren com voxels maiores (`reduzirVox`, 2 ou 3 vezes) e ainda com sombra; até `RAIO_LONGE` (250 m) só os
    grandes, com voxels maiores e sem sombra. O miúdo (capim, flores, pedrinhas) só existe até 80 m. As células são
    montadas no thread do jogo, `ORCAMENTO` ms por quadro (~2 ms cada). Com isso a mata densa custa ~1,7 milhão de
    triângulos por quadro (eram 6,5 com tudo em resolução cheia).
  - *Choque*: troncos, pedregulhos e marcos têm raio (`FICHAS`); `Ermo.colidir` empurra para fora deles (e das
    capelinhas e cruzeiros) fora das regiões. Capim e flores se atravessam.
  - *Capelinhas e cruzeiros de beira de estrada* (`BEIRAS` em `Geografia.ts`; modelos em `ErmoModelos.ts`): dois
    cruzeiros e três capelinhas caiadas, com barrado azul, telha de barro e a imagem no nicho, cada uma de uma
    devoção dos viajantes, na iconografia própria: São Cristóvão (túnica verde e manto vermelho, o Menino no ombro,
    o tronco na mão e a água do rio nos pés), Nossa Senhora da Guia (manto azul, véu branco, o Menino no braço) e
    Nossa Senhora da Boa Viagem (manto azul, coroa, o Menino e o barquinho). Ficam a 4,5 m do eixo de verdade da
    estrada, de frente para ela. São pontos de viagem (área `ermo`, `Jogo.lugarDoPonto`: diante da imagem). F:
    "contemplar o cruzeiro" ou "rezar diante da imagem" (nós `ermo_*` em `dialogos/ermo.ink`: na primeira vez o
    Espírito conta o que é; depois, só a inscrição da Escritura). Junto deles a oração tem o dobro de força
    (`oracaoDobrada`).
  - *Bichos* (`Recheio.povoamento`): um bando a cada ~85 m de terra (grade com o lugar sorteado em cada quadra;
    perto do mar, quase sempre bichos de praia) e mais uma passada fina pela costa, com as espécies do bioma
    (ovelhas, cervos, coelhos, lebres, cavalos e raposas no prado; lagartixas, camelos, antílopes, hienas e a águia no
    deserto; cabras, ovelhas, jumento, lebres e bois nos campos; esquilos, cervos, raposas, coelhos e sapos na mata;
    cabras e águias na rocha; tartarugas, patos e gansos na praia). São ~870 bandos, então a `Fauna` os solta **sob
    demanda** (`definirSitios`): um bando nasce quando o peregrino chega a 170 m do território e some a 260 m,
    sempre igual (semente do bando). É uma `Fauna` própria (`faunas.get('ermo')`) sobre a física do mundo com
    `nivelMinimo` no mar (os bichos não entram nele), vista e atualizada em todo o mundo aberto, também de dentro das
    regiões. O carinho no ermo é uma interação só, com o bicho manso à vista mais perto.
- **Desempenho no modo dev**: o overlay F3 mostra, no mundo aberto, os ladrilhos do chão (quantos, quantos na fila,
  quantos feitos e em quanto tempo), as células do recheio (montadas e o tempo), as peças em cena e os bichos do
  ermo (à vista, soltos e quantos bandos estão soltos). A aba "Ir" do painel (F9) tem "O Caminho", com as capelinhas e os cruzeiros.
- **Pendências conhecidas**: a Cidade Alta usa as cores das casas na parede da escarpa ao lado da Ladeira. As
  células do recheio ainda são montadas no thread do jogo (se pesar, vão para a obra, como os ladrilhos).
- **Mapa do terreno** (`src/mundo/aberto/MapaDoTerreno.ts`): `pintarMapa` desenha o chão do mundo visto de cima
  num canvas (a mesma pintura que o mapa-múndi faz aos poucos). No modo dev: `dev.g.mapaDoMundo(x0, z0, x1, z1, passo)`.
- **Bordas**: as paredes da borda de um mapa descem até `FUNDO_BORDA` (`Terreno.ts`), a superfície da água
  segura a câmera (ela não mergulha) e o `Oceano` desenha os dois lados.

## Diálogos

As conversas são escritas em **[Ink](https://github.com/inkle/ink)** (MIT), a linguagem de roteiro da inkle,
usada em jogos comerciais. JSON escrito à mão não serve aqui: não tem desvio, condição nem escolha, e o erro só
aparece quando a fala toca.

**Como funciona**

- `tools/vite-plugin-ink.ts` compila `src/dialogos/peregrino.ink` (e os `INCLUDE`) no build, como o inklecate.
  Um erro de roteiro (nó inexistente, desvio quebrado, função não declarada) derruba o build com arquivo e linha.
  No servidor de desenvolvimento, editar uma fala recarrega o jogo.
- O jogo carrega só o runtime do inkjs (cerca de 34 KB com gzip). O compilador fica no build.
- Uma única história para o jogo todo. Cada conversa é um nó, tocado com `jogo.dialogos.tocar('no', fim?)`.
  Pedidos feitos durante outra conversa entram na fila.
- O `Estado` (save) é a fonte da verdade. O Ink não guarda variáveis persistentes; ele consulta o jogo pelas
  funções externas.

**Convenções do roteiro**

| Escrita | Efeito |
|---|---|
| `antao: texto` | fala de um falante de `dialogo/Falantes.ts` (o id define nome, estilo e retrato) |
| `* [opção]` | escolha; o jogador escolhe com 1–9, setas ou clique |
| `#pausa:1.4` | fecha a caixa por 1,4 s antes da fala |
| `#gesto:sim` | gesto de quem fala (`#gesto:rita=acolher` para outro personagem em cena) |
| `#plano:perto` | pede um enquadramento à câmera de conversa (`geral`, `perto`, `ombro`) |
| `~ evento("dom_ciencia")` | efeito de jogo tratado em `SistemaConversa.eventoDialogo` |
| `~ marcar("flag")` | grava uma flag no save |

Funções externas: `descobriu(ponto)` (o ponto de viagem já foi descoberto), `tem(flag)`, `primeira(flag)` (verdadeiro só na primeira vez, e já marca), `nivel(dom)`,
`valor(chave)` (números do jogo, em `SistemaConversa.valorDialogo`), `nome()` e `g(masculino, feminino)` para o gênero
do peregrino. As consultas puras são registradas como seguras para a leitura antecipada do Ink; as que mudam o
jogo, não.

**Estilos da caixa**: `espirito` (dourado), `inscricao` (itálico), `vicio` (violeta). Falantes sem estilo usam
a caixa comum.

### Cenas de conversa

Numa conversa com um NPC, a câmera e os corpos encenam o diálogo. Quando cada fala aparece, o Hud chama
`SistemaConversa.aoFalar`, e o jogo acha o corpo de quem fala com `Npc.doFalante(id, perto)` (o NPC visível mais perto com
aquele falante).

**Câmera de conversa** (`core/CameraConversa.ts`)

- É uma camada sobre a câmera de terceira pessoa: a de jogo continua calculando por baixo, e a de conversa mistura
  posição, direção e lente (60° → 44°) por um peso que sobe em 0,6 s ao começar e desce ao terminar.
- Planos:

  | Plano | Quando | Enquadramento |
  |---|---|---|
  | `npc` | o NPC fala | por cima do ombro do peregrino; o rosto do NPC num terço da tela |
  | `peregrino` | as escolhas aparecem | o contraplano, por cima do ombro do NPC |
  | `geral` | abertura e `#plano:geral` | os dois de lado |
  | `perto` | `#plano:perto`, ou quando o ombro tapa o rosto | o rosto de quem fala |

- Segue a regra dos 180 graus: o lado da linha entre os dois é escolhido no começo (o mesmo da câmera de jogo) e
  mantido nos planos e contraplanos. Trocar de plano é corte seco; o plano se aproxima devagar enquanto dura.
- Se a parede ou o corpo do outro tapar o rosto enquadrado (um raio contra o corpo de quem está em primeiro plano;
  o Francisco, por exemplo, tem os braços erguidos), tenta abrir mais para o lado, depois o plano de perto, o outro
  lado da linha e, por fim, o plano geral. Se nada couber, fica a câmera de jogo.
- Falas sem corpo (o Espírito Santo, as placas) mantêm o plano atual. O peregrino se vira para quem fala.
- Só entra fora de luta, confissão, queda e troca de área, com o NPC a menos de 8 m, e se a opção **Câmera nas
  conversas** (Configurações → Geral, `Preferencias.cameraConversa`) estiver ligada. Faixas de cinema (`#cinema`)
  descem e o painel de status e a mira somem (`body.em-conversa`).

**Gestos** (`entidades/Gestos.ts`)

- Cada `Npc` tem um `Gesticulador`. Os gestos são procedurais: curvas curtas que somam uma pose (tronco, cabeça
  e braços) por cima do olhar e da respiração do NPC.
- Gestos: `sim`, `nao`, `inclinar`, `ceu` (olhar o alto, braços de orante), `explicar`, `abencoar` (a mão traça
  a cruz), `acolher`, `triste`, `surpresa`, `rezar` (mãos postas), `pensar` e `peito` (a mão no peito).
- Enquanto a caixa escreve a fala, a cabeça acompanha as sílabas; numa fala longa sem gesto pedido, a mão livre
  acompanha a frase (`explicar`).
- O gesto se soma à pose do passo do rig: o tronco inclina pelo centro, os braços (`bracoD` em +x, `bracoE` em −x)
  somam ao balanço, e o objeto da mão vai junto. `maoOcupada` diz qual mão segura algo (a do objeto `firme`
  primeiro), e os gestos de uma mão usam a outra.
- Quem tem `bracosFixos` (Francisco com as pombas, Dulce com o menino) guarda os braços na postura: o gesto fica
  na cabeça e no tronco.

## Capelas

`CapelaRegional` junta a capela, o padre, as caixas de colisão e os pisos em coordenadas do mundo. Uma área expõe a
sua em `Area.capela`, e o `Jogo` liga sozinho a confissão, o sacrário, o altar e a câmera de interior
(`interacoesDaCapela`). No confessionário, `Dialogos.apelidos` faz o nó comum `capela_confissao` falar com a voz
do padre da região (padre no Vale, Frei Leão na cidade).

`mundo/Capela.ts` monta a capela de uma região. A planta é sempre a mesma; o `EstiloCapela` muda as cores
(reboco, pedra, telha, madeira, piso, vitrais, flores), e cada região passa o seu.

| Região | Estilo | Confessor |
|---|---|---|
| Vale | `ESTILO_VALE`: reboco claro, telha vermelha | o padre (`padre`) |
| Cidade Dourada | `ESTILO_UMBRIA`: pedra rosada do Subásio, vitrais no azul de Giotto | Frei Leão (`frei_leao`) |
| Deserto das Vozes | `ESTILO_DESERTO`: adobe caiado, terraço com cúpulas, piso de terracota | o monge do deserto (`monge`) |

`EstiloCapela.cobertura` escolhe o alto do prédio:

- `telhado` (padrão): duas águas de telha, empenas em degraus e campanário em pirâmide;
- `cupulas`: o terraço caiado com parapeito e ameias, gárgulas de madeira e três cúpulas com tambor e cruz (a maior
  sobre o altar). O campanário ganha uma cupulazinha. É o estilo dos mosteiros que nasceram em volta de Antão (o de
  Santo Antão, no Mar Vermelho). `cal` é a cor das cúpulas.

A capela do deserto fica ao norte do poço, com a porta para o rastro (`CAPELA_DESERTO`). `gerarAlturas` aplana o
chão em volta e abre uma trilha até o rastro. A primeira entrada toca `deserto_capela`, e o altar fala por
`deserto_altar`, que aponta o próximo passo da região.

- **Casca** em voxel de 0,25 m (9 × 14 m, paredes de 5 m): paredes com rodapé de pedra e lambri, vitrais em arco,
  porta em arco com rosácea, piso em xadrez com tapete no corredor, presbitério um degrau acima.
- **Parte de cima** (empenas, telhado em degraus, campanário com sino e cruz) é uma malha só, `telhado`, que some
  quando o peregrino entra. Dentro, a câmera usa `subirAoBater`, como na cripta, com braço de 4,3 m, e enxerga as
  paredes como chão alto (`Mundo.alturaCamera`).
- **Mobília** em voxel de 0,125 m: bancos com genuflexório, grade de comunhão aberta no centro, altar com toalha,
  velas e missal, sacrário com conopeu e a lâmpada do Santíssimo (luz vermelha que tremula), crucifixo (1/22 m),
  ambão, sede, imagens de Nossa Senhora e de São José, velas votivas, pias de água benta, Via Sacra e arandelas.
- **Confessionário** (0,1 m): lado do penitente aberto, com genuflexório e grade; o padre fica atrás da porta de
  treliça. O peregrino cabe lá dentro.
- `construirCapela()` devolve, em coordenadas locais, as caixas de colisão, os pisos elevados (que a `altura()` da
  área soma ao terreno), o retângulo do interior, as luzes (apagadas longe, sem mudar o número de luzes) e os pontos
  de interação: porta, comunhão, sacrário, entrada do confessionário, onde ajoelhar, a grade e o lugar do padre.

## Fauna

Os bichos vêm do Veloren. `npm run fauna` (`tools/fauna-veloren.mjs`) baixa os `.vox` de cada espécie do
`CATALOGO` e lê, nos manifestos `.ron` e nos `mod.rs` de animação, onde cada peça encaixa. O resultado fica em
`src/fauna/especies.gerado.json`, que não se edita à mão.

Alguns `.vox` do Veloren guardam várias peças num arquivo só (o rato: peito, cabeça, cauda e patas). O manifesto
escolhe a peça por `model_index`, que o importador grava como `indice` e `carregarVox(url, indice)` respeita. Sem
isso, todas as peças viram o primeiro modelo do arquivo.

- **`Especies.ts`**: a ficha de cada espécie (nome, comportamento, velocidade, distância de fuga, se aceita
  carinho, voz, se nada, altitude de voo).
- **`Corpo.ts`**: três esqueletos, `QuadrupedePequeno`, `QuadrupedeMedio` e `Ave`, com as animações do Veloren
  traduzidas (`idle`, `run`, `feed`, `fly`). Os ossos ficam no espaço do Veloren (z para cima). A cada quadro,
  `calcular()` escreve a pose-alvo e `posar()` aproxima os ossos dela (lerp/slerp com `k = min(1, 15·dt)`, como o
  `interpolate` do Veloren). A animação recebe uma `Pose` (`vel`, `giro`, `subida`, `comer`, `voar`,
  `bater`, `olhar`), que o `Animal` mede pelo deslocamento real. Assim, o passo acompanha a velocidade de verdade
  e a curva inclina o corpo. A geometria é compartilhada entre os bichos da mesma espécie.
- **`Animal.ts`**: comportamentos `pasto`, `arisco` (foge), `manso` (segue o peregrino), `ave_chao`, `ave_voo`
  (levanta voo quando assustada) e `voo_continuo` (águia e morcego).
- **`Fauna.ts`**: cada área declara `povoamento()`, ou seja, quem vive onde, quantos e em que raio. A Fauna sorteia
  lugares válidos com semente fixa, só atualiza quem está a menos de 55 m e esconde quem passa de 95 m. De vez em
  quando, o bicho mais perto faz a sua voz (sintetizada em `Som.voz`).
- **Nova espécie**: acrescente-a no `CATALOGO` e em `FICHAS`, rode `npm run fauna` e coloque-a no `povoamento()`
  da região. Registre o arquivo em `CREDITOS.md`.

### Animação do peregrino

`src/entidades/Peregrino.ts` é procedural. A fase do passo acompanha a velocidade, com o tronco inclinado à
frente, o quadril girando e a cabeça compensando. Parado, ele respira, troca o peso de perna e às vezes olha em
volta. Ao pousar de um salto, agacha conforme a velocidade de queda, e inclina o corpo nas curvas. O chapéu, o
cajado e a lamparina usam molas amortecidas (`Mola`, integrada em passos de 1/120 s), o que dá movimento
secundário. Ações como `golpe`, `rezar` e `carinho` sobrepõem a pose. No `carinho`, ele se ajoelha para os
bichos pequenos ou fica de pé para os grandes (`carinhoAlto`).

## Personagem

O peregrino do jogador é montado por código, em voxels finos (`F` = 4,25 cm), a partir da `Identidade` que a
criação produz e o save guarda. Os NPCs usam o mesmo sistema (veja [NPCs e retratos](#npcs-e-retratos)).

**Arquivos (`src/personagem/`)**

| Arquivo | Papel |
|---|---|
| `tipos.ts` | `Identidade` (`versao: 2`), `Encaixe`, `Parte`, `Marca`, `Rosto` e `PecaVestida` (`{ id, cores }`, cores em hexadecimal). |
| `Identidade.ts` | Os padrões, `normalizar` (valida e completa; item desconhecido cai no padrão do encaixe) e a migração do formato antigo. `core/Aparencia.ts` só reexporta. |
| `Medidas.ts` | As proporções a partir do corpo (masculino ou feminino), da altura (5 níveis) e da compleição: larguras de cada fileira do tronco, comprimentos dos membros, cintura e peito. Os pivôs do rig vêm daqui. |
| `Corpo.ts` | O volume de pele de cada parte, já com a silhueta. |
| `Pintura.ts` | A `Grade` de uma parte e o pincel (`Pintura`) que os itens usam. |
| `Marcas.ts` | Sardas (intensidade e área) e as marcas postas à mão (pinta, sinal, cicatriz; o estigma é só dos NPCs), guardadas como parte + voxel. |
| `Montagem.ts` | `montarPeregrino(visual)`: pinta cada parte (pele, rosto, marcas, peças, cabelo) e devolve as malhas por articulação. `voxelAcertado` traduz um clique no boneco em parte + voxel (o pincel de marcas). |
| `Sorteio.ts` | O "Sortear" da criação: uma época por vez e cores das paletas, sem mexer no nome nem no corpo. |
| `catalogo/` | Os dados: `cabelos.ts`, `rosto.ts`, `roupas.ts`, `acessorios.ts`, `cores.ts` (paletas), `visuais.ts` (visuais prontos), `molde.ts` (ajudantes de costura) e `index.ts` (busca por id e `ORDEM_ENCAIXES`). |

A tela fica em `src/ui/criacao/`: `Criador.ts` (abas, fichas, desfazer e refazer, pincel de marcas, câmera por aba
via `quadroCriacao` em `sistemas/Cameras.ts`), `Miniaturas.ts` (cada cartão é renderizado fora da tela, dois por
quadro, e guardado em cache) e `SeletorCor.ts` (a cor livre). A tela é gerada do catálogo: um item novo aparece
sozinho no seletor, no sorteio e nas miniaturas.

**Coordenadas de cada parte** (frente em +z):

- perna: a coxa vai de y = 0 a `m.perna.coxa` (o quadril no topo); a canela, de y = 0 a `m.perna.canela`, com o pé
  embaixo;
- tronco: y = 0 no quadril; as fileiras de 0 a `m.tronco.corpo` são o corpo, as de cima o pescoço. Abaixo de 0 só
  cabe a saia das roupas;
- braço: y = 0 na ponta da mão, `m.braco.comp` no ombro;
- cabeça: 12 × 12 × 12, o rosto em z = 11 e o queixo em y = 0 (boca na fileira 2, nariz em 4 e 5, olhos em 5 e 6,
  sobrancelhas em 8 e 9, franja a partir de 10);
- `chapeu`: a parte que balança no passo, por cima da cabeça.

Use sempre as `Medidas` (`p.m`), nunca números fixos: a mesma peça veste os dois corpos, as 5 alturas e as 3
compleições.

**Ordem da pintura** em cada parte: o corpo (pele); na cabeça, os traços do rosto, as rugas da idade, barba e bigode;
as marcas (só onde há pele à mostra); as peças, na ordem de `ORDEM_ENCAIXES` (pernas, pés, tronco, por cima,
pescoço, pulsos, costas, olhos, orelhas, cabeça); o cabelo; o item de cabeça. O que vem depois pinta por cima.

**O pincel (`Pintura`)**

- `ponto(x, y, z, cor, mat)` e `caixa(x, y, z, w, h, d, cor, mat)` acrescentam voxels;
- `cobrir(cor, mat, filtro)` recolore só o corpo (a pele vira tecido: camiseta, legging);
- `casca(cor, mat, filtro, espessura)` acrescenta uma camada de 1 voxel por fora, em x e z (moletom, jaqueta, capa);
- `cabelo(x, y, z, cor)` pinta cabelo, respeitando o `cortaCabelo` do item de cabeça;
- `p.parte`, `p.lado` (−1, 0 ou 1), `p.ehPerna`, `p.ehCoxa`, `p.ehCanela` e `p.ehBraco` dizem em que parte se está;
- o material (`Mat`: Pele, Tecido, Couro, Metal, Cabelo, Liso) escolhe a textura fina. Cores escuras ganham menos
  textura (`pesoDaTextura`), para não chuviscarem.

**Criar uma peça (roupa ou acessório)**

1. Acrescente uma `DefPeca` em `catalogo/roupas.ts` ou `catalogo/acessorios.ts`:

   ```ts
   {
     id: 'camiseta', nome: 'Camiseta', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
     cores: [{ nome: 'Camiseta', padrao: 0xd8d4c8 }, { nome: 'Estampa', padrao: 0xb8333a }],
     pintar(p, [r, est]) {
       manga(p, r, 'curta');                 // roda nas partes dos braços
       if (p.parte !== 'tronco') return;
       corpete(p, r);
       if (est !== r) naFrente(p, est, p.m.tronco.peito - 1, 4, 5);
     },
   },
   ```

   - `pintar` é chamada uma vez para cada parte do boneco: confira `p.parte` e pinte só onde a peça existe.
   - `cores` são de 1 a 3, cada uma com nome e padrão; o jogador pode trocar todas.
   - Os moldes de `molde.ts` resolvem a maior parte: `corpete`, `manga`, `punho`, `calca`, `saia`, `calcado`,
     `casaco` (com `barraDoCasaco`), `decote`, `colarinho`, `botoes`, `cinto`, `naFrente`, `capuzNasCostas`,
     `xadrez` e `pernaSobSaia`.
2. Campos opcionais:
   - `ocupa`: os encaixes que a peça ocupa além do seu (o vestido e a batina ocupam as pernas);
   - `cortaCabelo: n`: o item de cabeça esconde o cabelo nas `n` fileiras de cima da cabeça (0 = só acima dela);
   - `mola: true`: o item vai na parte `chapeu` e balança no passo (chapéus de aba);
   - `sugerido: 'm' | 'f'`: aparece primeiro no seletor desse corpo. Nada é proibido a nenhum corpo.
3. **Pulsos**: os itens de pulso existem em dois, um por encaixe (`pulsoE` e `pulsoD`), com ids `<id>_e` e `<id>_d`.
   Faça-os com `nosDoisPulsos` (`acessorios.ts`). Atenção: o pulso esquerdo do personagem é o braço em +x (`bracoD`).
4. Rode `npm test`. A varredura de `Montagem.test.ts` monta cada peça sobre os dois corpos e as três idades, e o
   teste do catálogo confere ids únicos e cores válidas.

**Cabelos e traços do rosto** seguem o mesmo jeito: uma `DefCabelo` em `cabelos.ts` (os ajudantes `capa`,
`costas`, `lados`, `franja`, `tranca`, `bola` e as linhas `CURTO`/`PRESO`), ou uma `OpcaoRosto` na lista do traço
em `rosto.ts` (`par` e `fila` espelham no rosto).

**Visuais prontos** (`catalogo/visuais.ts`): cada um troca todas as peças, e em alguns o cabelo, por corpo. Use ids
do catálogo; `visuais.test.ts` confere que existem e estão no encaixe certo.

**Foto do README**: `node tools/capturar-criacao.mjs [visual] [aba]` sobe o Vite numa porta própria, abre o Edge
com janela visível num perfil temporário (gráficos no Ultra; os seus saves não são tocados) e grava
`docs/imagens/criacao.jpg` em 1920×1080. `node tools/capturar-deserto.mjs [giro]` faz o mesmo para
`docs/imagens/deserto.jpg`: sessão de teste no deserto restaurado, o peregrino diante de Santo Antão (`giro`, em
radianos, vira a câmera em volta dele).


## NPCs e retratos

- **`entidades/Npc.ts`**: base de todo personagem com quem se conversa. A ficha (`DefNpc`) diz o id, o falante,
  o nó do roteiro e a aparência. O NPC respira, vira o corpo para o peregrino a menos de 9 m, acompanha com a
  cabeça (até ±1 rad) e gesticula conforme o roteiro (veja [Cenas de conversa](#cenas-de-conversa)).
- **`SistemaInteracoes.falarCom(npc)`** cria a interação padrão ("F: falar com …") e liga `npc.falando` durante a conversa.
- **Todo humano do jogo usa o sistema do personagem** (veja [Personagem](#personagem)): a mesma `Identidade`, as
  mesmas `Medidas`, o catálogo e o rig do peregrino (`personagem/Rig.ts`), com pernas e joelhos de verdade. A
  aparência na ficha é uma de três:
  - uma `Identidade` (os nomeados e os santos), escrita à mão com `identidadeDaFicha` (`personagem/Npcs.ts`):
    só o que difere do padrão, e as peças por encaixe (`{ maoD: 'cajado_tau', porCima: ['pluvial', cor, cor] }`);
  - um `Figurino` (`personagem/Figurino.ts`): a ficha curta da gente do povo (gênero, idade, pele, penteado,
    traje, cores, acessório), traduzida numa identidade. `figurinoDoPovo(semente, 'pobre' | 'povo' | 'rico')`
    sorteia multidões variadas e sempre iguais para a mesma semente; o gênero e a idade vêm antes do sorteio;
  - uma função que monta o `Humano` (só quando há algo além do corpo: Dulce com o menino no colo).
- **`montarNpc(identidade)`** devolve o `Humano` (`raiz`, `juntas`, `cabeca`, `bracoD`/`bracoE`, `m`,
  `alturaOlhos`, `maoOcupada`). As geometrias ficam num cache pela identidade: soldados iguais e a mesma pessoa em
  várias regiões dividem as malhas (marcadas `userData.compartilhada`, que o retrato não descarta). O braço direito
  (D) fica em +x; `pontaDaMao(m)` dá onde pendurar o que a mão segura.
- **Peças só de NPC**: os objetos de mão (encaixes `maoD` e `maoE`) e as peças `soNpc` (auréola, mitra, báculo,
  cajado em tau, coração em chamas) ficam fora da criação e do sorteio (`doJogador`). Um objeto `firme` (o
  cajado, o báculo) marca a mão que não gesticula. As roupas novas (túnicas, loricas, hábitos, véus, mantos)
  entram também na criação.
- **Postura e pose de cena**: `DefNpc.pose` é a postura do personagem (as mãos juntas da Dulce, os braços erguidos
  de Francisco com as pombas, o colo), aplicada a cada quadro antes dos gestos e já no corpo montado (o retrato
  não mostra os braços caídos). `bracosFixos` deixa os gestos só na cabeça e no tronco. `Npc.ajustePose` é a pose
  de uma cena, por cima de tudo (Paulo impondo as mãos em Malta). Deitado e nas costas de alguém ficam em
  `entidades/Enfermos.ts` (`deitado`, `nasCostas`).
- **Santos** seguem a iconografia, cada um com a sua ficha: os apóstolos em `Companheiros.ts` (túnica com clavo,
  himácio), os romanos em `Romanos.ts`, e Antão, Francisco (com os estigmas), Agostinho e Dulce cada um no seu
  arquivo. `santo: true` faz o NPC sumir enquanto a região dele dorme.
- **Distância**: a menos de 30 m o NPC anima tudo; até 60 m só respira, um quadro em quatro; além, a pose congela.
  Além de 40 m não projeta sombra.
- **`dialogo/Retratos.ts`**: na primeira fala de cada personagem, o rosto é renderizado uma vez com o próprio
  renderer num alvo de 160×160, guardado como imagem e reaproveitado. O NPC registra o retrato ao nascer.
  Falantes sem corpo (Espírito Santo, inscrições) ficam sem retrato.

## Controle (gamepad)

O jogo lê o controle pela Gamepad API, quadro a quadro, só no "mapeamento padrão" (Chrome, Edge e Firefox o
entregam para Xbox, PlayStation, Switch Pro, 8BitDo e a maioria dos genéricos). O navegador só mostra o controle
ao jogo depois que o jogador aperta um botão nele.

- **`core/Controle.ts`**:
  - lê o controle em uso; se outro controle tiver um botão apertado, ele assume;
  - zona morta radial de 0,16 com reescala;
  - os gatilhos contam como apertados a partir de 0,5 e soltam abaixo de 0,35;
  - descobre a família (`xbox`/`playstation`) pelo id: vendor `054c`, ou o nome "Wireless Controller" sem marca;
  - vibra com `vibrationActuator.playEffect('dual-rumble')`.
- **`core/Entrada.ts`**: `lerControle(menu)` roda no começo de `Jogo.quadro`. No jogo, cada botão vira a tecla
  que o jogo já lê (`MAPA_CONTROLE`), num conjunto à parte (`virtuais`) para o keyup do teclado não soltá-lo.
  O jogo não sabe de onde veio o comando. Além disso:
  - `eixo()` é analógico: o analógico meio inclinado anda devagar;
  - L3 liga a corrida até o analógico voltar ao centro;
  - o analógico direito tem curva 1,8 e vira giro de câmera em `giroControle`, com sensibilidade e inversão
    próprias;
  - `PadCima`/`PadBaixo` (direcional, ou um toque no analógico) só servem às escolhas de diálogo, para não
    andar como as setas;
  - `dispositivo` guarda o último aparelho usado (teclado, mouse ou controle). Trocar de aparelho põe a classe
    `no-controle` no body (esconde o cursor e mostra o contorno dourado do foco) e troca as dicas.
- **`ui/NavegacaoControle.ts`**: roda nos menus (tela inicial, criação, pausa, dons, configurações):
  - o direcional dispara setas sintéticas (com repetição). Se a tela não as consumir (`preventDefault`), o foco
    anda para o elemento mais próximo naquela direção: primeiro a fileira mais próxima, nela o mais alinhado;
  - só contam elementos visíveis na camada de cima (teste com `elementFromPoint`);
  - A clica o foco (ou manda Enter, se não há foco), B e Menu mandam Esc, View manda G;
  - LB e RB trocam as abas (`[data-aba]`), ←/→ ajustam um controle deslizante e o analógico direito rola;
  - uma tela nova não precisa de código de controle: basta usar botões, ou tratar as setas e o Enter.
- **`ui/Rotulos.ts`**: os textos continuam escritos com as teclas ("F: falar", "segure R", "(Espaço)").
  `rotularTeclas` os troca na hora de mostrar (`Hud.rotular`: dicas, avisos, diálogos e chips). Os textos fixos
  das telas usam `data-controle="Voltar · {B}"`, preenchido por `trocarRotulosDaTela`. Ao mudar o mapa em
  `MAPA_CONTROLE`, ajuste também `rotularTeclas` e o `MAPA` de `Configuracoes.ts`.
- **Vibração** (`SistemaCombate.tremer`): ao levar dano, ao acertar com o cajado e ao cair. Desliga em Configurações.
- **Testar sem controle**: no console, troque `navigator.getGamepads` por uma função que devolve um objeto
  `{ id, index: 0, connected: true, mapping: 'standard', axes: [0,0,0,0], buttons: [{ pressed, value }...] }`
  e mude `buttons`/`axes` entre os quadros.

## Interface

Toda a interface é HTML e SVG desenhados por código, sem imagens.

- **`Vitral.ts`**: moldura de vitral, rubi e arabescos.
- **`Menu.ts`**: tela inicial, 3 espaços de save, créditos.
- **`criacao/`**: criação do personagem (ver [Personagem](#personagem)).
- **`Hud.ts`**: corações inteiros e meios (o da Eucaristia em dourado), barras, mira, barra do chefão e a
  caixa de diálogo (retrato, texto que corre, escolhas numeradas).
- **`Minimapa.ts`**: minimapa redondo que gira com a câmera. O parâmetro `conselho` (`alvo`, `raio`) desenha a
  estrela azul do próximo passo (na borda, com a ponta para ele, se estiver longe) e muda o alcance.
- **Mira livre** (`SistemaCombate.atualizarMiraLivre`, `Hud.mostrarRetic`), inspirada no Veloren e no Minecraft:
  - a câmera olha 1,05 m acima da cabeça (`CameraTerceira.elevacaoMira`; 0,5 m na capela). O peregrino fica um
    pouco abaixo do centro e a mira fica livre por cima dele, como no Veloren;
  - para mirar no alto, a câmera desce até `ARFAGEM_LIVRE` (−0,8): o braço encolhe rente ao chão e passa para
    cima do ombro direito. A direção do olhar é sempre a do braço inteiro, então a mira não salta quando o braço
    encosta no chão ou numa parede. Na cripta e na capela, sem teto, o limite continua alto;
  - um raio sai da câmera pelo centro da tela, até 45 m. Ele para na primeira sombra ou alvo, ou no que é maciço
    (`Area.alturaCamera`, que na cidade inclui casas, palácio e o arco da porta). O trecho até o peregrino não conta;
  - sem alvo travado, a luz vai para esse ponto, e o golpe e a luz viram o corpo para a mira;
  - estilos (Configurações › Geral, `Preferencias.mira`):
    - `cruz`: a do Minecraft, branca em `mix-blend-mode: difference`. Fica fora do `#hud` para inverter a cor
      do próprio jogo atrás dela;
    - `anel`: a do Veloren, círculo com contorno escuro e ponto central;
    - `ponto`;
    - `desligada`;
  - sobre um inimigo, a mira cresce ou fica vermelha;
  - ao alcance do cajado, aparece embaixo um pequeno cajado dourado (o indicador de ataque do Minecraft);
  - um acerto pisca um X (`Hud.acertou`);
  - sem energia ou com torpor, a mira fica fraca;
  - ela some com a mira travada (aí vale o losango sobre o alvo), em diálogos, na oração, na confissão e nos menus.
- **`Pausa.ts`**: menu de pausa (com o botão do mapa do mundo).
- **`MapaMundi.ts`**: o mapa do mundo (M) e a viagem rápida (ver Mundo aberto).
- **`Configuracoes.ts`**: abas Geral, Controles e Gráficos. Enquanto a janela está aberta, ela captura as teclas.
- **`Dons.ts`** e **`IconesDons.ts`**: a rosácea dos sete dons, com ícones SVG.
- **`creditos.ts`**: os créditos que rolam na tela.

## Assets e licenças

- O projeto é **GPL-3.0-or-later**. Só entram assets com licença compatível: CC0, CC-BY, CC-BY-SA, GPL ou OFL.
- Antes de buscar assets, veja [docs/FONTES-DE-ASSETS.md](docs/FONTES-DE-ASSETS.md).
- Ao incluir um asset novo:
  - registre em [CREDITOS.md](CREDITOS.md) o arquivo, a origem e a licença;
  - acrescente o autor em `src/ui/creditos.ts`.
- A arte original é feita por código; o som é sintetizado em tempo real (`core/Som.ts`).

## Próximos passos

O roteiro segue o Documento base e o GDD complementar (na pasta acima do projeto). Já estão prontos o Vale, o
Deserto e a Cidade Dourada, com Mamom, a Acídia e a Gula. Das Ruas da Bahia, já estão prontos o mapa (Cidade
Baixa e Cidade Alta), Irmã Dulce, a casa abandonada, a mecânica de carregar, os esquecidos, o comerciante e o galinheiro que vira
enfermaria, o interior do Bonfim com a Sala dos Milagres, o Coração de Pedra e "a cor volta": o Hospital Irmã
Dulce e a Piedade aperfeiçoada (níveis 4 e 5). A provação da Bahia está completa. No Vale, Santo Agostinho e a
porta estreita fecham o Temor de Deus, e o peregrino envelhece com a história. O Mar da Tempestade está completo:
Creta, o navio no Euroaquilão, o naufrágio com a Ira e Malta, com o dom do Conselho (níveis 1 a 3) e a cor que
volta ao mar.

### A base do jogo

1. **As 7 regiões que faltam**, cada uma com santo guia, provação, chefão-vício com mecânica própria, capela no
   estilo da região e a passagem do mundo cinza para a cor:

   | Região | Santo guia | Provação | Dom |
   |---|---|---|---|
   | Mar da Tempestade | São Paulo | Naufrágio, perseverar na missão | Conselho |
   | Catacumbas e Arena | Santas Perpétua e Felicidade, São Lourenço | Fidelidade sob ameaça | Fortaleza |
   | O Castelo Interior | Santa Teresa d'Ávila | Atravessar as 7 moradas da alma | Entendimento |
   | A Noite Escura | São João da Cruz | Seguir quando Deus parece em silêncio | Sabedoria |
   | Campo de Auschwitz (capítulo sério) | São Maximiliano Kolbe | Dar a vida pelo outro | Todos |
   | Mundo Digital (bônus) | São Carlo Acutis | Usar a tecnologia para o bem | Conselho |
   | A Passagem (final) | Todos os santos | Travessia do rio de luz | — |

   Os vícios que ainda não viraram chefão são a Soberba, a Inveja e a Ilusão (a Ira é o chefão do naufrágio). Como há mais regiões do que
   vícios, falta decidir o chefão de cada região.
2. **Árvore de dons**: os níveis 1 a 5 de Conselho, Fortaleza, Entendimento e Sabedoria, as combinações de dons
   (por exemplo, Fortaleza + Piedade protege os NPCs) e o ajuste do equilíbrio dos dons que já existem.
3. **O final, A Passagem e a Morada Celeste**: o peregrino idoso, o rio de luz, os santos e as pessoas que ele
   ajudou à espera, e Jesus chamando-o pelo nome. O final deve refletir a jornada de cada jogador e ter um
   significado especial.
4. **Trilha sonora** a partir de gravações de domínio público (Musopen), com tema cinza e restaurado por região.

### Depois da base

- Missões secundárias: 2 a 4 por região, com os NPCs locais.
- As expansões planejadas.
