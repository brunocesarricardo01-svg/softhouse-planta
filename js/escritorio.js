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

  /** o formulário de cadastro: vira uma entrada em data/sistemas.json */
  function formularioSistema(onde, chave, tipoInicial) {
    var ag = AGENTES[chave];
    var antigo = onde.querySelector('.form-sistema');
    if (antigo) antigo.remove();

    var f = novo('form', 'form-sistema', null, onde);
    var tipo = campo(f, 'select', 'Tipo', tipoInicial || 'local', ['local', 'pasta', 'web']);
    var nome = campo(f, 'text', 'Nome', ag.nome);
    var url  = campo(f, 'url', 'Endereço', '', null, 'https://…');
    var pasta   = campo(f, 'text',   'Pasta',   '', null, 'C:/projetos/meu-sistema');
    var comando = campo(f, 'text',   'Comando', 'npm');
    var args    = campo(f, 'text',   'Argumentos', 'run dev');
    var porta   = campo(f, 'number', 'Porta',   '4401');
    // muito projeto serve uma landing em / e o sistema noutro caminho
    var abre    = campo(f, 'text',   'Abre em', '/', null, '/app');
    var verif   = campo(f, 'text',   'Verificar com', '', null, 'npm --prefix frontend run check');
    var sobre   = campo(f, 'text',   'Sobre',   ag.faz);

    function trocar() {
      var t = tipo.value;
      url.closest('label').hidden = t !== 'web';
      pasta.closest('label').hidden = t === 'web';          // pasta serve a 'local' e a 'pasta'
      [comando, args, porta, abre].forEach(function (c) {
        c.closest('label').hidden = t !== 'local';          // só quem é serviço sobe
      });
      verif.closest('label').hidden = t === 'web';          // verificar precisa de pasta
    }
    tipo.addEventListener('change', trocar);
    trocar();

    var acoes = novo('div', 'acoes', null, f);
    var salvar = botao(acoes, 'Cadastrar', 'acao principal');
    salvar.type = 'submit';
    botao(acoes, 'Cancelar', 'acao fraca')
      .addEventListener('click', function () { redesenharFicha(); });

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      salvar.disabled = true;
      SISTEMAS.cadastrar({
        id: chave, tipo: tipo.value, nome: nome.value, url: url.value,
        pasta: pasta.value, comando: comando.value, args: args.value,
        porta: porta.value, abre: abre.value, sobre: sobre.value,
        verificar: verif.value
      }).then(function (r) {
        salvar.disabled = false;
        if (!r || !r.ok) { avisoSistema(f, (r && r.motivo) || 'não consegui cadastrar'); return; }
        // sai da frente antes de atualizar: enquanto o formulário está na
        // tela, a ficha não é redesenhada (para não atropelar quem digita)
        f.remove();
        SISTEMAS.atualizar().then(redesenharFicha);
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
        op.textContent = { 'local': 'local (o escritório sobe)',
                           'pasta': 'pasta (só o projeto, sem subir nada)',
                           'web':   'web (só abre o endereço)' }[o] || o;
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

  function abrirSistema(s) {
    if (!s) return;
    fecharMesa();
    if (s.embutir === false) { window.open(s.url, '_blank', 'noopener'); return; }
    var alvo = s.urlEmbutida || s.url;
    if (!alvo) return;

    var voltarPara = painelAberto ? focoAnterior : document.activeElement;
    fecharSistema();
    focoAnterior = voltarPara;

    var no = novo('div', 'monitorao', null, cenario);
    no.setAttribute('role', 'dialog');
    no.setAttribute('aria-modal', 'true');
    no.setAttribute('aria-label', s.nome);

    var topo = novo('div', 'monitorao-topo', null, no);
    novo('span', 'luz', null, topo).dataset.estado = s.estado;
    novo('strong', null, null, topo).textContent = s.nome;
    novo('span', 'endereco', null, topo).textContent =
      (s.urlEmbutida ? 'pelo espelho · ' : '') + (s.url || '');

    var acoes = novo('div', 'monitorao-acoes', null, topo);
    var esp = botao(acoes, s.embutir === 'espelho' ? 'Sem espelho' : 'Pelo espelho', 'acao fraca');
    esp.title = 'Use o espelho quando o painel não aparecer aqui dentro';
    esp.addEventListener('click', function () {
      esp.disabled = true;
      SISTEMAS.embutir(s.id, s.embutir === 'espelho' ? 'dentro' : 'espelho')
        .then(SISTEMAS.atualizar)
        .then(function () { abrirSistema(SISTEMAS.porId(s.id)); });
    });
    botao(acoes, 'Abrir fora', 'acao fraca').addEventListener('click', function () {
      window.open(s.url, '_blank', 'noopener');
    });
    botao(acoes, 'Fechar', 'acao').addEventListener('click', fecharSistema);

    var quadro = novo('iframe', 'monitorao-quadro', null, no);
    quadro.title = s.nome;
    quadro.src = alvo;

    if (s.embutir !== 'espelho') {
      novo('p', 'monitorao-dica', null, no).textContent =
        'Quadro em branco? Esse sistema recusa iframe — tente "Pelo espelho".';
    }

    painelAberto = { id: s.id, no: no };
    document.addEventListener('keydown', aoTeclarNoPainel);
    acoes.lastChild.focus();
  }

  function fecharSistema() {
    if (!painelAberto) return;
    painelAberto.no.remove();
    painelAberto = null;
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

  function abrirMesa(chave, cor) {
    var ag = AGENTES[chave];
    if (!ag) return;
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
    var onde2 = novo('span', 'endereco', null, topo);
    var acoesTopo = novo('div', 'monitorao-acoes', null, topo);
    var limpar = botao(acoesTopo, 'Recomeçar', 'acao fraca');
    limpar.title = 'Esquece a conversa e começa uma sessão nova';
    botao(acoesTopo, 'Fechar', 'acao').addEventListener('click', fecharMesa);

    var fita = novo('div', 'mesao-fita', null, no);

    var pe = novo('form', 'mesao-pe', null, no);
    var campo = novo('textarea', 'mesao-campo', null, pe);
    campo.rows = 3;
    campo.placeholder = 'O que você quer que ' + ag.nome + ' faça?';
    campo.setAttribute('aria-label', 'Comando para ' + ag.nome);

    var baixo = novo('div', 'mesao-opcoes', null, pe);
    var modo = novo('select', 'mesao-modo', null, baixo);
    modo.setAttribute('aria-label', 'O quanto o agente pode fazer');
    MODOS_MESA.forEach(function (m) {
      var o = novo('option', null, null, modo);
      o.value = m[0]; o.textContent = m[1];
    });
    // classe C é operacional reversível: já nasce podendo editar
    /* Começo pela classe; se já houve conversa, o modo dela manda (vem em
       pintar). Reabrir sempre em "planejar" fazia a pessoa responder "pode
       seguir" a um agente que continuava sem poder mexer em nada. */
    modo.value = ag.classe === 'C' ? 'editar' : 'planejar';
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
                   modoPosto: false, ultimaDeAgente: false, voz: voz };

    function pintar(d) {
      if (!d || !d.ok) return;
      (d.linhas || []).forEach(function (l) {
        escreverLinha(fita, l);
        if (l.quem === 'agente' && l.tipo === 'texto') mesaAberta.ultimaDeAgente = true;
        if (l.quem === 'voce') mesaAberta.ultimaDeAgente = false;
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
      enviar.disabled = pensando;
      campo.disabled = pensando;
      parar.hidden = !pensando;
      limpar.disabled = pensando;
      onde2.textContent = (d.projeto ? d.projeto + ' · ' : '') + (d.pasta || '');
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
      MESA.estado(chave, mesaAberta && mesaAberta.vistas).then(function (d) {
        if (!mesaAberta || mesaAberta.chave !== chave) return;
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

    parar.addEventListener('click', function () { MESA.parar(chave); });
    limpar.addEventListener('click', function () {
      MESA.limpar(chave).then(function () {
        fita.innerHTML = '';
        mesaAberta.vistas = 0;
      });
    });

    document.addEventListener('keydown', aoTeclarNaMesa);
    olhar();
    campo.focus();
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
      novo('p', null, null, d).textContent = l.texto;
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

  function abrirRecado(sala) {
    fecharSistema(); fecharMesa(); fecharAprovacoes(); fecharRecado();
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
        novo('span', 'recado-projeto', null, li).textContent = projetoDe(k);
        novo('span', 'recado-estado', null, li).textContent =
          e === 'pensando' ? 'trabalhando…'
          : e === 'pronto' ? 'entregou'
          : /^erro/.test(e) ? e
          : 'esperando o recado';
        botao(li, 'Abrir a mesa', 'acao fraca').addEventListener('click', function () {
          var cor = sala.cor;
          fecharRecado();
          abrirMesa(k, cor);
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
    fecharSistema(); fecharMesa(); fecharRecado(); fecharAprovacoes();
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
    novo('option', null, null, filtroCl).textContent = 'Toda classe';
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

    function encherFiltroAgentes(entregas) {
      if (filtroAg.options.length) return;             // monta uma vez só
      novo('option', null, null, filtroAg).textContent = 'Todo agente';
      var vistos = {};
      entregas.forEach(function (e) {
        if (vistos[e.agente]) return;
        vistos[e.agente] = 1;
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
    novo('p', 'entrega-resposta', null, c).textContent = e.resposta;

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

  /** melhores caminhos: quem passa de primeira */
  function placarNa(onde, placar) {
    if (!placar || !placar.length) return;
    novo('h3', 'apr-titulo', null, onde).textContent = 'Melhores caminhos';
    var t = novo('table', 'apr-placar', null, onde);
    var tr = novo('tr', null, null, novo('thead', null, null, t));
    ['Agente', 'Decididas', 'De primeira', 'Ajuste', 'Descartada', 'Taxa'].forEach(function (h) {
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

  function marcarPendentes() {
    var total = APROVACOES.quantasEsperam();
    botaoAprovacoes.hidden = !SISTEMAS.temApi();
    contaAprovacoes.textContent = total;
    botaoAprovacoes.classList.toggle('tem', total > 0);
    cena.querySelectorAll('.estacao[data-agente]').forEach(function (b) {
      var n = APROVACOES.quantasEsperam(b.dataset.agente);
      if (n) b.dataset.aval = n; else b.removeAttribute('data-aval');
    });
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

  function montarPainel() {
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

    novo('h2', 'grupo', null, lista).textContent = 'Fora do andar';
    var b = novo('button', 'item sobreaviso', null, lista);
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

  montarPainel();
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

    var noAr = 0;
    SISTEMAS.todos().forEach(function (s) {
      if (s.estado === 'no ar' || s.estado === 'web') noAr++;
    });
    porNumero('c-sistemas', noAr);

    fetch('api/mesas', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) porNumero('c-trabalhando', d.trabalhando || 0); })
      .catch(function () { /* escritório fora do ar: o número fica como estava */ });
  }

  function conferirFila() {
    if (!SISTEMAS.temApi()) return;
    APROVACOES.listar({ estado: 'pendente' }).then(function () {
      marcarPendentes();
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
