/* ===========================================================
   avisos.js — a ponte entre a tela e o sino do escritório.

   O escritório te chama no celular quando um agente entrega ou quando a
   verificação de um projeto reprova. Dois canais, os dois gratuitos: o app
   ntfy, que é notificação de verdade no celular, e o seu próprio WhatsApp
   pelo CallMeBot.

   O aviso sai por servidor de terceiro, então leva só quem e o quê — "o Dev
   de Apps entregou". O que o agente escreveu fica na mesa, que é local.
   =========================================================== */
var AVISOS = (function () {

  var ligado = false;        // algum canal ligado? o sino muda de cara

  function pedir(url, opcoes) {
    return fetch(url, opcoes)
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }

  return {
    /** o estado do sino. A chave do CallMeBot nunca volta — só se ela existe. */
    ler: function () {
      return pedir('api/avisos').then(function (d) {
        if (d && d.ok) ligado = !!d.ligado;
        return d;
      });
    },

    salvar: function (c) {
      return pedir('api/avisos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(c)
      }).then(function (d) {
        if (d && d.ok) ligado = !!d.ligado;
        return d;
      });
    },

    /** manda um aviso de teste, mesmo com os canais desligados */
    testar: function () {
      return pedir('api/avisos/testar', { method: 'POST' });
    },

    /** o que o resumo da manhã diria se fosse agora */
    resumo: function () { return pedir('api/avisos/resumo'); },

    estaLigado: function () { return ligado; }
  };
})();
