import { createHash } from 'node:crypto';
import { flows } from './atlas-flows.mjs';
const t = (it, en) => ({ it, en });
const limit = (it, en, source, quote, quoteEn) => ({
  text: t(it, en),
  source,
  quote,
  quoteEn,
});
const step = (it, en, descriptionIt, descriptionEn, path) => ({
  title: t(it, en),
  description: t(descriptionIt, descriptionEn),
  path,
});

export const puntoInchiostro = {
  current: '0186-punto-inchiostro',
  previous: '0144-punto-inchiostro',
};

const mapped = [
  {
    id: 'routes',
    state: 'main',
    code: '01',
    kind: 'screen',
    title: t('Pagine e richieste al server', 'Pages and server requests'),
    summary: t(
      'Il server controlla la sessione e i permessi di chi apre una pagina o invia una richiesta.',
      'The server checks the session and permissions for each request.',
    ),
    what: t(
      'Le pagine mostrano pazienti, diario e impostazioni. Il server verifica le richieste prima di passarle al servizio che le esegue.',
      'The pages show patients, the diary and settings. The server checks each request before it reaches the relevant service.',
    ),
    how: t(
      'Nella cartella app/ si trovano le pagine e gli indirizzi delle API. Le richieste dei programmi esterni seguono le regole di /api/v1.',
      'The app/ directory contains pages and API routes. External applications follow the rules for /api/v1.',
    ),
    paths: ['app/', 'app/api/patients/route.ts'],
    docs: ['ARCHITECTURE.md'],
    adrs: ['0123', '0010'],
    conditions: [
      limit(
        'Quando cambi pagina potresti perdere una bozza. Il browser conserva la disposizione delle schermate, ma il salvataggio automatico delle bozze non è garantito.',
        'You may lose a draft when you change pages. The browser remembers the layout, but drafts may not be saved automatically.',
        'docs/adr/0123-official-web-ui-navigation-compositions.md',
        'non promette recupero durevole di tutte le bozze o salvataggio automatico.',
        'does not promise durable recovery of all drafts or automatic saving.',
      ),
    ],
    steps: [
      step(
        'Richiesta',
        'Request',
        'Apro una pagina o chiedo un’operazione.',
        'I open a page or request an operation.',
        'app/',
      ),
      step(
        'Accesso',
        'Access check',
        'La route verifica sessione ed ambito.',
        'The route checks session and scope.',
        'app/api/patients/route.ts',
      ),
      step(
        'Servizio',
        'Service',
        'Le regole cliniche restano nei servizi del dominio.',
        'Clinical rules stay inside domain services.',
        'lib/domain/',
      ),
    ],
  },
  {
    id: 'components',
    state: 'main',
    code: '02',
    kind: 'cards',
    title: t('Schermate', 'Screens'),
    summary: t(
      'Come riconosci una proposta, una bozza e una voce registrata.',
      'How to tell a suggestion, a draft and a saved entry apart.',
    ),
    what: t(
      'Le schermate usano gli stessi elenchi, allegati e comandi di conferma. Colore e testo indicano a che punto è ciascuna voce.',
      'Screens share lists, attachments and confirmation controls. Labels and colour show the status of each item.',
    ),
    how: t(
      'Il documento Punto d’inchiostro descrive i colori dei diversi stati. Le pagine usano gli stessi componenti React per mostrarli.',
      'The Punto d’inchiostro design guide assigns a colour to each state. Pages use the same React components to show them.',
    ),
    paths: ['components/', 'components/document-upload.tsx'],
    docs: ['DESIGN.md'],
    adrs: [puntoInchiostro.current],
    conditions: [
      limit(
        'Le misure pubblicate non coprono tutte le finestre di dialogo o tutti i messaggi di errore. Restano da verificare lo zoom e l’uso con le tecnologie assistive.',
        'The published measurements cover only some dialogs and error messages. Zoom and assistive technologies still need testing.',
        'docs/known-limitations.md',
        'non copre ogni dialogo, ogni stato di errore',
        'does not cover every dialog, every error state',
      ),
    ],
    steps: [
      step(
        'Vista',
        'View',
        'I dati si dispongono intorno al compito della visita.',
        'Data is laid out around the task of the visit.',
        'components/',
      ),
      step(
        'Azione',
        'Action',
        'Il controllo deve dire chiaramente che cosa fa ai dati.',
        'Controls are meant to state clearly what they do to the data.',
        'DESIGN.md',
      ),
      step(
        'Esito',
        'Outcome',
        'Lo stato visibile deve corrispondere all’esito osservato.',
        'The visible state must match the observed outcome.',
        `docs/adr/${puntoInchiostro.current}.md`,
      ),
    ],
  },
  {
    id: 'documents',
    state: 'main',
    code: '03',
    kind: 'cards',
    title: t('Lettura dei documenti', 'Reading documents'),
    summary: t(
      'Come ritrovare nel referto il testo da cui è stato ricavato un dato.',
      'How to find the original passage in a report.',
    ),
    what: t(
      'MediFlow estrae il testo sul computer. Quando serve riconosce le parole nelle immagini delle pagine supportate. Ogni dato conserva il rimando al documento di origine.',
      'MediFlow extracts text on your computer. Where needed, it recognises words in images on supported pages. Each item links back to the original document.',
    ),
    how: t(
      'AnyDoc estrae il testo sul computer. Prima di proporre una sintesi, MediFlow controlla il documento e la sua provenienza.',
      'AnyDoc extracts the text on your computer. MediFlow checks the document and its source before offering a summary.',
    ),
    paths: [
      'lib/domain/documents/',
      'lib/domain/documents/anydoc-local-extraction-runner.ts',
      'components/document-upload.tsx',
    ],
    docs: ['ARCHITECTURE.md'],
    adrs: ['0099', '0102', '0128'],
    conditions: [
      limit(
        'Il riconoscimento del testo si interrompe con immagini caricate direttamente, PDF cifrati, file di formato incerto o se manca il motore locale. I vecchi indirizzi del servizio OCR restituiscono l’errore 410.',
        'Text recognition stops if you upload a standalone image, the PDF is encrypted, the file format is unclear or the local engine is missing. The old OCR endpoints return HTTP 410.',
        'docs/known-limitations.md',
        'Immagini dirette, documenti cifrati, formati ambigui o assenza del motore locale interrompono il percorso senza ripieghi; le route OCR legacy rispondono `410`.',
        'Direct images, encrypted documents, ambiguous formats or the absence of the local engine stop the workflow without fallbacks. Legacy OCR routes return `410`.',
      ),
    ],
    steps: [
      step(
        'Documento',
        'Document',
        'Scelgo il file del paziente.',
        'I pick the patient’s file.',
        'components/document-upload.tsx',
      ),
      step(
        'Estrazione locale',
        'Local extraction',
        'Il testo esce sul computer senza invii impliciti.',
        'Text is extracted on the machine with no implicit external transfer.',
        'lib/domain/documents/anydoc-local-extraction-runner.ts',
      ),
      step(
        'Fonte e contesto',
        'Source and context',
        'Il risultato resta legato al file ed al paziente giusti.',
        'The output stays tied to the right file and patient.',
        'lib/ai-providers/fabric/document-synthesis-production-operation.ts',
      ),
    ],
  },
  {
    id: 'fabric',
    state: 'off',
    code: '04',
    kind: 'tall',
    title: t('Funzioni di intelligenza artificiale', 'AI features'),
    summary: t(
      'Quali proposte puoi chiedere a un modello e quali dati può ricevere.',
      'Which suggestions a model can make and which data it can receive.',
    ),
    what: t(
      'Se attivi una funzione, il modello prepara una bozza. MediFlow controlla separatamente che il modello sia disponibile, che possa ricevere i dati e che tu possa registrare il risultato.',
      'When enabled, a model can prepare a draft. MediFlow checks model availability, permission to share data and permission to save the result separately.',
    ),
    how: t(
      'MediFlow abbina il modello alla funzione richiesta. Prima di mostrarti una sintesi verifica quali dati hai selezionato, il contesto e la fonte.',
      'MediFlow matches the model to the task. Before showing a summary it checks the selected data, the context and the source.',
    ),
    paths: [
      'lib/ai-providers/fabric/',
      'lib/ai-providers/fabric/function-model-dispatch.ts',
      'lib/ai-providers/fabric/document-synthesis-production-operation.ts',
    ],
    docs: ['docs/known-limitations.md'],
    adrs: ['0129', '0100', '0134'],
    conditions: [
      limit(
        'Nella nota del 16 ottobre la generazione con ChatGPT per le quattro funzioni era ancora da verificare. La nota non documenta una nuova prova su questa versione, né una valutazione per l’uso clinico.',
        'The 16 October note lists ChatGPT generation for all four functions as unverified. It reports neither a further test on this version nor an assessment for clinical use.',
        'docs/known-limitations.md',
        'La generazione nelle quattro funzioni non è ancora stata verificata',
        'Generation in the four functions has not yet been verified',
      ),
    ],
    steps: [
      step(
        'Funzione',
        'Function',
        'Viene chiesta una funzione con un nome preciso.',
        'A named function is requested.',
        'lib/ai-providers/fabric/function-model-dispatch.ts',
      ),
      step(
        'Controlli',
        'Checks',
        'Fonte, contesto e disponibilità devono reggere ancora.',
        'Source, context and availability must still hold.',
        'lib/ai-providers/fabric/document-synthesis-production-operation.ts',
      ),
      step(
        'Proposta',
        'Proposal',
        'Arriva solo un’anteprima da leggere.',
        'Only a preview comes back to read.',
        'lib/ai-providers/fabric/document-synthesis-fabric-production-composition.ts',
      ),
    ],
  },
  {
    id: 'review',
    state: 'main',
    code: '05',
    kind: 'gate',
    title: t('Revisione dei documenti', 'Reviewing documents'),
    summary: t(
      'Come confrontare un dato con il documento prima di registrarlo.',
      'How to compare an item with its source before saving it.',
    ),
    what: t(
      'Puoi correggere, accettare o scartare ogni proposta. Salvare la revisione conserva le tue scelte. Per aggiornare la scheda devi ancora applicarle.',
      'Edit, accept or reject each suggestion. Saving the review keeps your choices. Apply them to update the record.',
    ),
    how: t(
      'MediFlow tiene separati il testo letto, la tua decisione e la modifica della scheda.',
      'MediFlow keeps the extracted text, your decision and the change to the record separate.',
    ),
    paths: [
      'components/dossier-import-panel.tsx',
      'lib/domain/documents/dossier-import.ts',
      'lib/document-dossier-session.ts',
    ],
    docs: ['docs/clinical-write-roster.md'],
    adrs: ['0051', '0084'],
    conditions: [
      limit(
        'Le anteprime di Smart Import e Document Synthesis richiedono la tua revisione. Solo quando applichi le scelte cambiano le diagnosi o le terapie.',
        'Smart Import and Document Synthesis both need your review. Diagnoses and medications change only when you apply your choices.',
        'docs/adr/0084-document-diagnoses-review-only.md',
        'Il servizio non aggiunge o aggiorna `patients.diagnoses` automaticamente.',
        'The service does not automatically add or update `patients.diagnoses`.',
      ),
    ],
    steps: [
      step(
        'Confronto',
        'Compare',
        'Leggo i dati proposti accanto ai passaggi originali.',
        'I read proposed values next to the original passages.',
        'components/dossier-import-panel.tsx',
      ),
      step(
        'Scelta',
        'Choose',
        'Accetto, correggo o lascio fuori ogni voce.',
        'I accept, edit or leave out each item.',
        'lib/domain/documents/dossier-import.ts',
      ),
      step(
        'Decisione',
        'Decision',
        'La scelta viene chiusa in un contratto esplicito.',
        'The choice is sealed in an explicit contract.',
        'lib/document-dossier-session.ts',
      ),
    ],
  },
  {
    id: 'domain',
    state: 'main',
    code: '06',
    kind: 'slab',
    title: t('Regole di registrazione', 'Saving changes'),
    summary: t(
      'Che cosa viene controllato prima di modificare una scheda.',
      'What MediFlow checks before changing a record.',
    ),
    what: t(
      'Prima di registrare una modifica, MediFlow verifica il paziente, la versione della scheda e i permessi necessari per quella specifica operazione.',
      'Before saving a change, MediFlow checks the patient, the record version and the permissions required for that operation.',
    ),
    how: t(
      'Le regole sono in lib/domain/. Il registro delle scritture specifica quali controlli deve superare ogni operazione.',
      'The rules live in lib/domain/. The list of write operations specifies the checks required for each one.',
    ),
    paths: ['lib/domain/', 'lib/domain/documents/dossier-import.ts'],
    docs: ['docs/clinical-write-roster.md', 'ARCHITECTURE.md'],
    adrs: ['0051', '0086'],
    conditions: [
      limit(
        'Le quattro funzioni esaminate generano proposte. Da sole non modificano diagnosi o terapie. La presenza di un servizio attivo sul computer non ne dimostra l’idoneità all’uso clinico.',
        'The four functions examined generate suggestions. They cannot change diagnoses or treatments on their own. A running local service is no evidence of clinical readiness.',
        'docs/known-limitations.md',
        "Nessuno dei percorsi applica diagnosi, terapie o altri dati clinici. Ollama e ATHENA/MLX sono provider locali assegnati a funzioni specifiche: non vi sono un provider generico o un ripiego silenzioso, e trovare un processo disponibile non equivale a dimostrarne la prontezza per l'uso clinico.",
        'None of the paths apply diagnoses, treatments or other clinical data. Ollama and ATHENA/MLX are local providers assigned to specific functions: there is no generic provider or silent fallback, and finding an available process does not demonstrate its readiness for clinical use.',
      ),
    ],
    steps: [
      step(
        'Controllo',
        'Validate',
        'Verifica dati e decisione esplicita.',
        'Checks the payload and explicit decision.',
        'lib/domain/documents/dossier-import.ts',
      ),
      step(
        'Autorizzazione',
        'Authorise',
        'Applica il contratto previsto per quell’operazione.',
        'Enforces the contract for that operation.',
        'lib/domain/',
      ),
      step(
        'Scrittura',
        'Record',
        'Scrive con controlli di versione e riga di audit.',
        'Writes with version checks and an audit line.',
        'docs/clinical-write-roster.md',
      ),
    ],
  },
  {
    id: 'database',
    state: 'main',
    code: '07',
    kind: 'store',
    title: t('Archivio sul computer', 'Local archive'),
    summary: t(
      'Dove sono salvate le schede e come si aggiorna l’archivio.',
      'Where records are kept and how the archive is updated.',
    ),
    what: t(
      'L’archivio è un file SQLite sul computer. Prima di aprirlo o aggiornarlo, MediFlow controlla il file, i dati rimasti da operazioni precedenti e la possibilità di ripristinare la versione precedente.',
      'The archive is a SQLite file on your computer. Before opening or upgrading it, MediFlow checks the file, data left by earlier operations and whether the previous version can be restored.',
    ),
    how: t(
      'Drizzle descrive la struttura dei dati. Quando apri l’archivio, MediFlow controlla la versione dello schema SQLite.',
      'Drizzle describes the data structure. When you open the archive, MediFlow checks the SQLite schema version.',
    ),
    paths: [
      'lib/db-server.ts',
      'lib/schema.ts',
      'lib/sqlite-schema-open.ts',
      'lib/sqlite-schema.ts',
      'drizzle/',
    ],
    docs: ['docs/backup-restore-drill.md'],
    adrs: ['0080', '0138', '0144-archive'],
    conditions: [
      limit(
        'I file SQL storici restano per consultazione. MediFlow non li esegue all’avvio. Servono prove separate per il ripristino e per il passaggio a una nuova versione.',
        'The old SQL files are kept for reference. MediFlow does not run them at startup. Restoring and upgrading the archive require separate tests.',
        'docs/adr/0080-serialize-sqlite-schema-guards-at-bootstrap.md',
        'I file `drizzle/*.sql` restano artefatti storici e non vengono replayati al runtime.',
        'The `drizzle/*.sql` files remain historical artefacts and are not replayed at runtime.',
      ),
    ],
    steps: [
      step(
        'Apertura',
        'Open',
        'Controlla archivio, residui e permessi.',
        'Checks the archive, leftovers and permissions.',
        'lib/sqlite-schema-open.ts',
      ),
      step(
        'Aggiornamento',
        'Upgrade',
        'Aggiorna lo schema lungo un percorso versionato.',
        'Updates the schema along a versioned path.',
        'lib/sqlite-schema.ts',
      ),
      step(
        'Salvataggio',
        'Persist',
        'Conserva dati clinici e registro delle operazioni.',
        'Stores clinical data and the operation log.',
        'lib/db-server.ts',
      ),
    ],
  },
  {
    id: 'security',
    state: 'main',
    code: '08',
    kind: 'gate',
    title: t('Accessi e permessi', 'Access and permissions'),
    summary: t(
      'Quali operazioni richiedono un ruolo preciso o una conferma con il PIN.',
      'Which actions require a specific role or PIN confirmation.',
    ),
    what: t(
      'I permessi dipendono dalla sessione e dal ruolo attivo. Per alcune operazioni serve anche il PIN. Campi cifrati, file di archivio e copie di sicurezza hanno protezioni diverse.',
      'Permissions depend on the session and active role. Some actions also require a PIN. Encrypted fields, archive files and backups have separate safeguards.',
    ),
    how: t(
      'In lib/security/ trovi i controlli sui permessi. Le decisioni di progetto indicano quando serve una conferma aggiuntiva.',
      'The permission checks are in lib/security/. The design decisions explain when you need to confirm an action again.',
    ),
    paths: ['lib/security/'],
    docs: ['SECURITY.md', 'docs/data-at-rest-matrix.md'],
    adrs: ['0097', '0143'],
    conditions: [
      limit(
        'All’avvio MediFlow regola i permessi dei file SQLite dell’utente corrente. Esclude collegamenti simbolici, file di altri utenti e cartelle personalizzate. Questo controllo non cifra l’archivio.',
        'At startup MediFlow adjusts permissions on the current user’s SQLite files. It skips symbolic links, files belonging to other users and custom folders. This check does not encrypt the archive.',
        'docs/known-limitations.md',
        'Non è una verifica degli ACL Windows né una cifratura del database.',
        'It is neither a check of Windows ACLs nor database encryption.',
      ),
    ],
    steps: [
      step(
        'Sessione',
        'Session',
        'L’accesso deve essere ancora valido.',
        'The session must still be valid.',
        'lib/security/',
      ),
      step(
        'Ruolo',
        'Role',
        'Il ruolo attivo deve ammettere quell’azione.',
        'The active role must allow that action.',
        'docs/adr/0097-active-role-session-and-step-up-authorization.md',
      ),
      step(
        'Protezione',
        'Protection',
        'Si applicano i controlli sul campo e sul file.',
        'Field and file protections apply.',
        'docs/data-at-rest-matrix.md',
      ),
    ],
  },
  {
    id: 'headless',
    state: 'trial',
    code: '09',
    kind: 'tall',
    title: t('Richieste dalla chat', 'Chat requests'),
    summary: t(
      'A quali operazioni di MediFlow può accedere un assistente e con quali permessi.',
      'Which actions an assistant can request and which permissions it needs.',
    ),
    what: t(
      'La chat può chiedere solo le operazioni previste dal collegamento. MediFlow controlla la sessione e i permessi e conserva le chiavi dell’archivio.',
      'Chat can only request operations offered by the integration. MediFlow checks the session and permissions and keeps the archive keys.',
    ),
    how: t(
      'Le richieste della chat passano dal connettore MCP ai servizi di MediFlow. Il connettore non accede direttamente al database SQLite.',
      'The MCP connector passes requests from chat to MediFlow services. It has no direct access to the SQLite database.',
    ),
    paths: [
      'lib/headless/',
      'packages/mcp/src/contracts.ts',
      'packages/mcp/src/desktop-chat-server.ts',
      'packages/mcp/src/server.ts',
      'packages/mcp/src/operation-client.ts',
    ],
    docs: ['ARCHITECTURE.md'],
    adrs: ['0100', '0159', '0160'],
    conditions: [
      limit(
        'Un comando da solo non dà nuovi permessi e non basta per applicare una modifica. La compatibilità va verificata per ciascun programma esterno.',
        'A command alone cannot grant permission or apply a change. Compatibility needs checking for each external application.',
        'docs/adr/0100-fabric-vs-headless-semantic-plane.md',
        'Non può creare autorità, scegliere provider o venue, coniare conferme, né eseguire `apply`.',
        'It cannot create authority, choose a provider or venue, mint confirmations, or execute `apply`.',
      ),
    ],
    steps: [
      step(
        'Richiesta',
        'Intent',
        'L’assistente chiama un’operazione nominata.',
        'The assistant calls a named operation.',
        'packages/mcp/src/server.ts',
      ),
      step(
        'Contratto',
        'Contract',
        'L’operazione deve avere contratto ed autorizzazione.',
        'The operation needs a contract and permission.',
        'packages/mcp/src/contracts.ts',
      ),
      step(
        'Risposta',
        'Outcome',
        'Il server risponde solo dentro il perimetro ammesso.',
        'The server replies strictly within its allowed scope.',
        'packages/mcp/src/operation-client.ts',
      ),
    ],
  },
  {
    id: 'native',
    state: 'trial',
    code: '10',
    kind: 'screen',
    title: t('iPhone e iPad', 'iPhone and iPad'),
    summary: t(
      'Come si collega l’app al computer dell’ambulatorio.',
      'How the app connects to the clinic computer.',
    ),
    what: t(
      'Dal browser apri la cartella sul computer dell’ambulatorio. L’app per iPhone e iPad si collega a quel computer dopo l’abbinamento.',
      'Open the record in a browser on the clinic computer. Pair the iPhone or iPad app with that computer to connect.',
    ),
    how: t(
      'Il programma di avvio gestisce il collegamento. Il codice SwiftUI dell’app si trova in native/MediFlowAppleApp.',
      'The launcher manages the connection. The app’s SwiftUI code is in native/MediFlowAppleApp.',
    ),
    paths: ['native/', 'native/README.md', 'native/MediFlowAppleApp/'],
    docs: ['docs/native-setup.md', 'docs/native-testing.md'],
    adrs: ['0200', '0005'],
    conditions: [
      limit(
        'Le prove sul simulatore lasciano aperte due verifiche. Una riguarda VoiceOver sui dispositivi fisici, l’altra i requisiti dell’App Store.',
        'Two checks remain after simulator testing. One covers VoiceOver on a physical device, the other the App Store requirements.',
        'docs/known-limitations.md',
        'VoiceOver verificato su iPhone o iPad',
        'VoiceOver verified on iPhone or iPad',
      ),
    ],
    steps: [
      step(
        'App mobile',
        'Native interface',
        'L’interfaccia segue lo schermo di iPhone ed iPad.',
        'The interface adapts to iPhone and iPad.',
        'native/',
      ),
      step(
        'Contratto',
        'Shared contract',
        'Ogni richiesta passa da API documentate.',
        'Every request goes over documented APIs.',
        'native/README.md',
      ),
      step(
        'Postazione',
        'Workstation',
        'L’archivio autorevole resta sul computer dello studio.',
        'The authoritative archive stays on the clinic computer.',
        'docs/adr/0200-web-standard-launcher-e-ritiro-app-desktop.md',
      ),
    ],
  },
  {
    id: 'reference',
    state: 'main',
    code: '11',
    kind: 'store',
    title: t('Repertori', 'Reference data'),
    summary: t(
      'Dove cercare farmaci e codici e controllare la data di aggiornamento.',
      'Where to look up medicines, codes and update dates.',
    ),
    what: t(
      'I cataloghi indicano la fonte e aiutano a trovare la voce da usare. La scelta clinica spetta a chi compila la scheda.',
      'The catalogues identify their sources and help you find an item. The clinician chooses what to enter in the record.',
    ),
    how: t(
      'In lib/reference-data trovi il codice per importare i cataloghi, cercare le voci e leggerne la provenienza.',
      'The code in lib/reference-data imports catalogues, searches entries and reads their source information.',
    ),
    paths: ['lib/reference-data/'],
    docs: ['docs/known-limitations.md'],
    adrs: ['0125', '0133'],
    conditions: [
      limit(
        'Nei dati AIFA mancano il prezzo e la fascia di rimborsabilità. Le prove con dati inventati non verificano che il catalogo reale sia stato importato per intero.',
        'The AIFA data lacks the reimbursement category and price. Tests with fictional data cannot establish whether the full live catalogue was imported.',
        'docs/known-limitations.md',
        "Le prove sintetiche non attestano l'acquisizione dell'intero feed live.",
        'Synthetic tests do not attest acquisition of the entire live feed.',
      ),
    ],
    steps: [
      step(
        'Fonte',
        'Source',
        'Ogni catalogo dichiara origine e versione.',
        'Every catalogue states its origin and version.',
        'lib/reference-data/',
      ),
      step(
        'Aggiornamento',
        'Explicit update',
        'Scarica da AIFA solo con consenso esplicito.',
        'Downloads from AIFA only with explicit consent.',
        'docs/adr/0125-explicit-aifa-catalog-download.md',
      ),
      step(
        'Ricerca',
        'Lookup',
        'Aiuta a scegliere la voce, non decide al posto del medico.',
        'Helps pick an entry; never decides for the clinician.',
        'lib/reference-data/',
      ),
    ],
  },
  {
    id: 'tests',
    state: 'main',
    code: '12',
    kind: 'cards',
    title: t('Prove sul codice', 'Software tests'),
    summary: t(
      'Quali operazioni vengono provate con dati inventati.',
      'Which operations are tested with sample data.',
    ),
    what: t(
      'Le prove automatiche verificano anche che MediFlow rifiuti le operazioni vietate. Per conoscere l’esito di una prova serve il risultato relativo alla versione che ti interessa.',
      'Automated tests also check that MediFlow rejects unauthorised actions. Look up the results for the version you are using to see which tests passed.',
    ),
    how: t(
      'Playwright ripete le azioni nel browser. Altre prove controllano le singole funzioni e verificano che il codice rispetti i limiti di accesso.',
      'Playwright repeats actions in the browser. Other tests check individual functions and access restrictions in the code.',
    ),
    paths: ['e2e/', 'scripts/', 'lib/domain/documents/dossier-import.test.ts'],
    docs: ['CONTRIBUTING.md', 'docs/development-usage.md'],
    adrs: ['0130'],
    conditions: [
      limit(
        'Per questa serie di prove mancano misure dell’accuratezza del riconoscimento del testo, della qualità dei modelli e della velocità. I controlli locali coprono solo una parte delle prove previste per la versione.',
        'These tests do not measure text recognition accuracy, model quality or speed. Local checks cover only part of the test suite for this version.',
        'docs/known-limitations.md',
        'Non è registrato un benchmark per accuratezza OCR, qualità dei provider, latenza o throughput. I test locali dei contratti non consentono quindi di dichiarare prestazioni e non sostituiscono la suite finale sulla revisione esatta.',
        'No benchmark is recorded for OCR accuracy, provider quality, latency or throughput. Local contract tests therefore do not support performance claims and do not replace the final suite at the exact revision.',
      ),
    ],
    steps: [
      step(
        'Condizioni',
        'Conditions',
        'Si fissa prima il comportamento atteso.',
        'Expected behaviour is written down first.',
        'CONTRIBUTING.md',
      ),
      step(
        'Esecuzione',
        'Execution',
        'Tutto gira su archivi isolati e dati inventati.',
        'Everything runs on isolated archives and invented data.',
        'e2e/',
      ),
      step(
        'Esito',
        'Evidence',
        'Ogni prova vale per la revisione e l’ambiente dichiarati.',
        'Each result holds only for the named revision and environment.',
        'docs/development-usage.md',
      ),
    ],
  },
  {
    id: 'voice',
    state: 'trial',
    code: '13',
    kind: 'cards',
    title: t('Dettatura sul Mac', 'Dictation on Mac'),
    summary: t(
      'Come si passa da una registrazione a una bozza da rileggere.',
      'How a recording becomes a draft for review.',
    ),
    what: t(
      'Sul Mac puoi dettare una nota, registrare una visita a due voci o trascrivere un file audio. Prima di registrare il testo, rileggi in particolare i nomi dei farmaci e le dosi.',
      'On a Mac you can dictate a note, record a two-person visit or transcribe an audio file. Check medicine names and doses in particular before saving the text.',
    ),
    how: t(
      'Un servizio locale tiene l’audio in memoria, separato dal server web. Puoi installare il modello dal riquadro di registrazione o dalle Impostazioni.',
      'A local service keeps the audio in memory, separate from the web server. Install the model from the recording panel or Settings.',
    ),
    paths: ['app/api/local-voice/', 'lib/local-voice/'],
    docs: ['docs/visita-a-voce.md'],
    adrs: ['0204', '0217', '0218'],
    conditions: [
      limit(
        'Le prove pubblicate usano voci sintetiche su un solo Mac. Restano da verificare i Mac meno recenti e le voci reali.',
        'Published timings use synthetic voices on a single Mac. Older hardware and real voices still need testing.',
        'docs/adr/0218-trascrizione-del-dettato-sul-mac.md',
        'Restano da misurare i Mac meno recenti, le voci vere',
        'Older Macs and real voices still need measuring',
      ),
    ],
    steps: [
      step(
        'Modello',
        'Model',
        'Il modello si scarica solo quando lo chiedi.',
        'The model downloads only when you ask.',
        'app/api/local-voice/model/route.ts',
      ),
    ],
  },
  {
    id: 'backup',
    state: 'main',
    code: '14',
    kind: 'store',
    title: t('Copie di sicurezza', 'Backups'),
    summary: t(
      'Come preparare una copia cifrata e verificare che sia possibile ripristinarla.',
      'How to create an encrypted backup and test a restore.',
    ),
    what: t(
      'La copia completa comprende l’archivio, gli account e le chiavi protette. Per riaprirla servono il kit di recupero e la chiave su carta, conservata separatamente.',
      'A full backup includes the archive, accounts and protected keys. To reopen it, you need the recovery kit and the printed key, kept separately.',
    ),
    how: t(
      'Il server prepara una copia temporanea. Il browser la cifra a blocchi e salva il file. Dalla stessa schermata puoi programmare le copie automatiche.',
      'The server prepares a temporary copy. The browser encrypts it in blocks and saves the file. You can schedule automatic backups on the same screen.',
    ),
    paths: [
      'app/settings/backup/',
      'lib/recovery-backup-server.ts',
      'components/recovery-backup-download.ts',
      'components/recovery-backup-ui.tsx',
    ],
    docs: ['docs/backup-restore-drill.md'],
    adrs: ['0138'],
    conditions: [
      limit(
        'Una volta verificata la cifratura, resta da provare il ripristino. MediFlow te lo ricorda a fine salvataggio.',
        'Once encryption has been checked, you still need to try restoring the backup. MediFlow reminds you when the file has been saved.',
        'components/recovery-backup-ui.tsx',
        'Non è ancora stato provato un ripristino',
        'A restore has not been tried yet',
      ),
    ],
    steps: [
      step(
        'Salvataggio',
        'Save',
        'Scrive il file dove scegli tu.',
        'Writes the file wherever you choose.',
        'components/recovery-backup-download.ts',
      ),
    ],
  },
  {
    id: 'decisions',
    state: 'main',
    code: '15',
    kind: 'gate',
    title: t('Da decidere', 'Pending decisions'),
    summary: t(
      'Dove rivedere le proposte ricavate dalle visite e dai documenti.',
      'Where to review suggestions from visits and documents.',
    ),
    what: t(
      'Ogni proposta ha accanto la fonte. Se una dose è incerta, puoi lasciarla in sospeso e continuare a rivedere le altre voci.',
      'Each suggestion comes with a source. If a dose is unclear, leave it pending and continue reviewing the other items.',
    ),
    how: t(
      'La pagina «Da decidere» raccoglie le proposte già presenti in MediFlow. Quando confermi una scelta, valgono gli stessi controlli della scheda.',
      'The review page brings together suggestions already in MediFlow. Confirming a choice runs the same checks as editing the record.',
    ),
    paths: ['app/da-decidere/'],
    docs: ['docs/agent-visit.md'],
    adrs: ['0202', '0215'],
    conditions: [
      limit(
        'Una prescrizione o un consiglio non provano che la persona abbia davvero assunto il farmaco.',
        'A prescription or a recommendation does not prove the person actually took the medicine.',
        'docs/adr/0215-conferma-delle-voci-chiare.md',
        'Una prescrizione o un consiglio non attestano l’assunzione.',
        'A prescription or a piece of advice does not show that the medicine was taken.',
      ),
    ],
    steps: [
      step(
        'Scelta',
        'Decision',
        'Ogni voce si accetta, si corregge o si lascia in sospeso.',
        'Accept, edit or leave each item waiting.',
        'app/da-decidere/page.tsx',
      ),
    ],
  },
];

