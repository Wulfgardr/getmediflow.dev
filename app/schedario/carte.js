const W = 1600;
const INK = '#14161a';
const GRIGIO = '#4d5663';
const M = 64;
export const famiglia = 'Inter, system-ui, sans-serif';

function penna(tela) {
  const x = tela.getContext('2d');
  const k = tela.width / W;
  x.setTransform(k, 0, 0, k, 0, 0);
  const H = tela.height / k;
  x.clearRect(0, 0, W, H);
  x.textBaseline = 'alphabetic';
  x.textAlign = 'left';
  return { x, H };
}
function carattere(x, peso, corpo) {
  x.font = `${peso} ${corpo}px ${famiglia}`;
  x.letterSpacing = `${-corpo * 0.022}px`;
}
function entro(x, testo, peso, corpo, largo) {
  carattere(x, peso, corpo);
  const w = x.measureText(testo).width;
  if (w > largo) carattere(x, peso, (corpo * largo) / w);
}
function righe(x, testo, largo) {
  const fuori = [];
  let r = '';
  for (const p of testo.split(' ')) {
    const q = r ? `${r} ${p}` : p;
    if (r && x.measureText(q).width > largo) {
      fuori.push(r);
      r = p;
    } else r = q;
  }
  if (r) fuori.push(r);
  return fuori;
}
function etichetta(x, f, y, corpo, colore, tenue, destra) {
  const da = M + corpo * 3.25;
  x.fillStyle = colore;
  entro(x, f.data, 700, corpo, corpo * 3);
  x.fillText(f.data, M, y);
  carattere(x, 520, corpo);
  const largo = x.measureText(f.titolo).width;
  let spazio = W - M - da;
  if (destra) {
    carattere(x, 440, corpo * 0.8);
    const w = x.measureText(destra).width;
    if (largo + w + corpo * 0.7 < spazio) {
      x.fillStyle = tenue;
      x.fillText(destra, W - M - w, y);
      spazio -= w + corpo * 0.7;
    }
  }
  x.fillStyle = colore;
  entro(x, f.titolo, 520, corpo, spazio);
  x.fillText(f.titolo, da, y);
}

export function foglio(alto, scala) {
  const c = document.createElement('canvas');
  c.width = W * scala;
  c.height = Math.round(W * alto * scala * 0.1);
  return c;
}
export function fronte(tela, f, passo, corpi) {
  const { x, H } = penna(tela);
  const s = passo * 160;
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(0, 0, W, H, [0, 0, 26, 26]);
  x.fill();
  x.fillStyle = '#eff2f5';
  x.beginPath();
  x.roundRect(0, H - s, W, s, [0, 0, 26, 26]);
  x.fill();
  etichetta(
    x,
    f,
    H - s / 2 + corpi.riga * 0.36,
    corpi.riga,
    INK,
    GRIGIO,
    f.destra,
  );
  const cima = 46 + corpi.stato;
  let da = M;
  if (f.testo) {
    const r = corpi.stato * 0.3;
    x.fillStyle = INK;
    x.beginPath();
    x.arc(M + r, cima - corpi.stato * 0.35, r, 0, 7);
    x.fill();
    da += r * 3.2;
  }
  x.fillStyle = GRIGIO;
  entro(x, f.stato, 460, corpi.stato, W - M - da);
  x.fillText(f.stato, da, cima);
  if (!f.testo) return;
  x.fillStyle = INK;
  let g = corpi.testo;
  let rr;
  for (;;) {
    carattere(x, 580, g);
    rr = righe(x, f.testo, W - M * 2);
    if (rr.length * g * 1.16 < H - s - cima - 44 || g < 44) break;
    g -= 4;
  }
  rr.forEach((q, i) => x.fillText(q, M, cima + 30 + g * (1 + i * 1.16)));
}
export function dorso(tela, f, corpo) {
  const { x, H } = penna(tela);
  x.fillStyle = '#2447bd';
  x.beginPath();
  x.roundRect(0, 0, W, H, [26, 26, 0, 0]);
  x.fill();
  etichetta(x, f, corpo * 1.32, corpo, '#fff', '#fff', '');
}
export function targa(tela, testo) {
  const x = tela.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, tela.width, tela.height);
  x.fillStyle = INK;
  entro(x, testo, 640, 84, tela.width - 88);
  x.fillText(testo, 44, 110);
}
