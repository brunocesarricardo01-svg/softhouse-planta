/* ---------------------------------------------------------------------------
   O escritório inteiro em 3D.

   Nada aqui é desenhado à mão: tudo sai de `js/planta.js`, a mesma planta que
   alimenta a vista 2D. As 15 salas, as 57 estações, os 22 agentes sentados, o
   jardim e os corredores são lidos de lá e levantados como geometria. Mexer
   numa sala na planta muda as duas vistas — é por isso que vale gerar em vez
   de redesenhar.

   A escala é uma só: 40px do plano valem 1 metro, que é a malha da planta.
   ------------------------------------------------------------------------- */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const D = window.PLANTA_DADOS;
const { PLANTA, SALAS, AGENTES, CORREDOR, DECK, ROUPAS } = D;

// ------------------------------------------------------------------- escala

const E = 1 / 40;                       // 40px da planta = 1 metro
const CX = PLANTA.w / 2, CZ = PLANTA.h / 2;
const m = v => v * E;                   // comprimento do plano em metros
const wx = v => (v - CX) * E;           // x do plano  -> x do mundo
const wz = v => (v - CZ) * E;           // y do plano  -> z do mundo

/** Um retângulo [x, y, l, a] do plano, já em centro e medidas do mundo. */
function ret(r) {
  return { x: wx(r[0] + r[2] / 2), z: wz(r[1] + r[3] / 2), l: m(r[2]), p: m(r[3]) };
}

// ------------------------------------------------------------------- paleta

const C = {
  andar:     '#E4E1D8',
  andarLado: '#CFCBC0',
  sala:      '#EDEAE1',
  parede:    '#E9E7E0',
  paredeInt: '#DFDCD3',
  movel:     '#F4F2EC',
  movelPe:   '#DCD8CE',
  preto:     '#17181C',
  pretoSec:  '#26282E',
  neon:      '#C8F43C',
  grama:     '#A8C08C',
  terra:     '#4F7347',
  pedra:     '#EAE2CE',
  agua:      '#8FB8C4',
  madeira:   '#C9A66B',
  folha:     '#4E8C3A',
  folhaClara:'#6FB04E',
  vaso:      '#2E3036'
};

/* Nomes curtos para os letreiros e as pílulas — "Operações e Sucesso do
   Cliente" não cabe numa placa de parede. */
/* Os setores trazem o nome curto da própria planta (`curto`), que é a mesma
   que o 2D lê. Aqui ficam só as áreas comuns, que não têm esse campo — assim
   não existem dois mapas de nome curto para divergirem com o tempo. */
const CURTO_COMUM = {
  recepcao: 'Recepção', reuniao: 'Reunião', jardim: 'Jardim',
  squads: 'Squads', copa: 'Lounge'
};
const salaPorId = {};
SALAS.forEach(s => { salaPorId[s.id] = s; });
function curtoDe(id) {
  const s = salaPorId[id];
  return (s && s.curto) || CURTO_COMUM[id] || (s && s.nome) || id;
}

// ----------------------------------------------------------------- ajudantes

const materiais = new Map();
function mat(cor, rug = .84) {
  const k = cor + '|' + rug;
  if (!materiais.has(k)) {
    materiais.set(k, new THREE.MeshStandardMaterial({ color: cor, roughness: rug, metalness: 0 }));
  }
  return materiais.get(k);
}

function bloco(l, a, p, raio, material, semSombra) {
  const o = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 3, Math.min(raio, l / 2.1, a / 2.1, p / 2.1)), material);
  o.castShadow = !semSombra;
  o.receiveShadow = true;
  return o;
}

function por(o, x, y, z, giro) {
  o.position.set(x, y, z);
  if (giro) o.rotation.y = giro;
  return o;
}

function pintar(l, a, desenho) {
  const cv = document.createElement('canvas');
  cv.width = l; cv.height = a;
  desenho(cv.getContext('2d'), l, a);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function retRedondo(c, x, y, l, a, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, l, a, r); else c.rect(x, y, l, a);
  c.fill();
}

