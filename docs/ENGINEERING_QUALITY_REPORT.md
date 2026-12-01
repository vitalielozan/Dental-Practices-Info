# Raport de calitate – TASK 04

## Referință și rezultat

Referința verificată pe `main` a fost
`93474162e7e5e0c2d5f27d66aba0dbafa34fae39`, cu șase commituri înaintea
referinței locale `origin/main`. Au trecut 112 regresii backend și 19 teste cu
MongoDB înainte de implementare. Repo-ul nu avea un workflow GitHub Actions
versionat. Ștergerea lockfile-ului rădăcină a rămas în arborele de lucru.

Validarea locală a folosit Windows x64, Node 26.13.1, npm 11.20.0 și MongoDB
9.0.8 standalone. Playwright 1.65.1 a instalat Chromium Headless Shell
159.0.8154.6 și utilitarele sale în `frontend/node_modules`. Sharp 0.35.6
a folosit libvips 8.18.8. Lockfile-ul frontend a adăugat doar Playwright și
cele două pachete tranzitive. Lockfile-ul backend nu a necesitat actualizare.

| Grup disjunct | Trecute | Observații |
| --- | ---: | --- |
| Unitare izolate | 10 | Include noua regresie pentru aliasul Atlas |
| HTTP, securitate și sesiune | 62 | Persistență simulată și verificări unitare ale sesiunii |
| Media și filesystem | 18 | Fișiere izolate, persistență simulată, cazuri cu codec injectat |
| Procesare nativă Sharp | 17 | Imagini generate și procesare reală, cu persistență simulată în cazurile HTTP |
| Resetare parolă | 6 | Include adaptorul controlat și verificări HTTP cu persistență simulată |
| Integrare MongoDB | 19 | Express, Mongoose, MongoDB, Sharp și adaptor controlat |
| Chromium E2E | 12 | Fluxuri distincte, cu baza și fișierele alocate de execuție |
| **Total** | **144** | Niciun eșec sau test omis în validarea finală |

Verificarea bundle-ului prin Express în modul producție este o poartă suplimentară
cu aserțiuni HTTP. Nu face parte din totalul testelor runnerelor. Livrarea
Resend live rămâne blocată. Workflow-ul a trecut local prin actionlint 1.7.12.
Execuția pe GitHub-hosted CI are starea **NOT RUN**.

## Izolare și reproducere

Testele refuză orice altă adresă decât `mongodb://127.0.0.1:27017[/]`.
Nu a fost accesat Atlas și nu au fost țintite `dental_db`, `dental_local`,
`admin`, `config` sau `local` pentru datele aplicației. Markerul alocării este
verificat înaintea inițializării modelelor și înaintea ștergerii bazei temporare.
Monitorul driverului verifică un singur nume țintă pentru scrieri, indexuri și
ștergerea finală. Imaginile, conturile și cabinetele folosite sunt sintetice.
Adaptorul a capturat mesajul local și nu a trimis e-mail live.

Validarea inițială a curățat `dental_test_c87233601e1940c3931eabaa0a982b82`.
În validarea finală, integrarea a verificat și a curățat
`dental_test_33535dd32d2d44459b87dbebeae2231f`, iar Chromium a verificat și a
curățat `dental_test_c243d0f863394f729698c1e934f8c6e2`. TTL a eliminat sesiunea
expirată după 30.362 ms în rularea finală, după respingerea imediată prin API.

```powershell
npm.cmd ls --depth=0 --prefix backend
npm.cmd ls --depth=0 --prefix frontend
npm.cmd run browser:install --prefix frontend
npm.cmd run check:syntax --prefix backend
npm.cmd run lint --prefix frontend
npm.cmd run test --prefix backend
$env:NODE_ENV = 'test'
$env:MONGO_INTEGRATION_URI = 'mongodb://127.0.0.1:27017/'
npm.cmd run test:integration --prefix backend
npm.cmd run build --prefix frontend
npm.cmd run check:production-bundle --prefix backend
npm.cmd run test:e2e --prefix frontend
npm.cmd audit --prefix backend
npm.cmd audit --prefix frontend
npm.cmd audit --omit=dev --prefix backend
npm.cmd audit --omit=dev --prefix frontend
npm.cmd run validate
git diff --check
git diff --cached --check
```

