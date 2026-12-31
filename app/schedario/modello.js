import { Schedario } from './scena.js';
import { dorso, foglio, fronte } from './carte.js';
import { paziente } from './caso.mjs';
import { fogliDelDiario } from './fogli.ts';

const PASSO = 0.82;
const ALTA = 5.44;
const attributi = {
  alpha: true,
  antialias: true,
  depth: true,
  stencil: false,
  premultipliedAlpha: true,
};
const classi = {
  minima: { riga: 82, stato: 72, testo: 116, scala: 0.8 },
  piccola: { riga: 76, stato: 62, testo: 106, scala: 0.8 },
  ampia: { riga: 62, stato: 50, testo: 88, scala: 1 },
};
const classe = (w) => (w < 330 ? 'minima' : w < 480 ? 'piccola' : 'ampia');

export function montaSchedario(elemento, locale, indice, scegli, stato) {
  const fogli = fogliDelDiario(locale);
  const nome = paziente.nome + ' ' + paziente.cognome;
  const limita = (i) =>
    Math.max(0, Math.min(fogli.length - 1, Math.trunc(Number(i)) || 0));
  let ora = limita(indice);
  let scena = null;
  let taglia = '';
  let finito = false;
  let tele = [];
  let dorsi = [];

  const radice = document.createElement('div');
  radice.className = 'schedario';
  radice.setAttribute('aria-hidden', 'true');
  const tela = document.createElement('canvas');
  radice.append(tela);
  elemento.append(radice);

  const muovi = (i, subito) => {
    ora = limita(i);
    scena?.apri(ora, subito);
  };
  const tocca = (i) => {
    muovi(i, false);
    scegli?.(i);
  };
  const dipingi = () => {
    const corpi = classi[taglia];
    fogli.forEach((f, i) => {
      fronte(tele[i], f, PASSO, corpi);
      dorso(dorsi[i], f, corpi.riga);
    });
  };
  const misura = () => {
    if (finito || !scena) return;
    const { clientWidth: w, clientHeight: h } = radice;
    if (!w || !h) return;
    if (classe(w) !== taglia) {
      taglia = classe(w);
      const nuove = () => fogli.map(() => foglio(ALTA, classi[taglia].scala));
      tele = nuove();
      dorsi = nuove();
      dipingi();
      scena.mazzo(tele, dorsi, PASSO, ALTA);
      scena.leva = taglia === 'ampia' ? 2.05 : 1.9;
      scena.scriviTarga(nome);
      scena.apri(ora, true);
    }
    scena.misura(w, h);
  };
  const ripiega = () => {
    if (finito) return;
    tela.removeEventListener('webglcontextlost', ripiega);
    scena?.distruggi();
    scena = null;
    tela.remove();
    osserva.disconnect();
    radice.remove();
    stato(false);
  };
  const punto = (e) => {
    const r = tela.getBoundingClientRect();
    return scena && r.width
      ? scena.colpisci(
          ((e.clientX - r.left) * radice.clientWidth) / r.width,
          ((e.clientY - r.top) * radice.clientHeight) / r.height,
        )
      : -1;
  };
  tela.addEventListener('click', (e) => {
    const i = punto(e);
    if (i >= 0) tocca(i);
  });
  tela.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse')
      tela.style.cursor = punto(e) >= 0 ? 'pointer' : '';
  });

  const osserva = new ResizeObserver(misura);
  const avvia = async () => {
    const pesi = [440, 460, 520, 580, 640, 700];
    await Promise.race([
      Promise.allSettled(
        pesi.map((p) => document.fonts.load(`${p} 40px Inter`, nome + ' 0123')),
      ),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    if (finito) return;
    try {
      const contesto = tela.getContext('webgl2', attributi);
      if (!contesto) throw new Error('WebGL 2 assente');
      scena = new Schedario(tela, contesto, 12, radice.clientWidth >= 480);
      scena.dopo = () => {
        scena.dopo = () => {};
        radice.classList.add('schedario-pronto');
        if (!finito) stato(true);
      };
      tela.addEventListener('webglcontextlost', ripiega);
      osserva.observe(radice);
      misura();
    } catch {
      ripiega();
    }
  };
  void avvia().catch(ripiega);

  return {
    apri(i, subito = false) {
      if (!finito) muovi(i, subito);
    },
    distruggi() {
      if (finito) return;
      finito = true;
      osserva.disconnect();
      tela.removeEventListener('webglcontextlost', ripiega);
      scena?.distruggi();
      scena = null;
      radice.remove();
    },
  };
}
