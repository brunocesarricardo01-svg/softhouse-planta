/* ===========================================================
   aprovacoes.js — a ponte entre a tela e a fila de aprovações.

   Toda entrega de agente passa pelo servidor. As que a classe de
   autonomia manda segurar ficam pendentes até você decidir; as outras
   entram direto no histórico. Cada decisão sua vira lição, e a lição
   volta no próximo comando daquele agente.
   =========================================================== */
var APROVACOES = (function () {

  var esperando = {};        // agente -> quantas pendentes
  var aoMudar = [];

  function pedir(url, opcoes) {
    return fetch(url, opcoes).then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  function avisar() {
    aoMudar.forEach(function (f) { try { f(); } catch (e) { /* ignora */ } });
  }

  return {
    /** filtros: { estado: 'pendente'|'historico', agente, classe } */
    listar: function (f) {
      f = f || {};
      var q = [];
      if (f.estado) q.push('estado=' + encodeURIComponent(f.estado));
      if (f.agente) q.push('agente=' + encodeURIComponent(f.agente));
      if (f.classe) q.push('classe=' + encodeURIComponent(f.classe));
      return pedir('api/aprovacoes' + (q.length ? '?' + q.join('&') : ''))
        .then(function (d) {
          if (d && d.ok) { esperando = d.esperando || {}; avisar(); }
          return d;
        });
    },

    /** decisao: 'aprovada' | 'ajuste' | 'descartada'. Ajuste e descarte pedem motivo. */
    decidir: function (ids, decisao, motivo) {
      return pedir('api/aprovacoes/decidir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: ids, decisao: decisao, motivo: motivo || '' })
      });
    },

    /** veredito numa entrega já concluída: 'boa' | 'ajuste'. Ajuste pede motivo. */
    avaliar: function (ids, veredito, motivo) {
      return pedir('api/aprovacoes/avaliar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: ids, veredito: veredito, motivo: motivo || '' })
      });
    },

    licoes: function (chave) { return pedir('api/aprovacoes/licoes/' + chave); },

    quantasEsperam: function (chave) { return chave ? (esperando[chave] || 0) : 
      Object.keys(esperando).reduce(function (t, k) { return t + esperando[k]; }, 0); },

    onChange: function (f) { aoMudar.push(f); }
  };
})();
