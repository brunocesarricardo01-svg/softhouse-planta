/**
 * A planta do escritório, em dados.
 *
 * Tudo aqui é medido no "plano": um retângulo de PLANTA.w x PLANTA.h visto de
 * cima, com x crescendo para a direita e y para baixo. O renderizador
 * (escritorio.js) inclina esse plano em isometria 2:1 — as coordenadas daqui
 * não mudam. Para mexer no escritório, mexa neste arquivo.
 *
 * Cada sala é uma caixa fechada: o renderizador levanta as quatro paredes
 * sozinho, põe vidro nas duas que a câmera enxerga por dentro e abre a porta
 * no lado que você indicar em `porta`.
 *
 * Formatos curtos usados abaixo:
 *   bancada  [x, y, largura, altura]  mesa de trabalho + painel de baia atrás
 *   mesa     [x, y, largura, altura]  + { r: raio, cor, gira: graus }
 *   estacao  [x, y, agente]           monitor em (x,y) e o agente sentado 28 à frente
 *                                     (chave de AGENTES, ou 0 para estação vaga)
 *   pessoa   [x, y, pele, roupa]      índices em PELES e ROUPAS
 *   cadeira  [x, y]
 *   estante  [x, y]                   armário escuro com pastas coloridas
 *   planta   [x, y]                   + 'g' para árvore grande
 */

const PLANTA = {
  w: 1140,
  h: 1060,
  piso: '#EAE5D6',   // circulação em marfim quente; o das salas está no CSS
  malha: 40,         // ladrilho dos corredores
  parede: 22,        // baixa, como as do GFI: a vista passa por cima do andar        // altura das paredes de sala
  espessura: 14,     // espessura das paredes
  baia: 20           // altura do painel de baia atrás das bancadas
};

const PELES = ['#E8C9A6', '#C9915F', '#8A5736', '#F0D7BC', '#A97246'];
/* As roupas puxam para a casa do GFI: verdes, champanhe e pedra, em vez dos
   pastéis frios de antes. */
const ROUPAS = ['#2F6B5E', '#B2493E', '#4A6E8A', '#7A6E99', '#C9A15A',
                '#3F7A6B', '#8A6A55', '#5B6E6C', '#A8734E', '#45606E'];
const CABELOS = ['#2A2320', '#4A3627', '#1B1715', '#6B4A2E', '#8A6B45', '#3A2F2A'];

/**
 * O quadro do SoftHouse, como está na descrição do escritório: 21 agentes e
 * uma pessoa, o Bruno. Cada ficha traz o que o integrante faz, o nível de
 * carreira (N1 a N7) e a classe de autonomia, que decide o que ele conclui
 * sozinho e o que volta para aprovação:
 *
 *   A  informativa — consulta e explica, conclui sozinha
 *   B  preparatória — rascunho que uma pessoa aprova antes de sair
 *   C  operacional reversível — conclui sozinha, com registro
 *   D  impacto relevante (dinheiro ou acesso) — aprovação explícita
 *   E  alto impacto — aprovação com análise jurídica
 *
 * A chave é o que a estação guarda em `estacoes`, e é também a chave do
 * sistema daquele integrante em data/sistemas.json.
 */
