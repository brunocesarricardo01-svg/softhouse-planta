# SoftHouse — a planta

O andar do SoftHouse: 15 salas numa grade de quatro por quatro, jardim no
meio, 57 lugares e 27 na equipe — 26 agentes e uma pessoa.

**Ver:** <https://brunocesarricardo01-svg.github.io/softhouse-planta/>

| | |
|---|---|
| [`index.html`](index.html) | A planta isométrica em CSS 3D (`rotateX(60deg) rotateZ(45deg)`), sem imagem: cada sala, mesa e pessoa é um elemento. |

Os dados ficam em `js/planta.js`, e a tela só os desenha: mudar uma sala lá
muda o que se vê.

Clique numa sala ou numa estação para abrir a ficha. Arraste para andar pelo
andar; `+` e `−` aproximam.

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