Variabilele din exemplu se setează într-un terminal dedicat testelor. Poarta
unificată le stabilește numai pentru procesele care au nevoie de ele. Cele patru
audituri npm au raportat zero vulnerabilități cunoscute. Un build cu
`NODE_ENV=production` a verificat comenzile de instalare `npm ci` într-o copie
temporară fără lockfile rădăcină. Buildul păstrează avertismentul pentru fișierul
JavaScript de aproximativ 741,74 kB, respectiv 229,44 kB gzip. Tailwind scanează
codul frontend și documentul HTML de intrare, astfel încât fixture-urile și
artefactele de testare nu influențează bundle-ul.

## Comportament confirmat în Chromium

- Înregistrare, autentificare, credențiale invalide, rute protejate, reîncărcare,
  revocare și logout. Cookie-ul loopback este HttpOnly, SameSite Strict și
  valabil pentru `/api/auth`. Pe HTTP nu este Secure. Politica HTTPS cu cookie
  Secure a fost confirmată în regresia backend.
- Trei scenarii multi-tab au verificat Web Locks, BroadcastChannel, schimbarea
  contului, logout, conflictul real HTTP 409 și reîncercarea automată.
- Căutare filtrată după oraș și cod poștal, paginare, favorite, cerere de
  programare, anulare și istoric pentru pacient. Dentistul a navigat între
  cabinete proprii, a confirmat, a refuzat și a anulat cereri. Accesul la
  detaliul privat al altui proprietar a fost respins.
- Încărcare nativă PNG și livrare privată JPEG, înlocuire, respingerea unei
  extensii neacceptate și a unui fișier corupt, păstrarea imaginii precedente și
  controlul accesului.
- Mesaj generic la solicitarea resetării, captură locală a linkului, eliminarea
  fragmentului, lipsa tokenului în stocarea browserului, consum unic, revocarea
  sesiunii vechi și autentificare doar cu parola actualizată.
- Controlul de navigare, formularele de autentificare și programare și
  comutarea DE/EN au fost verificate la 1440 × 900, 768 × 1024 și 390 × 844,
  fără depășire orizontală pe ecranele testate. Formularele de autentificare
  folosesc un layout separat fără navigația generală ori selector de limbă.
  În cardul dentistului există două acțiuni afișate ca „More”.

## Limite arhitecturale și de producție

| Temă | Limită rămasă |
| --- | --- |
| Programări și arhivare | Blocarea operațiilor coordonate pe cabinet funcționează într-un proces API. Actualizările condiționale și indexurile oferă protecție la nivel de document, dar invariantul dintre colecții necesită coordonare între instanțe înainte de scalare. |
| Rate limiting | Contoarele sunt în memorie și se resetează la restart. Pe Render trebuie evaluat și IP-ul observat prin proxy. Un control distribuit rămâne necesar pentru mai multe instanțe. |
| MongoDB și sesiuni | Standalone permite operațiile atomice testate. Confirmarea cu `w: majority` în această topologie nu probează replicarea. Failover în timpul rotației și consistența între membri necesită o verificare separată pe replica set. |
| Media | Fișierele referite din MongoDB cer un volum privat persistent și backup coordonat. Rezultatele ambigue ale scrierilor pot lăsa orfani care trebuie analizați în baza unei politici aprobate. |
| Resend | Resetarea live rămâne dezactivată până la verificarea senderului, configurarea secretului în serviciu și aprobarea testului de livrare. |
| Verificarea dentiștilor și retenție | Rolul aplicației nu dovedește calificarea profesională. Verificarea profesională, analiza de confidențialitate și politica de retenție pentru date și media rămân deschise. |
| Bundle și browsere | Avertismentul Vite rămâne deschis. Chromium local nu acoperă Safari, Firefox, accesibilitatea exhaustivă ori proxy-ul HTTPS al serviciului live. |

Compatibilitatea Render rămâne **PARTIAL**. Configurația `MONGODB_URI` anterioară
este acceptată, cu nume explicit de bază și verificarea conflictelor cu
`MONGO_URI`. Verificarea reală pe Render, stocarea persistentă, indexurile din
Atlas și domeniul comercial rămân în planul de lansare aprobat separat.
[Ghid Render](RENDER_DEPLOYMENT_READINESS.md)
