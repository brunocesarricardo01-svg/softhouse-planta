/* ===========================================================
   mesa.js — a ponte entre a ficha do agente e a mesa de comando.

   Você escreve um comando, ele vai para o servidor, e o servidor roda o
   Claude Code desta máquina dentro da pasta do projeto daquele agente. A
   resposta não volta de uma vez: a mesa é consultada de meio em meio
   segundo e as linhas novas vão aparecendo — o que ele escreve e as
   ferramentas que ele usa pelo caminho.

   Sem servidor, nada disso existe e a ficha nem mostra a mesa.
   =========================================================== */
var MESA = (function () {

  /* Engolir toda falha e devolver null fazia a mesa dizer "não consegui
     mandar o comando" tanto quando o servidor recusava quanto quando ele
     simplesmente não estava no ar. São problemas diferentes, com soluções
     diferentes, e quem lê precisa saber qual é: um se resolve reabrindo o
     escritório, o outro não. */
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
                 + 'a página continua aberta, mas o servidor por trás parou. '
                 + 'Reabra o SoftHouse e mande de novo.' };
      });
  }

  function post(url, corpo) {
    return pedir(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo || {})
    });
  }

  /* O projeto vai em todas as chamadas, porque a mesa é do agente NAQUELE
     projeto. Sem ele o servidor cai no projeto padrão daquele agente — que
     é o certo para quem nunca escolheu, e errado para quem acabou de
     trocar. Vazio não quebra nada: só volta ao padrão. */
  function comProjeto(url, projeto) {
    return projeto ? url + (url.indexOf('?') < 0 ? '?' : '&') +
                     'projeto=' + encodeURIComponent(projeto) : url;
  }

  return {
    /** o que há na mesa desse agente, naquele projeto, a partir de `desde` */
    estado: function (chave, desde, projeto) {
      return pedir(comProjeto('api/agentes/' + chave + '/mesa?desde=' + (desde || 0), projeto));
    },

    /** manda o comando. dados: { texto, modo, dificil, agente, projeto } */
    comandar: function (chave, dados) {
      return post('api/agentes/' + chave + '/mesa', dados);
    },

    parar: function (chave, projeto) {
      return post('api/agentes/' + chave + '/mesa/parar', { projeto: projeto });
    },

    /** recomeça do zero: nova sessão, histórico limpo — só naquele projeto */
    limpar: function (chave, projeto) {
      return pedir(comProjeto('api/agentes/' + chave + '/mesa', projeto), { method: 'DELETE' });
    }
  };
})();
