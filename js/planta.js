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

/* ------------------------------------------------------------------ a grade

   O prédio é um retângulo só. As salas são caixas de tamanho igual encaixadas
   numa grade de 4 colunas por 4 fileiras, e o que sobra entre elas é corredor
   — contínuo, sem ilha solta. É o formato dos outros escritórios da casa.

   Antes eram 14 ilhas flutuando em volta de um átrio em anel. Bonito de longe,
   mas cada sala tinha uma medida própria e mexer numa empurrava as vizinhas.
   Aqui, trocar duas salas de lugar é trocar `col` e `lin` — nada mais. */
const GRADE = { margem: 36, w: 250, h: 210, vao: 36 };

/** O x da coluna `c` e o y da fileira `l`, contados do canto do prédio. */
function colX(c) { return GRADE.margem + c * (GRADE.w + GRADE.vao); }
function linY(l) { return GRADE.margem + l * (GRADE.h + GRADE.vao); }
/** A largura de uma sala que ocupa `n` colunas, engolindo o vão entre elas. */
function vagas(n) { return GRADE.w * n + GRADE.vao * (n - 1); }

const PLANTA = {
  w: colX(3) + GRADE.w + GRADE.margem,
  h: linY(3) + GRADE.h + GRADE.margem,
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

  // Treinamento e Evolução
  'treinador':        { nome: 'Treinador de Agentes', faz: 'Reescreve o papel de quem erra, a partir do que você reprovou.',
                        nivel: 'N4', classe: 'B', skills: 'Papel do agente 5 · Avaliação 4', slug: 'treinador-de-agentes' },
  'curadoria':        { nome: 'Curadoria', faz: 'Guarda o que o andar já decidiu, para ninguém redescobrir.',
                        nivel: 'N3', classe: 'C', skills: 'Atas e decisões 4 · Documentação 4', slug: 'curadoria' },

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
const BANCO = ['sdr', 'designer', 'gerente-projetos', 'tech-lead', 'eng-dados', 'rpa', 'qa-automacao', 'suporte-n2', 'fiscal-bpo', 'folha-bpo', 'financeiro-bpo', 'juridico', 'controller'];

/**
 * As 15 salas. `grupo` separa setor de área comum, `cor` é o ponto da placa,
 * `porta` diz em que parede fica a entrada ('norte' | 'sul' | 'leste' | 'oeste')
 * e `tapete` é [x, y, w, h] com `tapeteCor`.
 */
/* ----------------------------------------------------------------- as salas

   Cada sala declara onde fica (col, lin) e quem senta nela. A mobília de setor
   sai de `fileirasDeTrabalho`: duas bancadas de três lugares, como as fileiras
   do GFI. As salas especiais — recepção, reunião, squads, lounge e o jardim —
   trazem a própria mobília, porque nenhuma delas é um escritório de baias. */

/** Duas fileiras de três lugares numa sala de setor, em coordenadas do plano.
    `assentos` tem sempre seis posições; 0 é estação vaga, que vira cadeira. */
function fileirasDeTrabalho(x, y, assentos) {
  var bancadas = [], estacoes = [];
  for (var f = 0; f < 2; f++) {
    var by = y + 62 + f * 66;
    bancadas.push([x + 30, by, 190, 30]);
    for (var i = 0; i < 3; i++) {
      estacoes.push([x + 62 + i * 63, by + 10, assentos[f * 3 + i] || 0]);
    }
  }
  return { bancadas: bancadas, estacoes: estacoes };
}

/** Uma sala de setor pronta: fileiras, tapete, estantes na parede do fundo e
    duas plantas nos cantos da frente. */
function setor(def) {
  var x = colX(def.col), y = linY(def.lin);
  var m = fileirasDeTrabalho(x, y, def.assentos);
  return {
    id: def.id, nome: def.nome, curto: def.curto || def.nome,
    grupo: 'setor', cor: def.cor,
    x: x, y: y, w: GRADE.w, h: GRADE.h,
    porta: def.porta, placaAltura: def.placaAltura || 64,
    tapete: [x + 22, y + 52, 206, 112], tapeteCor: def.tapeteCor,
    bancadas: m.bancadas,
    estacoes: m.estacoes,
    estantes: [[x + 44, y + 32], [x + 206, y + 32]],
    plantas: [[x + 26, y + 186], [x + 224, y + 186]]
  };
}

var _rec = colX(0), _recY = linY(0);
var _dir = colX(1), _dirY = linY(0);
var _reu = colX(2), _reuY = linY(0);
var _jar = colX(1), _jarY = linY(1);
var _sqd = colX(2), _sqdY = linY(3);
var _lng = colX(3), _lngY = linY(3);

const SALAS = [
  /* ---- fileira 0: a frente do andar ---- */
  {
    id: 'recepcao', nome: 'Recepção', grupo: 'comum', cor: '#2F7A6B',
    x: _rec, y: _recY, w: GRADE.w, h: GRADE.h, porta: 'leste',
    tapete: [_rec + 28, _recY + 30, 194, 96], tapeteCor: '#DDE4DC',
    mesas: [
      [_rec + 46, _recY + 122, 158, 34, { r: '6px 6px 22px 22px' }],   // balcão
      [_rec + 30, _recY + 40, 32, 84, { r: 10, cor: '#CFC9BE' }],      // sofá de espera
      [_rec + 76, _recY + 58, 32, 32, { r: '50%' }]                    // mesa de canto
    ],
    estacoes: [[_rec + 125, _recY + 130, 'recepcao']],
    pessoas: [[_rec + 52, _recY + 98, 0, 1], [_rec + 198, _recY + 72, 2, 2]],
    plantas: [[_rec + 222, _recY + 32], [_rec + 26, _recY + 186], [_rec + 222, _recY + 186]]
  },
  {
    id: 'diretoria', nome: 'Diretoria', curto: 'Diretoria', grupo: 'setor', cor: '#B08A4A',
    x: _dir, y: _dirY, w: GRADE.w, h: GRADE.h, porta: 'sul',
    tapete: [_dir + 32, _dirY + 86, 186, 84], tapeteCor: '#E3DAC4',
    mesas: [
      [_dir + 40, _dirY + 102, 170, 36],
      [_dir + 96, _dirY + 32, 50, 50, { r: '50%' }]                    // mesa redonda
    ],
    estacoes: [[_dir + 80, _dirY + 110, 'bruno'], [_dir + 170, _dirY + 110, 'estrategista']],
    cadeiras: [[_dir + 84, _dirY + 28]],
    estantes: [[_dir + 210, _dirY + 34]],
    plantas: [[_dir + 26, _dirY + 186], [_dir + 224, _dirY + 186]]
  },
  {
    id: 'reuniao', nome: 'Sala de reunião geral', grupo: 'comum', cor: '#3E6E78',
    x: _reu, y: _reuY, w: GRADE.w, h: GRADE.h, porta: 'sul',
    placaAltura: 72, telaParede: true,
    tapete: [_reu + 30, _reuY + 50, 190, 112], tapeteCor: '#D6DFD9',
    mesas: [[_reu + 52, _reuY + 74, 146, 56, { r: 28 }]],
    pessoas: [
      [_reu + 78, _reuY + 64, 0, 3], [_reu + 126, _reuY + 64, 1, 4],
      [_reu + 174, _reuY + 140, 3, 0], [_reu + 126, _reuY + 140, 2, 5]
    ],
    cadeiras: [
      [_reu + 174, _reuY + 64], [_reu + 78, _reuY + 140],
      [_reu + 36, _reuY + 100], [_reu + 208, _reuY + 100]
    ],
    plantas: [[_reu + 224, _reuY + 32], [_reu + 26, _reuY + 186]]
  },
  setor({
    id: 'comercial', nome: 'Comercial e Marketing', curto: 'Comercial', cor: '#C98B3F',
    col: 3, lin: 0, porta: 'oeste', tapeteCor: '#E0D6C2',
    assentos: ['qualificador', 'propostas', 'marketing', 0, 0, 0]
  }),

  /* ---- fileira 1: as duas pontas, com o jardim no meio ---- */
  setor({
    id: 'engenharia', nome: 'Engenharia', curto: 'Engenharia', cor: '#2F6B5E',
    col: 0, lin: 1, porta: 'leste', tapeteCor: '#CFDAD4',
    assentos: ['dev-apps', 'dev-sistemas', 'integracoes', 'devops', 0, 0]
  }),
  {
    /* O jardim ocupa duas vagas no centro do andar. É pátio aberto: sem
       paredes, com grama no chão, caminho de pedra em cruz, fonte no
       cruzamento e quatro canteiros com árvore. */
    id: 'jardim', nome: 'Jardim', grupo: 'comum', cor: '#4A7C52',
    x: _jar, y: _jarY, w: vagas(2), h: GRADE.h,
    porta: null, semParede: true, piso: 'grama', placaAltura: 96,
    caminhos: [
      [_jar, _jarY + 86, vagas(2), 38],
      [_jar + 249, _jarY, 38, GRADE.h]
    ],
    canteiros: [
      [_jar + 26, _jarY + 20, 200, 56],
      [_jar + 310, _jarY + 20, 200, 56],
      [_jar + 26, _jarY + 134, 200, 56]
    ],
    fontes: [[_jar + 232, _jarY + 69, 72]],
    bancos: [
      [_jar + 182, _jarY + 92, 44, 12], [_jar + 300, _jarY + 112, 44, 12],
      [_jar + 118, _jarY + 118, 12, 40]
    ],
    pessoas: [
      [_jar + 212, _jarY + 80, 1, 0], [_jar + 300, _jarY + 128, 2, 4],
      [_jar + 148, _jarY + 112, 0, 2]
    ],
    plantas: [
      [_jar + 100, _jarY + 48, 'g'], [_jar + 396, _jarY + 48, 'g'],
      [_jar + 100, _jarY + 162, 'g'],
      [_jar + 44, _jarY + 48], [_jar + 162, _jarY + 48],
      [_jar + 338, _jarY + 48], [_jar + 464, _jarY + 48],
      [_jar + 44, _jarY + 162], [_jar + 170, _jarY + 162]
    ]
  },
  setor({
    id: 'produto', nome: 'Produto e Descoberta', curto: 'Produto', cor: '#B5664F',
    col: 3, lin: 1, porta: 'oeste', tapeteCor: '#E6DCC8',
    assentos: ['descoberta', 'processos', 0, 0, 0, 0]
  }),

  /* ---- fileira 2 ---- */
  setor({
    id: 'qa', nome: 'Qualidade e Avaliação', curto: 'Qualidade', cor: '#6B7FA0',
    col: 0, lin: 2, porta: 'leste', tapeteCor: '#D6DFD9',
    assentos: ['avaliador', 'red-team', 0, 0, 0, 0]
  }),
  setor({
    id: 'governanca', nome: 'Segurança e Governança', curto: 'Segurança', cor: '#4A7C52',
    col: 1, lin: 2, porta: 'norte', tapeteCor: '#DDE4DC',
    assentos: ['governanca', 'seguranca', 0, 0, 0, 0]
  }),
  setor({
    id: 'suporte', nome: 'Operações e Sucesso do Cliente', curto: 'Operações', cor: '#3F7A8C',
    col: 2, lin: 2, porta: 'norte', placaAltura: 76, tapeteCor: '#CFDAD4',
    assentos: ['suporte', 'customer-success', 0, 0, 0, 0]
  }),
  setor({
    id: 'treinamento', nome: 'Treinamento e Evolução', curto: 'Treinamento', cor: '#6E7A74',
    col: 3, lin: 2, porta: 'oeste', tapeteCor: '#E0D6C2',
    assentos: ['coach', 'treinador', 'curadoria', 0, 0, 0]
  }),

  /* ---- fileira 3: o fundo do andar ---- */
  setor({
    id: 'financeiro', nome: 'Financeiro e Pessoas', curto: 'Financeiro', cor: '#5A8468',
    col: 0, lin: 3, porta: 'leste', tapeteCor: '#E3DAC4',
    assentos: ['financeiro', 'pessoas', 0, 0, 0, 0]
  }),
  setor({
    id: 'bpo', nome: 'BPO', curto: 'BPO', cor: '#7F9452',
    col: 1, lin: 3, porta: 'norte', tapeteCor: '#DDE4DC',
    assentos: ['operador-bpo', 'supervisor-bpo', 0, 0, 0, 0]
  }),
  {
    id: 'squads', nome: 'Sala de squads', grupo: 'comum', cor: '#7A6A8C',
    x: _sqd, y: _sqdY, w: GRADE.w, h: GRADE.h, porta: 'norte',
    tapete: [_sqd + 28, _sqdY + 110, 194, 70], tapeteCor: '#D6DFD9',
    cabines: [[_sqd + 30, _sqdY + 30, 86, 62], [_sqd + 134, _sqdY + 30, 86, 62]],
    mesas: [
      [_sqd + 44, _sqdY + 124, 70, 38, { r: 10 }],
      [_sqd + 136, _sqdY + 124, 70, 38, { r: 10 }]
    ],
    pessoas: [[_sqd + 62, _sqdY + 70, 1, 5], [_sqd + 166, _sqdY + 70, 3, 1]],
    cadeiras: [[_sqd + 78, _sqdY + 172], [_sqd + 170, _sqdY + 172]],
    quadros: [[_sqd + 125, _sqdY + 24]],
    plantas: [[_sqd + 26, _sqdY + 188], [_sqd + 224, _sqdY + 188]]
  },
  {
    id: 'copa', nome: 'Lounge', grupo: 'comum', cor: '#C2A05A',
    x: _lng, y: _lngY, w: GRADE.w, h: GRADE.h, porta: 'oeste',
    tapete: [_lng + 30, _lngY + 46, 190, 116], tapeteCor: '#E0D6C2',
    mesas: [
      [_lng + 44, _lngY + 58, 108, 32, { r: 14, cor: '#CFC9BE' }],     // sofás
      [_lng + 44, _lngY + 130, 108, 32, { r: 14, cor: '#CFC9BE' }],
      [_lng + 76, _lngY + 98, 44, 44, { r: '50%' }],                   // mesa de centro
      [_lng + 172, _lngY + 48, 44, 120, { r: 8, cor: '#C6B6A6' }]      // bancada da copa
    ],
    pessoas: [[_lng + 72, _lngY + 86, 2, 4], [_lng + 112, _lngY + 158, 0, 6]],
    cadeiras: [[_lng + 150, _lngY + 104]],
    plantas: [[_lng + 26, _lngY + 30], [_lng + 26, _lngY + 188], [_lng + 224, _lngY + 188]]
  }
];

/* O deck de madeira, agora dentro do jardim: uma plataforma baixa no canto
   leste do pátio, com pufes, duas árvores grandes e quem sentou ali. Era a
   peça do átrio que fazia falta — num jardim ela é o lugar de sentar. */
const DECK = {
  altura: 12,
  base:   [_jar + 310, _jarY + 130, 200, 60],
  topo:   [_jar + 310, _jarY + 130, 200, 60],
  pufes:  [[_jar + 334, _jarY + 144, 30, 30], [_jar + 452, _jarY + 144, 30, 30]],
  plantas: [[_jar + 398, _jarY + 142]],
  pessoas: [[_jar + 362, _jarY + 174, 1, 4], [_jar + 482, _jarY + 174, 3, 2]]
};


/* Gente e verde andando pelos corredores, para o vão entre as salas não ficar
   um vazio morto. As posições são no corredor, nunca dentro de uma sala. */
const CORREDOR = {
  pessoas: [
    [colX(0) + 268, linY(0) + 100, 1, 2],
    [colX(2) + 268, linY(1) + 60, 0, 6],
    [colX(1) + 120, linY(2) - 22, 3, 0],
    [colX(3) - 20, linY(2) + 150, 2, 1],
    [colX(1) + 200, linY(3) - 20, 1, 3],
    [colX(0) + 268, linY(3) + 90, 2, 7]
  ],
  plantas: [
    [colX(0) + 266, linY(1) - 20], [colX(2) + 266, linY(0) + 180],
    [colX(1) - 20, linY(3) - 18], [colX(3) - 18, linY(0) + 190]
  ]
};