const AGENTES = {
  // Diretoria
  'bruno':            { nome: 'Bruno', faz: 'CEO e sócio-diretor, aprova o que tem risco',
                        nivel: 'N7', classe: 'humano', skills: 'Estratégia 5 · Vendas 4 · Gestão 4', slug: 'bruno' },
  'estrategista':     { nome: 'Estrategista', faz: 'Painel executivo e KPIs.',
                        nivel: 'N4', classe: 'A', skills: 'KPIs e painéis 5 · Análise financeira 4', slug: 'estrategista' },

  // Recepção
  'recepcao':         { nome: 'Recepção', faz: 'Atendimento inicial e triagem.',
                        nivel: 'N1', classe: 'A', skills: 'Triagem 4 · Atendimento 4 · Agenda 3', slug: 'recepcao' },

  // Comercial e Marketing
  'qualificador':     { nome: 'Qualificador', faz: 'Qualificação de oportunidades.',
                        nivel: 'N2', classe: 'A', skills: 'Qualificação 5 · Viabilidade 4', slug: 'qualificador' },
  'propostas':        { nome: 'Propostas', faz: 'Propostas e contratos.',
                        nivel: 'N2', classe: 'B', skills: 'Redação de propostas 5 · Precificação 4', slug: 'propostas' },
  'marketing':        { nome: 'Marketing', faz: 'Conteúdo e demanda.',
                        nivel: 'N2', classe: 'B', skills: 'Conteúdo 4 · Posicionamento 4', slug: 'marketing' },

  // Produto e Descoberta
  'descoberta':       { nome: 'Descoberta', faz: 'Descoberta e desenho da solução.',
                        nivel: 'N3', classe: 'B', skills: 'Entrevista 5 · Mapeamento 4 · Plano de piloto 4', slug: 'descoberta' },
  'processos':        { nome: 'Analista de processos', faz: 'Mapeamento de processos.',
                        nivel: 'N2', classe: 'A', skills: 'Fluxos e BPMN 4 · Linha de base 4', slug: 'analista-de-processos' },

  // Engenharia
  'dev-apps':         { nome: 'Dev de Apps', faz: 'Aplicativos mobile e web.',
                        nivel: 'N3', classe: 'C', skills: 'React 5 · Mobile 4 · Testes 4', slug: 'dev-de-apps' },
  'dev-sistemas':     { nome: 'Dev de Sistemas', faz: 'Sistemas e APIs.',
                        nivel: 'N3', classe: 'C', skills: 'APIs 5 · Banco de dados 4', slug: 'dev-de-sistemas' },
  'integracoes':      { nome: 'Integrações', faz: 'Conectores e dados.',
                        nivel: 'N2', classe: 'C', skills: 'CRM e ERP 4 · WhatsApp 4 · Webhooks 4', slug: 'integracoes' },
  'devops':           { nome: 'DevOps e LLMOps', faz: 'Implantação e observabilidade.',
                        nivel: 'N3', classe: 'C', skills: 'CI/CD 4 · Nuvem e custos 4 · LLMOps 4', slug: 'devops-llmops' },

  // Qualidade e Avaliação
  'avaliador':        { nome: 'Avaliador', faz: 'QA e avaliação de agentes.',
                        nivel: 'N3', classe: 'A', skills: 'Casos de teste 5 · Rubricas 4', slug: 'avaliador' },
  'red-team':         { nome: 'Red Team', faz: 'Segurança de IA.',
                        nivel: 'N4', classe: 'A', skills: 'Prompt injection 5 · Vazamento 4', slug: 'red-team' },

  // Operações e Sucesso do Cliente
  'suporte':          { nome: 'Suporte', faz: 'Suporte e incidentes.',
                        nivel: 'N1', classe: 'C', skills: 'Chamados 4 · Procedimentos 4', slug: 'suporte' },
  'customer-success': { nome: 'Customer Success', faz: 'Sucesso do cliente.',
                        nivel: 'N2', classe: 'B', skills: 'Adoção 4 · Revisão mensal 4', slug: 'customer-success' },

  // BPO
  'operador-bpo':     { nome: 'Operador BPO', faz: 'Execução de processos terceirizados.',
                        nivel: 'N1', classe: 'C', skills: 'Conciliação 4 · Lançamentos 4', slug: 'operador-bpo' },
  'supervisor-bpo':   { nome: 'Supervisor BPO', faz: 'Qualidade da operação BPO.',
                        nivel: 'N3', classe: 'B', skills: 'Amostragem 4 · Exceções 4', slug: 'supervisor-bpo' },

  // Segurança e Governança
  'governanca':       { nome: 'Governança', faz: 'Inventário e fichas dos agentes.',
                        nivel: 'N4', classe: 'A', skills: 'Fichas operacionais 5 · Risco 4', slug: 'governanca' },
  'seguranca':        { nome: 'Segurança', faz: 'Segurança e privacidade.',
                        nivel: 'N4', classe: 'A', skills: 'Acessos 4 · LGPD 4 · Incidentes 4', slug: 'seguranca' },

  // Financeiro e Pessoas
  'financeiro':       { nome: 'Financeiro', faz: 'Caixa, faturamento e margem.',
                        nivel: 'N2', classe: 'D', skills: 'Fluxo de caixa 4 · Faturamento 4', slug: 'financeiro' },
  'pessoas':          { nome: 'Pessoas', faz: 'RH e capacidade.',
                        nivel: 'N2', classe: 'B', skills: 'Capacidade 4 · Vagas 4', slug: 'pessoas' },

  // Banco de talentos: prontos para contratar, ainda sem mesa
  'sdr':              { nome: 'SDR', faz: 'Enche a agenda do Comercial com conversas qualificadas.',
                        nivel: 'N1', classe: 'B', skills: 'Prospecção 4 · Agenda 4', slug: 'sdr' },
  'designer':         { nome: 'Designer UX/UI', faz: 'Protótipos antes da Engenharia começar, menos retrabalho.',
                        nivel: 'N3', classe: 'B', skills: 'Protótipo 5 · Interface 4', slug: 'designer-ux-ui' },
  'gerente-projetos': { nome: 'Gerente de Projetos', faz: 'Um responsável pelo cronograma de cada cliente.',
                        nivel: 'N4', classe: 'B', skills: 'Cronograma 5 · Riscos 4', slug: 'gerente-de-projetos' },
  'tech-lead':        { nome: 'Tech Lead', faz: 'Padroniza a arquitetura e revisa o código dos devs.',
                        nivel: 'N5', classe: 'C', skills: 'Arquitetura 5 · Revisão de código 5', slug: 'tech-lead' },
  'eng-dados':        { nome: 'Engenheiro de Dados', faz: 'Organiza os dados dos clientes para painéis e automações.',
                        nivel: 'N3', classe: 'C', skills: 'Pipeline 4 · Modelagem 4', slug: 'engenheiro-de-dados' },
  'rpa':              { nome: 'Automação RPA', faz: 'Automatiza tarefas repetitivas do BPO.',
                        nivel: 'N2', classe: 'C', skills: 'RPA 4 · Integração 4', slug: 'automacao-rpa' },
  'qa-automacao':     { nome: 'QA de Automação', faz: 'Testes que rodam sozinhos a cada versão.',
                        nivel: 'N2', classe: 'A', skills: 'Testes automatizados 5 · CI 4', slug: 'qa-de-automacao' },
  'suporte-n2':       { nome: 'Suporte N2', faz: 'Resolve o que o N1 não consegue, sem chamar a Engenharia.',
                        nivel: 'N2', classe: 'C', skills: 'Diagnóstico 4 · Procedimentos 4', slug: 'suporte-n2' },
  'fiscal-bpo':       { nome: 'Analista Fiscal BPO', faz: 'Apuração e obrigações fiscais da operação BPO.',
                        nivel: 'N2', classe: 'C', skills: 'Apuração 4 · Obrigações 4', slug: 'analista-fiscal-bpo' },
  'folha-bpo':        { nome: 'Analista de Folha BPO', faz: 'Folha, admissões e férias dos clientes.',
                        nivel: 'N2', classe: 'C', skills: 'Folha 4 · eSocial 4', slug: 'analista-de-folha-bpo' },
  'financeiro-bpo':   { nome: 'Analista Financeiro BPO', faz: 'Contas a pagar e receber, sempre com aprovação.',
                        nivel: 'N2', classe: 'D', skills: 'Contas a pagar 4 · Conciliação 4', slug: 'analista-financeiro-bpo' },
  'juridico':         { nome: 'Jurídico e Contratos', faz: 'Revisa contratos e cláusulas de dados antes de assinar.',
                        nivel: 'N4', classe: 'A', skills: 'Contratos 5 · Cláusulas de dados 4', slug: 'juridico-e-contratos' },
  'controller':       { nome: 'Controller', faz: 'Margem, orçamento e DRE por cliente.',
                        nivel: 'N4', classe: 'B', skills: 'Margem 5 · Orçamento 4 · DRE 4', slug: 'controller' },
  'coach':            { nome: 'Coach de Agentes', faz: 'Lê suas decisões e sugere skills e promoções para cada agente.',
                        nivel: 'N4', classe: 'A', skills: 'Avaliação 5 · Trilha de carreira 4', slug: 'coach-de-agentes' }
};

