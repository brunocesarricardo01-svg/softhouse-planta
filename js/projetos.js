/* ===========================================================
   projetos.js — os projetos do escritório, do lado da tela.

   Um projeto é um trabalho com nome próprio, de uma empresa, numa pasta.
   Antes isto não existia: a aba agrupava as entradas do registro de
   sistemas pelo caminho e chamava o resultado de projeto. Por isso o nome
   era o da pasta, não havia empresa, e não dava para ter dois.

   O time continua sendo da casa. Todos os agentes atendem qualquer
   projeto; o projeto se escolhe na mesa, na hora do comando.
   =========================================================== */
var PROJETOS = (function () {

  var lista = [];
  var temApi = false;

  function pedir(url, opcoes) {
    return fetch(url, opcoes)
      .then(function (r) {
        return r.json().catch(function () {
          return { ok: false, motivo: 'o escritório respondeu algo que não é '
                   + 'resposta (HTTP ' + r.status + ')' };
        });
      })
      .catch(function () {
        return { ok: false, fora: true, motivo: 'o escritório não está no ar: '
                 + 'reabra o SoftHouse e tente de novo.' };
      });
  }

  function post(url, corpo, metodo) {
    return pedir(url, {
      method: metodo || 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo || {})
    });
  }

  function atualizar() {
    return pedir('api/projetos').then(function (d) {
      if (d && d.ok && Array.isArray(d.projetos)) {
        lista = d.projetos;
        temApi = true;
      }
      return lista;
    });
  }

  /* Por empresa, na ordem que o servidor já devolveu (empresa, depois nome,
     com a casa por último). Quem não tem empresa cai num grupo só, no fim
     dos nomeados — ainda é um projeto de verdade, só não foi batizado. */
  function porEmpresa() {
    var grupos = [], indice = {};
    lista.forEach(function (p) {
      var chave = p.casa ? '\u0000casa' : (p.empresa || '\u0000sem');
      if (!indice[chave]) {
        indice[chave] = { chave: chave, itens: [],
                          titulo: p.casa ? 'Casa' : (p.empresa || 'Sem empresa') };
        grupos.push(indice[chave]);
      }
      indice[chave].itens.push(p);
    });
    return grupos;
  }

  return {
    atualizar: atualizar,
    todos: function () { return lista.slice(); },
    porEmpresa: porEmpresa,
    temApi: function () { return temApi; },
    quantos: function () { return lista.length; },

    de: function (id) {
      for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
      return null;
    },

    /** o projeto onde aquele agente já trabalhava: é o que a mesa abre
        quando você ainda não escolheu nenhum */
    doAgente: function (chave) {
      for (var i = 0; i < lista.length; i++) {
        if ((lista[i].quem || []).indexOf(chave) >= 0) return lista[i];
      }
      return lista[0] || null;
    },

    /** dados: { nome, empresa, pasta, sobre, criarPasta } */
    criar: function (dados) { return post('api/projetos', dados); },
    editar: function (id, dados) { return post('api/projetos/' + id, dados); },
    remover: function (id) { return pedir('api/projetos/' + id, { method: 'DELETE' }); },

    /* O serviço é do projeto, não do agente. Antes onze agentes do HUB
       guardavam onze cópias idênticas do mesmo vite — e onze botões para
       subir a mesma tela. Agora é um só, e quem sobe é o projeto. */

    /** dados: { comando, args, porta, abre, cwd, antes }. Sem comando, tira. */
    definirServico: function (id, dados) { return post('api/projetos/' + id + '/servico', dados); },
    /** uma linha: "npm --prefix frontend run check". Vazio tira. */
    definirVerificacao: function (id, comando) {
      return post('api/projetos/' + id + '/verificar', { comando: comando });
    },
    /** 'dentro' | 'espelho' | 'fora' */
    embutir: function (id, modo) { return post('api/projetos/' + id + '/embutir', { modo: modo }); },

    ligar: function (id) { return post('api/projetos/' + id + '/ligar'); },
    desligar: function (id) { return post('api/projetos/' + id + '/desligar'); },
    log: function (id, n) { return pedir('api/projetos/' + id + '/log?n=' + (n || 120)); }
  };
})();