// ---------------------------------------------------------------- texturas

const texRosto = pintar(256, 168, (c, l, a) => {
  c.fillStyle = '#0B0C0E'; c.fillRect(0, 0, l, a);
  c.fillStyle = '#FFFFFF';
  retRedondo(c, 62, 58, 40, 50, 14);
  retRedondo(c, 154, 58, 40, 50, 14);
});

const CORES_TELA = ['#C8F43C', '#F97316', '#EC4899', '#38BDF8', '#A78BFA', '#34D399'];
const telas = [];
for (let s = 0; s < 6; s++) {
  telas.push(pintar(320, 192, (c, l, a) => {
    c.fillStyle = '#0E1013'; c.fillRect(0, 0, l, a);
    c.fillStyle = '#1B1E23'; retRedondo(c, 14, 14, l - 28, 24, 7);
    let y = 52;
    for (let i = 0; i < 5; i++) {
      c.fillStyle = CORES_TELA[(s + i) % CORES_TELA.length];
      const larg = 40 + ((s * 41 + i * 67) % 170);
      retRedondo(c, 16, y, larg, 15, 6);
      c.fillStyle = '#2A2E35';
      retRedondo(c, 22 + larg, y, Math.max(16, 252 - larg), 15, 6);
      y += 26;
    }
  }));
}

const letreiros = new Map();
function texLetreiro(texto) {
  if (letreiros.has(texto)) return letreiros.get(texto);
  const t = pintar(1024, 160, (c, l, a) => {
    c.fillStyle = '#121316'; c.fillRect(0, 0, l, a);
    c.fillStyle = C.neon;
    c.font = '800 86px Barlow, system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '9px';
    c.fillText(texto.toUpperCase(), l / 2, a / 2 + 4);
  });
  letreiros.set(texto, t);
  return t;
}

// ------------------------------------------------------------------- peças

function letreiro(texto, largura) {
  const g = new THREE.Group();
  g.add(bloco(largura, .54, .2, .07, mat(C.preto, .7)));
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(largura * .95, .46),
    new THREE.MeshBasicMaterial({ map: texLetreiro(texto) })
  );
  f.position.z = .102;
  g.add(f);
  return g;
}

/** Monitor com a tela acesa, de pé sobre a bancada. */
/* A moldura do monitor acende quando o agente trabalha, como a tela acende na
   planta 2D. Materiais novos, nunca os de mat(): aquele guarda por cor, então
   mexer no material da moldura mexeria em todo objeto preto da cena. */
const MOLDURA_ACESA = new THREE.MeshStandardMaterial(
  { color: '#2FBFA6', roughness: .45, emissive: '#0F7D68', emissiveIntensity: .8 });
const MOLDURA_CONFERINDO = new THREE.MeshStandardMaterial(
  { color: '#E8A93A', roughness: .45, emissive: '#8A5E05', emissiveIntensity: .8 });

function monitor(semente, apagado) {
  const g = new THREE.Group();
  g.add(por(bloco(.09, .16, .09, .03, mat(C.pretoSec)), 0, .08, 0));
  const moldura = bloco(.78, .46, .06, .03, mat(C.preto, .62));
  g.userData.moldura = moldura;
  g.userData.molduraFria = moldura.material;
  g.add(por(moldura, 0, .39, 0));
  const t = new THREE.Mesh(
    new THREE.PlaneGeometry(.68, .38),
    apagado ? new THREE.MeshBasicMaterial({ color: '#15181C' })
            : new THREE.MeshBasicMaterial({ map: telas[semente % telas.length] })
  );
  g.add(por(t, 0, .39, .034));
  g.add(por(bloco(.46, .03, .16, .014, mat(C.movel)), 0, .015, .3));
  return g;
}