const reading = [
  'components',
  'decisions',
  'documents',
  'review',
  'voice',
  'native',
  'headless',
  'fabric',
  'routes',
  'security',
  'domain',
  'database',
  'backup',
  'reference',
  'tests',
];

export const structures = reading.map((id, index) => ({
  ...mapped.find((node) => node.id === id),
  code: String(index + 1).padStart(2, '0'),
}));

export { flows };

export const guide = [
  'README.md',
  'docs/start-here.md',
  'ARCHITECTURE.md',
  'docs/repository-topology.md',
  'CONTRIBUTING.md',
  'docs/MANUALE.md',
  'docs/native-setup.md',
  'docs/native-testing.md',
  'docs/known-limitations.md',
];

export const approval = {
  contentHash:
    '8a91ec35786407a8a76c818249a48d70f7ac59b39d9ad85cf35cc4d810d785e7',
  approvedOn: '2026-11-19',
};
const contentHash = createHash('sha256')
  .update(JSON.stringify({ structures, flows }))
  .digest('hex');
const approved = contentHash === approval.contentHash;
export const descriptions = {
  author: 'Gemini 4 Neon',
  reviewer: 'Leonardo Pegollo',
  approval: approved ? 'approved' : 'pending',
  approvedOn: approved ? approval.approvedOn : null,
  contentHash,
};
