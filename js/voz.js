/* O ditado.

   Escrever comando longo cansa, e a mesa de comando pede texto corrido. Aqui
   o microfone escreve no campo e você revisa antes de mandar — nunca envia
   sozinho. Um comando que sai errado da boca e vai direto para um agente em
   modo Rodar é caro demais para valer a conveniência.

   Quem transcreve é o navegador, pela Web Speech API. No Chrome e no Edge
   isso significa que o áudio sobe para o servidor da Google: é a única coisa
   deste escritório que sai da sua máquina. Está dito aqui para não ser
   descoberto depois. O Firefox não implementa, e aí o botão nem aparece. */

var VOZ = (function () {
  'use strict';

  var Motor = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function disponivel() { return !!Motor; }

  /** Liga um botão a um campo de texto. Devolve { parar } ou null. */
  function ligar(botao, campo, aoMudar) {
    if (!Motor || !botao || !campo) return null;

    var rec = new Motor();
    rec.lang = 'pt-BR';
    rec.continuous = true;        // frase longa não corta na primeira pausa
    rec.interimResults = true;    // você vê o texto nascendo, e percebe o erro cedo
    rec.maxAlternatives = 1;

    var ouvindo = false;
    var base = '';                // o que já estava escrito antes de falar
    var firme = '';               // o que o motor já deu por definitivo

    var rotulo = botao.textContent;

    function pintar() {
      botao.textContent = ouvindo ? 'Ouvindo…' : rotulo;
      botao.dataset.ouvindo = ouvindo ? '1' : '';
      botao.setAttribute('aria-pressed', String(ouvindo));
    }

    function escrever(provisorio) {
      var junto = (base + firme + provisorio).replace(/\s+/g, ' ').trim();
      campo.value = junto;
      if (aoMudar) aoMudar(junto);
    }

    rec.onresult = function (ev) {
      var provisorio = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) firme += t + ' ';
        else provisorio += t;
      }
      escrever(provisorio);
    };

    rec.onerror = function (ev) {
      // 'no-speech' e 'aborted' são o silêncio e o seu próprio clique: não são erro
      if (ev.error === 'no-speech' || ev.error === 'aborted') return;
      ouvindo = false; pintar();
      var diz = ev.error === 'not-allowed'
        ? 'o navegador não deixou usar o microfone — libere o acesso para 127.0.0.1'
        : 'o ditado falhou: ' + ev.error;
      botao.title = diz;
      if (aoMudar) aoMudar(campo.value, diz);
    };

    rec.onend = function () { ouvindo = false; pintar(); };

    function parar() { if (ouvindo) { try { rec.stop(); } catch (e) {} } }

    botao.addEventListener('click', function () {
      if (ouvindo) { parar(); return; }
      base = campo.value ? campo.value.trim() + ' ' : '';   // ditar acrescenta, não apaga
      firme = '';
      try { rec.start(); ouvindo = true; pintar(); campo.focus(); }
      catch (e) { /* start() durante um start anterior: ignora */ }
    });

    pintar();
    return { parar: parar };
  }

  return { disponivel: disponivel, ligar: ligar };
})();