function cadeira3d() {
  const g = new THREE.Group();
  g.add(por(bloco(.46, .1, .44, .04, mat(C.pretoSec)), 0, .44, 0));
  g.add(por(bloco(.42, .44, .09, .05, mat(C.pretoSec)), 0, .68, -.19));
  g.add(por(bloco(.07, .38, .07, .03, mat(C.preto)), 0, .2, 0));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.26, .28, .05, 20), mat(C.preto));
  base.castShadow = true; base.receiveShadow = true;
  g.add(por(base, 0, .03, 0));
  return g;
}

/** O agente: corpo e cabeça pretos, rosto de tela, topo colorido. */
function personagem(cor) {
  const g = new THREE.Group();
  g.add(por(bloco(.54, .52, .4, .16, mat(C.preto, .72)), 0, .26, 0));
  g.add(por(bloco(.6, .47, .43, .17, mat(C.preto, .66)), 0, .78, 0));
  const r = new THREE.Mesh(
    new THREE.PlaneGeometry(.45, .3),
    new THREE.MeshBasicMaterial({ map: texRosto })
  );
  g.add(por(r, 0, .79, .219));
  g.add(por(bloco(.56, .16, .41, .07, mat(cor, .7)), 0, 1.04, 0));
  [-.35, .35].forEach(x => g.add(por(bloco(.12, .34, .15, .05, mat(C.preto, .72)), x, .3, 0)));
  return g;
}

function planta3d(grande) {
  const g = new THREE.Group();
  const e = grande ? 1.9 : 1;
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(.2 * e, .15 * e, .32 * e, 18), mat(C.vaso, .8));
  vaso.castShadow = true; vaso.receiveShadow = true;
  g.add(por(vaso, 0, .16 * e, 0));
  [[0, .58, 0, .4], [-.19, .49, .11, .28], [.21, .52, -.1, .3], [.04, .78, -.05, .25]]
    .forEach(f => g.add(por(
      bloco(f[3] * e, f[3] * .9 * e, f[3] * .8 * e, f[3] * .4 * e,
            mat(f[3] > .3 ? C.folha : C.folhaClara, .78)),
      f[0] * e, f[1] * e, f[2] * e)));
  return g;
}

function estante3d() {
  const g = new THREE.Group();
  g.add(por(bloco(.7, 1.1, .36, .05, mat(C.movel, .86)), 0, .55, 0));
  ['#C8F43C', '#F97316', '#EC4899', '#38BDF8'].forEach((cor, i) => {
    g.add(por(bloco(.13, .3, .03, .015, mat(cor, .8)), -.22 + i * .15, .72, .19));
  });
  return g;
}

function rack3d() {
  const g = new THREE.Group();
  g.add(por(bloco(.8, 1.7, .5, .06, mat(C.pretoSec, .76)), 0, .85, 0));
  for (let i = 0; i < 6; i++) {
    g.add(por(bloco(.64, .14, .03, .02, mat('#0E1013', .6)), 0, .34 + i * .23, .25));
    const luz = new THREE.Mesh(new THREE.PlaneGeometry(.05, .05),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? C.neon : '#38BDF8' }));
    g.add(por(luz, .24, .34 + i * .23, .268));
  }
  return g;
}

function painelParede(l, a, cor) {
  const g = new THREE.Group();
  g.add(bloco(l, a, .06, .03, mat(C.preto, .62)));
  const t = new THREE.Mesh(new THREE.PlaneGeometry(l * .9, a * .84),
    new THREE.MeshBasicMaterial({ color: cor }));
  g.add(por(t, 0, 0, .036));
  return g;
}

// --------------------------------------------------------------------- cena

const telaCanvas = document.getElementById('tela');
const caixa = document.getElementById('cena');

const renderizador = new THREE.WebGLRenderer({ canvas: telaCanvas, antialias: true });
renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderizador.shadowMap.enabled = true;
renderizador.shadowMap.type = THREE.PCFSoftShadowMap;

