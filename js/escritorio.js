/**
 * Desenha a planta de planta.js em isometria 2:1.
 *
 * Como funciona: a cena é um retângulo do tamanho do plano com
 * `transform: rotateX(60deg) rotateZ(45deg)`. Tudo que fica deitado no chão
 * (piso, salas, tapetes, mesas) é um div comum dentro dela — a inclinação faz
 * o resto. O que fica em pé (gente, monitores, plantas, placas) é um "sprite":
 * um ponto de ancoragem no chão com a rotação desfeita por dentro, para a
 * figura encarar a câmera sem deformar. Paredes são planos levantados pela
 * borda.
 *
 * Das quatro paredes de uma sala, a câmera vê a face INTERNA das do norte e do
 * oeste (por isso elas levam vidro) e a face EXTERNA das do sul e do leste (por
 * isso elas são escuras). As salas são desenhadas do fundo para a frente, e
 * dentro de cada uma as paredes da frente vêm por último, para cobrir o que
 * está atrás delas.
 */
(function () {
  'use strict';

  var cena = document.getElementById('cena');
  var palco = document.getElementById('palco');
  var caixa = document.getElementById('cena-caixa');
  var lista = document.getElementById('lista');
  var detalhe = document.getElementById('detalhe');
  var resumo = document.getElementById('resumo');
  var cenario = document.getElementById('cenario');
  var botaoAprovacoes = document.getElementById('aprovacoes');
  var contaAprovacoes = document.getElementById('aprovacoes-conta');

  var T = PLANTA.espessura;
  var H = PLANTA.parede;
  var FRENTE = 28;        // distância do monitor até quem senta nele
  var VIDRO = { z: 8, alt: 20, larg: 52, passo: 74, margem: 20 };
  var PORTA = { z: 6, alt: 28, larg: 42 };

  // ---------------------------------------------------------------- ajudantes

  function medida(v) {
    return typeof v === 'number' ? v + 'px' : v;
  }

  function novo(tag, classe, estilo, pai) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (estilo) {
      for (var k in estilo) {
        if (estilo[k] == null) continue;
        if (k.indexOf('--') === 0) n.style.setProperty(k, estilo[k]);
        else n.style[k] = estilo[k];
      }
    }
    if (pai) pai.appendChild(n);
    return n;
  }

  /** Um retângulo deitado no chão (ou uma peça dentro de uma parede). */
  function plano(classe, x, y, w, h, estilo, pai) {
    var e = { left: medida(x), top: medida(y), width: medida(w), height: medida(h) };
    if (estilo) for (var k in estilo) e[k] = estilo[k];
    return novo('div', classe, e, pai || cena);
  }

  /** Ancora um sprite em (x, y) do plano, a `z` do chão. Devolve onde desenhar. */
  function fixar(x, y, z, pai) {
    var pin = novo('div', 'pin', {
      left: medida(x), top: medida(y),
      transform: 'translateZ(' + (z == null ? 2 : z) + 'px)'
    }, pai || cena);
    return novo('div', 'bb', null, pin);
  }

  /* O boneco do GFI tem cabelo, rosto e gola — três detalhes que custam pouco
     e mudam tudo: sem eles cada pessoa é uma bolha, e o andar inteiro vira um
     amontoado de manchas iguais. O cabelo sai de pele+roupa para não precisar
     mexer em nenhuma das chamadas que já existem na planta. */
  function pessoa(x, y, pele, roupa, z, pai) {
    var col = novo('div', 'col', null, fixar(x, y, z, pai));
    var cab = novo('div', 'cabeca', { background: PELES[pele % PELES.length] }, col);
    novo('i', 'cabelo', { background: CABELOS[(pele + roupa) % CABELOS.length] }, cab);
    novo('i', 'olhos', null, cab);
    var tr = novo('div', 'tronco', { background: ROUPAS[roupa % ROUPAS.length] }, col);
    novo('i', 'gola', null, tr);
    novo('div', 'sombra-pe', null, col);
  }

  function vegetacao(x, y, grande, z, pai) {
    var col = novo('div', 'col', null, fixar(x, y, z, pai));
    novo('div', grande ? 'folha-g' : 'folha', null, col);
    novo('div', grande ? 'vaso-g' : 'vaso', null, col);
  }

  function mesa(m, pai) {
    var o = m[4] || {};
    plano('mesa', m[0], m[1], m[2], m[3], {
      borderRadius: o.r != null ? medida(o.r) : null,
      background: o.cor || null,
      transform: o.gira ? 'rotate(' + o.gira + 'deg)' : null
    }, pai);
  }

  /** Bancada de trabalho: o tampo mais o painel de baia encostado atrás. */
  function bancada(b) {
    var alt = PLANTA.baia, esp = 6;
    plano('par-y baia', b[0], b[1] - alt, b[2], alt);
    plano('baia-topo', b[0], b[1] - esp, b[2], esp, {
      transform: 'translateZ(' + alt + 'px)'
    });
    plano('bancada', b[0], b[1], b[2], b[3]);
  }

  // ------------------------------------------------------------------ paredes

  /** Painéis de vidro ao longo de uma face clara. */
  function vidros(face, comp, eixo) {
    for (var p = VIDRO.margem; p + VIDRO.larg <= comp - VIDRO.margem; p += VIDRO.passo) {
      if (eixo === 'y') plano('vidro', p, VIDRO.z, VIDRO.larg, VIDRO.alt, null, face);
      else plano('vidro', VIDRO.z, p, VIDRO.alt, VIDRO.larg, null, face);
    }
  }

  function porta(s, faces) {
    if (!s.porta) return;
    var face = faces[s.porta];
    if (!face) return;
    var vertical = s.porta === 'leste' || s.porta === 'oeste';
    var pos = Math.round((vertical ? s.h : s.w) / 2 - PORTA.larg / 2);
    var classe = 'porta ' + (s.porta === 'norte' || s.porta === 'oeste' ? 'clara' : 'escura');
    if (vertical) plano(classe, PORTA.z, pos, PORTA.alt, PORTA.larg, null, face);
    else plano(classe, pos, PORTA.z, PORTA.larg, PORTA.alt, null, face);
  }

  function topo(x, y, w, h) {
    plano('parede-topo', x, y, w, h, { transform: 'translateZ(' + H + 'px)' });
  }

  /** As duas paredes do fundo: a câmera vê a face de dentro. */
  function paredesDoFundo(s) {
    if (s.semParede) return null;
    var norte = plano('par-y clara', s.x, s.y + T - H, s.w, H);
    var oeste = plano('par-x clara', s.x + T - H, s.y, H, s.h);
    topo(s.x, s.y, s.w, T);
    topo(s.x, s.y, T, s.h);
    vidros(norte, s.w, 'y');
    vidros(oeste, s.h, 'x');
    if (s.telaParede) {
      plano('tela-parede', Math.round(s.w / 2 - 70), 4, 140, 22, null, norte);
    }
    return { norte: norte, oeste: oeste };
  }

  /** As duas paredes da frente: a câmera vê a face de fora. Vão por último. */
  function paredesDaFrente(s, faces) {
    if (s.semParede) return;
    faces.sul = plano('par-y escura', s.x, s.y + s.h - H, s.w, H);
    faces.leste = plano('par-x escura', s.x + s.w - H, s.y, H, s.h);
    topo(s.x, s.y + s.h - T, s.w, T);
    topo(s.x + s.w - T, s.y, T, s.h);
    porta(s, faces);
  }

  // -------------------------------------------------------------------- salas

  function centro(s) {
    var c = s.circulo;
    if (c) return [c[0] + c[2] / 2, c[1] + c[3] / 2];
    return [s.x + s.w / 2, s.y + s.h / 2];
  }

  function estacoesDe(s) {
    var e = s.estacoes || [];
    return { total: e.length, ocupadas: e.filter(function (x) { return AGENTES[x[2]]; }).length };
  }

  function chao(s) {
    if (s.jardim) plano('jardim', s.jardim[0], s.jardim[1], s.jardim[2], s.jardim[3]);
    var r = s.circulo || [s.x, s.y, s.w, s.h];
    var b = novo('button', 'sala' + (s.circulo ? ' redonda' : '') +
                            (s.piso ? ' ' + s.piso : ''), {
      left: medida(r[0]), top: medida(r[1]), width: medida(r[2]), height: medida(r[3]),
      '--cor': s.cor
    }, cena);
    b.type = 'button';
    b.dataset.sala = s.id;
    b.setAttribute('aria-label', s.nome);
    b.addEventListener('click', function () {
      if (!arrastou) selecionar(s.id);
    });
  }

  function mobilia(s) {
    if (s.tapete) {
      plano('tapete', s.tapete[0], s.tapete[1], s.tapete[2], s.tapete[3], {
        background: s.tapeteCor,
        borderRadius: s.tapeteRedondo ? '50%' : null
      });
    }
    (s.cabines || []).forEach(function (c) { plano('cabine', c[0], c[1], c[2], c[3]); });

    /* Peças de jardim. Antes o átrio era feito de `mesa` com cor trocada —
       um canteiro desenhado como mesa é uma mentira que o próximo a mexer
       aqui paga. */
    (s.caminhos || []).forEach(function (c) {
      plano('caminho', c[0], c[1], c[2], c[3], { borderRadius: c[4] || null });
    });
    (s.canteiros || []).forEach(function (c) {
      plano('canteiro', c[0], c[1], c[2], c[3], { borderRadius: c[4] || null });
    });
    (s.fontes || []).forEach(function (f) {
      plano('fonte', f[0], f[1], f[2], f[2]);
      var m = Math.round(f[2] * 0.26);
      plano('fonte-agua', f[0] + m, f[1] + m, f[2] - m * 2, f[2] - m * 2);
    });
    (s.bancos || []).forEach(function (b) {
      plano('banco', b[0], b[1], b[2], b[3], {
        transform: b[4] ? 'rotate(' + b[4] + 'deg)' : null
      });
    });
    (s.bancadas || []).forEach(bancada);
    (s.mesas || []).forEach(function (m) { mesa(m); });
  }

  /** Uma cadeira de escritório ancorada em (x, y) do plano. */
  function cadeira(x, y, pai) {
    var c = novo('div', 'cadeira', null, fixar(x, y, null, pai));
    ['encosto', 'assento', 'coluna', 'base'].forEach(function (k) {
      novo('i', k, null, c);
    });
    return c;
  }

  function gente(s) {
    (s.estacoes || []).forEach(function (e, i) {
      var ag = AGENTES[e[2]];
      var b = novo('button', 'estacao', null, fixar(e[0], e[1]));
      b.type = 'button';
      b.setAttribute('aria-label', ag ? ag.nome + ' — ' + s.nome : 'Estação vaga — ' + s.nome);
      if (ag) b.dataset.agente = e[2];
      novo('div', 'monitor', null, b);
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!arrastou) mostrarEstacao(s, i, e);
      });
      if (ag) pessoa(e[0], e[1] + FRENTE, e[0] + e[1], e[0] * 7 + e[1]);
      else cadeira(e[0], e[1] + FRENTE);
    });
    (s.pessoas || []).forEach(function (p) { pessoa(p[0], p[1], p[2], p[3]); });
    (s.cadeiras || []).forEach(function (c) { cadeira(c[0], c[1]); });
    (s.estantes || []).forEach(function (e) {
      var armario = novo('div', 'estante', null, fixar(e[0], e[1]));
      ['#C2994F', '#7F9BBC', '#A8826F', '#7E9B82'].forEach(function (c) {
        novo('div', 'pasta', { background: c }, armario);
      });
    });
    (s.racks || []).forEach(function (r) { novo('div', 'rack', null, fixar(r[0], r[1])); });
    (s.telas || []).forEach(function (t) {
      novo('div', 'tela', { width: medida(t[2]), height: medida(t[3]) }, fixar(t[0], t[1]));
    });
    (s.quadros || []).forEach(function (q) {
      var quadro = novo('div', 'quadro', null, fixar(q[0], q[1]));
      ['#E8B98C', '#A9C2DC', '#B3C9AE'].forEach(function (c) {
        novo('div', 'lembrete', { background: c }, quadro);
      });
    });
    (s.objetos || []).forEach(function (o) {
      novo('div', 'objeto', {
        width: medida(o[2]), height: medida(o[3]), background: o[4]
      }, fixar(o[0], o[1]));
    });
    (s.plantas || []).forEach(function (p) { vegetacao(p[0], p[1], p[2] === 'g'); });
  }

  function desenharSala(s) {
    chao(s);
    var faces = paredesDoFundo(s) || {};
    mobilia(s);
    gente(s);
    paredesDaFrente(s, faces);
  }

  function placa(s) {
    var c = centro(s);
    var p = novo('div', 'placa', null, fixar(c[0], c[1], s.placaAltura || 56));
    p.dataset.sala = s.id;
    novo('div', 'ponto', { background: s.cor }, p);
    novo('span', null, null, p).textContent = s.nome;
  }

  // --------------------------------------------------------------- pods, deck

  function desenharDeck() {
    var z = DECK.altura;
    plano('deck-base', DECK.base[0], DECK.base[1], DECK.base[2], DECK.base[3]);
    plano('deck-topo', DECK.topo[0], DECK.topo[1], DECK.topo[2], DECK.topo[3], {
      transform: 'translateZ(' + z + 'px)'
    });
    DECK.pufes.forEach(function (p) {
      plano('pufe', p[0], p[1], p[2], p[3], { transform: 'translateZ(' + (z + 1) + 'px)' });
    });
    DECK.plantas.forEach(function (p) { vegetacao(p[0], p[1], true, z + 2); });
    DECK.pessoas.forEach(function (p) { pessoa(p[0], p[1], p[2], p[3], z + 2); });
  }

  // ------------------------------------------------------------------- painel

  var selecionada = null;

  function marcar(id) {
    cena.querySelectorAll('.sala, .placa').forEach(function (n) {
      n.classList.toggle('ativa', !!id && n.dataset.sala === id);
    });
    lista.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.sala === id));
    });
  }

  function selecionar(id) {
    selecionada = selecionada === id ? null : id;
    marcar(selecionada);
    marcarBarra();
    mostrarDetalhe();
  }

  function linhas(pai, pares) {
    var dl = novo('dl', null, null, pai);
    pares.forEach(function (l) {
      novo('dt', null, null, dl).textContent = l[0];
      novo('dd', null, null, dl).textContent = l[1];
    });
  }

  function cabecalho(pai, cor, titulo, acima) {
    if (acima) novo('div', 'rotulo', null, pai).textContent = acima;
    var cab = novo('div', 'detalhe-cab', null, pai);
    novo('div', 'ponto', { background: cor }, cab);
    novo('h3', null, null, cab).textContent = titulo;
  }

  /* O que cada classe de autonomia decide sobre a entrega do agente. */
  var CLASSES = {
    'humano': 'decide e aprova',
    'A': 'informativa — conclui sozinha',
    'B': 'preparatória — vai para aprovação',
    'C': 'operacional reversível — conclui com registro',
    'D': 'impacto relevante — aprovação explícita',
    'E': 'alto impacto — aprovação com análise jurídica'
  };

  /** A ficha de um agente: o que faz, como chamá-lo e o sistema que ele opera. */
  var fichaAberta = null;   // para redesenhar quando o estado do sistema mudar

  function fichaAgente(chave, cor, acima) {
    fichaAberta = { chave: chave, cor: cor, acima: acima };
    var ag = AGENTES[chave];
    detalhe.innerHTML = '';
    cabecalho(detalhe, cor, ag.nome, acima);
    novo('p', 'faz', null, detalhe).textContent = ag.faz;
    var dl = novo('dl', null, null, detalhe);
    novo('dt', null, null, dl).textContent = 'Nível';
    novo('dd', null, null, dl).textContent = ag.nivel;
    novo('dt', null, null, dl).textContent = 'Classe';
    novo('dd', null, null, dl).textContent = ag.classe + ' · ' + (CLASSES[ag.classe] || '');
    novo('dt', null, null, dl).textContent = 'Skills';
    novo('dd', null, null, dl).textContent = ag.skills;
    novo('dt', null, null, dl).textContent = 'Chamar';
    novo('dd', 'slug', null, dl).textContent = ag.slug;
    blocoSistema(detalhe, chave);
    blocoMesa(detalhe, chave, cor);
    blocoLicoes(detalhe, chave);
  }

  function redesenharFicha() {
    if (fichaAberta) fichaAgente(fichaAberta.chave, fichaAberta.cor, fichaAberta.acima);
  }

  function botao(pai, texto, classe) {
    var b = novo('button', classe || 'acao', null, pai);
    b.type = 'button';
    b.textContent = texto;
    return b;
  }

  /* ---------------------------------------------- o sistema do agente */

  var ESTADOS = {
    'no ar':     'no ar',
    'subindo':   'subindo…',
    'caiu':      'caiu',
    'desligado': 'desligado',
    'web':       'na web',
    'pasta':     'pasta de trabalho'
  };

  function blocoSistema(onde, chave) {
    if (!SISTEMAS.temApi()) {
      novo('p', 'dica-detalhe', null, onde).textContent =
        'Para ligar e abrir o sistema deste agente, suba o escritório com node server.js.';
      return;
    }
    var s = SISTEMAS.porId(chave);

    /* Três situações, e só a terceira tem o que ligar: agente sem nada, agente
       com uma pasta de trabalho (onde a mesa dele roda) e agente dono de um
       sistema. Sem pasta apontada, a mesa roda na pasta do próprio escritório —
       o que serve para falar do escritório, e não do projeto do cliente. */
    if (!s) {
      novo('h4', 'grupo', null, onde).textContent = 'Projeto';
      novo('p', 'dica-detalhe', null, onde).textContent =
        'Sem projeto apontado, a mesa deste agente roda na pasta do próprio ' +
        'escritório — ele não enxerga o que você quer tratar.';
      var semNada = novo('div', 'acoes', null, onde);
      botao(semNada, 'Apontar uma pasta', 'acao principal')
        .addEventListener('click', function () { formularioSistema(onde, chave, 'pasta'); });
      botao(semNada, 'Ligar a um sistema')
        .addEventListener('click', function () { formularioSistema(onde, chave, 'local'); });
      return;
    }

    if (s.tipo === 'pasta') {
      novo('h4', 'grupo', null, onde).textContent = 'Projeto';
      var cabP = novo('div', 'estado-linha', null, onde);
      novo('span', 'luz', null, cabP).dataset.estado = 'pasta';
      novo('strong', null, null, cabP).textContent = s.nome;
      if (s.sobre) novo('p', 'faz', null, onde).textContent = s.sobre;
      linhas(onde, [['Pasta', s.pasta || '—'],
                    ['Verifica com', s.verificar
                      ? s.verificar.comando + ' ' + (s.verificar.args || []).join(' ')
                      : '— (nada roda depois que ele edita)']]);
      novo('p', 'dica-detalhe', null, onde).textContent =
        'Não há serviço para ligar: isto só diz onde a mesa de comando trabalha.';
      var acoesP = novo('div', 'acoes', null, onde);
      botao(acoesP, 'Trocar')
        .addEventListener('click', function () { formularioSistema(onde, chave, 'pasta'); });
      botao(acoesP, 'Tirar', 'acao fraca').addEventListener('click', function () {
        SISTEMAS.tirar(chave).then(SISTEMAS.atualizar);
      });
      return;
    }

    novo('h4', 'grupo', null, onde).textContent = 'Sistema';

    var cab = novo('div', 'estado-linha', null, onde);
    var luz = novo('span', 'luz', null, cab);
    luz.dataset.estado = s.estado;
    novo('strong', null, null, cab).textContent = s.nome;
    novo('em', null, null, cab).textContent = ESTADOS[s.estado] || s.estado;

    if (s.sobre) novo('p', 'faz', null, onde).textContent = s.sobre;

    var acoes = novo('div', 'acoes', null, onde);
    if (s.tipo === 'web' || s.estado === 'no ar') {
      botao(acoes, 'Abrir', 'acao principal')
        .addEventListener('click', function () { abrirSistema(s); });
    }
    if (s.tipo !== 'web') {
      if (s.estado === 'no ar') {
        botao(acoes, 'Desligar').addEventListener('click', function () {
          if (painelAberto && painelAberto.id === chave) fecharSistema();
          SISTEMAS.desligar(chave).then(SISTEMAS.atualizar);
        });
      } else {
        var lig = botao(acoes, s.estado === 'subindo' ? 'Subindo…' : 'Ligar', 'acao principal');
        lig.disabled = s.estado === 'subindo';
        lig.addEventListener('click', function () {
          lig.disabled = true;
          lig.textContent = 'Subindo…';
          SISTEMAS.ligar(chave).then(function (r) {
            if (r && r.ok === false) {
              SISTEMAS.atualizar().then(function () {
                avisoSistema(onde, r.motivo || 'não consegui ligar');
              });
              return;
            }
            SISTEMAS.esperarSubir(chave, 60);
          });
        });
      }
    }
    botao(acoes, 'Tirar', 'acao fraca').addEventListener('click', function () {
      if (painelAberto && painelAberto.id === chave) fecharSistema();
      SISTEMAS.tirar(chave).then(SISTEMAS.atualizar);
    });

    if (s.tipo !== 'web') {
      linhas(onde, [
        ['Porta', s.porta || '—'],
        ['Pasta', s.pasta || '—']
      ]);
      if (s.externo) novo('p', 'dica-detalhe', null, onde).textContent =
        'A porta já estava ocupada quando o escritório chegou: esse sistema subiu fora daqui.';
      if (s.erro) avisoSistema(onde, s.erro);
      if (s.estado === 'caiu' && s.ultimoLog && s.ultimoLog.length) {
        novo('pre', 'log', null, onde).textContent = s.ultimoLog.join('\n');
      }
    }
  }

  function avisoSistema(onde, texto) {
    var p = onde.querySelector('.aviso-sistema') || novo('p', 'aviso-sistema', null, onde);
    p.textContent = texto;
  }

  /** O formulário do agente. Ele diz uma coisa só: em que projeto a mesa
      deste agente abre por padrão.

      Já cadastrou comando, porta e verificação. Por isso onze agentes do HUB
      guardavam onze cópias idênticas do mesmo vite, e vinte e cinco a mesma
      verificação: mudar a porta queria dizer mudar onze lugares. Isso subiu
      para o projeto, e se edita lá — uma vez, valendo para todo mundo. */
  function formularioSistema(onde, chave, tipoInicial) {
    var ag = AGENTES[chave];
    var antigo = onde.querySelector('.form-sistema');
    if (antigo) antigo.remove();

    var f = novo('form', 'form-sistema', null, onde);
    var tipo = campo(f, 'select', 'Tipo', tipoInicial === 'web' ? 'web' : 'pasta', ['pasta', 'web']);
    var nome = campo(f, 'text', 'Nome', ag.nome);
    var url  = campo(f, 'url',  'Endereço', '', null, 'https://…');

    /* A pasta vira uma escolha entre os projetos cadastrados, em vez de um
       caminho digitado à mão: digitar abria a porta para apontar uma pasta
       que não é projeto nenhum, e aí a mesa abria num lugar sem dono. */
    var projs = PROJETOS.todos();
    var escolha = null, pasta = null;
    if (projs.length) {
      escolha = campo(f, 'select', 'Projeto', '', projs.map(function (x) { return x.id; }));
      [].forEach.call(escolha.options, function (o) {
        var x = PROJETOS.de(o.value);
        if (x) o.textContent = x.nome + (x.empresa ? ' · ' + x.empresa : '');
      });
    } else {
      pasta = campo(f, 'text', 'Pasta', '', null, 'C:/projetos/meu-sistema');
    }
    var sobre = campo(f, 'text', 'Sobre', ag.faz);

    function trocar() {
      var ehWeb = tipo.value === 'web';
      url.closest('label').hidden = !ehWeb;
      if (escolha) escolha.closest('label').hidden = ehWeb;
      if (pasta)   pasta.closest('label').hidden = ehWeb;
    }
    tipo.addEventListener('change', trocar);
    trocar();

    novo('p', 'form-nota', null, f).textContent =
      'O comando que sobe a tela, a porta e a verificação são do projeto. ' +
      'Estão na aba Projetos, em "Editar".';

    var acoes = novo('div', 'acoes', null, f);
    var salvar = botao(acoes, 'Cadastrar', 'acao principal');
    salvar.type = 'submit';
    botao(acoes, 'Cancelar', 'acao fraca')
      .addEventListener('click', function () { redesenharFicha(); });

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      salvar.disabled = true;
      var qual = escolha ? (PROJETOS.de(escolha.value) || {}).pasta : (pasta && pasta.value);
      SISTEMAS.cadastrar({
        id: chave, tipo: tipo.value, nome: nome.value, url: url.value,
        pasta: qual, sobre: sobre.value
      }).then(function (r) {
        salvar.disabled = false;
        if (!r || !r.ok) { avisoSistema(f, (r && r.motivo) || 'não consegui cadastrar'); return; }
        // sai da frente antes de atualizar: enquanto o formulário está na
        // tela, a ficha não é redesenhada (para não atropelar quem digita)
        f.remove();
        Promise.all([SISTEMAS.atualizar(), PROJETOS.atualizar()]).then(redesenharFicha);
      });
    });
  }

  function campo(f, tipo, rotulo, valor, opcoes, dica) {
    var l = novo('label', null, null, f);
    novo('span', null, null, l).textContent = rotulo;
    var c;
    if (tipo === 'select') {
      c = novo('select', null, null, l);
      opcoes.forEach(function (o) {
        var op = novo('option', null, null, c);
        op.value = o;
        op.textContent = { 'planejar': 'planejar (só lê e propõe)',
                           'editar':  'editar (escreve arquivo, não roda comando)',
                           'rodar':   'rodar (pode tudo, inclusive publicar)',
                           'local':   'local (o escritório sobe)',
                           'pasta':   'pasta (só o projeto, sem subir nada)',
                           'web':     'web (só abre o endereço)',
                           'dentro':  'aqui dentro, num quadro',
                           'espelho': 'pelo espelho (quem recusa quadro)',
                           'fora':    'numa aba nova do navegador' }[o] || o;
      });
    } else {
      c = novo('input', null, null, l);
      c.type = tipo;
      if (dica) c.placeholder = dica;
    }
    c.value = valor || '';
    return c;
  }

  /* --------------------------------------- o sistema aberto no andar */
  /* O painel abre sobre a planta, não numa aba: o quadro ocupa o palco e a
     lista de agentes continua do lado, então você troca de sistema sem sair
     do escritório. Esc fecha. Quem recusa iframe passa pelo espelho; quem
     recusa até isso pode ser marcado para abrir fora. */
  var painelAberto = null;
  var focoAnterior = null;

  /* `aoLado` é a diferença entre ver a tela e conversar sobre ela. Antes o
     quadro fechava a mesa, então você lia o que o agente disse OU olhava o
     que ele fez, nunca os dois — e julgar layout de memória não funciona.
     Aberto pela mesa, cada um fica com metade do palco. */
  function abrirSistema(s, aoLado) {
    if (!s) return;
    if (!aoLado) fecharMesa();
    fecharSino(); fecharReuniao();
    if (s.embutir === false) { window.open(s.url, '_blank', 'noopener'); return; }
    var alvo = s.urlEmbutida || s.url;
    if (!alvo) return;

    var voltarPara = painelAberto ? focoAnterior : document.activeElement;
    fecharSistema();
    focoAnterior = voltarPara;

    var no = novo('div', 'monitorao', null, cenario);
    no.setAttribute('role', 'dialog');
    /* Ao lado da mesa ele não é modal: os dois são usados juntos, e dizer
       aria-modal aqui esconderia a conversa de quem navega por leitor. */
    if (!aoLado) no.setAttribute('aria-modal', 'true');
    if (aoLado) { no.classList.add('ao-lado'); if (mesaAberta) mesaAberta.no.classList.add('com-quadro'); }
    no.setAttribute('aria-label', s.nome);

    var topo = novo('div', 'monitorao-topo', null, no);
    novo('span', 'luz', null, topo).dataset.estado = s.estado;
    novo('strong', null, null, topo).textContent = s.nome;
    novo('span', 'endereco', null, topo).textContent =
      (s.urlEmbutida ? 'pelo espelho · ' : '') + (s.url || '');

    var acoes = novo('div', 'monitorao-acoes', null, topo);
    var esp = botao(acoes, s.embutir === 'espelho' ? 'Sem espelho' : 'Pelo espelho', 'acao fraca');
    esp.title = 'O espelho serve quando o painel não aparece aqui dentro. '
              + 'Mas ele troca o endereço da página, e uma API que confere a '
              + 'origem pode recusar o sistema depois disso.';
    esp.addEventListener('click', function () {
      esp.disabled = true;
      /* O quadro agora pode ter sido aberto pelo cartão de um PROJETO, e
         não pela ficha de um agente. O id é de um ou de outro, então
         pergunto aos dois — pedir só ao registro de sistemas devolvia nulo
         e o painel fechava sozinho em vez de trocar de modo. */
      SISTEMAS.embutir(s.id, s.embutir === 'espelho' ? 'dentro' : 'espelho')
        .then(function () {
          return Promise.all([SISTEMAS.atualizar(), PROJETOS.atualizar()]);
        })
        .then(function () {
          abrirSistema(SISTEMAS.porId(s.id) || PROJETOS.de(s.id), aoLado);
        });
    });
    botao(acoes, 'Abrir fora', 'acao fraca').addEventListener('click', function () {
      window.open(s.url, '_blank', 'noopener');
    });
    botao(acoes, 'Fechar', 'acao').addEventListener('click', fecharSistema);

    var quadro = novo('iframe', 'monitorao-quadro', null, no);
    quadro.title = s.nome;
    quadro.src = alvo;

    /* As duas dicas são o avesso uma da outra, e cada uma só aparece no modo
       em que serve. O espelho tem um custo que não é óbvio: ele serve a página
       de OUTRO endereço, então um sistema que conversa com uma API separada
       passa a chamá-la de uma origem que ela não conhece. A API recusa, a
       resposta nunca chega, e a tela fica num "carregando" eterno — que não
       tem cara de permissão negada, tem cara de lentidão. */
    if (s.embutir === 'espelho') {
      novo('p', 'monitorao-dica', null, no).textContent =
        /* Dois motivos diferentes, e a saída final é a mesma. A página pode
           travar porque trocou de endereço e a API dela recusa a origem
           nova — aí "Sem espelho" resolve. Ou pode ficar em branco porque o
           próprio servidor recusa quem não é navegador falando direto com
           ele: o Apps Script devolve 403 ao espelho, e nenhum dos dois
           modos vai funcionar. Antes eu mandava de volta para "Sem
           espelho", que era mandar andar em círculo. */
        'Em branco ou travado em "carregando"? Pelo espelho a página troca de ' +
        'endereço, e a API dela pode recusar a origem nova — aí "Sem espelho" ' +
        'resolve. Se continuar em branco, esse sistema não aceita ser embutido ' +
        'de modo nenhum: use "Abrir fora".';
    } else {
      novo('p', 'monitorao-dica', null, no).textContent =
        'Quadro em branco? Esse sistema recusa iframe — tente "Pelo espelho".';
    }

    painelAberto = { id: s.id, no: no, quadro: quadro, base: alvo, aoLado: !!aoLado };
    document.addEventListener('keydown', aoTeclarNoPainel);
    if (!aoLado) acoes.lastChild.focus();
  }

  function fecharSistema() {
    if (!painelAberto) return;
    painelAberto.no.remove();
    painelAberto = null;
    if (mesaAberta) mesaAberta.no.classList.remove('com-quadro');
    document.removeEventListener('keydown', aoTeclarNoPainel);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  /* ----------------------------------------------------------- a mesa

     O lugar onde você dá comando ao agente. Abre sobre o andar, como o
     painel do sistema, e fica consultando o servidor enquanto ele
     trabalha: o texto que ele escreve e cada ferramenta que ele usa vão
     aparecendo em ordem.

     O quanto ele pode fazer é escolha sua, a cada comando. "Planejar" é o
     padrão e não altera nada. */

  var MODOS_MESA = [
    ['planejar', 'Planejar', 'lê o projeto e propõe. Não altera nada.'],
    ['editar',   'Editar',   'pode escrever e alterar arquivo, mas não roda comando.'],
    ['rodar',    'Rodar',    'pode rodar comando: subir serviço, instalar, git. Use sabendo o que pediu.']
  ];

  /* ------------------------------------- do arquivo mexido para a tela

     O agente diz em que arquivo mexeu — a linha de ferramenta chega como
     "Edit · .../src/routes/(shell)/fiscal/+page.svelte". Num projeto
     SvelteKit a pasta É a rota, então dá para saber que tela ele mexeu sem
     perguntar nada a ninguém: tira tudo até src/routes, joga fora os grupos
     entre parênteses (que não viram endereço) e o +page.svelte do fim.

     Só vale para arquivo de rota. Um componente solto em lib/ aparece em
     muitas telas e adivinhar qual mostrar seria chute — nesses o quadro
     fica onde está. */
  function rotaDoArquivo(caminho) {
    var m = String(caminho || '').replace(/\\/g, '/').match(/\/src\/routes\/(.*)$/);
    if (!m) return null;
    var resto = m[1];
    if (!/\+page\.(svelte|ts|js)$/.test(resto)) return null;
    return '/' + resto
      .replace(/\/?\+page\.(svelte|ts|js)$/, '')
      .split('/')
      .filter(function (p) { return p && !/^\(.*\)$/.test(p); })
      .join('/');
  }

  /* O caminho que uma linha de ferramenta cita, e só quando ela ESCREVE.
     A faixa diz "mexeu nesta tela": um Read cairia ali e diria uma coisa que
     não aconteceu — ele passou os olhos, não mudou nada. Ler vinte arquivos
     para mudar um encheria a faixa de telas intactas. */
  var ESCREVEM = /^(Edit|Write|MultiEdit|NotebookEdit)\b/;
  function arquivoDaLinha(texto) {
    var t = String(texto || '');
    if (!ESCREVEM.test(t)) return null;
    var i = t.indexOf(' · ');
    if (i < 0) return null;
    var resto = t.slice(i + 3);
    return /[\\/]/.test(resto) ? resto : null;
  }

  var mesaAberta = null;    // { chave, no, vistas, relogio }

  function blocoMesa(onde, chave, cor) {
    if (!SISTEMAS.temApi()) return;
    /* A cadeira de um humano não recebe comando: dar comando a si mesmo seria
       conversar com um clone. Quem decide é ele; quem executa é a equipe. */
    if ((AGENTES[chave] || {}).classe === 'humano') {
      novo('p', 'dica-detalhe', null, onde).textContent =
        'Esta cadeira é sua. Para passar o que precisa ser feito, clique na sala ' +
        'e fale com todos de uma vez, ou numa estação para falar com um.';
      return;
    }
    var acoes = novo('div', 'acoes', null, onde);
    botao(acoes, 'Dar comando', 'acao principal')
      .addEventListener('click', function () { abrirMesa(chave, cor); });
  }

  function abrirMesa(chave, cor, rascunho, projetoPedido) {
    var ag = AGENTES[chave];
    if (!ag) return;
    fecharSino(); fecharReuniao();
    var voltarPara = document.activeElement;
    fecharSistema();
    fecharMesa();
    fecharRecado();
    focoAnterior = voltarPara;

    var no = novo('div', 'mesao', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', 'Mesa de comando de ' + ag.nome);

    var topo = novo('div', 'mesao-topo', null, no);
    novo('div', 'ponto', { background: cor || '#2E6E64' }, topo);
    novo('strong', null, null, topo).textContent = ag.nome;

    /* Em que projeto esta mesa está. Era texto; virou escolha, e é a peça
       que dá sentido a ter mais de um projeto: o mesmo agente atende todos,
       e cada par agente-projeto tem conversa e sessão próprias. Trocar aqui
       não mistura nada — abre outra mesa, do mesmo agente, noutro trabalho. */
    var escolhaProj = novo('select', 'mesao-projeto', null, topo);
    escolhaProj.setAttribute('aria-label', 'Projeto desta mesa');
    var projAtual = null;
    (function () {
      var todos = PROJETOS.todos();
      if (!todos.length) { escolhaProj.hidden = true; return; }
      var padrao = (projetoPedido && PROJETOS.de(projetoPedido) ? projetoPedido : null) ||
                   ((PROJETOS.doAgente(chave) || {}).id) || todos[0].id;
      todos.forEach(function (p) {
        var o = novo('option', null, null, escolhaProj);
        o.value = p.id;
        o.textContent = p.nome + (p.empresa ? ' · ' + p.empresa : '');
      });
      escolhaProj.value = padrao;
      projAtual = escolhaProj.value || padrao;
    })();

    var onde2 = novo('span', 'endereco', null, topo);
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    var verTela = botao(acoesTopo, 'Ver a tela', 'acao fraca');
    verTela.hidden = true;
    verTela.title = 'Abre o sistema ao lado, sem fechar a conversa';
    verTela.addEventListener('click', function () { chamarQuadro(); });

    var limpar = botao(acoesTopo, 'Recomeçar', 'acao fraca');
    limpar.title = 'Esquece a conversa e começa uma sessão nova';
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharMesa);

    var fita = novo('div', 'mesao-fita', null, no);
    var faixaTelas = novo('div', 'mesao-telas', null, no);
    faixaTelas.hidden = true;

    var pe = novo('form', 'mesao-pe', null, no);
    var campo = novo('textarea', 'mesao-campo', null, pe);
    campo.rows = 3;
    campo.placeholder = 'O que você quer que ' + ag.nome + ' faça?';
    campo.setAttribute('aria-label', 'Comando para ' + ag.nome);

    var baixo = novo('div', 'mesao-opcoes', null, pe);
    var modo = novo('select', 'mesao-modo', null, baixo);
    modo.setAttribute('aria-label', 'O quanto o agente pode fazer');

    /* O teto do projeto some da lista em vez de ser recusado depois. Um
       projeto que publica direto em produção pode fechar a porta em
       "editar". Mostrar "Rodar" e recusar só na hora do envio seria deixar
       a pessoa escrever o pedido inteiro para então descobrir. */
    function montarModos() {
      var teto = (PROJETOS.de(escolhaProj.value) || {}).modoMax;
      var ordem = ['planejar', 'editar', 'rodar'];
      var limite = teto && ordem.indexOf(teto) >= 0 ? ordem.indexOf(teto) : 2;
      var tinha = modo.value;
      modo.textContent = '';
      MODOS_MESA.forEach(function (m, i) {
        if (i > limite) return;
        var o = novo('option', null, null, modo);
        o.value = m[0]; o.textContent = m[1];
      });
      modo.value = ordem.indexOf(tinha) >= 0 && ordem.indexOf(tinha) <= limite
                 ? tinha : ordem[limite];
    }
    montarModos();
    // classe C é operacional reversível: já nasce podendo editar
    /* Começo pela classe; se já houve conversa, o modo dela manda (vem em
       pintar). Reabrir sempre em "planejar" fazia a pessoa responder "pode
       seguir" a um agente que continuava sem poder mexer em nada. */
    modo.value = ag.classe === 'C' ? 'editar' : 'planejar';
    montarModos();
    var explica = novo('span', 'mesao-explica', null, baixo);
    function dizerModo() {
      MODOS_MESA.forEach(function (m) { if (m[0] === modo.value) explica.textContent = m[2]; });
      var pr = PROJETOS.de(escolhaProj.value) || {};
      if (pr.modoMax && pr.modoMax !== 'rodar') {
        explica.textContent += ' · ' + (pr.porQueTeto ||
          'Este projeto não vai além de "' + pr.modoMax + '".');
      }
    }
    modo.addEventListener('change', dizerModo);
    dizerModo();

    var dificilRot = novo('label', 'mesao-dificil', null, baixo);
    var dificil = novo('input', null, null, dificilRot);
    dificil.type = 'checkbox';
    novo('span', null, null, dificilRot).textContent = 'tarefa difícil';
    dificilRot.title = 'Usa o modelo de raciocínio mais forte, que é mais lento e mais caro';

    /* O ditado escreve no campo; quem manda é você, depois de ler. */
    var ditar = botao(baixo, 'Ditar', 'acao ditado');
    ditar.hidden = !VOZ.disponivel();
    ditar.title = 'Fala e escreve no campo. Você revisa antes de enviar.';

    var enviar = botao(baixo, 'Enviar', 'acao principal');
    enviar.type = 'submit';
    var parar = botao(baixo, 'Parar', 'acao fraca');
    parar.hidden = true;

    /* O impasse clássico: ele propõe em "planejar", você responde "pode
       seguir" e ele repete que não pode — porque o modo não mudou. Um clique
       troca o modo e já escreve a resposta. */
    var seguir = botao(baixo, 'Seguir em Editar', 'acao fraca');
    seguir.hidden = true;
    seguir.title = 'Troca o modo para Editar e responde ao plano';
    seguir.addEventListener('click', function () {
      modo.value = 'editar';
      dizerModo();
      campo.value = 'Pode seguir com o plano.';
      seguir.hidden = true;
      campo.focus();
    });

    var voz = VOZ.ligar(ditar, campo, function (texto, erro) {
      if (erro) escreverLinha(fita, { quem: 'sistema', tipo: 'erro', texto: erro });
    });

    mesaAberta = { chave: chave, no: no, vistas: 0, relogio: null, fita: fita,
                   modoPosto: false, ultimaDeAgente: false, voz: voz,
                   telas: [], pensavaAntes: false };

    /* Leva o quadro para a tela, recarregando: o vite já troca o que mudou
       sozinho, mas uma rota nova só existe depois que ele a compila, e aí
       recarregar é o que faz a tela aparecer. */
    function levarQuadroA(rota) {
      if (!painelAberto || !painelAberto.quadro || !painelAberto.base) return;
      var fim = painelAberto.base.replace(/\/+$/, '') + rota;
      painelAberto.quadro.src = fim;
      var e = painelAberto.no.querySelector('.endereco');
      if (e) e.textContent = fim;
    }

    /* As telas que ele mexeu nesta corrida, sem repetir, na ordem. */
    function anotarTela(linha) {
      var rota = rotaDoArquivo(arquivoDaLinha(linha));
      if (!rota || mesaAberta.telas.indexOf(rota) >= 0) return;
      mesaAberta.telas.push(rota);
      pintarTelas();
    }

    /* Uma linha de botões: as telas que ele mexeu, na ordem. Clicar leva o
       quadro até lá. Fica escondida enquanto não houver nenhuma, para a
       mesa de quem não mexe em tela continuar igual ao que era. */
    function pintarTelas() {
      faixaTelas.textContent = '';
      if (!mesaAberta.telas.length) { faixaTelas.hidden = true; return; }
      faixaTelas.hidden = false;
      novo('span', 'mesao-telas-rotulo', null, faixaTelas).textContent =
        mesaAberta.telas.length === 1 ? 'mexeu nesta tela:' : 'mexeu nestas telas:';
      mesaAberta.telas.forEach(function (rota) {
        var b = botao(faixaTelas, rota === '/' ? '/ (início)' : rota, 'acao fraca');
        b.addEventListener('click', function () {
          if (!painelAberto) chamarQuadro(rota); else levarQuadroA(rota);
        });
      });
    }

    /* Abre o quadro ao lado. Se o sistema estiver desligado, sobe primeiro —
       é o caso normal, já que ninguém deixa o vite rodando o dia todo. */
    function chamarQuadro(rota) {
      var s = SISTEMAS.porId(chave);
      if (!s || !s.url) return;
      function mostrar() {
        abrirSistema(SISTEMAS.porId(chave), true);
        if (rota) levarQuadroA(rota);
        else if (mesaAberta.telas.length) levarQuadroA(mesaAberta.telas[mesaAberta.telas.length - 1]);
      }
      if (s.estado === 'no ar') return mostrar();
      verTela.disabled = true;
      verTela.textContent = 'subindo a tela…';
      SISTEMAS.ligar(chave).then(function () {
        return SISTEMAS.esperarSubir(chave, 60);
      }).then(SISTEMAS.atualizar).then(function () {
        verTela.disabled = false;
        verTela.textContent = 'Ver a tela';
        mostrar();
      }, function () {
        verTela.disabled = false;
        verTela.textContent = 'Ver a tela';
      });
    }

    function pintar(d) {
      if (!d || !d.ok) return;
      (d.linhas || []).forEach(function (l) {
        escreverLinha(fita, l);
        if (l.quem === 'agente' && l.tipo === 'texto') mesaAberta.ultimaDeAgente = true;
        if (l.quem === 'voce') mesaAberta.ultimaDeAgente = false;
        if (l.tipo === 'ferramenta') anotarTela(l.texto);
      });
      mesaAberta.vistas = d.total;
      fita.scrollTop = fita.scrollHeight;
      // o modo em que a conversa parou manda, mas só na primeira pintura
      if (!mesaAberta.modoPosto) {
        mesaAberta.modoPosto = true;
        if (d.modo && MODOS_MESA.some(function (m) { return m[0] === d.modo; })) {
          modo.value = d.modo;
          dizerModo();
        }
      }
      var pensando = d.estado === 'pensando';

      /* O quadro só se mexe quando ele PARA. Mudar a tela no meio do trabalho
         é mostrar meia alteração e piscar a cada arquivo salvo; e o julgamento
         é sobre a entrega, não sobre o caminho até ela. */
      if (mesaAberta.pensavaAntes && !pensando && mesaAberta.telas.length) {
        if (painelAberto && painelAberto.aoLado) {
          levarQuadroA(mesaAberta.telas[mesaAberta.telas.length - 1]);
        }
      }
      mesaAberta.pensavaAntes = pensando;

      /* O botão só existe para quem tem tela: num agente de pasta não há
         sistema para abrir, e um botão que não faz nada é pior que nenhum. */
      var sis = SISTEMAS.porId(chave);
      verTela.hidden = !(sis && sis.url && sis.tipo === 'local');

      enviar.disabled = pensando;
      campo.disabled = pensando;
      parar.hidden = !pensando;
      limpar.disabled = pensando;
      /* Só a pasta: o nome do projeto já está no seletor ao lado, e dizer
         duas vezes a mesma coisa come a largura do topo. */
      onde2.textContent = d.pasta || '';
      /* O topo é estreito e o caminho é longo: na tela ele vira
         "C:/Users/…". O título devolve o caminho inteiro a quem passar o
         mouse, que é o jeito de conferir em que pasta a mesa está. */
      onde2.title = d.pasta || '';
      no.dataset.estado = d.estado;
      // só faz sentido oferecer a saída quando ele acabou de propor em planejar
      var ultima = mesaAberta.ultimaDeAgente;
      seguir.hidden = pensando || modo.value !== 'planejar' || !ultima;
      if (!d.tem) {
        enviar.disabled = true;
        onde2.textContent = 'o Claude Code não está instalado nesta máquina';
      }
    }

    function olhar() {
      MESA.estado(chave, mesaAberta && mesaAberta.vistas, projAtual).then(function (d) {
        if (!mesaAberta || mesaAberta.chave !== chave) return;
        /* Com o servidor fora, a mesa continuava com cara de viva: dava
           para escrever e apertar Enviar, e só então vinha o erro. Dizer
           antes poupa a tentativa. A nota dura 8s e a sondagem volta a
           cada 2,5s, então ela fica de pé enquanto o problema durar. */
        if (d && d.fora) { nota(d.motivo); enviar.disabled = true; }
        /* Não religo o botão aqui: o pintar já faz enviar.disabled =
           pensando a cada sondagem que dá certo. Quando o servidor
           voltar, ele restaura sozinho, e duas mãos no mesmo botão
           acabam discordando. */
        pintar(d);
        var espera = d && d.estado === 'pensando' ? 600 : 2500;
        mesaAberta.relogio = setTimeout(olhar, espera);
      });
    }

    pe.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var texto = campo.value.trim();
      if (!texto) return;
      enviar.disabled = true;
      MESA.comandar(chave, {
        texto: texto,
        modo: modo.value,
        dificil: dificil.checked,
        projeto: projAtual,
        agente: { nome: ag.nome, faz: ag.faz, nivel: ag.nivel,
                  classe: ag.classe, skills: ag.skills, sala: salaDe(chave) }
      }).then(function (r) {
        if (!r || !r.ok) {
          enviar.disabled = false;
          escreverLinha(fita, { quem: 'sistema', tipo: 'erro',
            texto: (r && r.motivo) || 'não consegui mandar o comando' });
          fita.scrollTop = fita.scrollHeight;
          return;
        }
        campo.value = '';
      });
    });

    campo.addEventListener('keydown', function (ev) {
      // Enter manda, Shift+Enter quebra linha
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); pe.requestSubmit(); }
    });

    parar.addEventListener('click', function () { MESA.parar(chave, projAtual); });
    /* Apagar e não dizer nada é, numa conversa vazia, idêntico a não
       funcionar: foi exatamente assim que isto apareceu aqui. A nota some
       sozinha depois de oito segundos. */
    var notaFora = null;
    function nota(texto) {
      clearTimeout(notaFora);
      var p = fita.querySelector('.mesao-nota');
      if (!p) { p = novo('p', 'mesao-nota'); fita.insertBefore(p, fita.firstChild); }
      p.textContent = texto;
      notaFora = setTimeout(function () { if (p.parentNode) p.remove(); }, 8000);
    }

    limpar.addEventListener('click', function () {
      limpar.disabled = true;
      MESA.limpar(chave, projAtual).then(function () {
        fita.innerHTML = '';
        mesaAberta.vistas = 0;
        nota('Conversa esquecida. O próximo pedido começa do zero, sem nada do que foi dito antes.');
      }, function (e) {
        nota('Não deu para esquecer a conversa: ' + (e && e.message ? e.message : e));
      }).then(function () { limpar.disabled = false; });
    });

    /* Um pedido montado por outra tela (o Coach, lendo a fila). Mesmo
       princípio do ditado: o texto chega escrito, quem manda é você. Marco
       modoPosto para a primeira pintura não trocar o modo de volta. */
    if (rascunho) {
      campo.value = rascunho;
      modo.value = 'planejar';
      dizerModo();
      mesaAberta.modoPosto = true;
    }

    /* Trocar o projeto é trocar de mesa, não continuar a mesma noutro
       lugar. Por isso limpo a fita e zero as linhas vistas antes de olhar
       de novo: o que está na tela é a conversa do projeto anterior, e
       deixá-la ali por meio segundo faria parecer que o agente lembra de
       um trabalho que ele nunca viu.

       O relógio é cancelado para a sondagem em voo não escrever as linhas
       velhas por cima das novas quando ela voltar. */
    escolhaProj.addEventListener('change', function () {
      projAtual = escolhaProj.value;
      /* Trocar de projeto pode trocar o teto: sair de um projeto que só
         vai até "editar" devolve o "Rodar", e entrar nele tira. */
      montarModos();
      dizerModo();
      if (mesaAberta) {
        clearTimeout(mesaAberta.relogio);
        mesaAberta.vistas = 0;
        mesaAberta.ultimaDeAgente = null;
        mesaAberta.modoPosto = false;
      }
      fita.innerHTML = '';
      onde2.textContent = '';
      olhar();
      campo.focus();
    });

    document.addEventListener('keydown', aoTeclarNaMesa);
    olhar();
    if (rascunho) enviar.focus(); else campo.focus();
  }

  /* ------------------------------------------------ ler o que o agente escreve

     O agente escreve em markdown: **negrito**, listas, `código`, blocos. Em
     texto puro isso vira um amontoado de asteriscos e hifens — e é justamente
     o texto que você lê para decidir se aprova. Então aqui ele é lido.

     Só o que o agente de fato usa, e tudo montado em nós: o texto vem de um
     modelo, e passá-lo por innerHTML deixaria o que ele escreve virar
     marcação nesta página. */

  /** pedaços inline de uma linha: **negrito** e `código` */
  function inline(onde, texto) {
    String(texto == null ? '' : texto)
      .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/)
      .forEach(function (p) {
        if (!p) return;
        if (p.length > 4 && p.slice(0, 2) === '**' && p.slice(-2) === '**') {
          novo('strong', null, null, onde).textContent = p.slice(2, -2);
        } else if (p.length > 2 && p[0] === '`' && p.slice(-1) === '`') {
          novo('code', null, null, onde).textContent = p.slice(1, -1);
        } else {
          onde.appendChild(document.createTextNode(p));
        }
      });
  }

  function escrita(onde, texto) {
    var linhas = String(texto == null ? '' : texto).split('\n');
    var i = 0, lista = null, paragrafo = null;

    function fechar() { lista = null; paragrafo = null; }

    while (i < linhas.length) {
      var l = linhas[i];

      if (/^\s*```/.test(l)) {                      // bloco de código
        fechar();
        var dentro = [];
        i++;
        while (i < linhas.length && !/^\s*```/.test(linhas[i])) dentro.push(linhas[i++]);
        i++;
        novo('code', null, null, novo('pre', 'bloco-codigo', null, onde))
          .textContent = dentro.join('\n');
        continue;
      }

      if (!l.trim()) { fechar(); i++; continue; }   // linha em branco separa

      var cab = l.match(/^\s*#{1,4}\s+(.*)$/);
      if (cab) {
        fechar();
        inline(novo('p', 'escrita-titulo', null, onde), cab[1]);
        i++;
        continue;
      }

      var item = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (item) {
        var ordenada = /^\s*\d/.test(l);
        if (!lista || lista.ordenada !== ordenada) {
          lista = { no: novo(ordenada ? 'ol' : 'ul', 'escrita-lista', null, onde),
                    ordenada: ordenada };
        }
        inline(novo('li', null, null, lista.no), item[1]);
        paragrafo = null;
        i++;
        continue;
      }

      lista = null;
      if (!paragrafo) paragrafo = novo('p', null, null, onde);
      else paragrafo.appendChild(document.createTextNode(' '));
      inline(paragrafo, l);
      i++;
    }
  }

  function escreverLinha(fita, l) {
    if (l.tipo === 'fim') return;
    var d = novo('div', 'fala de-' + l.quem + ' ' + l.tipo, null, fita);
    if (l.tipo === 'ferramenta') {
      novo('span', 'rotulo', null, d).textContent = '⚙';
      novo('code', null, null, d).textContent = l.texto;
    } else if (l.tipo === 'inicio') {
      d.textContent = l.texto;
    } else {
      if (l.quem === 'voce') novo('span', 'rotulo', null, d).textContent = 'você';
      if (l.quem === 'voce') novo('p', null, null, d).textContent = l.texto;
      else escrita(novo('div', 'escrita', null, d), l.texto);
    }
  }

  /** em que sala esse agente senta */
  function salaDe(chave) {
    for (var i = 0; i < SALAS.length; i++) {
      var e = SALAS[i].estacoes || [];
      for (var j = 0; j < e.length; j++) if (e[j][2] === chave) return SALAS[i].nome;
    }
    return null;
  }

  function fecharMesa() {
    if (!mesaAberta) return;
    if (mesaAberta.voz) mesaAberta.voz.parar();   // o microfone não sobrevive ao painel
    clearTimeout(mesaAberta.relogio);
    mesaAberta.no.remove();
    mesaAberta = null;
    document.removeEventListener('keydown', aoTeclarNaMesa);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function aoTeclarNaMesa(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharMesa(); }
  }



  /* ------------------------------------------- falar com a sala inteira

     Mesa por mesa cansa quando o ajuste envolve três ou quatro pessoas. O
     recado é um comando só, que vai para cada agente da sala — cada um na
     sua mesa, na sua pasta e com as suas lições. As entregas caem na fila de
     aprovações como qualquer outra, com a sala no cartão. */

  var recadoAberto = null;        // { sala, no, chaves, estados, relogio }

  /** quem, naquela sala, recebe comando — a cadeira do humano não recebe */
  function agentesDaSala(s) {
    return (s.estacoes || [])
      .map(function (e) { return e[2]; })
      .filter(function (k) { return k && AGENTES[k] && AGENTES[k].classe !== 'humano'; });
  }

  /** onde a mesa daquele agente trabalha, em palavras */
  function projetoDe(chave) {
    var s = SISTEMAS.porId(chave);
    if (s && s.pasta) return s.nome;
    return 'pasta do escritório';
  }

  function blocoRecado(onde, sala) {
    if (!SISTEMAS.temApi()) return;
    var chaves = agentesDaSala(sala);
    if (!chaves.length) return;
    var acoes = novo('div', 'acoes', null, onde);
    botao(acoes, 'Falar com a sala', 'acao principal')
      .addEventListener('click', function () { abrirRecado(sala); });
    novo('p', 'dica-detalhe', null, onde).textContent =
      'O mesmo recado vai para ' + chaves.length +
      (chaves.length === 1 ? ' agente' : ' agentes') + ', cada um na sua mesa.';
  }

  /* O que esta sala está construindo, no alto da conversa.

     O painel embutido já existia — abrirSistema() põe o projeto numa moldura
     dentro do escritório — mas só se chegava nele pela ficha de um agente.
     Falar com a Engenharia e ver o que a Engenharia está fazendo eram dois
     caminhos separados; agora é o mesmo. */
  function blocoProjetos(onde, chaves) {
    var vistos = {}, projetos = [];
    chaves.forEach(function (k) {
      var sis = SISTEMAS.porId(k);
      if (!sis || !sis.nome || vistos[sis.nome]) return;
      vistos[sis.nome] = 1;
      projetos.push(sis);
    });
    if (!projetos.length) return;

    var faixa = novo('div', 'recado-obra', null, onde);
    novo('span', 'recado-obra-rotulo', null, faixa).textContent = 'Em obra';
    projetos.forEach(function (sis) {
      /* Sem endereço não há o que embutir: o agente tem a pasta do projeto,
         mas ninguém disse ao escritório em que porta ele sobe. Mostrar o
         projeto apagado e dizer isso é melhor do que não mostrar nada, que
         pareceria defeito da tela. */
      var temOnde = !!(sis.urlEmbutida || sis.url);
      var b = novo('button', 'obra' + (temOnde ? '' : ' sem-porta'), null, faixa);
      b.type = 'button';
      novo('span', 'luz', null, b).dataset.estado = sis.estado;
      novo('strong', null, null, b).textContent = sis.nome;
      novo('span', null, null, b).textContent = temOnde ? 'ver' : 'sem endereço';
      b.title = temOnde
        ? 'Abrir ' + sis.nome + ' aqui dentro, sem sair do escritório'
        : 'Este projeto não tem endereço no registro. Abra a mesa do agente ' +
          'para dizer em que porta ele sobe.';
      b.addEventListener('click', function () {
        if (!temOnde) { abrirMesa(chaves[0]); return; }
        fecharRecado();
        abrirSistema(sis);
      });
    });
  }

  function abrirRecado(sala) {
    fecharSistema(); fecharMesa(); fecharAprovacoes(); fecharRecado(); fecharSino(); fecharReuniao(); fecharAbaGrande();
    focoAnterior = document.activeElement;

    var chaves = agentesDaSala(sala);
    var no = novo('div', 'mesao recado', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', 'Recado para ' + sala.nome);

    var topo = novo('div', 'mesao-topo', null, no);
    novo('div', 'ponto', { background: sala.cor || '#2E6E64' }, topo);
    novo('strong', null, null, topo).textContent = sala.nome;
    var conta = novo('span', 'endereco', null, topo);
    conta.textContent = chaves.length + (chaves.length === 1 ? ' agente' : ' agentes');
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharRecado);

    blocoProjetos(no, chaves);

    var lista = novo('div', 'recado-lista', null, no);
    var pe = novo('form', 'mesao-pe', null, no);
    var campo = novo('textarea', 'mesao-campo', null, pe);
    campo.rows = 3;
    campo.placeholder = 'O que a ' + sala.nome + ' precisa fazer?';

    var baixo = novo('div', 'mesao-opcoes', null, pe);
    var modo = novo('select', 'mesao-modo', null, baixo);
    MODOS_MESA.forEach(function (m) {
      var o = novo('option', null, null, modo);
      o.value = m[0]; o.textContent = m[1];
    });
    modo.value = 'planejar';          // um recado para a sala começa sempre por propor
    var explica = novo('span', 'mesao-explica', null, baixo);
    function dizerModo() {
      MODOS_MESA.forEach(function (m) { if (m[0] === modo.value) explica.textContent = m[2]; });
    }
    modo.addEventListener('change', dizerModo);
    dizerModo();

    var dificilRot = novo('label', 'mesao-dificil', null, baixo);
    var dificil = novo('input', null, null, dificilRot);
    dificil.type = 'checkbox';
    novo('span', null, null, dificilRot).textContent = 'tarefa difícil';

    /* Em que projeto a sala inteira vai trabalhar. Sem esta escolha o
       recado caía no projeto padrão de cada um — que é o certo quando só
       há um projeto e vira armadilha quando há três: você pediria um
       ajuste no portal do cliente e quatro agentes mexeriam no HUB. */
    var projRecado = null;
    var escolhaProj = novo('select', 'mesao-projeto', null, baixo);
    escolhaProj.setAttribute('aria-label', 'Projeto deste recado');
    (function () {
      var todos = PROJETOS.todos();
      if (!todos.length) { escolhaProj.hidden = true; return; }
      todos.forEach(function (x) {
        var o = novo('option', null, null, escolhaProj);
        o.value = x.id;
        o.textContent = x.nome + (x.empresa ? ' · ' + x.empresa : '');
      });
      /* O projeto que a maior parte da sala já opera: é a aposta menos
         surpreendente, e quem quiser outro troca antes de mandar. */
      var conta = {}, melhor = null;
      chaves.forEach(function (k) {
        var x = PROJETOS.doAgente(k);
        if (!x) return;
        conta[x.id] = (conta[x.id] || 0) + 1;
        if (!melhor || conta[x.id] > conta[melhor]) melhor = x.id;
      });
      escolhaProj.value = melhor || todos[0].id;
      projRecado = escolhaProj.value;
    })();
    escolhaProj.addEventListener('change', function () {
      projRecado = escolhaProj.value;
      pintar();
    });

    var ditar = botao(baixo, 'Ditar', 'acao ditado');
    ditar.hidden = !VOZ.disponivel();
    ditar.title = 'Fala e escreve no campo. Você revisa antes de enviar.';

    var enviar = botao(baixo, 'Enviar para ' + chaves.length, 'acao principal');
    enviar.type = 'submit';

    var voz = VOZ.ligar(ditar, campo, null);
    recadoAberto = { sala: sala, no: no, chaves: chaves, estados: {},
                     relogio: null, voz: voz };
    chaves.forEach(function (k) { recadoAberto.estados[k] = 'parado'; });

    function pintar() {
      if (!recadoAberto) return;
      lista.innerHTML = '';
      chaves.forEach(function (k) {
        var ag = AGENTES[k], e = recadoAberto.estados[k];
        var li = novo('div', 'recado-linha', null, lista);
        li.dataset.estado = e === 'pensando' ? 'pensando' : (/^erro/.test(e) ? 'erro' : e);
        novo('span', 'luz', null, li).dataset.estado = e === 'pensando' ? 'subindo' : 'desligado';
        novo('strong', null, null, li).textContent = ag.nome;
        novo('span', 'apr-chip', null, li).textContent = 'classe ' + ag.classe;
        /* O projeto escolhido vale para todos: a linha diz o mesmo nome em
           todas as pessoas, de propósito — é o recado que tem projeto, não
           cada agente. */
        novo('span', 'recado-projeto', null, li).textContent =
          (PROJETOS.de(projRecado) || {}).nome || projetoDe(k);
        novo('span', 'recado-estado', null, li).textContent =
          e === 'pensando' ? 'trabalhando…'
          : e === 'pronto' ? 'entregou'
          : /^erro/.test(e) ? e
          : 'esperando o recado';
        botao(li, 'Abrir a mesa', 'acao fraca').addEventListener('click', function () {
          var cor = sala.cor;
          var qual = projRecado;
          fecharRecado();
          abrirMesa(k, cor, null, qual);   // na mesa do projeto que recebeu o recado
        });
      });
    }

    function olhar() {
      if (!recadoAberto) return;
      var pendentes = chaves.filter(function (k) { return recadoAberto.estados[k] === 'pensando'; });
      if (!pendentes.length) {
        enviar.disabled = false; campo.disabled = false;
        enviar.textContent = 'Enviar para ' + chaves.length;
        conferirFila();
        return;
      }
      Promise.all(pendentes.map(function (k) {
        // desde bem alto: só queremos o estado, não a conversa inteira
        return MESA.estado(k, 1e9).then(function (d) {
          if (!recadoAberto) return;
          if (d && d.ok && d.estado !== 'pensando') recadoAberto.estados[k] = 'pronto';
        });
      })).then(function () {
        if (!recadoAberto) return;
        pintar();
        recadoAberto.relogio = setTimeout(olhar, 2000);
      });
    }

    pe.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var texto = campo.value.trim();
      if (!texto) return;
      enviar.disabled = true;
      campo.disabled = true;
      enviar.textContent = 'Mandando…';
      chaves.forEach(function (k) {
        var ag = AGENTES[k];
        recadoAberto.estados[k] = 'pensando';
        MESA.comandar(k, {
          texto: texto, modo: modo.value, dificil: dificil.checked,
          projeto: projRecado,
          agente: { nome: ag.nome, faz: ag.faz, nivel: ag.nivel,
                    classe: ag.classe, skills: ag.skills, sala: sala.nome }
        }).then(function (r) {
          if (!recadoAberto) return;
          if (!r || !r.ok) recadoAberto.estados[k] = 'erro: ' + ((r && r.motivo) || 'não consegui mandar');
          pintar();
        });
      });
      pintar();
      clearTimeout(recadoAberto.relogio);
      recadoAberto.relogio = setTimeout(olhar, 1200);
    });

    campo.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); pe.requestSubmit(); }
    });

    pintar();
    campo.focus();
    document.addEventListener('keydown', aoTeclarNoRecado);
  }

  function fecharRecado() {
    if (!recadoAberto) return;
    if (recadoAberto.voz) recadoAberto.voz.parar();
    clearTimeout(recadoAberto.relogio);
    recadoAberto.no.remove();
    recadoAberto = null;
    document.removeEventListener('keydown', aoTeclarNoRecado);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function aoTeclarNoRecado(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharRecado(); }
  }

  /* ------------------------------------------------- a reunião do andar

     Falar com o andar inteiro não é mandar o mesmo recado para vinte e duas
     pessoas: é uma reunião. Cada agente olha a parte do projeto que é dele,
     traz um fato e diz do que precisa de outro; no fim, um briefing junta
     tudo num plano de um minuto. É o desenho do escritório do GFI.

     Fica na ficha da sala de reunião, que é onde uma reunião acontece. */

  var reuniaoAberta = null;    // { no, relogio }

  /** todo mundo sentado no andar que é agente — a sua cadeira não entra */
  function agentesDoAndar() {
    var vistos = {}, fora = [];
    SALAS.forEach(function (s) {
      (s.estacoes || []).forEach(function (e) {
        var k = e[2], ag = AGENTES[k];
        if (!k || !ag || vistos[k] || ag.classe === 'humano') return;
        vistos[k] = 1;
        fora.push({ chave: k, nome: ag.nome, papel: ag.faz || s.nome,
                    sala: s.nome, classe: ag.classe });
      });
    });
    return fora;
  }

  function blocoReuniao(onde, sala) {
    if (sala.id !== 'reuniao' || !SISTEMAS.temApi()) return;
    var equipe = agentesDoAndar();
    var acoes = novo('div', 'acoes', null, onde);
    botao(acoes, 'Reunir o andar', 'acao principal')
      .addEventListener('click', abrirReuniao);
    novo('p', 'dica-detalhe', null, onde).textContent =
      'Os ' + equipe.length + ' agentes do andar olham a própria parte do projeto e ' +
      'trazem um fato cada um. No fim sai um briefing. Cada fala é uma chamada ao ' +
      'Claude e consome a sua cota.';
  }

  function fecharReuniao() {
    if (!reuniaoAberta) return;
    clearInterval(reuniaoAberta.relogio);
    reuniaoAberta.no.remove();
    reuniaoAberta = null;
    document.removeEventListener('keydown', aoTeclarNaReuniao);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function aoTeclarNaReuniao(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharReuniao(); }
  }

  function abrirReuniao() {
    fecharSistema(); fecharMesa(); fecharAprovacoes(); fecharRecado(); fecharSino(); fecharAbaGrande();
    fecharReuniao();
    focoAnterior = document.activeElement;

    var equipe = agentesDoAndar();
    var no = novo('div', 'mesao reuniao', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', 'Reunião do andar');

    var topo = novo('div', 'mesao-topo', null, no);
    novo('div', 'ponto', { background: '#3E6E78' }, topo);
    novo('strong', null, null, topo).textContent = 'Reunião do andar';
    var situacao = novo('span', 'endereco', null, topo);
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    var pararBotao = botao(acoesTopo, 'Encerrar', 'acao fraca');
    pararBotao.hidden = true;
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharReuniao);

    var corpo = novo('div', 'reu-corpo', null, no);

    /* ---- a pauta ---- */
    var abertura = novo('div', 'reu-abertura', null, corpo);
    novo('label', 'reu-rotulo', null, abertura).textContent = 'Pauta';
    var pauta = novo('textarea', 'mesao-campo', null, abertura);
    pauta.rows = 2;
    pauta.placeholder = 'O que esta reunião precisa resolver?';
    var opcoes = novo('div', 'reu-opcoes', null, abertura);
    var segundaRot = novo('label', 'sino-chave', null, opcoes);
    var segunda = novo('input', null, null, segundaRot);
    segunda.type = 'checkbox';
    novo('span', null, null, segundaRot).textContent =
      'segunda rodada (cada um lê os outros e reage — dobra a cota)';
    var comecar = botao(opcoes, 'Reunir os ' + equipe.length, 'acao principal');
    var aviso = novo('p', 'reu-aviso', null, abertura);
    /* Uma reunião de 21 agentes são 22 chamadas ao Claude. No teste, duas
       chamadas custaram US$ 0,80 — a conta inteira passa de oito dólares.
       Isso se diz ANTES do clique, não depois da fatura. */
    aviso.textContent =
      'São ' + (equipe.length + 1) + ' chamadas ao Claude (uma por agente, mais o briefing), ' +
      'na sua cota — perto de US$ ' + (equipe.length * 0.4).toFixed(0) + ' pelo que medi. ' +
      'Nenhum agente altera arquivo na reunião: é conversa, não obra.';

    var lista = novo('div', 'reu-falas', null, corpo);
    var briefing = novo('div', 'reu-briefing', null, corpo);
    briefing.hidden = true;

    reuniaoAberta = { no: no, relogio: null };
    document.addEventListener('keydown', aoTeclarNaReuniao);

    comecar.addEventListener('click', function () {
      comecar.disabled = true;
      comecar.textContent = 'começando…';
      fetch('api/reuniao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equipe: equipe, pauta: pauta.value,
                               rodada2: segunda.checked })
      }).then(function (r) { return r.json(); })
        .then(function (d) {
          if (!reuniaoAberta) return;
          if (!d || !d.ok) {
            comecar.disabled = false;
            comecar.textContent = 'Reunir os ' + equipe.length;
            aviso.textContent = (d && d.motivo) || 'não consegui começar a reunião';
            if (d && d.fora && d.fora.length) {
              aviso.textContent += ' — ' + d.fora.map(function (f) {
                return f.nome + ' (' + f.motivo + ')'; }).join('; ');
            }
            return;
          }
          abertura.hidden = true;
          pararBotao.hidden = false;
          olhar();
        })
        .catch(function () {
          if (!reuniaoAberta) return;
          comecar.disabled = false;
          comecar.textContent = 'Reunir os ' + equipe.length;
          aviso.textContent = 'o escritório não respondeu';
        });
    });

    pararBotao.addEventListener('click', function () {
      pararBotao.disabled = true;
      pararBotao.textContent = 'encerrando…';
      fetch('api/reuniao/parar', { method: 'POST' });
    });

    /* ---- acompanhar ---- */
    function pintar(r) {
      var gasto = r.custo ? ' · US$ ' + r.custo.toFixed(2) : '';
      situacao.textContent = (r.rodando
        ? r.fase + ' · ' + r.falas.length + ' de ' + r.participantes.length
        : (r.fase === 'parada' ? 'ninguém reunido' : r.fase)) + gasto;
      pararBotao.hidden = !r.rodando;

      lista.innerHTML = '';
      var ditas = {};
      r.falas.forEach(function (f) { ditas[f.quem] = f; });
      r.participantes.forEach(function (p) {
        var f = ditas[p.nome];
        var li = novo('div', 'reu-fala', null, lista);
        li.dataset.estado = f ? (f.erro ? 'erro' : 'falou') : (r.rodando ? 'esperando' : 'calou');
        var cab = novo('div', 'reu-fala-topo', null, li);
        novo('strong', null, null, cab).textContent = p.nome;
        novo('span', 'reu-papel', null, cab).textContent = p.sala || '';
        novo('span', 'reu-estado', null, cab).textContent =
          f ? (f.erro ? 'não conseguiu falar' : 'falou')
            : (r.rodando ? 'esperando a vez' : 'não falou');
        if (f && f.texto) escrita(novo('div', 'reu-texto escrita', null, li), f.texto);
        if (f && f.erro)  novo('p', 'reu-erro', null, li).textContent = f.erro;
      });

      if (r.foraDaMesa && r.foraDaMesa.length) {
        var f2 = novo('div', 'reu-fora', null, lista);
        novo('strong', null, null, f2).textContent = 'Fora da mesa';
        r.foraDaMesa.forEach(function (x) {
          novo('span', null, null, f2).textContent = x.nome + ' — ' + x.motivo;
        });
      }

      if (r.briefing) {
        briefing.hidden = false;
        briefing.innerHTML = '';
        novo('h3', null, null, briefing).textContent = 'Briefing';
        escrita(novo('div', 'reu-briefing-texto escrita', null, briefing), r.briefing);
      }
    }

    function olhar() {
      clearInterval(reuniaoAberta.relogio);
      reuniaoAberta.relogio = setInterval(function () {
        if (!reuniaoAberta) return;
        fetch('api/reuniao').then(function (x) { return x.json(); })
          .then(function (d) {
            if (!reuniaoAberta || !d || !d.ok) return;
            pintar(d.reuniao);
            if (!d.reuniao.rodando && d.reuniao.fase !== 'parada') {
              clearInterval(reuniaoAberta.relogio);
            }
          }).catch(function () { /* o escritório pode estar ocupado */ });
      }, 3000);
    }

    /* se já houver uma reunião acontecendo, entra nela em vez de abrir outra */
    fetch('api/reuniao').then(function (x) { return x.json(); })
      .then(function (d) {
        if (!reuniaoAberta || !d || !d.ok) return;
        if (d.reuniao.rodando || d.reuniao.fase === 'encerrada') {
          abertura.hidden = true;
          pintar(d.reuniao);
          if (d.reuniao.rodando) olhar();
        }
      }).catch(function () { /* sem servidor a abertura fica como está */ });
  }

  /* ----------------------------------------------------------- o sino

     De nada adianta um agente entregar às três da tarde se você só descobre
     à noite, ao reabrir a mesa. O sino é por onde o escritório te procura:
     notificação no celular (app ntfy) ou mensagem no seu próprio WhatsApp.

     O texto do aviso sai por servidor de terceiro, e o que estes agentes
     escrevem é o código do seu projeto. Por isso o aviso leva só quem e o
     quê. A resposta fica na mesa, que é local. */

  var sinoAberto = null;

  function fecharSino() {
    if (!sinoAberto) return;
    sinoAberto.no.remove();
    sinoAberto = null;
    document.removeEventListener('keydown', aoTeclarNoSino);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function aoTeclarNoSino(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharSino(); }
  }

  /** uma linha de "ligar/desligar" com explicação embaixo */
  function chave(pai, texto, marcado) {
    var rot = novo('label', 'sino-chave', null, pai);
    var cx = novo('input', null, null, rot);
    cx.type = 'checkbox';
    cx.checked = !!marcado;
    novo('span', null, null, rot).textContent = texto;
    return cx;
  }

  function abrirSino() {
    fecharSistema(); fecharMesa(); fecharAprovacoes(); fecharRecado(); fecharSino(); fecharReuniao(); fecharAbaGrande();
    focoAnterior = document.activeElement;

    var no = novo('div', 'mesao sino', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', 'Avisos no celular');

    var topo = novo('div', 'mesao-topo', null, no);
    novo('strong', null, null, topo).textContent = 'Avisos no celular';
    novo('span', 'endereco', null, topo).textContent = 'o escritório te chama';
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharSino);

    var corpo = novo('div', 'sino-corpo', null, no);
    novo('p', 'sino-nota', null, corpo).textContent =
      'O aviso sai por servidor de terceiro, então leva só quem e o quê — ' +
      '"o Dev de Apps entregou". O que o agente escreveu fica na mesa, que é sua e local.';

    sinoAberto = { no: no };
    document.addEventListener('keydown', aoTeclarNoSino);

    AVISOS.ler().then(function (a) {
      if (!sinoAberto || !a || !a.ok) {
        if (sinoAberto) novo('p', 'sino-nota', null, corpo).textContent =
          'não consegui ler a configuração do sino';
        return;
      }

      /* ---- ntfy ---- */
      var b1 = novo('div', 'sino-bloco', null, corpo);
      novo('h3', null, null, b1).textContent = 'Notificação no celular (ntfy)';
      var passos = novo('ol', 'sino-passos', null, b1);
      novo('li', null, null, passos).textContent =
        'Instale o app ntfy — Play Store ou App Store, gratuito.';
      var li2 = novo('li', null, null, passos);
      li2.appendChild(document.createTextNode('No app, toque em + e assine o tópico: '));
      var top = novo('code', 'sino-topico', null, li2);
      top.textContent = a.ntfy.topico;
      novo('li', null, null, passos).textContent = 'Ligue abaixo e clique em Testar agora.';
      novo('p', 'sino-nota', null, b1).textContent =
        'O tópico é um nome aleatório de propósito: no ntfy, quem souber o nome consegue ler.';
      var cxNtfy = chave(b1, 'Mandar para o celular', a.ntfy.ativo);

      /* ---- WhatsApp ---- */
      var b2 = novo('div', 'sino-bloco', null, corpo);
      novo('h3', null, null, b2).textContent = 'No seu WhatsApp (opcional)';
      novo('p', 'sino-nota', null, b2).textContent =
        'Pelo CallMeBot, gratuito. Do seu celular, mande "I allow callmebot to send me ' +
        'messages" para o número que aparece em callmebot.com/blog/free-api-whatsapp-messages. ' +
        'Ele responde com uma apikey — cole aqui. A mensagem chega do número deles, só para você.';
      var linha = novo('div', 'sino-linha', null, b2);
      var fone = novo('input', 'sino-campo', null, linha);
      fone.placeholder = 'seu número com DDD, ex. 65999999999';
      fone.value = a.whatsapp.fone || '';
      var key = novo('input', 'sino-campo', null, linha);
      key.type = 'password';
      key.placeholder = a.whatsapp.temChave ? 'apikey já guardada' : 'apikey';
      var cxWa = chave(b2, 'Mandar para o meu WhatsApp', a.whatsapp.ativo);

      /* ---- quando chamar ---- */
      var b3 = novo('div', 'sino-bloco', null, corpo);
      novo('h3', null, null, b3).textContent = 'Quando me chamar';
      var cxEnt = chave(b3, 'Quando um agente entrega', a.quando.entrega);
      var cxErr = chave(b3, 'Quando a verificação de um projeto reprova', a.quando.erro);
      var cxReu = chave(b3, 'Quando a reunião do andar termina', a.quando.reuniao);

      /* ---- resumo da manhã ---- */
      var b4 = novo('div', 'sino-bloco', null, corpo);
      novo('h3', null, null, b4).textContent = 'Resumo da manhã';
      var cxRes = chave(b4, 'Todo dia, se houver o que dizer', a.resumo.ativo);
      var linhaH = novo('div', 'sino-linha', null, b4);
      novo('span', 'sino-nota', null, linhaH).textContent = 'às';
      var hora = novo('input', 'sino-hora', null, linhaH);
      hora.type = 'number'; hora.min = 0; hora.max = 23;
      hora.value = a.resumo.hora;
      novo('span', 'sino-nota', null, linhaH).textContent = 'h';

      /* ---- ações ---- */
      var acoes = novo('div', 'sino-acoes', null, corpo);
      var salvar = botao(acoes, 'Salvar', 'acao principal');
      var testar = botao(acoes, 'Testar agora', 'acao');
      var previa = botao(acoes, 'Ver o resumo de hoje', 'acao fraca');
      var recado = novo('p', 'sino-recado', null, corpo);

      function juntar() {
        var c = {
          ntfy: { ativo: cxNtfy.checked },
          whatsapp: { ativo: cxWa.checked, fone: fone.value },
          quando: { entrega: cxEnt.checked, erro: cxErr.checked, reuniao: cxReu.checked },
          resumo: { ativo: cxRes.checked, hora: hora.value }
        };
        if (key.value) c.whatsapp.apikey = key.value;
        return c;
      }

      salvar.addEventListener('click', function () {
        recado.textContent = 'salvando…';
        AVISOS.salvar(juntar()).then(function (d) {
          if (!sinoAberto) return;
          recado.textContent = d && d.ok ? 'Salvo.' : 'não consegui salvar';
          if (d && d.ok) { key.value = ''; key.placeholder = 'apikey já guardada'; }
          pintarSino();
        });
      });

      testar.addEventListener('click', function () {
        recado.textContent = 'mandando…';
        AVISOS.salvar(juntar()).then(function () { return AVISOS.testar(); })
          .then(function (d) {
            if (!sinoAberto) return;
            if (!d || !d.ok) { recado.textContent = 'não consegui mandar'; return; }
            var partes = Object.keys(d.res || {}).map(function (k) {
              return (k === 'ntfy' ? 'celular' : 'WhatsApp') + ': ' +
                     (d.res[k] === 'ok' ? 'enviado' : d.res[k]);
            });
            recado.textContent = partes.length
              ? partes.join(' · ') + '. Confira o celular.'
              : 'nada ligado para testar';
            pintarSino();
          });
      });

      previa.addEventListener('click', function () {
        recado.textContent = 'vendo…';
        AVISOS.resumo().then(function (d) {
          if (!sinoAberto) return;
          recado.textContent = d && d.ok && d.linhas.length
            ? d.linhas.join(' ')
            : 'Hoje não há nada a dizer — o resumo não seria enviado.';
        });
      });

      /* ---- o que já foi mandado ---- */
      if ((a.historico || []).length) {
        var b5 = novo('div', 'sino-bloco', null, corpo);
        novo('h3', null, null, b5).textContent = 'Últimos avisos';
        a.historico.slice(0, 6).forEach(function (h) {
          var li = novo('div', 'sino-historico', null, b5);
          novo('strong', null, null, li).textContent = h.titulo;
          novo('span', 'sino-quando', null, li).textContent =
            new Date(h.quando).toLocaleString('pt-BR');
          novo('span', 'sino-texto', null, li).textContent = h.texto;
        });
      }
    });
  }

  /** o sino só aparece com escritório atrás, e muda de cara quando está ligado */
  function pintarSino() {
    var b = document.getElementById('sino');
    if (!b) return;
    b.hidden = !SISTEMAS.temApi();
    b.classList.toggle('aceso', AVISOS.estaLigado());
  }

  /* ------------------------------------------------- a fila de aprovações

     Toda entrega de agente passa pela fila. A classe de autonomia dele
     decide se ela conclui sozinha ou se fica esperando você: B, D e E
     esperam, e tudo que rodou no modo "rodar" também.

     Sua decisão não morre aqui. Aprovar, pedir ajuste ou descartar vira
     lição, e a lição entra no prompt do próximo comando daquele agente —
     é assim que ele aprende com você, sem treinar modelo nenhum. */

  var CLASSES_FILA = ['A', 'B', 'C', 'D', 'E'];
  var DECIDIDO = {
    aprovada:   ['Aprovada',   'var(--ok)'],
    ajuste:     ['Ajuste pedido', 'var(--subindo)'],
    descartada: ['Descartada', 'var(--caiu)'],
    concluida:  ['Concluiu sozinha', 'var(--off)']
  };

  var filaAberta = null;    // { no, aba, agente, classe, marcadas }

  function quando(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var hoje = new Date();
    var mesmoDia = d.toDateString() === hoje.toDateString();
    var hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return mesmoDia ? hora : (String(d.getDate()).padStart(2, '0') + '/' +
           String(d.getMonth() + 1).padStart(2, '0') + ' ' + hora);
  }

  function abrirAprovacoes() {
    fecharSistema(); fecharMesa(); fecharRecado(); fecharAprovacoes(); fecharSino(); fecharReuniao(); fecharAbaGrande();
    focoAnterior = document.activeElement;

    var no = novo('div', 'mesao fila', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', 'Aprovações');

    var topo = novo('div', 'mesao-topo', null, no);
    novo('strong', null, null, topo).textContent = 'Aprovações';
    var resumoFila = novo('span', 'endereco', null, topo);
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharAprovacoes);

    var barra = novo('div', 'apr-barra', null, no);
    var abas = novo('div', 'apr-abas', null, barra);
    var abaPend = botao(abas, 'Pendentes', 'apr-aba');
    var abaHist = botao(abas, 'Histórico', 'apr-aba');

    var filtroAg = novo('select', 'mesao-modo', null, barra);
    filtroAg.setAttribute('aria-label', 'Filtrar por agente');
    var filtroCl = novo('select', 'mesao-modo', null, barra);
    filtroCl.setAttribute('aria-label', 'Filtrar por classe');
    /* Sem value, o select devolve o texto — e o servidor filtraria por uma
       classe chamada "Toda classe", esvaziando a lista. Vazio é "não filtre". */
    novo('option', null, null, filtroCl).value = '';
    filtroCl.options[0].textContent = 'Toda classe';
    CLASSES_FILA.forEach(function (c) {
      var o = novo('option', null, null, filtroCl);
      o.value = c; o.textContent = 'Classe ' + c;
    });

    var corpoFila = novo('div', 'apr-lista', null, no);
    var lote = novo('div', 'apr-lote', null, no);
    lote.hidden = true;

    filaAberta = { no: no, aba: 'pendente', agente: '', classe: '', marcadas: [] };

    function pintarAbas() {
      abaPend.classList.toggle('aqui', filaAberta.aba === 'pendente');
      abaHist.classList.toggle('aqui', filaAberta.aba === 'historico');
    }
    abaPend.addEventListener('click', function () { filaAberta.aba = 'pendente'; pintarAbas(); carregar(); });
    abaHist.addEventListener('click', function () { filaAberta.aba = 'historico'; pintarAbas(); carregar(); });
    filtroAg.addEventListener('change', function () { filaAberta.agente = filtroAg.value; carregar(); });
    filtroCl.addEventListener('change', function () { filaAberta.classe = filtroCl.value; carregar(); });
    pintarAbas();

    /* Vinha com "monta uma vez só". Só que a primeira carga é a aba
       Pendentes, que fica vazia quando nada espera você — e aí o filtro
       nascia só com "Todo agente" e nunca mais se enchia, nem ao abrir o
       Histórico. Agora cada carga acrescenta quem ainda não está lá. Pôr
       option não mexe na escolha atual. */
    var noFiltro = {};
    function encherFiltroAgentes(entregas) {
      if (!filtroAg.options.length) {
        novo('option', null, null, filtroAg).value = '';
        filtroAg.options[0].textContent = 'Todo agente';
      }
      entregas.forEach(function (e) {
        if (noFiltro[e.agente]) return;
        noFiltro[e.agente] = 1;
        var o = novo('option', null, null, filtroAg);
        o.value = e.agente;
        o.textContent = (AGENTES[e.agente] && AGENTES[e.agente].nome) || e.agente;
      });
    }

    function carregar() {
      filaAberta.marcadas = [];
      APROVACOES.listar({ aba: null, estado: filaAberta.aba,
                          agente: filaAberta.agente, classe: filaAberta.classe })
        .then(function (d) {
          if (!filaAberta || !d || !d.ok) return;
          corpoFila.innerHTML = '';
          encherFiltroAgentes(d.entregas);
          var pend = APROVACOES.quantasEsperam();
          /* O selo da aba também, e é aqui que ele PRECISA ser atualizado.
             Quem o mantém é conferirFila, de 6 em 6 segundos — mas a ronda
             pula enquanto este painel está aberto, de propósito, para não
             redesenhar a lista embaixo de quem está lendo. Só que é aqui
             dentro que você decide: sem esta linha você aprova, o painel
             continua aberto, e a aba fica dizendo que tem entrega esperando
             quando não tem mais. Medido: preso 12,5s e sem sinal de limpar.
             carregar() é o fim dos cinco caminhos de decisão, então uma
             linha aqui cobre aprovar, ajuste e descarte, um e em lote. */
          marcarAba('aprovar', pend || 0);
          resumoFila.textContent = pend ? pend + ' esperando você' : 'nada esperando você';
          abaPend.textContent = 'Pendentes' + (pend ? ' · ' + pend : '');
          if (filaAberta.aba === 'historico') placarNa(corpoFila, d.placar);
          if (!d.entregas.length) {
            novo('p', 'apr-vazio', null, corpoFila).textContent = filaAberta.aba === 'pendente'
              ? 'Nenhuma entrega esperando. O que os agentes de classe A e C concluem sozinhos entra direto no histórico.'
              : 'Nada decidido ainda.';
          }
          d.entregas.forEach(function (e) { cartao(corpoFila, e, carregar); });
          pintarLote(carregar);
          marcarPendentes();
        });
    }

    function pintarLote(recarregar) {
      var n = filaAberta.marcadas.length;
      lote.hidden = !n;
      lote.innerHTML = '';
      if (!n) return;
      novo('span', null, null, lote).textContent = n + (n === 1 ? ' marcada' : ' marcadas');
      botao(lote, 'Aprovar', 'acao principal').addEventListener('click', function () {
        APROVACOES.decidir(filaAberta.marcadas, 'aprovada').then(recarregar);
      });
      botao(lote, 'Descartar', 'acao fraca').addEventListener('click', function () {
        var motivo = prompt('Por que está descartando as ' + n + '?');
        if (!motivo) return;
        APROVACOES.decidir(filaAberta.marcadas, 'descartada', motivo).then(recarregar);
      });
    }
    filaAberta.pintarLote = pintarLote;

    carregar();
    document.addEventListener('keydown', aoTeclarNaFila);
  }

  /** um cartão de entrega: o que você pediu, o que ele entregou, o que fazer */
  /* Classe A e C concluem sozinhas, e é para isso que a classe serve: ninguém
     as barra. Só que então nada do que elas fazem passa pelo seu julgamento —
     elas nunca aprendem nada de você, e o placar fica cego justamente para
     quem mais entrega. Aqui você diz depois, sem ter barrado ninguém. */
  function vereditoNo(onde, e, recarregar) {
    if (e.veredito) {
      var dito = novo('p', 'entrega-selo', null, onde);
      dito.style.setProperty('--cor', e.veredito === 'boa' ? 'var(--ok)' : 'var(--subindo)');
      novo('span', 'apr-chip forte', null, dito).textContent =
        e.veredito === 'boa' ? 'você achou boa' : 'faltou ajuste';
      if (e.motivoVeredito) novo('span', null, null, dito).textContent = e.motivoVeredito;
      /* Um clique só, e o veredito já entra no próximo prompt do agente. Erro
         de clique não pode ser definitivo: dá para trocar. */
      botao(dito, 'mudar', 'acao fraca').addEventListener('click', function () {
        dito.remove();
        e.veredito = '';
        e.motivoVeredito = '';
        vereditoNo(onde, e, recarregar);
      });
      return;
    }
    var acoes = novo('div', 'acoes entrega-acoes', null, onde);
    novo('span', 'entrega-pergunta', null, acoes).textContent = 'ninguém julgou isto ainda:';
    botao(acoes, 'Foi boa').addEventListener('click', function () {
      APROVACOES.avaliar([e.id], 'boa').then(recarregar);
    });
    botao(acoes, 'Faltou ajuste', 'acao fraca').addEventListener('click', function () {
      porQue(onde, 'O que faltou? Ele aplica isso sozinho da próxima vez.', function (txt) {
        APROVACOES.avaliar([e.id], 'ajuste', txt).then(recarregar);
      });
    });
  }

  function cartao(onde, e, recarregar) {
    var ag = AGENTES[e.agente] || {};
    var c = novo('article', 'entrega', null, onde);
    if (e.estado !== 'pendente') c.dataset.decidida = e.estado;

    var cab = novo('header', 'entrega-cab', null, c);
    if (e.estado === 'pendente') {
      var marca = novo('input', null, null, cab);
      marca.type = 'checkbox';
      marca.setAttribute('aria-label', 'Marcar entrega de ' + (ag.nome || e.agente));
      marca.addEventListener('change', function () {
        var i = filaAberta.marcadas.indexOf(e.id);
        if (marca.checked && i < 0) filaAberta.marcadas.push(e.id);
        if (!marca.checked && i >= 0) filaAberta.marcadas.splice(i, 1);
        filaAberta.pintarLote(recarregar);
      });
    }
    novo('strong', null, null, cab).textContent = ag.nome || e.nome || e.agente;
    if (e.sala) novo('span', 'apr-sala', null, cab).textContent = e.sala;
    novo('span', 'apr-chip', null, cab).textContent = 'classe ' + e.classe;
    novo('span', 'apr-chip', null, cab).textContent = e.modo;
    if (e.dificil) novo('span', 'apr-chip', null, cab).textContent = 'difícil';
    if (e.erro) novo('span', 'apr-chip erro', null, cab).textContent = 'deu erro';
    novo('time', 'apr-quando', null, cab).textContent = quando(e.em);

    novo('p', 'entrega-comando', null, c).textContent = e.comando;
    escrita(novo('div', 'entrega-resposta escrita', null, c), e.resposta);

    if (e.ferramentas && e.ferramentas.length) {
      var det = novo('details', 'entrega-ferramentas', null, c);
      novo('summary', null, null, det).textContent =
        e.ferramentas.length + (e.ferramentas.length === 1 ? ' ferramenta' : ' ferramentas');
      var ul = novo('ul', null, null, det);
      e.ferramentas.forEach(function (f) { novo('li', null, null, ul).textContent = f; });
    }

    if (e.estado !== 'pendente') {
      var selo = novo('p', 'entrega-selo', null, c);
      novo('span', 'apr-chip forte', null, selo).textContent = (DECIDIDO[e.estado] || [e.estado])[0];
      selo.style.setProperty('--cor', (DECIDIDO[e.estado] || ['', 'var(--off)'])[1]);
      if (e.motivo) novo('span', null, null, selo).textContent = e.motivo;
      if (e.estado === 'concluida') vereditoNo(c, e, recarregar);
      return;
    }

    var acoes = novo('div', 'acoes entrega-acoes', null, c);
    botao(acoes, 'Aprovar', 'acao principal').addEventListener('click', function () {
      APROVACOES.decidir([e.id], 'aprovada').then(recarregar);
    });
    botao(acoes, 'Pedir ajuste').addEventListener('click', function () {
      porQue(c, 'O que ele deve ajustar? Ele aplica isso sozinho da próxima vez.', function (txt) {
        APROVACOES.decidir([e.id], 'ajuste', txt).then(recarregar);
      });
    });
    botao(acoes, 'Descartar', 'acao fraca').addEventListener('click', function () {
      porQue(c, 'Por que está descartando? Ele evita repetir.', function (txt) {
        APROVACOES.decidir([e.id], 'descartada', txt).then(recarregar);
      });
    });
  }

  /** pede o motivo ali mesmo, no cartão */
  function porQue(cartao, pergunta, pronto) {
    var velho = cartao.querySelector('.entrega-motivo');
    if (velho) velho.remove();
    var f = novo('form', 'entrega-motivo', null, cartao);
    novo('label', null, null, f).textContent = pergunta;
    var campo = novo('textarea', 'mesao-campo', null, f);
    campo.rows = 2;
    var acoes = novo('div', 'acoes', null, f);
    var ok = botao(acoes, 'Enviar', 'acao principal');
    ok.type = 'submit';
    botao(acoes, 'Cancelar', 'acao fraca').addEventListener('click', function () { f.remove(); });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var t = campo.value.trim();
      if (!t) return;
      ok.disabled = true;
      pronto(t);
    });
    campo.focus();
  }

  /* ------------------------------------------------ pedir leitura ao Coach

     O Coach de Agentes existe para ler as suas decisões. Os números já estavam
     nesta tela, e os motivos das recusas já estavam guardados; o que faltava
     era alguém pedir. Então o pedido se monta aqui, com o que a fila sabe, e
     vai escrito na mesa dele — sem mandar. Uma chamada ao modelo custa, e o
     pedido é comprido: você lê antes de soltar. */

  /** "1 decidida", "2 decididas" — o texto é lido por você antes de ir */
  function conta(n, uma, varias) { return n + ' ' + (n === 1 ? uma : varias); }

  function linhaDoPlacar(p) {
    var ag = AGENTES[p.agente] || {};
    var partes = [(ag.nome || p.nome || p.agente) + ' (' + p.agente + ')',
                  'classe ' + (ag.classe || '—') + ' ' + (ag.nivel || ''),
                  conta(p.decididas, 'decidida', 'decididas'),
                  p.aprovadas + ' de primeira',
                  conta(p.ajustes, 'com ajuste', 'com ajuste'),
                  conta(p.descartadas, 'descartada', 'descartadas')];
    if (p.taxa !== null && p.taxa !== undefined) partes.push('taxa ' + p.taxa + '%');
    if (p.concluidas) {
      partes.push(conta(p.concluidas, 'concluída', 'concluídas') + ' sozinha(s)');
      if (p.avaliadas) {
        partes.push('dessas, ' + conta(p.avaliadas, 'julgada', 'julgadas') +
                    ' por você: ' + p.boas + ' boas, nota ' + p.nota + '%');
      }
      if (p.semJulgamento) partes.push(p.semJulgamento + ' ainda sem veredito');
    }
    if (ag.skills) partes.push('skills hoje: ' + ag.skills);
    return '- ' + partes.join(' · ');
  }

  function montarPedidoDoCoach(placar) {
    var erraram = placar.filter(function (p) { return p.ajustes || p.descartadas; });
    return Promise.all(erraram.map(function (p) {
      return APROVACOES.licoes(p.agente).then(
        function (d) { return { p: p, l: (d && d.licoes) || {} }; },
        function () { return { p: p, l: {} }; });
    })).then(function (detalhes) {
      var t = [
        'Você é o Coach de Agentes da SoftHouse. Abaixo está o placar da fila de',
        'aprovações deste escritório: o que cada agente entregou e o que o Bruno',
        'decidiu sobre cada entrega.',
        '',
        'Tudo o que você precisa está escrito aqui. Não abra arquivos do projeto',
        'nem rode comandos: isto é leitura e julgamento, não investigação.',
        '',
        'Responda em três partes curtas:',
        '1. quem está indo bem e pode subir de nível, com o número que sustenta isso;',
        '2. quem precisa de qual skill, citando o motivo da recusa que mostra a falta;',
        '3. uma mudança concreta na ficha de um agente — o que ele faz, ou uma skill —',
        '   em uma ou duas frases, do jeito que a Governança, que cuida das fichas,',
        '   possa aplicar sem ter que adivinhar o resto.',
        '',
        'Se os números forem poucos demais para concluir alguma coisa, diga isso em',
        'vez de inventar recomendação. Preferimos "ainda não dá para saber".',
        '',
        'Duas colunas valem coisas diferentes. "Decididas" são entregas que ficaram',
        'esperando aprovação antes de valer — só classes B, D e E passam por isso.',
        '"Julgadas" são entregas que concluíram sozinhas (classes A e C) e que o',
        'Bruno avaliou depois, no histórico. As duas são julgamento dele; a',
        'diferença é se o agente ficou bloqueado ou não.',
        '',
        '## Placar',
        ''
      ];
      placar.forEach(function (p) { t.push(linhaDoPlacar(p)); });

      var comMotivo = detalhes.filter(function (d) {
        return (d.l.ajustes && d.l.ajustes.length) || (d.l.descartes && d.l.descartes.length);
      });
      if (comMotivo.length) {
        t.push('', '## Por que foram recusadas', '');
        comMotivo.forEach(function (d) {
          var ag = AGENTES[d.p.agente] || {};
          t.push('### ' + (ag.nome || d.p.nome || d.p.agente));
          (d.l.ajustes || []).forEach(function (e) {
            t.push('- pedi ajuste em "' + (e.comando || '(sem comando)') + '" — ' +
                   (e.motivo || 'sem motivo escrito'));
          });
          (d.l.descartes || []).forEach(function (e) {
            t.push('- descartei "' + (e.comando || '(sem comando)') + '" — ' +
                   (e.motivo || 'sem motivo escrito'));
          });
          t.push('');
        });
      } else {
        t.push('', 'Nenhuma entrega foi recusada ainda: não há motivo escrito para ler.');
      }
      return t.join('\n');
    });
  }

  /** melhores caminhos: quem passa de primeira */
  function placarNa(onde, placar) {
    if (!placar || !placar.length) return;
    novo('h3', 'apr-titulo', null, onde).textContent = 'Melhores caminhos';
    var t = novo('table', 'apr-placar', null, onde);
    var tr = novo('tr', null, null, novo('thead', null, null, t));
    ['Agente', 'Decididas', 'De primeira', 'Ajuste', 'Descartada', 'Taxa',
     'Sozinhas', 'Julgadas', 'Nota'].forEach(function (h) {
      novo('th', null, null, tr).textContent = h;
    });
    var tb = novo('tbody', null, null, t);
    placar.forEach(function (p) {
      var l = novo('tr', null, null, tb);
      novo('td', null, null, l).textContent = (AGENTES[p.agente] && AGENTES[p.agente].nome) || p.nome || p.agente;
      novo('td', null, null, l).textContent = p.decididas;
      novo('td', null, null, l).textContent = p.aprovadas;
      novo('td', null, null, l).textContent = p.ajustes;
      novo('td', null, null, l).textContent = p.descartadas;
      novo('td', null, null, l).textContent = p.taxa === null ? '—' : p.taxa + '%';
      novo('td', null, null, l).textContent = p.concluidas;
      var jul = novo('td', null, null, l);
      jul.textContent = p.concluidas ? (p.avaliadas || 0) : '—';
      if (p.semJulgamento) jul.title = p.semJulgamento + ' sem veredito seu';
      novo('td', null, null, l).textContent =
        (p.nota === null || p.nota === undefined) ? '—' : p.nota + '%';
    });

    var pe = novo('div', 'apr-coach', null, onde);
    var b = botao(pe, 'Pedir leitura ao Coach', 'acao principal');
    var nota = novo('span', 'apr-coach-nota', null, pe);
    if (!AGENTES.coach) {
      b.disabled = true;
      nota.textContent = 'o Coach de Agentes não está sentado no andar';
      return;
    }
    nota.textContent = 'abre a mesa dele com o pedido escrito; quem manda é você';
    b.addEventListener('click', function () {
      b.disabled = true;
      b.textContent = 'montando o pedido…';
      montarPedidoDoCoach(placar).then(function (texto) {
        fecharAprovacoes();
        abrirMesa('coach', null, texto);
      }, function () {
        b.disabled = false;
        b.textContent = 'Pedir leitura ao Coach';
        nota.textContent = 'não consegui montar o pedido';
      });
    });
  }

  function fecharAprovacoes() {
    if (!filaAberta) return;
    filaAberta.no.remove();
    filaAberta = null;
    document.removeEventListener('keydown', aoTeclarNaFila);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function aoTeclarNaFila(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharAprovacoes(); }
  }

  /** o "!" na estação de quem tem entrega esperando */
  function baterPonto() {
    pintarRelogio();
    pintarPlacar();
  }

  /* O sino só sabe se está ligado depois de perguntar, e só adianta perguntar
     depois que a API responde — que é mais tarde que o carregamento da página.
     Por isso ele pega carona no mesmo pulso do botão de aprovações. */
  var sinoLido = false;
  function marcarPendentes() {
    if (!sinoLido && SISTEMAS.temApi()) {
      sinoLido = true;
      AVISOS.ler().then(pintarSino);
      montarBarra();            // agora a barra sabe que há conversa para abrir
    }
    pintarSino();
    var total = APROVACOES.quantasEsperam();
    botaoAprovacoes.hidden = !SISTEMAS.temApi();
    contaAprovacoes.textContent = total;
    botaoAprovacoes.classList.toggle('tem', total > 0);
    cena.querySelectorAll('.estacao[data-agente]').forEach(function (b) {
      var n = APROVACOES.quantasEsperam(b.dataset.agente);
      if (n) b.dataset.aval = n; else b.removeAttribute('data-aval');
    });
    pintarBarraViva(acesas);
  }

  /** o que esse agente aprendeu com as suas decisões */
  function blocoLicoes(onde, chave) {
    if (!SISTEMAS.temApi()) return;
    APROVACOES.licoes(chave).then(function (d) {
      if (!d || !d.ok || !onde.isConnected) return;
      var l = d.licoes;
      if (!l.aprovadas.length && !l.ajustes.length && !l.descartes.length) return;
      novo('h4', 'grupo', null, onde).textContent = 'Aprendeu com você';
      var ul = novo('ul', 'licoes', null, onde);
      l.ajustes.forEach(function (e) {
        var li = novo('li', 'ajuste', null, ul);
        novo('span', 'rotulo', null, li).textContent = 'aplica sempre';
        novo('span', null, null, li).textContent = e.motivo;
      });
      l.descartes.forEach(function (e) {
        var li = novo('li', 'descarte', null, ul);
        novo('span', 'rotulo', null, li).textContent = 'evita';
        novo('span', null, null, li).textContent = e.motivo;
      });
      if (l.aprovadas.length) {
        var li = novo('li', 'aprovada', null, ul);
        novo('span', 'rotulo', null, li).textContent = 'aprovadas';
        novo('span', null, null, li).textContent = l.aprovadas.length +
          (l.aprovadas.length === 1 ? ' entrega passou de primeira' : ' entregas passaram de primeira');
      }
    });
  }

  function aoTeclarNoPainel(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharSistema(); }
  }

  /** o monitor de cada estação acende conforme o estado do sistema */
  function pintarMonitores() {
    cena.querySelectorAll('.estacao[data-agente]').forEach(function (b) {
      var s = SISTEMAS.porId(b.dataset.agente);
      if (s) b.dataset.estado = s.estado;
      else b.removeAttribute('data-estado');
    });
  }

  function mostrarEstacao(s, i, e) {
    selecionada = s.id;
    marcar(s.id);
    if (AGENTES[e[2]]) {
      fichaAgente(e[2], s.cor, s.nome + ' · estação ' + (i + 1));
      return;
    }
    fichaAberta = null;
    detalhe.innerHTML = '';
    cabecalho(detalhe, s.cor, 'Estação ' + (i + 1), s.nome);
    linhas(detalhe, [['Situação', 'Vaga'], ['Posição', 'x ' + e[0] + ' · y ' + e[1]]]);
    novo('p', 'dica-detalhe', null, detalhe).textContent =
      'Para sentar alguém aqui, ponha a chave de um agente de AGENTES nesta estação, em js/planta.js.';
  }

  function mostrarDetalhe() {
    fichaAberta = null;
    detalhe.innerHTML = '';
    var s = SALAS.filter(function (x) { return x.id === selecionada; })[0];
    if (!s) {
      novo('p', 'dica-detalhe', null, detalhe).textContent =
        'Clique numa sala da planta, ou na lista, para ver o que tem dentro.';
      return;
    }
    cabecalho(detalhe, s.cor, s.nome, s.grupo === 'setor' ? 'Setor' : 'Área comum');
    var e = estacoesDe(s);
    linhas(detalhe, [
      ['Estações', e.total ? e.total : '—'],
      ['Com agente', e.total ? e.ocupadas + ' de ' + e.total : '—'],
      ['Porta', s.porta ? 'Parede ' + s.porta : 'Sem parede'],
      ['Tamanho', Math.round(s.w / PLANTA.malha) + ' × ' + Math.round(s.h / PLANTA.malha) + ' ladrilhos']
    ]);
    listarAgentes(detalhe, (s.estacoes || []).map(function (x) { return x[2]; }), 'Quem senta aqui', s.cor, s.nome);
    blocoRecado(detalhe, s);
    blocoReuniao(detalhe, s);
  }

  /** Lista de agentes clicáveis; cada um abre a própria ficha. */
  function listarAgentes(onde, chaves, titulo, cor, acima) {
    var validas = chaves.filter(function (k) { return AGENTES[k]; });
    if (!validas.length) return;
    novo('h4', 'grupo', null, onde).textContent = titulo;
    var ul = novo('ul', 'agentes', null, onde);
    validas.forEach(function (k) {
      var b = novo('button', 'agente', null, novo('li', null, null, ul));
      b.type = 'button';
      b.textContent = AGENTES[k].nome;
      b.addEventListener('click', function () { fichaAgente(k, cor, acima); });
    });
  }

  /* ------------------------------------------- a barra dos departamentos

     Um cartão por setor, no alto da página: o nome, quantos sentam ali, e os
     bonecos de quem senta. Clicar no nome abre a conversa com a sala; clicar
     num boneco abre a mesa daquele agente. É a faixa de setores do GFI, com
     a gente desta casa.

     Os bonecos são os MESMOS da planta: a cor da pele e da roupa saem das
     coordenadas da estação, como em pessoa(), então quem você vê no cartão é
     quem você vê sentado lá dentro. */

  var barra = document.getElementById('departamentos');

  /** o bonequinho de frente, com as peças da planta: cabeça, cabelo, tronco */
  function bonecoDe(onde, x, y) {
    var col = novo('div', 'col', null, onde);
    var pele = (x + y) % PELES.length;
    var roupa = (x * 7 + y) % ROUPAS.length;
    var cab = novo('div', 'cabeca', { background: PELES[pele] }, col);
    novo('i', 'cabelo', { background: CABELOS[(pele + roupa) % CABELOS.length] }, cab);
    novo('i', 'olhos', null, cab);
    novo('i', 'gola', null, novo('div', 'tronco', { background: ROUPAS[roupa] }, col));
  }

  /** as estações ocupadas de uma sala, com a posição de cada uma */
  function sentadosDe(s) {
    return (s.estacoes || []).filter(function (e) {
      return e[2] && AGENTES[e[2]] && AGENTES[e[2]].classe !== 'humano';
    });
  }

  function montarBarra() {
    if (!barra) return;
    barra.innerHTML = '';
    var temApi = SISTEMAS.temApi();

    SALAS.filter(function (s) { return s.grupo === 'setor'; }).forEach(function (s) {
      var gente = sentadosDe(s);
      if (!gente.length) return;

      var cartao = novo('div', 'dep', { '--cor': s.cor }, barra);
      cartao.dataset.sala = s.id;

      var nome = novo('button', 'dep-nome', null, cartao);
      nome.type = 'button';
      novo('span', null, null, nome).textContent = s.curto || s.nome;
      novo('small', null, null, nome).textContent =
        gente.length + (temApi ? ' · 💬' : '');
      nome.title = temApi ? 'Falar com a ' + s.nome : s.nome;
      nome.addEventListener('click', function () {
        selecionar(s.id);                   // acende a sala na planta
        if (temApi) abrirRecado(s);         // e abre a conversa
      });

      /* A ação do setor, à mostra. Ela já existia — clicar no nome abre a
         conversa da sala — mas ninguém descobre o que não vê. É o
         "Apurar empresa" do GFI: o verbo daquele setor, escrito. Só
         aparece no setor escolhido, senão vira dez botões na faixa. */
      if (temApi) {
        var acao = novo('button', 'dep-acao', null, cartao);
        acao.type = 'button';
        acao.textContent = 'Falar com a ' + (s.curto || s.nome);
        acao.addEventListener('click', function (ev) {
          ev.stopPropagation();
          selecionar(s.id);
          abrirRecado(s);
        });
      }

      var fila = novo('div', 'dep-gente', null, cartao);
      gente.slice(0, 3).forEach(function (e) {
        var ag = AGENTES[e[2]];
        var b = novo('button', 'dep-av', null, fila);
        b.type = 'button';
        b.dataset.agente = e[2];
        b.title = ag.nome + ' — ' + (ag.faz || s.nome);
        bonecoDe(b, e[0], e[1]);
        b.addEventListener('click', function () {
          selecionar(s.id);
          if (temApi) abrirMesa(e[2], s.cor);
          else fichaAgente(e[2], s.cor, s.nome);
        });
      });
      if (gente.length > 3) {
        novo('span', 'dep-mais', null, fila).textContent = '+' + (gente.length - 3);
      }
    });
    marcarBarra();
  }

  /* A barra não é só um atalho: é o primeiro lugar onde você olha. Então ela
     diz o que está vivo — o boneco de quem está pensando pulsa, e o cartão
     mostra quantas entregas daquela sala esperam o seu aval. Dá para ver o
     andar inteiro sem abrir nada. */
  function pintarBarraViva(quem) {
    if (!barra) return;
    barra.querySelectorAll('.dep').forEach(function (c) {
      var espera = 0;
      c.querySelectorAll('.dep-av').forEach(function (b) {
        var estado = quem && quem[b.dataset.agente];
        if (estado) b.dataset.trabalhando = estado;
        else b.removeAttribute('data-trabalhando');
        espera += APROVACOES.quantasEsperam(b.dataset.agente);
      });
      if (espera) c.dataset.aval = espera; else c.removeAttribute('data-aval');
    });
  }

  /* ------------------------------------------------------- o que é agora

     No lugar da lista repetida: o que a faixa de cima NÃO diz. Ela dá os
     números — 27 na equipe, 2 trabalhando. Esta coluna dá os nomes: quem
     está pensando, em que sala, e quanta coisa espera por você.

     Não abre conversa nova com o servidor. Come da mesma sondagem de seis
     em seis segundos que já acende as mesas no andar. */

  var caixaAgora = null;

  function montarAgora() {
    var p = abas.agora && abas.agora.pane;
    if (!p) return;
    var cab = novo('div', 'pane-cab', null, p);
    novo('h3', null, null, cab).textContent = 'Agora';
    caixaAgora = novo('div', 'agora', null, p);
    pintarAgora({});
  }

  function pintarAgora(quem) {
    if (!caixaAgora) return;
    caixaAgora.textContent = '';
    var chaves = Object.keys(quem || {});

    if (!chaves.length) {
      novo('p', 'agora-vazio', null, caixaAgora).textContent =
        'Ninguém trabalhando. O andar está parado.';
    } else {
      chaves.forEach(function (k) {
        var ag = (typeof AGENTES !== 'undefined' && AGENTES[k]) || null;
        var b = novo('button', 'agora-linha', null, caixaAgora);
        b.type = 'button';
        novo('span', 'agora-pulso', null, b);
        var t = novo('span', 'agora-texto', null, b);
        novo('strong', null, null, t).textContent = ag ? ag.nome : k;
        var sala = salaDe(k);
        novo('small', null, null, t).textContent =
          (quem[k] === 'verificando' ? 'conferindo' : 'pensando') +
          (sala ? ' · ' + sala : '');
        b.addEventListener('click', function () { abrirMesa(k); });
      });
    }

    var esperam = 0;
    try { esperam = APROVACOES.quantasEsperam() || 0; } catch (e) { esperam = 0; }
    if (esperam) {
      var f = novo('button', 'agora-fila', null, caixaAgora);
      f.type = 'button';
      f.textContent = esperam === 1
        ? '1 entrega esperando você'
        : esperam + ' entregas esperando você';
      f.addEventListener('click', function () { abrirAprovacoes(); });
    }
  }

  /** o cartão da sala escolhida fica aceso, como o item da lista lateral */
  function marcarBarra() {
    if (!barra) return;
    barra.querySelectorAll('.dep').forEach(function (c) {
      c.classList.toggle('aceso', c.dataset.sala === selecionada);
    });
  }

  /* ===================================================== painel em abas

     A direita era uma coluna só: lista de salas, ficha e três textos
     fixos empilhados — e o resto das funções espalhado em botões do topo
     e no fim da lista. Para achar um agente era preciso entrar sala por
     sala; são quinze.

     A forma vem do GFI, que já resolveu isto: oito abas, ícone em cima do
     rótulo, quatro por linha. Cada aba é um lugar de trabalho.

     Seis delas só juntam o que já existia. Duas são novas: Equipe, com
     todo mundo num lugar e busca, e Projetos, que é onde o trabalho de
     verdade mora. */

  var abas = {};

  function montarAbas() {
    document.querySelectorAll('.aba').forEach(function (b) {
      var nome = b.dataset.aba;
      var pane = document.getElementById('pane-' + nome);
      if (!pane) return;
      b.type = 'button';
      abas[nome] = { botao: b, pane: pane };
      b.addEventListener('click', function () { escolherAba(nome); });
    });
  }

  function trocarAba(nome) {
    if (!abas[nome]) return;
    Object.keys(abas).forEach(function (k) {
      var a = abas[k], aceso = (k === nome);
      a.botao.classList.toggle('ativa', aceso);
      a.botao.setAttribute('aria-selected', aceso ? 'true' : 'false');
      a.pane.classList.toggle('ativa', aceso);
    });
    pintarAba(nome);
  }

  /* ------------------------------------------------ a aba em tamanho ----

     A coluna tem 340px. A Equipe tem 27 pessoas, a Projetos tem caminhos
     de pasta inteiros, a Entregas tem textos. Nada disso se lê espremido.

     Então a aba abre no painel grande, o mesmo das Aprovações. E não vai
     sozinha: a fileira de abas vai junto, para trocar de aba lá dentro
     sem precisar fechar e abrir de novo. Quem viaja é o embrulho inteiro
     (#corpo-abas), então trocarAba continua o mesmo código, sem saber
     onde está. */

  var abaGrande = null;

  var ROTULOS = { equipe: 'Equipe', projetos: 'Projetos', salas: 'Salas',
                  agora: 'Agora', entregas: 'Entregas', contratar: 'Contratar' };

  function escolherAba(nome) {
    /* Aprovar e Avisos já têm painel inteiro, com filtros e decisão em
       lote. Abrir um painel grande que contém um botão que abre outro
       painel grande seria uma porta para outra porta. */
    if (nome === 'aprovar') { abrirAprovacoes(); return; }
    if (nome === 'avisos') { abrirSino(); return; }
    trocarAba(nome);
    if (abaGrande) tituloAbaGrande(nome);
    else abrirAbaGrande(nome);
  }

  function tituloAbaGrande(nome) {
    if (abaGrande && abaGrande.titulo) {
      abaGrande.titulo.textContent = ROTULOS[nome] || nome;
      abaGrande.no.setAttribute('aria-label', ROTULOS[nome] || nome);
    }
  }

  function abrirAbaGrande(nome) {
    var fileira = document.querySelector('.abas');
    var corpo = document.getElementById('corpo-abas');
    if (!fileira || !corpo) return;
    fecharSistema(); fecharMesa(); fecharRecado(); fecharAprovacoes();
    fecharSino(); fecharReuniao(); fecharAbaGrande();
    focoAnterior = document.activeElement;

    var no = novo('div', 'mesao aba-grande', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');

    var topo = novo('div', 'mesao-topo', null, no);
    var titulo = novo('strong', null, null, topo);
    var acoes = novo('div', 'monitorao-acoes', null, topo);
    botao(acoes, 'Fechar', 'acao').addEventListener('click', fecharAbaGrande);

    /* Guardo onde cada um estava para devolver no mesmo lugar: o painel
       da direita tem a ficha logo abaixo, e um appendChild cego jogaria
       as abas para debaixo dela. */
    abaGrande = { no: no, titulo: titulo,
                  paiF: fileira.parentNode, voltaF: fileira.nextSibling,
                  paiC: corpo.parentNode,   voltaC: corpo.nextSibling };
    no.appendChild(fileira);
    no.appendChild(corpo);
    tituloAbaGrande(nome);
    pintarAba(nome);
  }

  function fecharAbaGrande() {
    if (!abaGrande) return;
    var g = abaGrande;
    abaGrande = null;
    var fileira = document.querySelector('.abas');
    var corpo = document.getElementById('corpo-abas');
    if (fileira) g.paiF.insertBefore(fileira, g.voltaF);
    if (corpo) g.paiC.insertBefore(corpo, g.voltaC);
    g.no.remove();
    trocarAba('agora');
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  /* Só a aba visível é repintada. As outras esperam a vez: repintar as
     oito a cada seis segundos seria trabalho jogado fora, e apagaria o
     que a pessoa escreveu na busca. */
  function pintarAba(nome) {
    if (nome === 'equipe') pintarEquipe();
    else if (nome === 'projetos') pintarProjetos();
    else if (nome === 'aprovar') pintarAprovar();
    else if (nome === 'entregas') pintarEntregas();
    else if (nome === 'avisos') pintarAvisos();
  }

  function abaVisivel() {
    var achou = null;
    Object.keys(abas).forEach(function (k) {
      if (abas[k].pane.classList.contains('ativa')) achou = k;
    });
    return achou;
  }

  /** marca uma aba com um número, como "Aprovar 3" */
  function marcarAba(nome, quantos) {
    var b = abas[nome] && abas[nome].botao;
    if (!b) return;
    var e = b.querySelector('em');
    if (!quantos) { if (e) e.remove(); return; }
    if (!e) { e = novo('em'); b.appendChild(e); }
    e.textContent = quantos;
  }

  /* --------------------------------------------------------- Equipe --- */
  /* Quem senta no andar, lido da própria planta: a verdade de quem
     trabalha aqui são as estações ocupadas, não uma segunda lista que
     alguém teria de lembrar de atualizar. */

  function equipeSentada() {
    var fora = [];
    SALAS.forEach(function (s) {
      (s.estacoes || []).forEach(function (e) {
        if (e[2] && AGENTES[e[2]]) fora.push({ chave: e[2], sala: s.nome, cor: s.cor });
      });
    });
    return fora;
  }

  var buscaEquipe = '', filtroEquipe = 'todos', listaEquipe = null, contaEquipe = null;

  function pintarEquipe() {
    var p = abas.equipe.pane;
    if (!listaEquipe || !p.firstChild) {
      p.textContent = '';
      var cab = novo('div', 'pane-cab', null, p);
      novo('h3', null, null, cab).textContent = 'Equipe';
      contaEquipe = novo('span', null, null, cab);

      var campo = novo('input', 'busca', null, p);
      campo.type = 'search';
      campo.placeholder = 'buscar por nome, função ou sala…';
      campo.setAttribute('aria-label', 'Buscar agente');
      campo.addEventListener('input', function () {
        buscaEquipe = campo.value.trim().toLowerCase();
        encherEquipe();
      });

      var chips = novo('div', 'fichas', null, p);
      [['todos', 'todos'], ['trabalhando', 'trabalhando'], ['parados', 'parados']]
        .forEach(function (c) {
          var f = novo('button', 'ficha' + (c[0] === filtroEquipe ? ' ativa' : ''), null, chips);
          f.type = 'button';
          f.textContent = c[1];
          f.addEventListener('click', function () {
            filtroEquipe = c[0];
            chips.querySelectorAll('.ficha').forEach(function (o) { o.classList.remove('ativa'); });
            f.classList.add('ativa');
            encherEquipe();
          });
        });

      listaEquipe = novo('div', null, null, p);
    }
    encherEquipe();
  }

  function encherEquipe() {
    if (!listaEquipe) return;
    listaEquipe.textContent = '';
    var trabalhando = acesas || {};
    var todos = equipeSentada().filter(function (x) {
      var a = AGENTES[x.chave];
      if (filtroEquipe === 'trabalhando' && !trabalhando[x.chave]) return false;
      if (filtroEquipe === 'parados' && trabalhando[x.chave]) return false;
      if (!buscaEquipe) return true;
      return (a.nome + ' ' + (a.faz || '') + ' ' + x.sala).toLowerCase().indexOf(buscaEquipe) >= 0;
    });

    if (contaEquipe) contaEquipe.textContent = todos.length + (todos.length === 1 ? ' agente' : ' agentes');
    if (!todos.length) {
      novo('p', 'pane-vazio', null, listaEquipe).textContent =
        buscaEquipe ? 'Ninguém com esse nome, função ou sala.' : 'Ninguém aqui.';
      return;
    }

    todos.forEach(function (x) {
      var a = AGENTES[x.chave];
      var b = novo('button', 'agora-linha', null, listaEquipe);
      b.type = 'button';
      if (trabalhando[x.chave]) novo('span', 'agora-pulso', null, b);
      else novo('span', 'ponto', { background: x.cor, flex: 'none' }, b);
      var tx = novo('span', 'agora-texto', null, b);
      novo('strong', null, null, tx).textContent = a.nome;
      novo('small', null, null, tx).textContent =
        (trabalhando[x.chave] ? 'trabalhando · ' : '') + x.sala;
      b.addEventListener('click', function () { fichaAgente(x.chave, x.cor, x.sala); });
    });
  }

  /* ------------------------------------------------------- Projetos --- */
  /* Antes esta aba não lia projeto nenhum: ela agrupava as 26 entradas do
     registro de sistemas pelo caminho da pasta e chamava cada grupo de
     projeto. Por isso o nome era o da pasta ("HUB-2.0"), não havia empresa,
     e não dava para cadastrar o segundo.

     Agora o projeto existe por si, em data/projetos.json. A aba só desenha
     o que está lá, agrupado por empresa — e a casa, que é o próprio
     escritório, fica por último porque não é trabalho de cliente. */

  function pintarProjetos() {
    var p = abas.projetos.pane;
    p.textContent = '';
    var cab = novo('div', 'pane-cab', null, p);
    novo('h3', null, null, cab).textContent = 'Projetos';
    var conta = novo('span', null, null, cab);

    if (!PROJETOS.temApi()) {
      novo('p', 'pane-vazio', null, p).textContent =
        'Os projetos só aparecem com o escritório no ar — é o servidor que ' +
        'conhece as pastas e sabe o que está rodando.';
      return;
    }

    var ondeForm = novo('div', null, null, p);
    var bNovo = botao(cab, 'Novo projeto', 'acao fraca');
    bNovo.addEventListener('click', function () {
      formularioProjeto(ondeForm);
    });

    var corpo = novo('div', null, null, p);
    var relogio = null;

    function desenhar() {
      corpo.textContent = '';
      var grupos = PROJETOS.porEmpresa();
      var todos = PROJETOS.todos();

      /* Enquanto algo está subindo, volto a perguntar. O cartão se desenha
         uma vez e para; um vite leva uns segundos até atender na porta, e
         sem isto o botão ficava "Subindo…" para sempre — o serviço já no ar
         e a tela dizendo que não. Paro assim que ninguém mais está subindo,
         e paro também se a aba foi trocada e este corpo saiu do documento. */
      if (relogio) { clearTimeout(relogio); relogio = null; }
      if (todos.some(function (x) { return x.estado === 'subindo'; })) {
        relogio = setTimeout(function () {
          if (!corpo.isConnected) return;
          PROJETOS.atualizar().then(function () {
            if (corpo.isConnected) desenhar();
          });
        }, 2000);
      }
      var empresas = {};
      todos.forEach(function (x) { if (x.empresa) empresas[x.empresa] = 1; });
      conta.textContent = todos.length + (todos.length === 1 ? ' projeto' : ' projetos') +
        (Object.keys(empresas).length
          ? ' · ' + Object.keys(empresas).length +
            (Object.keys(empresas).length === 1 ? ' empresa' : ' empresas')
          : '');

      if (!todos.length) {
        novo('p', 'pane-vazio', null, corpo).textContent =
          'Nenhum projeto cadastrado. Use "Novo projeto" para apontar uma ' +
          'pasta — ou para criar uma do zero.';
        return;
      }

      grupos.forEach(function (g) {
        novo('h4', 'proj-empresa', null, corpo).textContent = g.titulo;
        g.itens.forEach(function (x) { cartaoProjeto(corpo, x, desenhar); });
      });

      /* Quantas entregas de cada projeto esperam você. Vem da fila, numa
         chamada só, depois que os cartões já estão na tela: é informação
         boa de ter, mas não vale segurar o desenho até ela chegar. */
      APROVACOES.listar({ estado: 'pendente' }).then(function (d) {
        if (!d || !d.ok) return;
        var porProjeto = {};
        (d.entregas || []).forEach(function (e) {
          if (e.projeto) porProjeto[e.projeto] = (porProjeto[e.projeto] || 0) + 1;
        });
        Object.keys(porProjeto).forEach(function (id) {
          var alvo = corpo.querySelector('[data-fila="' + id + '"]');
          if (alvo) alvo.textContent = porProjeto[id] + ' esperando aval';
        });
      });
    }

    desenhar();
  }

  function cartaoProjeto(onde, x, redesenhar) {
    var cartao = novo('div', 'proj', null, onde);

    var topo = novo('div', 'proj-topo', null, cartao);
    novo('strong', 'proj-nome', null, topo).textContent = x.nome;
    var selo = novo('span', 'proj-selo', null, topo);
    if (!x.existe) {
      selo.textContent = 'pasta sumiu';
      selo.className = 'proj-selo ruim';
    } else if (x.temServico) {
      selo.textContent = x.estado === 'no ar' ? 'no ar'
                       : x.estado === 'subindo' ? 'subindo…'
                       : x.estado === 'caiu' ? 'caiu' : 'parado';
      if (x.estado === 'no ar') selo.className = 'proj-selo aceso';
      if (x.estado === 'caiu')  selo.className = 'proj-selo ruim';
    } else if (x.url) {
      /* Roda noutro lugar. Não digo "no ar": daqui não dá para saber, e
         inventar um verde que não foi conferido é pior do que não ter. */
      selo.textContent = 'roda fora';
      selo.title = x.url;
    } else {
      selo.remove();
    }

    novo('div', 'proj-pasta', null, cartao).textContent = x.pasta;
    if (x.sobre) novo('div', 'proj-sobre', null, cartao).textContent = x.sobre;

    var linha = novo('div', 'proj-estado', null, cartao);
    novo('span', null, null, linha).textContent = (x.quem || []).length
      ? x.quem.length + (x.quem.length === 1 ? ' agente trabalha aqui' : ' agentes trabalham aqui')
      : 'nenhum agente trabalha aqui';
    var fila = novo('span', 'proj-fila', null, linha);
    fila.dataset.fila = x.id;

    /* O endereço só interessa para quem roda fora. Quem sobe aqui já diz a
       porta na linha de baixo, e repetir "127.0.0.1:5173" acima dela era
       dizer a mesma coisa duas vezes. */
    if (x.url && !x.temServico) {
      novo('div', 'proj-tela', null, cartao).textContent = x.url;
    }
    if (x.temServico) {
      var tela = novo('div', 'proj-tela', null, cartao);
      novo('span', null, null, tela).textContent =
        'porta ' + x.porta + (x.externo ? ' · subiu por fora' : '');
      if (x.erro) {
        var e = novo('span', 'proj-erro', null, tela);
        e.textContent = x.erro;
      }
    }

    var acoes = novo('div', 'proj-acoes', null, cartao);

    /* Subir e derrubar são do PROJETO. Eram do agente, e como onze agentes
       do HUB carregavam o mesmo serviço havia onze botões para a mesma
       tela — e onze logs para um processo só. */
    if (x.temServico && x.existe) {
      if (x.estado === 'no ar') {
        var ver = botao(acoes, 'Ver a tela', 'acao');
        ver.addEventListener('click', function () { abrirSistema(x, true); });
        var parar = botao(acoes, 'Desligar', 'acao fraca');
        parar.title = 'Derruba a tela e o que sobe antes dela';
        parar.addEventListener('click', function () {
          parar.disabled = true;
          PROJETOS.desligar(x.id).then(function () {
            PROJETOS.atualizar().then(redesenhar);
          });
        });
      } else {
        var subir = botao(acoes, x.estado === 'subindo' ? 'Subindo…' : 'Subir', 'acao');
        subir.disabled = x.estado === 'subindo';
        subir.addEventListener('click', function () {
          subir.disabled = true;
          subir.textContent = 'Subindo…';
          PROJETOS.ligar(x.id).then(function (r) {
            PROJETOS.atualizar().then(redesenhar);
            if (r && !r.ok) alert(r.motivo || 'não consegui subir');
          });
        });
      }
    }

    /* Sem serviço local, mas com endereço: só há o que abrir, não o que
       subir. O escritório não é dono desse processo e não manda nele. */
    if (x.url && !x.temServico) {
      var abrir = botao(acoes, 'Ver a tela', 'acao');
      abrir.addEventListener('click', function () { abrirSistema(x, true); });
    }

    botao(acoes, 'Editar', 'acao fraca').addEventListener('click', function () {
      formularioProjeto(cartao, x, redesenhar);
    });
    if (!x.casa) {
      var tirar = botao(acoes, 'Tirar da lista', 'acao fraca');
      tirar.title = 'Some da lista do escritório. A PASTA não é apagada.';
      tirar.addEventListener('click', function () {
        if (!confirm('Tirar "' + x.nome + '" da lista do escritório?\n\n' +
                     'A pasta ' + x.pasta + ' NÃO é apagada — fica onde está, ' +
                     'com tudo dentro. Só o cadastro some.')) return;
        tirar.disabled = true;
        PROJETOS.remover(x.id).then(function (r) {
          if (!r || !r.ok) { tirar.disabled = false; alert((r && r.motivo) || 'não deu'); return; }
          PROJETOS.atualizar().then(redesenhar);
        });
      });
    }
  }

  /** O cadastro. Em dois tempos quando a pasta não existe: o escritório
      pergunta antes de criar, porque criar pasta na máquina de alguém sem
      avisar é o tipo de coisa que se descobre tarde. */
  function formularioProjeto(onde, editando, depois) {
    var antigo = onde.querySelector('.form-projeto');
    if (antigo) { antigo.remove(); return; }

    var f = novo('form', 'form-projeto', null, onde);
    if (onde.firstChild && !editando) onde.insertBefore(f, onde.firstChild);

    var nome    = campo(f, 'text', 'Nome', editando ? editando.nome : '', null, 'Portal do contador');
    var empresa = campo(f, 'text', 'Empresa', editando ? editando.empresa : '', null, 'GFI');
    var pasta   = campo(f, 'text', 'Pasta', editando ? editando.pasta : '', null, 'C:/Users/voce/meu-projeto');
    var sobre   = campo(f, 'text', 'Sobre', editando ? editando.sobre : '', null, 'uma linha sobre o projeto');
    if (editando) {
      pasta.disabled = true;
      pasta.title = 'A pasta é a identidade do projeto. Para mudá-la, cadastre outro.';
    }

    /* O COMANDO só aparece em "Editar" — subir uma tela aqui é uma segunda
       conversa, e nem todo projeto sobe. Mas o ENDEREÇO entra já no cadastro:
       para um web app do Apps Script, ou qualquer coisa que já está no ar,
       ele é metade do que o projeto é. Pedir depois obrigava a cadastrar e
       voltar em "Editar" só para colar o link. */
    var sv = (editando && editando.servico) || {};
    var comando, args, cwd, porta, abre, limpar, verif, enquadrar, jaRoda, teto, porQue;
    if (!editando) {
      jaRoda = campo(f, 'url', 'Já roda em', '', null,
                     'https://script.google.com/macros/s/…/exec');
      jaRoda.title = 'Opcional. O endereço de algo que já está no ar — um web app do ' +
                     'Apps Script, um site hospedado. Em branco, o projeto é só a pasta.';
    }
    if (editando) {
      novo('h5', 'form-secao', null, f).textContent = 'A tela';
      novo('p', 'form-nota', null, f).textContent =
        'Ou o projeto já roda noutro lugar e basta o endereço, ou o escritório ' +
        'o sobe aqui com um comando. Um ou outro, não os dois.';
      /* O que ele declarou, não o endereço local que o servidor calcula —
         senão o formulário do HUB vinha com "127.0.0.1:5173" escrito aqui e
         recusava salvar, por achar que o projeto roda nos dois lugares. */
      jaRoda = campo(f, 'url', 'Já roda em', editando.rodaFora || '', null,
                     'https://script.google.com/macros/s/…/exec');
      jaRoda.title = 'Para o que o escritório não sobe: um web app do Apps Script, ' +
                     'um sistema hospedado, qualquer coisa que já está no ar.';
      comando = campo(f, 'text',   'Comando', sv.comando || '', null, 'node');
      args    = campo(f, 'text',   'Argumentos', (sv.args || []).join(' '), null,
                      'node_modules/vite/bin/vite.js dev --port 5173');
      cwd     = campo(f, 'text',   'Pasta do comando', sv.cwd || '', null,
                      'em branco = a pasta do projeto');
      porta   = campo(f, 'number', 'Porta', sv.porta || '', null, '5173');
      // muito projeto serve uma landing em / e o sistema noutro caminho
      abre    = campo(f, 'text',   'Abre em', sv.abre || '/', null, '/app');
      /* No Windows o escritório só consegue derrubar à força, e o serviço
         morre sem limpar o que deixou — o vite guarda um lock com o PID e
         na vez seguinte recusa subir por causa de um processo que não
         existe mais. Aqui se diz o que varrer depois de desligar. */
      limpar  = campo(f, 'text',   'Limpar ao desligar', (sv.limpar || []).join(', '), null,
                      'frontend/node_modules/.vite/lock');
      limpar.title = 'Caminhos dentro da pasta do projeto, separados por vírgula.';

      if (sv.antes && sv.antes.comando) {
        /* O que precisa estar no ar antes da tela — no HUB, a API que o
           vite consulta. Mostro, mas não deixo editar aqui: ele carrega
           variáveis de ambiente com segredo de desenvolvimento dentro, e um
           campo de texto nesta tela seria o jeito mais fácil de vazá-las
           sem querer. Quem mexe mexe no arquivo. */
        novo('p', 'form-nota', null, f).textContent =
          'Sobe antes: ' + sv.antes.comando + ' ' + (sv.antes.args || []).join(' ') +
          (sv.antes.porta ? ' (porta ' + sv.antes.porta + ')' : '') +
          (sv.antes.env ? ' · ' + Object.keys(sv.antes.env).length +
                          ' variáveis de ambiente, só no arquivo' : '');
      }

      novo('h5', 'form-secao', null, f).textContent = 'Até onde o agente vai';
      novo('p', 'form-nota', null, f).textContent =
        'O escritório não vê o comando que o agente roda — vê a permissão com ' +
        'que a corrida nasce. Em "editar" ela nasce sem poder rodar comando ' +
        'nenhum, e isso é uma porta fechada, não um aviso.';
      teto = campo(f, 'select', 'Teto de autonomia',
                   editando.modoMax || 'rodar', ['planejar', 'editar', 'rodar']);
      porQue = campo(f, 'text', 'Por quê', editando.porQueTeto || '', null,
                     'aparece na mesa, ao lado do modo');

      novo('h5', 'form-secao', null, f).textContent = 'Depois que um agente mexe';
      verif = campo(f, 'text', 'Verificar com',
                    editando.verificar
                      ? [editando.verificar.comando].concat(editando.verificar.args || []).join(' ')
                      : '',
                    null, 'npm --prefix frontend run check');
      verif.title = 'Quem roda é o escritório, não o agente. Ele só recebe a saída.';

      enquadrar = campo(f, 'select', 'Mostrar a tela',
                        editando.embutir === 'espelho' ? 'espelho'
                        : editando.embutir === false ? 'fora' : 'dentro',
                        ['dentro', 'espelho', 'fora']);
    }

    var recado = novo('p', 'aviso-sistema', null, f);
    recado.hidden = true;

    var acoes = novo('div', 'acoes', null, f);
    var salvar = botao(acoes, editando ? 'Salvar' : 'Cadastrar', 'acao principal');
    salvar.type = 'submit';
    botao(acoes, 'Cancelar', 'acao fraca').addEventListener('click', function (ev) {
      ev.preventDefault(); f.remove();
    });

    function dizer(texto) { recado.hidden = false; recado.textContent = texto; }

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      salvar.disabled = true;
      recado.hidden = true;

      if (editando) {
        /* Três gravações, em fila: a ficha, o serviço e a verificação. Em
           fila e não em paralelo porque todas escrevem o mesmo arquivo, e
           duas escritas ao mesmo tempo perdem uma. A primeira que recusar
           interrompe o resto — melhor salvar nada do que salvar metade. */
        PROJETOS.editar(editando.id, { nome: nome.value, empresa: empresa.value, sobre: sobre.value })
          .then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.motivo) || 'não consegui salvar');
            /* O endereço vai junto da ficha, e antes do serviço: se alguém
               apagou o endereço para dar um comando ao projeto, o servidor
               precisa já ter visto o endereço sair, senão recusa o comando
               dizendo que o projeto roda fora. */
            return PROJETOS.editar(editando.id, { url: jaRoda.value });
          })
          .then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.motivo) || 'não consegui salvar o endereço');
            return PROJETOS.editar(editando.id, {
              modoMax: teto.value, porQueTeto: porQue.value
            });
          })
          .then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.motivo) || 'não consegui salvar o teto');
            return PROJETOS.definirServico(editando.id, {
              comando: comando.value, args: args.value, cwd: cwd.value,
              porta: porta.value, abre: abre.value, limpar: limpar.value
            });
          })
          .then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.motivo) || 'não consegui salvar o serviço');
            return PROJETOS.definirVerificacao(editando.id, verif.value);
          })
          .then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.motivo) || 'não consegui salvar a verificação');
            return PROJETOS.embutir(editando.id, enquadrar.value);
          })
          .then(function () {
            salvar.disabled = false;
            f.remove();
            return Promise.all([PROJETOS.atualizar(), SISTEMAS.atualizar()]);
          })
          .then(function () { if (depois) depois(); else pintarProjetos(); })
          .catch(function (e) { salvar.disabled = false; dizer(e.message); });
        return;
      }

      mandar(false);

      function mandar(criarPasta) {
        PROJETOS.criar({ nome: nome.value, empresa: empresa.value,
                         pasta: pasta.value, sobre: sobre.value,
                         url: jaRoda ? jaRoda.value : '',
                         criarPasta: !!criarPasta }).then(function (r) {
          salvar.disabled = false;
          if (r && r.ok) {
            f.remove();
            PROJETOS.atualizar().then(pintarProjetos);
            return;
          }
          if (r && r.podeCriar) {
            /* A pasta não existe. Ofereço criar, e digo exatamente o que
               vai acontecer — inclusive o git init, que deixa rastro. */
            dizer((r.motivo || '') + ' — quer que eu crie?');
            var jaTem = f.querySelector('.proj-criar');
            if (!jaTem) {
              var b = botao(acoes, 'Criar a pasta e cadastrar', 'acao');
              b.className += ' proj-criar';
              b.addEventListener('click', function (e2) {
                e2.preventDefault();
                b.remove();
                salvar.disabled = true;
                mandar(true);
              });
            }
            return;
          }
          dizer((r && r.motivo) || 'não consegui cadastrar');
        });
      }
    });
  }

  /* ---------------------------------------- Aprovar, Entregas, Avisos --
     Estes três já têm painel próprio, inteiro, com filtros e decisão em
     lote. A aba não os reconstrói: mostra o resumo e abre o painel que
     já existe. Reimplementar ali dentro seria duplicar código bom. */

  function pintarAprovar() {
    var p = abas.aprovar.pane;
    p.textContent = '';
    var cab = novo('div', 'pane-cab', null, p);
    novo('h3', null, null, cab).textContent = 'Esperando você';
    var n = 0;
    try { n = APROVACOES.quantasEsperam() || 0; } catch (e) { n = 0; }
    novo('span', null, null, cab).textContent = n;

    if (!n) {
      novo('p', 'pane-vazio', null, p).textContent =
        'Nada esperando decisão. Entregas de classe B, D e E param aqui ' +
        'antes de valer.';
    } else {
      novo('p', 'pane-vazio', null, p).textContent = n === 1
        ? 'Uma entrega esperando seu sim ou não.'
        : n + ' entregas esperando seu sim ou não.';
    }
    var b = botao(p, 'Abrir a fila', n ? 'acao principal' : 'acao fraca');
    b.addEventListener('click', abrirAprovacoes);
  }

  function pintarEntregas() {
    var p = abas.entregas.pane;
    p.textContent = '';
    var cab = novo('div', 'pane-cab', null, p);
    novo('h3', null, null, cab).textContent = 'Entregas';
    var conta = novo('span', null, null, cab);
    var corpo = novo('div', null, null, p);
    novo('p', 'pane-vazio', null, corpo).textContent = 'Buscando…';

    APROVACOES.listar({ estado: 'historico' }).then(function (d) {
      corpo.textContent = '';
      var lista = (d && d.entregas) || [];
      conta.textContent = lista.length;
      if (!lista.length) {
        novo('p', 'pane-vazio', null, corpo).textContent =
          'Nenhuma entrega ainda. Elas aparecem aqui depois de decididas.';
        return;
      }
      lista.slice(0, 20).forEach(function (e) {
        var l = novo('div', 'entrega', null, corpo);
        var a = AGENTES[e.agente];
        novo('strong', null, null, l).textContent = a ? a.nome : (e.agente || '—');
        novo('small', null, null, l).textContent =
          (e.decisao || e.estado || '') + (e.quando ? ' · ' + quando(e.quando) : '');
        if (e.resumo) novo('p', null, null, l).textContent = e.resumo;
      });
      if (lista.length > 20) {
        novo('p', 'pane-vazio', null, corpo).textContent =
          'Mostrando as 20 mais recentes de ' + lista.length + '.';
      }
    }, function () {
      corpo.textContent = '';
      novo('p', 'pane-vazio', null, corpo).textContent =
        'Não deu para buscar as entregas: o escritório pode estar fora do ar.';
    });
  }

  function pintarAvisos() {
    var p = abas.avisos.pane;
    p.textContent = '';
    var cab = novo('div', 'pane-cab', null, p);
    novo('h3', null, null, cab).textContent = 'Avisos';
    novo('p', 'pane-vazio', null, p).textContent =
      'O sino guarda o que aconteceu enquanto você não estava olhando: ' +
      'entregas, recados e quem terminou.';
    var b = botao(p, 'Abrir os avisos', 'acao fraca');
    b.addEventListener('click', abrirSino);
  }

  function montarPainel() {
    montarAgora();

    /* Os setores voltaram para cá. Quando esta lista vivia sempre aberta
       ao lado da faixa de cima, repetir os dez era ruído puro. Agora ela
       é uma aba, aberta de propósito por quem quer ver as salas: dentro
       dela, a lista completa é o conteúdo, não um eco. */
    [['setor', 'Setores'], ['comum', 'Áreas comuns']].forEach(function (g) {
      novo('h2', 'grupo', null, lista).textContent = g[1];
      SALAS.filter(function (s) { return s.grupo === g[0]; }).forEach(function (s) {
        var b = novo('button', 'item', null, lista);
        b.type = 'button';
        b.dataset.sala = s.id;
        b.setAttribute('aria-pressed', 'false');
        novo('div', 'ponto', { background: s.cor }, b);
        novo('span', null, null, b).textContent = s.nome;
        var e = estacoesDe(s);
        novo('em', null, null, b).textContent = e.total ? e.total + ' est.' : '—';
        b.addEventListener('click', function () { selecionar(s.id); });
      });
    });

    var alvoBanco = (abas.contratar && abas.contratar.pane) || lista;
    novo('h2', 'grupo', null, alvoBanco).textContent = 'Fora do andar';
    var b = novo('button', 'item sobreaviso', null, alvoBanco);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    novo('div', 'ponto vazio', null, b);
    novo('span', null, null, b).textContent = 'Banco de talentos';
    novo('em', null, null, b).textContent = BANCO.length + ' ag.';
    b.addEventListener('click', function () {
      selecionada = null;
      marcar(null);
      b.setAttribute('aria-pressed', 'true');
      fichaAberta = null;
      detalhe.innerHTML = '';
      cabecalho(detalhe, '#9AA2AA', 'Banco de talentos', 'Para contratar');
      novo('p', 'faz', null, detalhe).textContent =
        'Agentes prontos para entrar. Ainda não têm mesa: quando um é contratado, ' +
        'ele ocupa um lugar livre da sala do setor dele.';
      listarAgentes(detalhe, BANCO, 'Disponíveis', '#9AA2AA', 'Banco de talentos');
    });

    var total = 0, ocupadas = 0;
    SALAS.forEach(function (s) {
      var e = estacoesDe(s);
      total += e.total;
      ocupadas += e.ocupadas;
    });
    resumo.textContent = total + ' lugares · ' + ocupadas + ' na equipe · ' +
      BANCO.length + ' no banco de talentos';
  }

  // ---------------------------------------------------------- zoom e arrastar

  var LARGURA = 1560, ALTURA = 820;    // a cena projetada (1556x778), com folga
  var valorZoom = document.getElementById('zoom-valor');
  var zoom = 1, zoomManual = false;

  function aplicarZoom(z) {
    zoom = Math.min(1.8, Math.max(0.25, Math.round(z * 100) / 100));
    palco.style.setProperty('--zoom', zoom);
    caixa.style.width = Math.round(LARGURA * zoom) + 'px';
    caixa.style.height = Math.round(ALTURA * zoom) + 'px';
    /* Centraliza nos dois eixos quando a planta cabe inteira: encostada no
       alto, ela ficava com uma faixa de bege só embaixo. */
    var cabeX = LARGURA * zoom <= palco.clientWidth;
    var sobraY = palco.clientHeight - ALTURA * zoom;
    caixa.style.marginLeft = caixa.style.marginRight = cabeX ? 'auto' : '0';
    caixa.style.marginTop = sobraY > 0 ? Math.round(sobraY / 2) + 'px' : '0';
    valorZoom.textContent = 'Zoom ' + Math.round(zoom * 100) + '%';
  }

  /** Zoom que faz a planta inteira caber no palco — nas duas medidas.
      Olhar só a largura deixava altura sobrando sem ninguém usar. */
  function ajustar() {
    var porLargura = (palco.clientWidth - 24) / LARGURA;
    var porAltura  = (palco.clientHeight - 16) / ALTURA;
    aplicarZoom(Math.min(1.8, porLargura, porAltura));
  }

  function aproximar(d) {
    var meioX = palco.scrollLeft + palco.clientWidth / 2;
    var meioY = palco.scrollTop + palco.clientHeight / 2;
    var antes = zoom;
    zoomManual = true;
    aplicarZoom(zoom + d);
    var f = zoom / antes;
    palco.scrollLeft = meioX * f - palco.clientWidth / 2;
    palco.scrollTop = meioY * f - palco.clientHeight / 2;
  }

  document.getElementById('mais').addEventListener('click', function () { aproximar(0.15); });
  document.getElementById('menos').addEventListener('click', function () { aproximar(-0.15); });
  document.getElementById('ajustar').addEventListener('click', function () {
    zoomManual = false;
    ajustar();
  });
  window.addEventListener('resize', function () { if (!zoomManual) ajustar(); });

  // arrastar para andar pelo andar
  var arrastando = false, arrastou = false, x0, y0, sl0, st0;

  palco.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0) return;
    arrastando = true;
    arrastou = false;
    x0 = ev.clientX; y0 = ev.clientY;
    sl0 = palco.scrollLeft; st0 = palco.scrollTop;
    palco.classList.add('arrastando');
  });

  palco.addEventListener('pointermove', function (ev) {
    if (!arrastando) return;
    var dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (!arrastou && Math.abs(dx) + Math.abs(dy) > 5) arrastou = true;
    if (!arrastou) return;
    ev.preventDefault();
    palco.scrollLeft = sl0 - dx;
    palco.scrollTop = st0 - dy;
  });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
    palco.addEventListener(t, function () {
      arrastando = false;
      palco.classList.remove('arrastando');
      setTimeout(function () { arrastou = false; }, 0);
    });
  });

  // ------------------------------------------------------------------ desenho

  cena.style.width = medida(PLANTA.w);
  cena.style.height = medida(PLANTA.h);
  cena.style.setProperty('--malha', PLANTA.malha + 'px');

  plano('piso', 0, 0, PLANTA.w, PLANTA.h, { background: PLANTA.piso });

  // do fundo para a frente: quem tem x+y menor está mais longe da câmera
  var fila = [];
  SALAS.forEach(function (s) {
    fila.push({ k: s.x + s.y, f: function () { desenharSala(s); } });
  });
  fila.push({ k: DECK.base[0] + DECK.base[1], f: desenharDeck });
  CORREDOR.pessoas.forEach(function (p) {
    fila.push({ k: p[0] + p[1], f: function () { pessoa(p[0], p[1], p[2], p[3]); } });
  });
  CORREDOR.plantas.forEach(function (p) {
    fila.push({ k: p[0] + p[1], f: function () { vegetacao(p[0], p[1]); } });
  });
  fila.sort(function (a, b) { return a.k - b.k; });
  fila.forEach(function (i) { i.f(); });

  SALAS.forEach(placa);   // as placas flutuam acima de tudo

  montarAbas();
  montarPainel();
  montarBarra();
  /* A coluna abre no Agora: cabe nos 340px e diz quem está trabalhando.
     As outras sete são para ler, e ler se faz no painel grande. */
  trocarAba('agora');

  /* Link direto para uma sala: index.html#engenharia abre a conversa dela
     já de cara. Nasceu como atalho da vista 3D, mas vale sozinho — é o
     endereço que se manda para alguém. A conversa depende da API, então
     espera a sondagem responder. */
  (function abrirOQueVeioNoEndereco() {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var sala = SALAS.filter(function (x) { return x.id === id; })[0];
    if (!sala) return;
    selecionar(id);
    var tentativas = 0;
    var relogio = setInterval(function () {
      if (SISTEMAS.temApi()) { clearInterval(relogio); abrirRecado(sala); }
      else if (++tentativas > 20) clearInterval(relogio);   // sem API, fica só na sala
    }, 250);
  }());
  mostrarDetalhe();
  ajustar();

  /* ---------------------------------------------------------- sistemas */
  /* A planta é a mesma com ou sem servidor. Quando há servidor, os monitores
     acendem e a ficha ganha os botões; sem ele, nada disso aparece. */
  var marcaFicha = '';
  SISTEMAS.onChange(function () {
    pintarMonitores();
    // não atropela um formulário sendo preenchido, nem redesenha à toa:
    // a ficha só é refeita quando o estado daquele sistema muda de verdade
    if (detalhe.querySelector('.form-sistema')) return;
    var s = fichaAberta ? SISTEMAS.porId(fichaAberta.chave) : null;
    var marca = fichaAberta ? fichaAberta.chave + '|' + (s ? s.estado : '—') : '';
    if (marca === marcaFicha) return;
    marcaFicha = marca;
    redesenharFicha();
  });
  SISTEMAS.atualizar();
  // de 5 em 5 segundos, para o que caiu ou subiu por fora aparecer sozinho
  setInterval(function () { if (SISTEMAS.temApi()) SISTEMAS.atualizar(); }, 5000);

  /* Os projetos entram cedo porque a mesa precisa deles para montar o
     seletor. E voltam a ser perguntados junto com os sistemas: desde que a
     tela passou a ser do projeto, é o projeto que diz o que está no ar — o
     contador do topo e o selo do cartão leem daqui. O cadastro em si quase
     nunca muda; o que muda é o estado, e esse muda sozinho. */
  PROJETOS.atualizar();
  setInterval(function () { if (PROJETOS.temApi()) PROJETOS.atualizar(); }, 5000);

  /* ------------------------------------------------------------- o sino */
  var botaoSino = document.getElementById('sino');
  if (botaoSino) botaoSino.addEventListener('click', abrirSino);

  /* ------------------------------------------------------- aprovações */
  botaoAprovacoes.addEventListener('click', abrirAprovacoes);
  APROVACOES.onChange(marcarPendentes);

  var marcaFila = -1;
  /* ------------------------------------------------- a barra de cima viva

     Relógio e três contadores. Nenhum deles inventa número: a equipe vem do
     quadro, "trabalhando" vem das mesas acesas e "no ar" vem do registro de
     sistemas, que já é consultado de qualquer jeito. */

  function pintarRelogio() {
    var d = new Date();
    var h = document.getElementById('hora');
    if (h) h.textContent = String(d.getHours()).padStart(2, '0') + ':' +
                           String(d.getMinutes()).padStart(2, '0');
  }

  function porNumero(id, n) {
    var e = document.getElementById(id);
    if (e && e.textContent !== String(n)) e.textContent = n;
  }

  function pintarPlacar() {
    /* Quem senta no andar, não o quadro inteiro: o banco de talentos tem
       agente que ainda não tem cadeira, e contá-lo aqui inflava o número. */
    var sentados = 0;
    SALAS.forEach(function (s) { sentados += estacoesDe(s).ocupadas; });
    porNumero('c-equipe', sentados);

    /* Sem escritório atrás — a planta publicada, por exemplo — estes dois não
       têm resposta. Zero ali seria mentira: diria "ninguém trabalhando" onde
       o certo é "daqui não dá para saber". */
    if (!SISTEMAS.temApi()) {
      porNumero('c-trabalhando', '—');
      porNumero('c-sistemas', '—');
      return;
    }

    /* Conto TELAS no ar, não agentes. A tela passou a ser do projeto: vinte
       e cinco agentes do HUB apontam para o mesmo vite, e somar por agente
       dizia "25 no ar" com um único serviço de pé. Conto por projeto, e os
       sistemas web — que não são de projeto nenhum — uma vez cada. */
    var noAr = 0;
    PROJETOS.todos().forEach(function (x) {
      if (x.estado === 'no ar') noAr++;
    });
    SISTEMAS.todos().forEach(function (s) {
      if (s.estado === 'web') noAr++;
    });
    porNumero('c-sistemas', noAr);

    fetch('api/mesas', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        porNumero('c-trabalhando', d.trabalhando || 0);
        acenderQuemTrabalha(d.quem || {});
        pintarBarraViva(d.quem || {});
        pintarAgora(d.quem || {});
        if (abaVisivel() === 'equipe') encherEquipe();
      })
      .catch(function () { /* escritório fora do ar: o número fica como estava */ });
  }

  /* ------------------------------------------- quem está trabalhando agora

     O número no topo diz quantos; o andar diz quais. A mesa do agente acende
     enquanto ele pensa e apaga quando entrega — é a mesma ideia do escritório
     do GFI, onde a mesa ocupada brilha mais que o dobro das outras. Assim dá
     para abrir a planta e ver o trabalho acontecendo, sem abrir mesa nenhuma. */

  var acesas = {};              // chave -> estado, para só mexer no que mudou

  function acenderQuemTrabalha(quem) {
    // apaga quem parou
    Object.keys(acesas).forEach(function (k) {
      if (quem[k]) return;
      cena.querySelectorAll('.estacao[data-agente="' + k + '"]').forEach(function (b) {
        b.removeAttribute('data-trabalhando');
      });
    });
    // acende quem começou, ou mudou de pensar para verificar
    Object.keys(quem).forEach(function (k) {
      if (acesas[k] === quem[k]) return;
      cena.querySelectorAll('.estacao[data-agente="' + k + '"]').forEach(function (b) {
        b.dataset.trabalhando = quem[k];
      });
    });
    acesas = quem;
  }

  function conferirFila() {
    if (!SISTEMAS.temApi()) return;
    APROVACOES.listar({ estado: 'pendente' }).then(function () {
      marcarPendentes();
      try { marcarAba('aprovar', APROVACOES.quantasEsperam() || 0); } catch (e) {}
      if (abaVisivel() === 'aprovar') pintarAprovar();
      // a ficha só é refeita quando o número de pendentes muda de verdade:
      // redesenhar à toa atropelaria quem está lendo ou digitando nela
      var agora = APROVACOES.quantasEsperam();
      if (agora === marcaFila) return;
      marcaFila = agora;
      if (fichaAberta && !detalhe.querySelector('.form-sistema')) redesenharFicha();
    });
  }
  setTimeout(conferirFila, 400);
  setInterval(function () { if (!filaAberta) conferirFila(); }, 6000);

  /* O relógio bate de minuto em minuto; os contadores a cada seis segundos,
     na mesma batida da fila, para não multiplicar conversa com o servidor. */
  baterPonto();
  setInterval(pintarRelogio, 20000);
  setInterval(pintarPlacar, 6000);
  SISTEMAS.onChange(pintarPlacar);
})();
