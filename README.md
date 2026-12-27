# SoftHouse — a planta

A planta isométrica do SoftHouse: catorze salas fechadas em anel, átrio com
jardim interno no centro, 57 lugares. Uma página só, sem dependência nenhuma —
HTML, CSS e JavaScript puro. A isometria é CSS 3D (`rotateX(60deg)
rotateZ(45deg)`), não imagem: cada sala, mesa e pessoa é um elemento.

**Ver:** <https://brunocesarricardo01-svg.github.io/softhouse-planta/>

Clique numa sala ou numa estação para abrir a ficha. Arraste para andar pelo
andar; `+` e `−` aproximam.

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