const cena = new THREE.Scene();
cena.background = new THREE.Color('#E7E5DE');

const camera = new THREE.PerspectiveCamera(32, 1, .1, 400);
camera.position.set(22, 20, 26);

const orbita = new OrbitControls(camera, renderizador.domElement);
orbita.target.set(0, 0, 0);
orbita.enablePan = false;
orbita.enableDamping = true;
orbita.dampingFactor = .07;
orbita.minDistance = 7;
orbita.maxDistance = 85;
orbita.minPolarAngle = .35;
orbita.maxPolarAngle = 1.3;
/* Sem dar a volta: por trás só se vê o lado cego das paredes. */
orbita.minAzimuthAngle = .12;
orbita.maxAzimuthAngle = 1.32;

cena.add(new THREE.HemisphereLight('#FFFFFF', '#CBC8BE', 1.5));
const sol = new THREE.DirectionalLight('#FFF6E4', 2.3);
sol.position.set(26, 38, 22);
sol.castShadow = true;
sol.shadow.mapSize.set(4096, 4096);
sol.shadow.radius = 2.5;
sol.shadow.bias = -.0014;
const sc = sol.shadow.camera;
sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 100;
cena.add(sol);
const preenche = new THREE.DirectionalLight('#DCE6FF', .45);
preenche.position.set(-20, 16, -14);
cena.add(preenche);

// ---------------------------------------------------------------- o andar

const andar = new THREE.Group();
cena.add(andar);

// a laje do prédio inteiro, grossa, com a lateral mais escura
andar.add(por(bloco(m(PLANTA.w) + .6, .5, m(PLANTA.h) + .6, .12, mat(C.andar, .92)), 0, -.25, 0));
andar.add(por(bloco(m(PLANTA.w) + .8, .18, m(PLANTA.h) + .8, .07, mat(C.andarLado, .9)), 0, -.46, 0));

const ALT_PAREDE = m(PLANTA.parede) * 3.4;   // paredes baixas, a vista passa
const ESP = m(PLANTA.espessura);

/** Uma parede com o vão da porta aberto no meio, quando é o lado da porta. */
function parede(eixo, x, z, comp, temPorta, cor) {
  const g = new THREE.Group();
  const vao = 1.5;              // o vão da porta, em metros
  const partes = temPorta
    ? [{ ini: -comp / 2, len: (comp - vao) / 2 }, { ini: vao / 2, len: (comp - vao) / 2 }]
    : [{ ini: -comp / 2, len: comp }];
  partes.forEach(p => {
    if (p.len <= .02) return;
    const b = eixo === 'x'
      ? bloco(p.len, ALT_PAREDE, ESP, .04, mat(cor, .9))
      : bloco(ESP, ALT_PAREDE, p.len, .04, mat(cor, .9));
    const d = p.ini + p.len / 2;
    g.add(eixo === 'x' ? por(b, d, ALT_PAREDE / 2, 0) : por(b, 0, ALT_PAREDE / 2, d));
  });
  return por(g, x, 0, z);
}

const agentesNaCena = [];     // { grupo, chave, nome, sala, cor }
const porSala = new Map();    // id da sala -> { grupo, centro, agentes }

