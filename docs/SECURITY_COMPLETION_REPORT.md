# Raport de securitate TASK 02-FINAL

## Baseline și dependențe

Lucrul a început pe `main`, la `4fd98288c38ebcc69da3f8308fee1311e9b14d1b`,
cu două commituri locale înaintea referinței `origin/main`. Cele 97 de teste
backend au trecut înainte de schimbări. Checkpointul media include cele trei
ștergeri de imagini aprobate. Ștergerea locală a `package-lock.json` din
rădăcină a rămas în afara checkpointurilor. Lockfile-urile proiectelor
`backend` și `frontend` sunt cele folosite de `npm ci --prefix`. Scriptul
`build` din rădăcină delegă instalarea și buildul către acele proiecte.
Recomandăm eliminarea intenționată a lockfile-ului rădăcină într-o schimbare
aprobată, după verificarea că niciun sistem extern nu rulează `npm ci` acolo.

| Audit npm | Înainte | După |
| --- | --- | --- |
| Backend, arbore complet și `--omit=dev` | 2 ridicate | 0 |
| Frontend, arbore complet | 1 critică, 4 ridicate, 3 moderate | 0 |
| Frontend, `--omit=dev` | 3 ridicate | 0 |

`body-parser` a trecut de la 2.3.0 la 2.4.0 în intervalul declarat de
`express@5.3.0`. Pe seria 2.x, advisory-ul afectează 2.0.0 până la 2.3.x.
`mongoose` este o dependență directă. Pe seria 9.x, advisory-ul afectează
versiunile anterioare lui 9.11.4. Backendul a trecut de la 9.11.3 la 9.11.4.
Tranzitiv, `iconv-lite` a trecut de la 0.7.2 la 0.7.3, iar `mquery` de la
6.0.0 la 6.0.1. `semver` 7.8.4 → 7.8.6 și Sharp 0.35.6 proveneau din etapa
media. [Advisory body-parser](https://github.com/advisories/GHSA-27r3-jxmh-p828)
și [advisory Mongoose](https://github.com/advisories/GHSA-8332-j7wj-wjw4).

Frontendul a actualizat `react-router-dom` și `react-router` 7.18.4 → 7.18.7,
`follow-redirects` 1.16.1 → 1.16.3 și `set-cookie-parser` 2.7.2 → 2.7.3.
În arborele lint, `eslint` a trecut de la 10.13.0 la 10.16.0,
`@eslint/config-array` de la 0.23.5 la 0.23.7, `cross-spawn` de la 7.0.6 la
7.1.2, `zod` de la 4.4.3 la 4.6.7, `minimatch` de la 10.2.6 la 11.0.10 și
`brace-expansion` de la 5.0.12 la 5.1.2, cu noua dependență tranzitivă
`@isaacs/nonrecursive-glob-match`. Părinții ESLint declară intervalul
`minimatch` 11. Niciun pachet direct nu a schimbat versiunea majoră.

## Validare locală

Mediul a fost Windows x64, Node.js 26.13.1, npm 11.20.0, Sharp 0.35.6,
libvips 8.18.8 și MongoDB 9.0.8 standalone. Testele au folosit date și imagini
sintetice. Scrierile cu confirmare majoritară au fost acceptate de standalone.
Testul nu validează replicarea sau tranzacțiile multi-document.

| Categorie principală | Trecute |
| --- | ---: |
| Teste unitare și de configurare, inclusiv operații simulate direct | 9 |
| Teste HTTP de autentificare, sesiuni și autorizare cu persistență simulată | 57 |
| Teste HTTP media cu filesystem real și codec/persistență simulate | 17 |
| Teste Sharp native, dintre care 2 cu HTTP, filesystem și persistență simulată | 17 |
| Suita de resetare cu adaptor controlat, transport simulat și configurare | 6 |
| Integrare MongoDB reală, inclusiv 3 teste media și 1 cu adaptorul de e-mail | 11 |
| Trimitere e-mail reală | 0, blocată |
| Teste în browser | 0, nerulate |
| **Total unic** | **117** |

Rularea inițială de integrare a găsit o așteptare greșită în testul nou pentru
logout, care returnează 204. După corectarea aserțiunii, suita a trecut 11/11.
Toate cele 106 teste de regresie au trecut. Rulările dedicate Sharp 17/17 și
resetare 6/6 repetă teste din cele 106. Lintul și buildul frontend au trecut.
Vite a raportat 739,80 kB minificat pentru bundle-ul JavaScript principal.

Bazele alocate au fost `dental_test_506ff33e77bc4f9f8d486126b782838d` și
`dental_test_193570e0d118433ea72e74ba0edef53a`. Pentru fiecare rulare,
monitorizarea driverului a raportat o singură țintă pentru scrieri, comenzi
de creare a indexurilor și drop, egală cu numele alocat. Ambele baze și
directoarele temporare pentru media au fost curățate. Bazele `dental_db`,
`dental_local`, `admin`, `config` și `local` au fost excluse din politica de
alocare și din țintele de scriere. Serviciul MongoDB și setările sale au fost
păstrate.

MongoDB a raportat indexurile `sessions._id_`, `refreshHash_1` unic,
`used.hash_1`, `user_1` și `expiresAt_1` TTL cu `expireAfterSeconds: 0`.
În `favorites`, indexul `user_1_praxis_1` este unic. În `users`, `email_1`
este unic, iar `resetPasswordToken_1` este unic și parțial pentru valori de tip
string. Aplicația a respins imediat o sesiune expirată încă prezentă în
MongoDB. În rularea finală, jobul TTL a eliminat documentul urmărit după
aproximativ 7,15 secunde. La prima rulare observația a fost de 47,58 secunde.

| Cerere HTTP locală | Eșantioane | Min. / mediană / max., ms |
| --- | ---: | --- |
| Login | 5 | 59,82 / 62,15 / 62,67 |
| Cerere autentificată | 5 | 2,13 / 2,79 / 4,17 |
| Refresh | 5 | 3,35 / 3,69 / 7,27 |

Planurile neforțate de căutare după sesiune, refresh curent și token anterior
au folosit `_id_`, `refreshHash_1` și `used.hash_1`. Fiecare a examinat o
cheie și un document. Sesiunea a crescut de la 216 la 726 octeți BSON după
cinci rotații. Cele cinci indexuri de sesiune au raportat câte 4096 octeți
alocați atât înainte, cât și după eșantion. Valorile descriu rularea locală.

Comenzile sunt documentate în [procedura de integrare](INTEGRATION_TESTING.md).
S-au rulat și `npm.cmd ls sharp --prefix backend`, `node --check` pe surse și
teste, `git diff --check` și `git diff --cached --check` pentru checkpointuri.

## Activare și cerințe de producție

- **Conturi dentist.** Rolul este acceptat la înregistrare. Este necesar un
  proces de verificare profesională înainte de acordarea accesului real.
- **Abuz.** Limitarea de rată și numărul de joburi de resetare sunt în memorie.
  Producția necesită reguli distribuite și limitare la intrare.
- **E-mail.** Integrarea Resend este implementată și testată cu un adaptor
  controlat. Sunt necesare aprobarea proprietarului, un expeditor verificat,
  eliminarea urmăririi linkurilor și validarea livrării înainte de activare.
- **Browser.** Cererile HTTP concurente au verificat contractul 409 și
  rotația. Politicile cookie și coordonarea între taburi rămân de verificat
  într-un browser real.
- **Găzduire.** Validați HTTPS și originea browserului, secretele, versiunea
  MongoDB, indexurile, reziliența, binarul Sharp și storage-ul persistent
  privat cu permisiuni dedicate pe platforma țintă. Păstrați feature flags
  dezactivate până la validare.
- **Confidențialitate și retenție.** Proprietarul trebuie să confirme
  jurisdicția, temeiul prelucrării, accesul, contractele cu furnizorii și
  retenția documentelor, imaginilor, jurnalelor și backupurilor. În UE,
  evaluarea trebuie să acopere limitarea stocării, regulile pentru date
  privind sănătatea și măsurile tehnice și organizatorice aplicabile.
  [Regulamentul (UE) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- **Referințe orfane.** Ștergerea unui cabinet poate lăsa programări, favorite
  și comentarii. Definiți ordinea arhivării, curățarea verificată și retenția.
- **Media orfană.** Înlocuirile reușite păstrează imaginea anterioară, iar o
  scriere incertă păstrează fișierul posibil referit. Reconcilierea necesită
  verificarea referințelor și o perioadă de grație înainte de ștergere.
- **Programări.** API-ul nu are un flux de tranziții de stare. Anularea
  autorizată folosește ruta de ștergere existentă.
- **Frontend.** Avertismentul privind dimensiunea bundle-ului rămâne pentru
  o etapă de performanță.

Primul checkpoint este `d85d97a0fdbfd02fc324c5eb9583fd1ad5386980`, pentru
media și dependențe. Al doilea este `519055f9015c1816cfadb484a718581900d98c88`,
pentru resetare și adaptor. Checkpointul care conține acest raport include
configurarea și testele MongoDB. Lansarea în producție și TASK 03 așteaptă
aprobarea proprietarului.

## TASK 09–10 — Politici HTTP pentru demonstrația publică

Express dezactivează antetul `X-Powered-By` și setează `nosniff`, `DENY`,
`Referrer-Policy: no-referrer` și o politică restrictivă pentru permisiuni.
HTML-ul are CSP cu surse proprii, interzicerea încadrării și fără
`unsafe-inline` sau `unsafe-eval`. Sunt permise sursele `blob:` și `data:`
pentru imagini. HSTS are un an pentru o origine HTTPS de producție configurată.
Render termină TLS. Comportamentul efectiv la marginea rețelei rămâne de verificat.

Interfața publică permite numai citirea datelor demonstrative. Refuzul API
precede parsarea corpului și poate fi verificat local. În modul de test și
dezvoltare, autorizarea, sesiunile, CSRF, resetarea și imaginile private rămân
acoperite de testele existente. API-urile și încărcările răspund cu `no-store`
și `X-Robots-Tag` restrictiv. Numai fișierele statice cu amprentă primesc
cache imutabil și negociere a compresiei.
