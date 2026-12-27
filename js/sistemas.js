/* ===========================================================
   sistemas.js — a ponte entre a estação e o sistema que o agente opera.

   Cada agente pode ter um sistema no registro (data/sistemas.json), na
   mesma chave que ele tem em planta.js. Clicando na estação, a ficha
   mostra o estado desse sistema e os botões de ligar, desligar e abrir.

   Se a página for aberta sem o servidor (duplo clique no index.html, ou
   um servidor estático qualquer), a API não responde: a planta continua
   funcionando inteira, só sem os botões. É de propósito.
   =========================================================== */
var SISTEMAS = (function () {

  var lista = [];          // último estado vindo do servidor
  var temApi = false;      // a API respondeu alguma vez?
  var aoMudar = [];

  function porId(id) {
    for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
    return null;
  }

  function avisar() {
    aoMudar.forEach(function (f) { try { f(); } catch (e) { /* ignora */ } });
  }

  /** busca o estado de todos os sistemas. Nunca rejeita: sem API, lista vazia. */
  var jaRespondeu = false;   // o servidor já respondeu alguma vez nesta página?

  function atualizar() {
    return fetch('api/sistemas', { headers: { 'Accept': 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        lista = Array.isArray(d) ? d : [];
        temApi = true;
        jaRespondeu = true;
      })
      .catch(function () {
        /* Esquecer tudo numa busca que falhou é perigoso: o escritório
           reiniciando por cinco segundos fazia a página concluir que nenhum
           agente tinha projeto — e quem perguntasse "já tem?" recebia não.
           Só zera quem nunca teve servidor atrás (página estática, file://).
           Quem já teve guarda o que sabia: a próxima busca corrige. */
        if (!jaRespondeu) { lista = []; temApi = false; }
      })
      .then(function () {
        avisar();
        return lista;
      });
  }

  function post(caminho, corpo) {
    return fetch(caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo || {})
    }).then(function (r) { return r.json(); })
      .catch(function (e) { return { ok: false, motivo: e.message }; });
  }

  /** espera a porta responder depois de mandar ligar */
  function esperarSubir(id, segundos) {
    var ate = Date.now() + (segundos || 60) * 1000;
    function volta() {
      if (Date.now() > ate) return Promise.resolve(false);
      return new Promise(function (r) { setTimeout(r, 1200); })
        .then(atualizar)
        .then(function () {
          var s = porId(id);
          if (!s) return false;
          if (s.estado === 'no ar') return true;
          if (s.estado === 'caiu') return false;
          return volta();
        });
    }
    return volta();
  }

  return {
    atualizar: atualizar,
    todos: function () { return lista.slice(); },
    porId: porId,
    temApi: function () { return temApi; },
    onChange: function (fn) { aoMudar.push(fn); },
    ligar:    function (id) { return post('api/sistemas/' + id + '/ligar'); },
    desligar: function (id) { return post('api/sistemas/' + id + '/desligar'); },
    cadastrar: function (dados) { return post('api/sistemas', dados); },
    /** modo: 'dentro' (iframe comum), 'espelho' (pelo proxy) ou 'fora' (aba nova) */
    embutir: function (id, modo) { return post('api/sistemas/' + id + '/embutir', { modo: modo }); },
    tirar: function (id) {
      return fetch('api/sistemas/' + id, { method: 'DELETE' })
        .then(function (r) { return r.json(); })
        .catch(function (e) { return { ok: false, motivo: e.message }; });
    },
    log: function (id, n) {
      return fetch('api/sistemas/' + id + '/log?n=' + (n || 120))
        .then(function (r) { return r.json(); })
        .then(function (d) { return d.linhas || []; })
        .catch(function () { return []; });
    },
    esperarSubir: esperarSubir
  };
})();