SALAS.forEach(s => {
  const g = new THREE.Group();
  andar.add(g);
  const r = ret([s.x, s.y, s.w, s.h]);
  const ehJardim = s.piso === 'grama';

  // ---- o piso da sala, uma laje fina por cima do andar
  g.add(por(bloco(r.l, .06, r.p, .05, mat(ehJardim ? C.grama : C.sala, .94), true), r.x, .035, r.z));

  // ---- as duas paredes do fundo, com o vão da porta
  if (!s.semParede) {
    g.add(parede('x', r.x, wz(s.y), r.l, s.porta === 'norte', C.parede));
    g.add(parede('z', wx(s.x), r.z, r.p, s.porta === 'oeste', C.paredeInt));
    const nome = curtoDe(s.id);
    const larg = Math.min(r.l * .92, .5 * nome.length + .7);
    g.add(por(letreiro(nome, larg), r.x, ALT_PAREDE + .2, wz(s.y) + .02));
  }

  // ---- tapete
  if (s.tapete) {
    const t = ret(s.tapete);
    g.add(por(bloco(t.l, .035, t.p, .05, mat(s.tapeteCor || '#DDE4DC', .95), true), t.x, .08, t.z));
  }

  // ---- jardim: caminho, canteiro, fonte, banco
  (s.caminhos || []).forEach(c => {
    const q = ret(c);
    g.add(por(bloco(q.l, .05, q.p, .04, mat(C.pedra, .95), true), q.x, .085, q.z));
  });
  (s.canteiros || []).forEach(c => {
    const q = ret(c);
    g.add(por(bloco(q.l, .18, q.p, .05, mat(C.terra, .95)), q.x, .14, q.z));
  });
  (s.fontes || []).forEach(f => {
    const raio = m(f[2]) / 2, x = wx(f[0] + f[2] / 2), z = wz(f[1] + f[2] / 2);
    const borda = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, .3, 30), mat('#C9BFA6', .9));
    borda.castShadow = true; borda.receiveShadow = true;
    g.add(por(borda, x, .2, z));
    const agua = new THREE.Mesh(new THREE.CylinderGeometry(raio * .74, raio * .74, .06, 30), mat(C.agua, .4));
    g.add(por(agua, x, .34, z));
    g.add(por(bloco(.16, .5, .16, .06, mat('#C9BFA6', .9)), x, .55, z));
  });
  (s.bancos || []).forEach(b => {
    const q = ret(b);
    g.add(por(bloco(Math.max(q.l, .18), .12, Math.max(q.p, .18), .05, mat(C.madeira, .85)), q.x, .36, q.z));
    g.add(por(bloco(Math.max(q.l, .12) * .3, .3, Math.max(q.p, .12) * .3, .04, mat(C.madeira, .85)), q.x, .18, q.z));
  });

  // ---- bancadas e mesas
  (s.bancadas || []).forEach(b => {
    const q = ret(b);
    g.add(por(bloco(q.l, .62, q.p + .34, .06, mat(C.movelPe, .88)), q.x, .36, q.z + .17));
    g.add(por(bloco(q.l + .12, .09, q.p + .46, .035, mat(C.movel, .85)), q.x, .72, q.z + .17));
  });
  (s.mesas || []).forEach(mm => {
    const q = ret(mm);
    const op = mm[4] || {};
    const redonda = op.r === '50%';
    const cor = op.cor || C.movel;
    if (redonda) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(q.l / 2, q.l / 2, .1, 26), mat(cor, .85));
      t.castShadow = true; t.receiveShadow = true;
      g.add(por(t, q.x, .7, q.z));
      g.add(por(bloco(.12, .66, .12, .05, mat(C.movelPe)), q.x, .35, q.z));
    } else {
      g.add(por(bloco(q.l, .5, q.p, .08, mat(cor, .86)), q.x, .27, q.z));
      g.add(por(bloco(q.l + .06, .08, q.p + .06, .04, mat(C.movel, .85)), q.x, .55, q.z));
    }
  });
  (s.cabines || []).forEach(c => {
    const q = ret(c);
    g.add(por(bloco(q.l, .05, q.p, .04, mat('#E2DCE8', .94), true), q.x, .08, q.z));
    g.add(por(bloco(q.l, 1.1, .08, .04, mat(C.paredeInt, .9)), q.x, .55, q.z - q.p / 2));
  });

  // ---- estações: monitor por lugar, agente quando há alguém
  (s.estacoes || []).forEach((e, i) => {
    const x = wx(e[0]), z = wz(e[1]);
    const ag = AGENTES[e[2]];
    const mon = monitor(i + s.id.length, !ag);
    g.add(por(mon, x, .765, z));
    if (ag) {
      const cor = ROUPAS[(e[0] + e[1] * 3) % ROUPAS.length];
      const b = personagem(cor);
      por(b, x + .34, .06, z + .62);
      b.userData.agente = { chave: e[2], nome: ag.nome, sala: s.id, cor: s.cor };
      g.add(b);
      agentesNaCena.push({ grupo: b, chave: e[2], nome: ag.nome, sala: s.id, monitor: mon });
    } else {
      g.add(por(cadeira3d(), x, .06, z + .66));
    }
  });

  // ---- gente de fundo, sem nome: dá vida sem poluir de etiqueta
  (s.pessoas || []).forEach(p => {
    g.add(por(personagem(ROUPAS[p[3] % ROUPAS.length]), wx(p[0]), .06, wz(p[1])));
  });
  (s.cadeiras || []).forEach(c => g.add(por(cadeira3d(), wx(c[0]), .06, wz(c[1]))));
  (s.estantes || []).forEach(e => g.add(por(estante3d(), wx(e[0]), .06, wz(e[1]))));
  (s.plantas || []).forEach(p => g.add(por(planta3d(p[2] === 'g'), wx(p[0]), .06, wz(p[1]))));
  (s.quadros || []).forEach(q => {
    const p = painelParede(1.4, .9, '#20232A');
    g.add(por(p, wx(q[0]), 1.3, wz(s.y) + .12));
  });
  if (s.telaParede) {
    g.add(por(painelParede(2.2, 1.2, '#1D2227'), r.x, 1.35, wz(s.y) + .12));
  }
  if (s.id === 'engenharia') g.add(por(rack3d(), wx(s.x + s.w - 34), .06, wz(s.y + 44)));

  porSala.set(s.id, { grupo: g, centro: new THREE.Vector3(r.x, .8, r.z), sala: s });
});

