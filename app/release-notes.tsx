import { measurementsRegisterUrl, type Locale } from './mediflow-copy';
import { testi } from './riga/testi';
import { release, releaseStatus } from './release-state';
import { SiteShell } from './site-shell';

export default function ReleaseNotes({ locale }: { locale: Locale }) {
  const it = locale === 'it';

  return (
    <SiteShell locale={locale} page="notes">
      <section className="explorer-intro" id="versioni">
        <h1>{testi[locale].titleNovita}</h1>
        <p>{releaseStatus[locale]}</p>
        <p>
          <a href={release.publishedUrl}>
            {it ? 'Nota della versione pubblicata' : 'Published release notes'}
          </a>
        </p>
      </section>
      <section className="release-notes">
        {release.stage === 'candidate' && (
          <>
            <h2>{it ? 'La prossima versione' : 'The next release'}</h2>
            <p>
              {it
                ? 'Sul computer MediFlow apre la cartella nel browser. Su iPhone e iPad usi l’app. Le schermate del sito vengono dalla versione in sviluppo.'
                : 'On a computer, the launcher opens the record in your browser. On iPhone and iPad, you use the app. The screenshots on this site come from this development build.'}
            </p>
            <p>
              {it
                ? 'Puoi aprire una scheda anche per chi non ha il codice fiscale. Le allergie compaiono accanto al nome. Nel diario leggi chi ha scritto ciascuna voce. Se importi una cartella di documenti, vedi quali file ha letto MediFlow e puoi controllare a chi appartengono. La visita a domicilio con l’iPhone senza rete è ancora in prova.'
                : 'You can create a record for someone without an Italian tax code. Allergies sit beside the patient’s name and the diary shows who wrote each entry. When importing a folder of reports, you see which files were read and check identity before confirming. Offline home visits on iPhone are still being tested.'}{' '}
              <a href={it ? '/mappa#percorso-visit' : '/en/map#percorso-visit'}>
                {it ? 'Segui la visita a domicilio' : 'Follow a home visit'}
              </a>
            </p>
            <details>
              <summary>
                {it
                  ? 'Che cosa va ancora verificato'
                  : 'What still needs verification'}
              </summary>
              <p>
                {it
                  ? 'La dettatura nel browser usa un servizio locale. Ci sono prove distinte per i collegamenti a Claude e Codex. Se attivi l’intelligenza artificiale, puoi rivedere le proposte prima di accettarle. Il registro riporta le prove eseguite e i risultati.'
                  : 'Dictation in the browser uses a local service. Claude and Codex integrations are tested separately. If you turn on AI, you can review each suggestion before accepting it. The test log lists the checks and their results.'}{' '}
                <a href={measurementsRegisterUrl(release.revision)}>
                  {it ? 'Registro delle prove' : 'Test register'}
                </a>
              </p>
            </details>
          </>
        )}
        {release.stage === 'published' && (
          <>
            <h2>
              {it
                ? `Cosa cambia con la ${release.published}`
                : `What changes in ${release.published}`}
            </h2>
            <p>
              {it
                ? `La ${release.published} si apre nel browser su macOS, Windows e Linux. Al primo avvio salva una copia dell’archivio e aggiorna lo schema da ${release.schema.from} a ${release.schema.to}. Su iPhone ed iPad installa l’app ${release.app.version} (build ${release.app.build}). Le build precedenti non modificano i campi cifrati né creano prescrizioni protesiche o di prestazioni.`
                : `${release.published} opens in the browser on macOS, Windows and Linux. On first launch it saves a backup of the archive and updates the schema from ${release.schema.from} to ${release.schema.to}. On iPhone and iPad, install the app ${release.app.version} (build ${release.app.build}): earlier builds cannot edit encrypted fields or create assistive-device or service prescriptions.`}
            </p>
            <p>
              {it
                ? 'Usa solo dati sintetici. Questa versione non è autorizzata per l’uso clinico, per inviare dati reali a fornitori esterni o per accedere ai sistemi istituzionali. Prove eseguite e limiti noti stanno nella nota della versione.'
                : 'Use synthetic data only. This version is not authorised for clinical use, for sending real data to external providers or for connecting to institutional systems. Tests run and known limits are listed in the release notes.'}
            </p>
          </>
        )}
        <h2 id="prima-di-aggiornare">
          {it ? 'Prima di aggiornare' : 'Before upgrading'}
        </h2>
        <p>
          {it
            ? 'Fai un backup completo cifrato. Conserva il kit di recupero, la chiave e una copia dell’archivio prima dell’aggiornamento. Se devi tornare indietro, ti servirà quella copia o il backup. Segui le istruzioni della versione di partenza.'
            : 'Make a full encrypted backup. Keep its recovery kit, the key and a copy of the archive from before the upgrade. To roll back, use that copy or the backup and follow the instructions for the original version.'}
        </p>
        <details>
          <summary>
            {it
              ? 'Come conservare l’archivio se torni indietro'
              : 'Keeping the archive when rolling back'}
          </summary>
          <p>
            {it
              ? 'Chiudi MediFlow e tutti i programmi collegati. Conserva la cartella dei dati per intero, compresi i file medical.db-wal e medical.db-shm se presenti. Riapri la copia originale con la versione precedente in una cartella vuota separata.'
              : 'Before switching versions, close MediFlow and every connected client. Keep the entire data directory, including any medical.db-wal and medical.db-shm files, and use a separate empty folder to reopen the original copy under the older version.'}
          </p>
          <p>
            {it
              ? 'Per tornare alla 0.9.0 usa la copia originale o il backup completo fatto con la 0.9.0, tenendo da parte la cartella aggiornata per le voci aggiunte dopo. La 0.9.0 non accetta backup portabili .mediflow esportati da versioni successive. Prima di procedere, controlla le note della versione di destinazione.'
              : 'To go back to 0.9.0, use the original copy or a full backup made in 0.9.0, setting aside the upgraded folder for anything added afterwards. Version 0.9.0 does not import portable .mediflow backups created by later versions, so check the target release notes first.'}
          </p>
        </details>
        <details>
          <summary>
            {it ? 'Che cosa comprende la 0.9.0' : 'What 0.9.0 includes'}
          </summary>
          <p>
            {it
              ? 'Al primo avvio MediFlow prepara l’archivio. Ogni volta che lo apri, controlla i file e la versione. Per accedere usi la frase segreta e per le operazioni delicate il PIN. L’intelligenza artificiale è facoltativa e all’avvio è spenta.'
              : 'On first launch, MediFlow prepares the archive. It checks the files and version each time you open it. Use your passphrase to unlock it and your PIN to confirm sensitive actions. AI is optional and off by default.'}
          </p>
          <p>
            {it
              ? 'Puoi controllare le modifiche a schede, diario, terapie, misure e prescrizioni. Se due sessioni modificano la stessa voce, MediFlow ti avvisa. Puoi rileggere il testo e ripartire dalla versione aggiornata. Puoi anche verificare e ripristinare un backup completo.'
              : 'You can review changes to records, diary entries, medications, measurements and prescriptions. If two sessions edit the same entry, MediFlow alerts you so you can reread the text and work from the latest version. You can also verify and restore a full backup.'}
          </p>
          <p>
            {it ? (
              <>
                Per installare MediFlow servono Git e Node.js 24. Parti da una
                copia pulita del codice della{' '}
                <a href="https://github.com/Wulfgardr/mediflow/releases/tag/v0.9.0">
                  versione 0.9.0
                </a>{' '}
                ottenuta con Git e segui le{' '}
                <a href="https://github.com/Wulfgardr/mediflow/blob/v0.9.0/README.md#provalo">
                  istruzioni per l’avvio
                </a>
                . Le note indicano macOS ARM, Windows 11 ARM con Node x64 in
                emulazione e Arch/Omarchy ARM su Parallels.
              </>
            ) : (
              <>
                Installation requires Git and Node.js 24. Start with a clean Git
                checkout of{' '}
                <a href="https://github.com/Wulfgardr/mediflow/releases/tag/v0.9.0">
                  version 0.9.0
                </a>{' '}
                and follow the{' '}
                <a href="https://github.com/Wulfgardr/mediflow/blob/v0.9.0/README.md#provalo">
                  setup instructions
                </a>
                . The release notes list macOS ARM, Windows 11 ARM with emulated
                x64 Node and Arch/Omarchy ARM on Parallels.
              </>
            )}
          </p>
          <p>
            {it
              ? 'Il backup conserva i file incorporati. Se un originale esterno mancava già, la copia non può recuperarlo. Alla pubblicazione erano ancora aperti due problemi nei test. Il termine del 23 ottobre 2026 indicava la scadenza delle deroghe, senza attestare che i problemi fossero risolti.'
              : 'The backup includes embedded files. It cannot restore an external original that was already missing. Two test issues were still open at release. The temporary exceptions expired on 23 October 2026. That date does not establish that the issues were fixed.'}
          </p>
          <p>
            {it ? (
              <>
                La release distribuisce codice sorgente e richiede Git e Node
                24. I sistemi indicati sono macOS ARM, Windows 11 ARM con Node
                x64 emulato ed Arch/Omarchy ARM su Parallels. Si parte da un
                checkout Git pulito del tag{' '}
                <a href="https://github.com/Wulfgardr/mediflow/releases/tag/v0.9.0">
                  v0.9.0
                </a>
                , seguendo comandi e launcher nelle{' '}
                <a href="https://github.com/Wulfgardr/mediflow/blob/v0.9.0/README.md#provalo">
                  istruzioni della 0.9.0
                </a>
                . Il backup conserva i file incorporati, non gli originali
                esterni già mancanti. Le note della release documentano anche la
                quarantena storica, la cui scadenza non attesta i controlli
                attuali.
              </>
            ) : (
              <>
                {
                  'The release ships source code and requires Git and Node 24. Listed environments are macOS ARM, Windows 11 ARM with emulated Node x64, and Arch/Omarchy ARM on Parallels. Start from a clean Git checkout of the '
                }
                <a href="https://github.com/Wulfgardr/mediflow/releases/tag/v0.9.0">
                  v0.9.0
                </a>
                {' tag, following the commands and launcher in the '}
                <a href="https://github.com/Wulfgardr/mediflow/blob/v0.9.0/README.md#provalo">
                  0.9.0 instructions
                </a>
                {
                  '. Backups retain embedded files, not external originals that were already missing. The release notes also document the historical quarantine, whose expiry does not attest current checks.'
                }
              </>
            )}
          </p>
        </details>
      </section>
    </SiteShell>
  );
}