/** Banco de talentos: prontos para contratar, ainda sem mesa no andar. */
const BANCO = ['sdr', 'designer', 'gerente-projetos', 'tech-lead', 'eng-dados', 'rpa', 'qa-automacao', 'suporte-n2', 'fiscal-bpo', 'folha-bpo', 'financeiro-bpo', 'juridico', 'controller', 'coach'];

/**
 * As 15 salas. `grupo` separa setor de área comum, `cor` é o ponto da placa,
 * `porta` diz em que parede fica a entrada ('norte' | 'sul' | 'leste' | 'oeste')
 * e `tapete` é [x, y, w, h] com `tapeteCor`.
 */
const SALAS = [
  {
    id: 'recepcao', nome: 'Recepção', grupo: 'comum', cor: '#2F7A6B',
    x: 0, y: 0, w: 250, h: 230, porta: 'sul',
    tapete: [36, 44, 118, 86], tapeteCor: '#DDE4DC',
    mesas: [
      [58, 148, 160, 38, { r: '6px 6px 22px 22px' }],   // balcão
      [36, 54, 34, 92, { r: 10, cor: '#CFC9BE' }],      // sofá de espera
      [88, 76, 34, 34, { r: '50%' }]                    // mesa de canto
    ],
    estacoes: [[138, 156, 'recepcao']],
    pessoas: [[58, 110, 0, 1], [198, 92, 2, 2]],
    plantas: [[226, 40], [40, 206], [226, 200]]
  },
  {
    id: 'diretoria', nome: 'Diretoria', grupo: 'setor', cor: '#B08A4A',
    x: 266, y: 0, w: 214, h: 230, porta: 'sul',
    tapete: [300, 120, 150, 84], tapeteCor: '#E3DAC4',
    mesas: [
      [310, 136, 148, 40],
      [396, 48, 54, 54, { r: '50%' }]                   // mesa redonda
    ],
    estacoes: [[346, 146, 'bruno'], [418, 146, 'estrategista']],
    cadeiras: [[384, 42]],
    estantes: [[290, 32]],
    plantas: [[462, 40], [288, 206]]
  },
  {
    id: 'reuniao', nome: 'Sala de reunião geral', grupo: 'comum', cor: '#3E6E78',
    x: 496, y: 0, w: 284, h: 230, porta: 'sul', placaAltura: 72, telaParede: true,
    tapete: [530, 70, 218, 110], tapeteCor: '#D6DFD9',
    mesas: [[548, 92, 180, 58, { r: 28 }]],
    pessoas: [[580, 82, 0, 3], [640, 82, 1, 4], [700, 160, 3, 0], [640, 160, 2, 5]],
    cadeiras: [[700, 82], [580, 160], [538, 120], [738, 120]],
    plantas: [[756, 44], [516, 204]]
  },
  {
    id: 'squads', nome: 'Sala de squads', grupo: 'comum', cor: '#7A6A8C',
    x: 796, y: 0, w: 154, h: 230, porta: 'sul',
    cabines: [[812, 30, 122, 52], [812, 92, 122, 52], [812, 154, 122, 52]],
    mesas: [[898, 38, 28, 32], [898, 100, 28, 32], [898, 162, 28, 32]],
    pessoas: [[874, 122, 3, 6], [874, 184, 1, 1]],
    cadeiras: [[874, 60]],
    plantas: [[934, 208]]
  },
  {
    id: 'copa', nome: 'Lounge', grupo: 'comum', cor: '#C2A05A',
    x: 966, y: 0, w: 174, h: 230, porta: 'sul',
    tapete: [982, 112, 144, 94], tapeteCor: '#E6DCC8',
    mesas: [
      [984, 40, 138, 32],                               // bancada
      [992, 122, 50, 50, { r: '50%' }],
      [1070, 122, 50, 50, { r: '50%' }]
    ],
    objetos: [
      [1008, 50, 24, 28, '#2A2F35'],                    // máquina de café
      [1048, 50, 16, 21, '#B8C2BA']
    ],
    pessoas: [[1016, 150, 0, 4], [1062, 198, 2, 2]],
    cadeiras: [[1096, 150]],
    plantas: [[1124, 44], [982, 206]]
  },
  {
    id: 'engenharia', nome: 'Engenharia', grupo: 'setor', cor: '#2F6B5E',
    x: 0, y: 246, w: 290, h: 364, porta: 'leste', placaAltura: 64,
    tapete: [28, 288, 240, 300], tapeteCor: '#CFDAD4',
    bancadas: [[34, 306, 230, 34], [34, 376, 230, 34]],
    estacoes: [
      [72, 316, 'dev-apps'], [150, 316, 'dev-sistemas'], [228, 316, 'integracoes'],
      [72, 386, 'devops'],   [150, 386, 0],              [228, 386, 0]
    ],
    mesas: [
      [38, 470, 112, 34, { r: 14, cor: '#CFC9BE' }],     // canto de conversa
      [170, 468, 62, 38, { r: 10 }]
    ],
    cadeiras: [[196, 516]],
    quadros: [[96, 556]],
    estantes: [[50, 274], [248, 274]],
    plantas: [[24, 590], [266, 590]]
  },
  {
    id: 'produto', nome: 'Produto e Descoberta', grupo: 'setor', cor: '#B5664F',
    x: 0, y: 626, w: 290, h: 244, porta: 'leste',
    tapete: [28, 668, 240, 182], tapeteCor: '#E0D6C2',
    bancadas: [[34, 686, 230, 34], [34, 760, 230, 34]],
    estacoes: [
      [72, 696, 'descoberta'], [150, 696, 'processos'], [228, 696, 0],
      [72, 770, 0],            [150, 770, 0],           [228, 770, 0]
    ],
    estantes: [[50, 654]],
    quadros: [[124, 840]],
    plantas: [[266, 654], [26, 846]]
  },
  {
    id: 'governanca', nome: 'Segurança e Governança', grupo: 'setor', cor: '#4A7C52',
    x: 850, y: 246, w: 290, h: 244, porta: 'oeste',
    tapete: [878, 288, 240, 182], tapeteCor: '#DDE4DC',
    bancadas: [[884, 306, 230, 34], [884, 380, 230, 34]],
    estacoes: [
      [922, 316, 'governanca'], [1000, 316, 'seguranca'], [1078, 316, 0],
      [922, 390, 0],            [1000, 390, 0],           [1078, 390, 0]
    ],
    estantes: [[902, 274], [1100, 274]],
    telas: [[930, 452, 84, 48]],
    plantas: [[1124, 466]]
  },
  {
    id: 'qa', nome: 'Qualidade e Avaliação', grupo: 'setor', cor: '#6B7FA0',
    x: 850, y: 506, w: 290, h: 194, porta: 'oeste',
    tapete: [878, 548, 240, 128], tapeteCor: '#E3DAC4',
    bancadas: [[884, 566, 230, 34], [884, 634, 230, 34]],
    estacoes: [
      [922, 576, 'avaliador'], [1000, 576, 'red-team'], [1078, 576, 0],
      [922, 644, 0],           [1000, 644, 0],          [1078, 644, 0]
    ],
    estantes: [[902, 534]],
    plantas: [[1124, 676]]
  },
  {
    id: 'treinamento', nome: 'Treinamento e Evolução', grupo: 'setor', cor: '#6E7A74',
    x: 850, y: 716, w: 290, h: 154, porta: 'oeste',
    tapete: [878, 744, 240, 112], tapeteCor: '#D6DFD9',
    bancadas: [[884, 750, 230, 30], [884, 806, 230, 30]],
    estacoes: [
      [922, 758, 0], [1000, 758, 0], [1078, 758, 0],
      [922, 814, 0], [1000, 814, 0], [1078, 814, 0]
    ],
    estantes: [[902, 734]],
    plantas: [[1124, 846]]
  },
  {
    id: 'comercial', nome: 'Comercial e Marketing', grupo: 'setor', cor: '#C98B3F',
    x: 0, y: 896, w: 270, h: 164, porta: 'norte',
    tapete: [28, 936, 220, 108], tapeteCor: '#E6DCC8',
    bancadas: [[34, 950, 210, 32], [34, 1008, 210, 32]],
    estacoes: [
      [68, 958, 'qualificador'], [140, 958, 'propostas'], [212, 958, 'marketing'],
      [68, 1016, 0],             [140, 1016, 0],          [212, 1016, 0]
    ],
    estantes: [[50, 924]],
    plantas: [[248, 924], [24, 1040]]
  },
  {
    id: 'bpo', nome: 'BPO', grupo: 'setor', cor: '#7F9452',
    x: 286, y: 896, w: 244, h: 164, porta: 'norte',
    tapete: [314, 936, 190, 108], tapeteCor: '#CFDAD4',
    bancadas: [[318, 950, 186, 32], [318, 1008, 186, 32]],
    estacoes: [
      [352, 958, 'operador-bpo'], [412, 958, 'supervisor-bpo'], [472, 958, 0],
      [352, 1016, 0],             [412, 1016, 0],               [472, 1016, 0]
    ],
    estantes: [[336, 924]],
    plantas: [[508, 924]]
  },
  {
    id: 'financeiro', nome: 'Financeiro e Pessoas', grupo: 'setor', cor: '#5A8468',
    x: 546, y: 896, w: 244, h: 164, porta: 'norte',
    tapete: [574, 936, 190, 108], tapeteCor: '#E0D6C2',
    bancadas: [[578, 950, 186, 32], [578, 1008, 186, 32]],
    estacoes: [
      [612, 958, 'financeiro'], [672, 958, 'pessoas'], [732, 958, 0],
      [612, 1016, 0],           [672, 1016, 0],        [732, 1016, 0]
    ],
    estantes: [[596, 924]],
    plantas: [[768, 924]]
  },
  {
    id: 'suporte', nome: 'Operações e Sucesso do Cliente', grupo: 'setor', cor: '#3F7A8C',
    x: 806, y: 896, w: 334, h: 164, porta: 'norte', placaAltura: 64,
    tapete: [834, 936, 280, 108], tapeteCor: '#DDE4DC',
    bancadas: [[838, 950, 276, 32], [838, 1008, 276, 32]],
    estacoes: [
      [876, 958, 'suporte'], [976, 958, 'customer-success'], [1076, 958, 0],
      [876, 1016, 0],        [976, 1016, 0],                 [1076, 1016, 0]
    ],
    estantes: [[856, 924], [1104, 924]],
    plantas: [[1124, 1040]]
  },
  {
    id: 'atrio', nome: 'Átrio', grupo: 'comum', cor: '#A86B45',
    x: 340, y: 280, w: 460, h: 565, porta: null, semParede: true, placaAltura: 100,
    jardim: [360, 280, 420, 420],
    circulo: [395, 315, 350, 350],
    tapete: [480, 400, 180, 180], tapeteCor: '#E3DAC4', tapeteRedondo: true,
    mesas: [
      [540, 460, 60, 60, { r: '50%' }],                        // mesa de centro
      [512, 368, 116, 34, { r: 14, cor: '#CFC9BE' }],          // sofás
      [480, 570, 116, 34, { r: 14, cor: '#CFC9BE', gira: 26 }],
      [650, 440, 34, 112, { r: 14, cor: '#CFC9BE', gira: -12 }],
      [460, 462, 40, 40, { r: '50%', cor: '#C6B6A6' }],        // pufes
      [636, 566, 40, 40, { r: '50%', cor: '#C6B6A6' }]
    ],
    pessoas: [[545, 392, 1, 0], [520, 592, 2, 4], [662, 500, 0, 2], [600, 622, 3, 3]],
    plantas: [[436, 356, 'g'], [704, 356, 'g'], [436, 624, 'g'], [704, 624, 'g']]
  }
];

