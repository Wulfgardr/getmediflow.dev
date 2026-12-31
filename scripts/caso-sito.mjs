import { paziente, dataCampione } from '../app/schedario/caso.mjs';

export function casoSito(originale) {
  const nome = "firstName: 'Nomett', lastName: 'Sintetica'";
  const oggi = 'const date = new Date();';
  if (originale.split(nome).length !== 2 || originale.split(oggi).length !== 2)
    throw new Error(
      'Il caso sintetico di MediFlow è cambiato. Controlla i campi prima di aggiornare le schermate.',
    );
  return originale
    .replace(
      nome,
      `firstName: '${paziente.nome}', lastName: '${paziente.cognome}'`,
    )
    .replace(oggi, `const date = new Date('${dataCampione}');`);
}