// ---- o deck do jardim
{
  const b = ret(DECK.base), alt = m(DECK.altura);
  andar.add(por(bloco(b.l, alt + .1, b.p, .06, mat(C.madeira, .88)), b.x, alt / 2 + .06, b.z));
  DECK.pufes.forEach(p => {
    const q = ret(p);
    andar.add(por(bloco(q.l, .26, q.p, .1, mat('#C6B6A6', .85)), q.x, alt + .22, q.z));
  });
  DECK.plantas.forEach(p => andar.add(por(planta3d(true), wx(p[0]), alt + .09, wz(p[1]))));
  DECK.pessoas.forEach(p => andar.add(por(personagem(ROUPAS[p[3] % ROUPAS.length]), wx(p[0]), alt + .09, wz(p[1]))));
}

// ---- corredores
CORREDOR.pessoas.forEach(p => andar.add(por(personagem(ROUPAS[p[3] % ROUPAS.length]), wx(p[0]), .06, wz(p[1]))));
CORREDOR.plantas.forEach(p => andar.add(por(planta3d(false), wx(p[0]), .06, wz(p[1]))));

// ------------------------------------------------------- etiquetas e setores

const painelEtiquetas = document.getElementById('etiquetas');
agentesNaCena.forEach(a => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'eti';
  b.innerHTML = '<i></i>' + a.nome;
  b.addEventListener('click', () => escolher(a));
  painelEtiquetas.appendChild(b);
  a.eti = b;
});

let filtro = null;       // id da sala em foco, ou null para o andar todo
let escolhido = null;

function escolher(a) {
  escolhido = escolhido === a ? null : a;
  agentesNaCena.forEach(x => x.eti.classList.toggle('ativa', x === escolhido));
  document.getElementById('resumo').textContent = escolhido
    ? escolhido.nome + ' · ' + curtoDe(escolhido.sala)
    : resumoDoAndar();
}