/** Pods de reunião: salas de vidro soltas e giradas, fora da malha. */
const PODS = [
  {
    id: 'pod-a', x: 360, y: 717, w: 130, h: 110, gira: 18,
    mesa: [402, 749, 46, 46],
    pessoas: [[456, 756, 1, 6]],
    cadeiras: [[396, 744], [424, 804]]
  },
  {
    id: 'pod-b', x: 520, y: 717, w: 130, h: 110, gira: -16,
    mesa: [562, 749, 46, 46],
    pessoas: [[556, 744, 0, 1]],
    cadeiras: [[616, 752], [584, 804]]
  }
];

/** Deck baixo de madeira, elevado 14 sobre o piso. */
const DECK = {
  base: [668, 692, 126, 146],
  topo: [672, 696, 118, 138],
  altura: 14,
  pufes: [[700, 750, 38, 38], [742, 792, 38, 38]],
  plantas: [[776, 712]],
  pessoas: [[714, 806, 2, 5]]
};

/** Quem circula pelos corredores. */
const CORREDOR = {
  pessoas: [[318, 240, 1, 2], [884, 232, 0, 6], [318, 660, 3, 0], [820, 600, 2, 1], [620, 876, 1, 3]],
  plantas: [[314, 232], [822, 880], [306, 880], [628, 236]]
};
