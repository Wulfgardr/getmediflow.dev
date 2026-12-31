const t = (it, en) => ({ it, en });
const at = (path, from, to, proof) => ({ path, lines: [from, to], proof });
const visit =
  'native/MediFlowMac/Sources/MediFlowAppleShared/MobileVisitModel.swift';

export const flows = [
  {
    id: 'entry',
    title: t('Quando si registra la visita?', 'When is a visit saved?'),
    note: t(
      'Finché non confermi, la visita resta in bozza.',
      'Until you confirm, the entry is a draft.',
    ),
    nodes: [
      {
        node: 'components',
        ink: 'draft',
        title: t('La bozza', 'The draft'),
        text: t(
          'Scrivi nella scheda e rileggi il testo. Se serve, puoi ancora correggerlo.',
          'Write the note in the record and read it back. You can still edit it.',
        ),
        source: at(
          'components/patient-entry-composer.tsx',
          594,
          606,
          'await db.entries.add({',
        ),
      },
      {
        node: 'security',
        ink: 'draft',
        title: t('La conferma', 'Confirmation'),
        text: t(
          'Quando confermi, il browser cifra i campi protetti e li invia al computer che ospita MediFlow.',
          'When you confirm, the browser encrypts the protected fields and sends them to the computer running MediFlow.',
        ),
        source: at('lib/db.ts', 483, 498, 'await this.encryptItem(item)'),
      },
      {
        node: 'routes',
        ink: 'draft',
        title: t('La sessione', 'Session check'),
        text: t(
          'MediFlow controlla che la sessione sia valida e che tu stia usando l’archivio giusto.',
          'MediFlow checks your session and makes sure you are using the right archive.',
        ),
        stop: t(
          'Se la sessione è scaduta, il diario resta invariato.',
          'If the session has expired, the diary stays unchanged.',
        ),
        source: at(
          'app/api/entries/route.ts',
          67,
          87,
          'if (!session) return unauthorizedResponse();',
        ),
      },
      {
        node: 'database',
        ink: 'recorded',
        title: t('La voce nel diario', 'The diary entry'),
        text: t(
          'MediFlow registra la voce insieme al nome di chi l’ha scritta. Se una delle due operazioni fallisce, annulla anche l’altra.',
          'MediFlow saves the note and its author together. If either step fails, it rolls both back.',
        ),
        source: at(
          'lib/entry-write-operation.ts',
          78,
          140,
          "eventType: 'entry.created'",
        ),
      },
    ],
  },
  {
    id: 'document',
    title: t(
      'Se rivedo un referto, la scheda cambia?',
      'Does reviewing a report change the record?',
    ),
    note: t(
      'Puoi salvare la revisione e decidere più tardi se aggiornare la scheda.',
      'You can save the review and decide later whether to update the record.',
    ),
    nodes: [
      {
        node: 'documents',
        ink: 'proposal',
        title: t('Il referto', 'The report'),
        text: t(
          'MediFlow legge il file sul computer. I dati che ne ricava compaiono fra le proposte da rivedere.',
          'MediFlow reads the file on your computer. The items it extracts appear as suggestions for review.',
        ),
        source: at(
          'lib/domain/documents/dossier-import.ts',
          780,
          787,
          "decision: 'pending'",
        ),
      },
      {
        node: 'review',
        ink: 'draft',
        title: t('La revisione', 'Your review'),
        text: t(
          'Confronta ogni proposta con il referto. Anche se l’accetti e salvi la revisione, la scheda resta invariata.',
          'Compare each suggestion with the report. Accepting it and saving the review leaves the record unchanged.',
        ),
        action: t('Applica alla scheda', 'Apply to record'),
        source: at(
          'components/dossier-import-panel.tsx',
          1048,
          1092,
          'Accetta',
        ),
      },
      {
        node: 'domain',
        ink: 'draft',
        title: t('Il controllo del testo', 'Source check'),
        text: t(
          'Prima di scrivere, MediFlow ricontrolla il paziente, il documento e la versione del testo.',
          'Before saving, MediFlow checks the patient, the document and the text version again.',
        ),
        stop: t(
          'Se non riesce a verificare il testo, si ferma e ti avvisa.',
          'If it cannot verify the text, it stops and tells you.',
        ),
        source: at(
          'lib/document-dossier-session.ts',
          1408,
          1430,
          'Testo del documento non verificabile: voce non scritta.',
        ),
      },
      {
        node: 'database',
        ink: 'recorded',
        title: t('La fonte', 'The source'),
        text: t(
          'La voce nel diario conserva il collegamento al referto. Puoi riaprirlo da lì.',
          'The diary entry links back to the report so you can open it again.',
        ),
        source: at(
          'lib/document-dossier-session.ts',
          1170,
          1177,
          'attachments: [attachmentId]',
        ),
      },
    ],
  },
  {
    id: 'visit',
    title: t(
      'Dov’è la nota scritta a domicilio?',
      'Where is the note from a home visit?',
    ),
    note: t(
      'All’inizio resta sull’iPhone. Al rientro puoi verificare la registrazione sul Mac. Questa funzione è in prova.',
      'At first, the note stays on your iPhone. When you return, you can check that it was saved on the Mac. This feature is in testing.',
    ),
    nodes: [
      {
        node: 'native',
        ink: 'draft',
        title: t('Prima di uscire', 'Before you leave'),
        text: t(
          'Prepari sull’iPhone una copia cifrata della scheda.',
          'Save an encrypted copy of the record on your iPhone.',
        ),
        source: at(visit, 99, 142, 'func prepare(patientID: String'),
      },
      {
        node: 'native',
        ink: 'draft',
        title: t('A domicilio', 'At home'),
        text: t(
          'Puoi scrivere la nota anche senza rete. Per ora rimane sul telefono.',
          'You can write the note offline. For now, it stays on your phone.',
        ),
        action: t('Ricollega l’iPhone', 'Reconnect iPhone'),
        source: at(visit, 206, 226, 'record.note.text = text'),
      },
      {
        node: 'security',
        ink: 'draft',
        title: t('Al rientro', 'Back at the clinic'),
        text: t(
          'Riapri la sessione. L’iPhone confronta la copia che hai portato con te con la scheda sul Mac.',
          'Sign back in. The iPhone compares the copy you took with you against the record on the Mac.',
        ),
        source: at(visit, 271, 297, 'Sul Mac niente è cambiato.'),
      },
      {
        node: 'native',
        ink: 'draft',
        title: t('La rilettura', 'Review'),
        text: t(
          'Rileggi l’appunto e prepari una voce per il diario.',
          'Read the note back and prepare a diary entry.',
        ),
        stop: t(
          'Se la scheda è cambiata nel frattempo, devi rivederla prima di proseguire.',
          'If the record changed while you were away, review it before continuing.',
        ),
        source: at(visit, 300, 322, 'throw MobileVisitError.changed'),
      },
      {
        node: 'routes',
        ink: 'draft',
        title: t('L’invio', 'Transfer'),
        text: t(
          'Il Mac controlla i permessi del telefono per quell’ambulatorio.',
          'The Mac checks whether this phone can write to the clinic’s records.',
        ),
        source: at(
          'app/api/v1/network/patients/[id]/entries/route.ts',
          37,
          49,
          'requireNetworkWriteContext(request, NETWORK_ENTRY_WRITE_CAPABILITY)',
        ),
      },
      {
        node: 'database',
        ink: 'recorded',
        title: t('La verifica', 'Confirmation'),
        text: t(
          'L’iPhone rilegge la voce. Se coincide, compare «Registrazione confermata sul Mac».',
          'The iPhone reads the entry back. If it matches, the app confirms that the Mac saved it.',
        ),
        source: at(visit, 392, 405, 'Registrazione confermata sul Mac.'),
      },
    ],
  },
  {
    id: 'chat',
    title: t('Che cosa può vedere la chat?', 'What can the chat service see?'),
    note: t(
      'Il fornitore riceve quello che scrivi direttamente in chat. MediFlow controlla quali dati della cartella può condividere.',
      'The provider receives anything you type directly into chat. MediFlow controls which parts of the record it can share.',
    ),
    nodes: [
      {
        node: 'headless',
        ink: 'proposal',
        title: t('La richiesta', 'Your request'),
        text: t(
          'Cerca il paziente in MediFlow. Quello che scrivi direttamente nella chat arriva al suo fornitore prima di qualsiasi filtro di MediFlow.',
          'Look up the patient in MediFlow. Anything you type directly into the chat reaches the provider before MediFlow can filter it.',
        ),
        source: at(
          'packages/mcp/src/desktop-chat-server.ts',
          8,
          58,
          'arriva al fornitore prima del filtro',
        ),
      },
      {
        node: 'routes',
        ink: 'proposal',
        title: t('I permessi', 'Permissions'),
        text: t(
          'MediFlow verifica quale applicazione chiede i dati e se è autorizzata a riceverli.',
          'MediFlow checks which app is asking for data and whether it is allowed to receive it.',
        ),
        source: at(
          'app/api/agent/v1/desktop-chat/route.ts',
          13,
          20,
          'allowsClinicalEgress === true',
        ),
      },
      {
        node: 'security',
        ink: 'proposal',
        title: t('L’anteprima', 'Preview'),
        text: t(
          'Vedi quali dati verrebbero inviati. Se il tempo scade, la richiesta si chiude.',
          'Review the data that would be sent. The request closes when the time runs out.',
        ),
        action: t('Simula la conferma', 'Simulate approval'),
        source: at(
          'components/desktop-chat-consent.tsx',
          184,
          192,
          'Tempo per autorizzare',
        ),
      },
      {
        node: 'domain',
        ink: 'proposal',
        title: t('La risposta', 'The reply'),
        text: t(
          'MediFlow confronta la proposta della chat con la fonte.',
          'MediFlow checks the suggestion against its source.',
        ),
        stop: t(
          'Se manca un codice fiscale valido o la fonte è cambiata, MediFlow non accetta la proposta.',
          'MediFlow rejects the suggestion if the Italian tax code is missing or invalid, or the source has changed.',
        ),
        source: at(
          'lib/desktop-chat/deposit.ts',
          15,
          24,
          'isValidItalianTaxCode(patient.tax_code)',
        ),
      },
      {
        node: 'decisions',
        ink: 'proposal',
        title: t('Da decidere', 'Pending decisions'),
        text: t(
          'La proposta compare in «Da decidere». Puoi confrontarla con la scheda prima di decidere se usarla.',
          'The suggestion appears under “Pending decisions”. Compare it with the record before deciding whether to use it.',
        ),
        source: at(
          'components/desktop-chat-consent.tsx',
          27,
          30,
          'Proposta ricevuta in «Da decidere». La scheda è invariata.',
        ),
      },
    ],
  },
  {
    id: 'backup',
    title: t('La copia si può ripristinare?', 'Can you restore the backup?'),
    note: t(
      'Per sapere se puoi recuperare l’archivio serve anche un ripristino di prova.',
      'A test restore tells you whether you can recover the archive.',
    ),
    nodes: [
      {
        node: 'security',
        ink: 'recorded',
        title: t('L’accesso', 'Sign in'),
        text: t(
          'Accedi come amministratore con la passphrase completa.',
          'Sign in as an administrator with the full passphrase.',
        ),
        source: at(
          'components/recovery-backup-download.ts',
          22,
          24,
          "unlockCredential === 'passphrase' && role === 'admin'",
        ),
      },
      {
        node: 'components',
        ink: 'recorded',
        title: t('La destinazione', 'Destination'),
        text: t(
          'Scegli dove salvare il file. Se il computer si guasta, una copia tenuta altrove ti permette di recuperare i dati.',
          'Choose where to save the file. A copy kept elsewhere can help you recover your data if the computer fails.',
        ),
        source: at(
          'components/recovery-backup-download.ts',
          33,
          46,
          '.mediflow-recovery',
        ),
      },
      {
        node: 'database',
        ink: 'recorded',
        title: t('La copia temporanea', 'Temporary copy'),
        text: t(
          'MediFlow prepara un file temporaneo che solo l’utente del computer che esegue il programma può leggere.',
          'MediFlow creates a temporary file that only the user running the program can read.',
        ),
        stop: t(
          'Se mancano i dati per recuperare la chiave, la procedura si ferma.',
          'If the information needed to recover the key is missing, the process stops.',
        ),
        source: at(
          'lib/recovery-backup-server.ts',
          50,
          72,
          "refuse('recovery_wrapping_missing')",
        ),
      },
      {
        node: 'backup',
        ink: 'recorded',
        title: t('La cifratura', 'Encryption'),
        text: t(
          'Il browser cifra la copia un blocco alla volta. Chiude il file quando ha ricevuto tutti i blocchi.',
          'The browser encrypts the backup one block at a time. It closes the file once it has received every block.',
        ),
        source: at(
          'components/security-provider.tsx',
          780,
          799,
          'encryptRecoveryBackupStream(',
        ),
      },
      {
        node: 'components',
        ink: 'recorded',
        title: t('La verifica', 'Verification'),
        text: t(
          'Riapri la copia per verificarne la cifratura. MediFlow indica se devi ancora provare il ripristino.',
          'Reopen the backup to check its encryption. MediFlow tells you if you still need to test a restore.',
        ),
        source: at(
          'components/recovery-backup-ui.tsx',
          44,
          54,
          'Non è ancora stato provato un ripristino',
        ),
      },
    ],
  },
];