/* ------------------------------------------------- quem está trabalhando

   A planta 2D já acende a mesa de quem está pensando. Aqui é a mesma coisa,
   lendo a mesma rota: a moldura do monitor acende verde enquanto ele pensa e
   âmbar enquanto a verificação do projeto roda, e a etiqueta dele pulsa.

   Esta página também é servida como vitrine estática, onde /api/mesas não
   existe. Duas falhas seguidas e ela para de perguntar, sem erro na tela:
   um andar parado é o que a vitrine tem para mostrar mesmo. */
let falhasDaSondagem = 0;

function acenderTrabalho(quem) {
  agentesNaCena.forEach(a => {
    const estado = quem[a.chave];
    const u = a.monitor && a.monitor.userData;
    if (u && u.moldura) {
      u.moldura.material = estado === 'verificando' ? MOLDURA_CONFERINDO
                         : estado ? MOLDURA_ACESA
                         : u.molduraFria;
    }
    if (!a.eti) return;
    if (estado) a.eti.dataset.trabalhando = estado;
    else a.eti.removeAttribute('data-trabalhando');
  });
}

function olharAsMesas() {
  fetch('api/mesas')
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(d => {
      falhasDaSondagem = 0;
      acenderTrabalho((d && d.quem) || {});
    })
    .catch(() => {
      if (++falhasDaSondagem >= 2) clearInterval(sondagem);
    });
}
const sondagem = setInterval(olharAsMesas, 4000);
olharAsMesas();

function resumoDoAndar() {
  return SALAS.length + ' salas · ' + lugares + ' lugares · ' + agentesNaCena.length + ' na equipe';
}

// as pílulas: uma por sala que tem gente sentada
const barra = document.getElementById('filtros');
function pilula(texto, id, cor, conta) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'filtro' + (id === null ? ' ativo' : '');
  if (cor) b.style.setProperty('--cor', cor);
  b.innerHTML = (cor ? '<i></i>' : '') + texto + (conta ? '<small>' + conta + '</small>' : '');
  b.addEventListener('click', () => {
    filtro = id;
    barra.querySelectorAll('.filtro').forEach(x => x.classList.toggle('ativo', x === b));
    irPara(id);
    mostrarFala(id);
  });
  barra.appendChild(b);
}

/* Daqui se vê o andar; é na planta que se fala. Em vez de duplicar o painel
   de conversa nesta página, o setor em foco ganha um atalho que abre a
   conversa dele lá, já aberta. */
const atalhoFala = document.getElementById('falar');
function mostrarFala(id) {
  if (!atalhoFala) return;
  const s = salaPorId[id];
  const ehSetor = s && s.grupo === 'setor';
  atalhoFala.hidden = !ehSetor;
  if (!ehSetor) return;
  atalhoFala.textContent = 'Falar com a ' + curtoDe(id) + ' →';
  atalhoFala.href = 'index.html#' + id;
  atalhoFala.style.setProperty('--cor', s.cor);
}
pilula('Tudo', null, null, '');
SALAS.forEach(s => {
  const n = (s.estacoes || []).filter(e => AGENTES[e[2]]).length;
  if (n) pilula(curtoDe(s.id), s.id, s.cor, n);
});

// ---- a câmera indo até a sala escolhida
const alvoCam = new THREE.Vector3();
const alvoFoco = new THREE.Vector3();
let indo = false;
function irPara(id) {
  const destino = id ? porSala.get(id).centro : new THREE.Vector3(0, 0, 0);
  alvoFoco.copy(destino);
  const dist = id ? 11 : 47;
  const dir = new THREE.Vector3(.56, .52, .65).normalize();
  alvoCam.copy(destino).add(dir.multiplyScalar(dist));
  indo = true;
}

// ------------------------------------------------------------ clique na cena

