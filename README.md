# SoftHouse — a planta

O andar do SoftHouse em duas vistas: 15 salas numa grade de quatro por quatro,
jardim no meio, 57 lugares e 22 agentes sentados.

**Ver:** <https://brunocesarricardo01-svg.github.io/softhouse-planta/>

| | |
|---|---|
| [`index.html`](index.html) | A planta isométrica em CSS 3D (`rotateX(60deg) rotateZ(45deg)`), sem imagem: cada sala, mesa e pessoa é um elemento. |
| [`escritorio-3d.html`](escritorio-3d.html) | O mesmo andar em 3D de verdade, com Three.js — geometria, luz direcional e sombra calculada. |

As duas leem o mesmo `js/planta.js`. Mudar uma sala lá muda as duas telas: a
planta é a fonte, as vistas só a desenham. O 3D converte na escala dela —
40px de plano valem 1 metro, que é a malha da planta.

Clique numa sala ou numa estação para abrir a ficha. Arraste para andar pelo
andar; `+` e `−` aproximam. No 3D, as pílulas de setor levam a câmera até a
sala.

Esta é a vitrine, estática: não há escritório atrás dela. Por isso os
contadores que dependem do servidor — quantos agentes trabalhando, quantos
sistemas no ar — mostram `—` em vez de zero, que seria mentira.

## Só a tela

Esta é a versão de vitrine. O escritório completo — que liga os sistemas de
cada agente e tem a mesa de comando e a fila de aprovações — roda num servidor
local, na máquina de quem trabalha nele, e não vive aqui. Aqui os botões de
ligar e comandar simplesmente não aparecem: a página sabe quando não há
servidor atrás.

## Os arquivos

```
index.html       a página
css/style.css    o tema e as classes da isometria
js/planta.js     os dados: salas, móveis, equipe, portas
js/escritorio.js o renderizador — transforma os dados acima em DOM
js/sistemas.js   a ponte com o servidor local (inerte aqui)
js/mesa.js       a ponte com a mesa de comando (inerte aqui)
js/aprovacoes.js a ponte com a fila de aprovações (inerte aqui)
```

Para mexer na planta, o arquivo é `js/planta.js`: salas, mesas e pessoas são
coordenadas em pixels sobre um andar de 1140 × 1060.

## Direitos

© Bruno Ricardo. Todos os direitos reservados — sem licença de reuso.
