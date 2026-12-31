# getmediflow.dev

Sito di [MediFlow](https://getmediflow.dev) in [italiano](https://getmediflow.dev/) e [inglese](https://getmediflow.dev/en). Si può compilare e servire senza installare [l’applicazione](https://github.com/Wulfgardr/mediflow), creare un database o disporre di credenziali.

## Ricostruire il sito

Servono Git e la versione di Node indicata in `.nvmrc`. I test nel browser usano Google Chrome installato sul sistema, con profilo temporaneo e sandbox attiva.

```sh
git clone https://github.com/Wulfgardr/getmediflow.dev.git
cd getmediflow.dev
nvm use
npm ci --ignore-scripts --no-audit --no-fund
npm run lint
npm run build
npm run check:dist
npm run test:release
npm run test:browser
```

Per lavorare sui sorgenti si usa `npm run dev`. Per provare il pacchetto finito si avvia `npm run preview`, poi da un altro terminale si esegue il controllo HTTP.

```sh
npm run verify -- http://127.0.0.1:8789 --exact
```

`release/` contiene il sito statico completo. Su un altro server occorre servire `index.html` su `/`, risolvere ogni altro percorso senza estensione con il corrispondente file HTML, preservare le query, quindi applicare le regole in `ops/headers.txt` e `ops/redirects.txt`. Per le pagine mancanti il server deve restituire lo stato 404 con `en/404.html` sotto `/en/` e `404.html` altrove.

## Contenuti e prove

Le sette coppie di pagine sono elencate in [ops/pages.mjs](ops/pages.mjs). In [app/schedario](app/schedario) si trovano lo schedario e la scheda. Il caso è inventato. La [provenienza delle schermate](public/scheda/provenance.json) identifica la revisione dell’applicazione e le immagini originali. Una correzione dell’interfaccia va fatta a monte. Si acquisiscono nuove immagini su dati sintetici e si verificano di nuovo prima di sostituire quelle pubbliche.

La build usa le fonti e la mappa presenti nel repository. Lasciare `MEDIFLOW_SOURCE_CHECKOUT` non impostata durante la compilazione ordinaria. Per confrontare i collegamenti e i rimandi al codice con una copia locale del repository pubblico dell’applicazione si può eseguire `npm run check:source -- --checkout=/percorso/mediflow --external --report=dist/links.json` dopo la build.

[ops/approved.json](ops/approved.json) conserva le impronte SHA-256 del pacchetto di partenza, dei testi e delle risorse. Per una nuova edizione si controllano le modifiche sullo schermo e si aggiornano solo le impronte dei contenuti rivisti. I test verificano anche che un collegamento interrotto, una lingua mancante o un file estraneo blocchino la pubblicazione.

GitHub Actions ricostruisce il sito due volte a ogni modifica di `main` e per ogni pull request, poi confronta tutte le impronte. La configurazione Vite usa l’identificativo della build anche per la compatibilità dei componenti React. Con la versione di Vinext indicata nel file di blocco questo evita un identificativo casuale nel JavaScript. Verifica le pagine, il pacchetto e i percorsi in Chrome. Il test di accessibilità automatizzato con axe copre una parte dei criteri WCAG. Se un proxy locale riscrive le pagine, si può aggiungere `--direct` dopo l’URL del test Chrome per controllare la risposta originale. L’opzione vale solo per quel processo.

Il flusso manuale [Sito MediFlow](https://github.com/Wulfgardr/getmediflow.dev/actions/workflows/site.yml) aggiunge le prove HTTP e Chrome dalla rete di GitHub su `preview` o `live`. Il workflow ha accesso in sola lettura al codice e non riceve credenziali Cloudflare.

## Pubblicare una revisione

Cloudflare Workers Static Assets serve il sito su `https://getmediflow.dev/*` con [getmediflow-dev](ops/wrangler.jsonc). La zona ha anche una rotta per `http://getmediflow.dev/*`, dedicata al passaggio a HTTPS. Le due rotte si configurano nella zona del dominio e rimangono invariate durante l’aggiornamento dei contenuti. L’[indirizzo workers.dev](https://getmediflow-dev.leopg.workers.dev/) segue la versione attiva ed è escluso dall’indicizzazione. Per provare una modifica prima di attivarla si usa l’URL della singola versione.

Partire dal commit che ha superato i controlli, con Git pulito e una sessione Wrangler autorizzata sul servizio. Compilare e verificare come sopra. Annotare la versione attiva prima di caricare la candidata.

```sh
git status --short
node_modules/.bin/wrangler deployments list --config ops/wrangler.jsonc
npm run versions:upload -- --tag "$(git rev-parse --short=12 HEAD)" --message "$(git rev-parse HEAD)"
```

Usare l’URL e l’identificativo restituiti dal caricamento nei comandi seguenti. `--exact` confronta anche i file generati con la build locale che si sta pubblicando.

```sh
npm run verify -- "$URL_VERSIONE" --exact
npm run test:browser -- "$URL_VERSIONE"
npm run versions:deploy -- "$ID_VERSIONE@100%"
npm run verify -- https://getmediflow.dev --exact
npm run test:browser -- https://getmediflow.dev
```

Controllare dal workflow anche `live`. Verificare che la scelta di «Telefonata» apra la scheda corrispondente e che il cambio di lingua e i collegamenti alla mappa funzionino su telefono e desktop.

## Reindirizzamento da HTTP

[getmediflow-http](ops/wrangler-http.jsonc) contiene [una sola regola](ops/http/_redirects) che restituisce 301 verso HTTPS, preservando percorsi e parametri. Non contiene pagine. Si aggiorna solo se cambia quella regola. Su una zona già gestita da Cloudflare con DNS web in proxy, abbinare a ciascun servizio la rotta con lo schema esplicito. Una rotta senza schema intercetterebbe entrambi i protocolli.

Per verificare il reindirizzamento in locale avviare il primo comando, poi eseguire il secondo da un altro terminale.

```sh
node_modules/.bin/wrangler dev --config ops/wrangler-http.jsonc --local --ip 127.0.0.1 --port 8791
npm run verify -- http://127.0.0.1:8791
```

Per ricreare ciascun servizio vuoto usare `node_modules/.bin/wrangler deploy --config ops/wrangler.jsonc` per il sito e `node_modules/.bin/wrangler deploy --config ops/wrangler-http.jsonc` per il reindirizzamento. Provare gli URL delle versioni prima di collegare le rotte. Per le revisioni successive del solo reindirizzamento usare i comandi Wrangler `versions upload` e `versions deploy` con `--config ops/wrangler-http.jsonc`. Controllare HTTP con `npm run verify -- https://getmediflow.dev`.

## Recupero

Per tornare alla versione precedente del servizio usare il suo ID, ricontrollare il dominio pubblico e ripetere la verifica dal commit ripristinato.

```sh
npm run rollback -- "$ID_PRECEDENTE" --message "Ripristino della versione verificata"
node_modules/.bin/wrangler deployments list --config ops/wrangler.jsonc
```

Per annullare il primo passaggio al servizio, finché l’origine precedente risponde ancora, in Cloudflare aprire la zona `getmediflow.dev`, verificare il nome del servizio e rimuovere soltanto la rotta `https://getmediflow.dev/*` collegata a `getmediflow-dev`. Controllare la risposta HTTPS dell’origine nelle due lingue. I record DNS e di posta rimangono invariati. Per riattivare il sito verificato si associa di nuovo la stessa rotta al servizio. Se si vuole ripristinare anche il precedente 301, verificare prima che sia disponibile e rimuovere solo la rotta `http://getmediflow.dev/*` di `getmediflow-http`.