const raio = new THREE.Raycaster();
const ponto = new THREE.Vector2();
let arrastou = false;
telaCanvas.addEventListener('pointerdown', () => { arrastou = false; });
telaCanvas.addEventListener('pointermove', e => { if (e.buttons) arrastou = true; });
telaCanvas.addEventListener('click', e => {
  if (arrastou) return;
  const r = telaCanvas.getBoundingClientRect();
  ponto.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ponto.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raio.setFromCamera(ponto, camera);
  const batidas = raio.intersectObjects(agentesNaCena.map(a => a.grupo), true);
  if (!batidas.length) return escolher(null);
  let n = batidas[0].object;
  while (n && !n.userData.agente) n = n.parent;
  const achado = agentesNaCena.find(a => a.grupo === n);
  if (achado) escolher(achado);
});

// ------------------------------------------------------------------- o zoom

const mostradorZoom = document.getElementById('zoom');
function aproximar(f) {
  const dir = camera.position.clone().sub(orbita.target);
  const d = THREE.MathUtils.clamp(dir.length() * f, orbita.minDistance, orbita.maxDistance);
  camera.position.copy(orbita.target).add(dir.setLength(d));
  indo = false;
}
document.getElementById('mais').addEventListener('click', () => aproximar(.82));
document.getElementById('menos').addEventListener('click', () => aproximar(1 / .82));

// --------------------------------------------------------------------- laço

const alto = new THREE.Vector3();
const postas = [];

function enquadrar() {
  const l = caixa.clientWidth, a = caixa.clientHeight;
  renderizador.setSize(l, a, false);
  camera.aspect = l / a;
  camera.updateProjectionMatrix();
}

function quadro() {
  if (indo) {
    camera.position.lerp(alvoCam, .09);
    orbita.target.lerp(alvoFoco, .09);
    if (camera.position.distanceTo(alvoCam) < .12) indo = false;
  }
  orbita.update();

  /* As etiquetas, da mais perto da câmera para a mais longe. Quem cai em cima
     de uma já posta some: 22 nomes num andar de 30 metros viram uma mancha se
     todos insistirem em aparecer. */
  postas.length = 0;
  const larg = caixa.clientWidth, altura = caixa.clientHeight;
  const ordem = agentesNaCena.map(a => {
    alto.set(a.grupo.position.x, 1.5, a.grupo.position.z).project(camera);
    return { a, x: (alto.x * .5 + .5) * larg, y: (-alto.y * .5 + .5) * altura, z: alto.z };
  }).sort((p, q) => p.z - q.z);

  for (const p of ordem) {
    const noFiltro = !filtro || p.a.sala === filtro;
    const visivel = noFiltro && p.z < 1 && p.x > -60 && p.x < larg + 60 && p.y > -20 && p.y < altura + 20;
    if (!visivel) { p.a.eti.style.display = 'none'; continue; }
    const l = p.a.eti.offsetWidth || 110, h = 30;
    const cx = p.x, cy = p.y - h / 2;
    const bate = postas.some(q => Math.abs(q.x - cx) < (q.l + l) / 2 + 4 && Math.abs(q.y - cy) < h + 2);
    if (bate && p.a !== escolhido) { p.a.eti.style.display = 'none'; continue; }
    postas.push({ x: cx, y: cy, l: l });
    p.a.eti.style.display = '';
    p.a.eti.style.left = cx + 'px';
    p.a.eti.style.top = p.y + 'px';
  }

  mostradorZoom.textContent =
    Math.round((47 / camera.position.distanceTo(orbita.target)) * 100) + '%';

  renderizador.render(cena, camera);
  requestAnimationFrame(quadro);
}

// ------------------------------------------------------------------- partida

const lugares = SALAS.reduce((n, s) => n + (s.estacoes || []).length, 0);
document.getElementById('conta-vivos').textContent = agentesNaCena.length;
document.getElementById('resumo').textContent = resumoDoAndar();

new ResizeObserver(enquadrar).observe(caixa);
enquadrar();
irPara(null);
quadro();
document.getElementById('carregando').classList.add('saiu');
