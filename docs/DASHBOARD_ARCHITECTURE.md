# Arhitectura dashboardurilor DentaFinder

## Navigație și încărcare

Dashboardurile folosesc `DashboardLayout`, separat de layout-ul public. Garda de rută verifică rolul și încarcă layout-ul cu cheia contului curent. Astfel, schimbarea utilizatorului montează un dashboard nou. Sidebarul este permanent de la 768 px și devine un meniu cu buton sub acest prag. Secțiunea activă este expusă prin `aria-current`. La navigare, focusul se mută în conținut. Escape închide meniul mobil și restabilește focusul pe buton. Antetul comun afișează marca, limba, tema, meniul contului și deconectarea.

| Rol | Rute |
| --- | --- |
| Pacient | `/patient-home`, `/patient-appointments`, `/patient-favorites`, `/patient-settings` |
| Dentist | `/dentist-dashboard`, `/dentist-practices`, `/dentist-appointments`, `/dentist-reviews`, `/dentist-settings` |
| Gestionare cabinet | `/dentist-praxen/:id`, `/add-praxis`, `/edit-praxis/:id` |

Layout-ul, paginile și CSS-ul specific dashboardului sunt încărcate la cerere. Am păstrat React, Tailwind și daisyUI. `DashboardPage`, `DashboardPanel`, `DashboardMetrics`, `DashboardEmpty` și `ResourceState` oferă structură reutilizabilă. `AppointmentStatus` afișează textul stării. `ConfirmAction` folosește un dialog nativ, iar `AccountDialog` reutilizează Headless UI. Listele folosesc repere semantice și CSS Grid pentru a păstra acțiunile vizibile pe ecrane mici.

## Date și indicatori

| Ecran | Sursă autorizată | Calcul sau prezentare |
| --- | --- | --- |
| Sumar pacient | `GET /api/appointments/me` | Cereri deschise și programări confirmate cu dată viitoare, separat și împreună. Lista de sumar arată primele trei în ordine cronologică |
| Favorite | `GET /api/favorites/me` | Numărul de înregistrări salvate include referințele către cabinete indisponibile. Cardurile active prezintă informația cabinetului și sumarul recenziilor publice |
| Sumar dentist | `GET /api/praxen/user/:id` și `GET /api/appointments/dentist` | Cabinete active și arhivate după `archivedAt`, cereri cu starea `pending` și programări cu starea `confirmed` |
| Detalii cabinet | `GET /api/praxen/owned/:id` | Informațiile cabinetului din cont, inclusiv cabinetul arhivat. Lista pentru comutare conține numai cabinetele contului |
| Recenzii dentist | `GET /api/comments/:id` | Textul public, numărul și media evaluărilor pentru cabinetul activ selectat din lista proprie |
| Setări | Utilizatorul din sesiunea curentă | Nume, adresă de e-mail, rol, preferință de limbă și imagine privată |

Un indicator cu date în așteptare folosește o linie de pauză. Zero înseamnă că răspunsul disponibil a fost calculat și nu conține elemente corespunzătoare. Nu există indicatori clinici sau comerciali. Recenziile se încarcă pentru cabinetul selectat, iar sumarul unui favorit se încarcă atunci când cardul ajunge în apropierea zonei vizibile.

## Programări, cabinete și cont

Pacientul poate filtra programările după perioadă și stare. Dentistul le poate filtra după stare și cabinetul reprezentat în propriile programări. Sortarea după dată păstrează formatul localizat Europe/Berlin. Am ales lista sortabilă pentru această etapă. Aceasta acoperă inclusiv cererile restante și istoricul fără a introduce un calendar separat.

Interfața afișează doar tranzițiile din `allowedTransitions`. Confirmarea, refuzul, anularea și finalizarea trimit starea afișată în `fromStatus`. La un răspuns 409, lista se reîncarcă din API și filtrul rămâne selectat. Cererile în așteptare și programările confirmate au etichete și culori distincte. Un cabinet arhivat rămâne accesibil în lista proprietarului și în istoricul programărilor. Detaliile sale sunt doar pentru consultare, iar arhivarea închide accesul public și cererile noi conform regulilor existente.

Crearea și editarea reutilizează `PracticeForm`. Câmpurile au etichete explicite, iar trimiterea folosește câmpurile acceptate de API. Schimbarea limbii traduce zilele afișate și păstrează câmpurile în curs de editare. Operațiile reușite duc la detaliile cabinetului din dashboard.

Contul folosește aceleași endpoint-uri pentru imagine, parolă și ștergere. Încărcarea imaginii continuă să depindă de configurarea backendului. `ProfileAvatar` folosește o cerere autorizată și un URL blob temporar, cu revocare la demontare. Schimbarea parolei și ștergerea folosesc serviciul existent de terminare a sesiunii și sincronizare între file. Pentru un dentist, backendul blochează ștergerea contului cât timp există cabinete active.

## Izolare

API-ul își păstrează verificările de rol, proprietate, tranziții, serializare și acces media. Citirile din dashboard sunt anulabile când utilizatorul schimbă ecranul. Datele rămân în memoria ecranului și sunt reîncărcate la revenirea pe rută. Testele folosesc o bază alocată dinamic pe loopback, directoare media temporare și adaptor de e-mail sintetic. Configurația de aplicație respinge URI-urile externe în dezvoltare și conflictele dintre aliasurile generice. [Verificări și rezultate](DASHBOARD_TRANSFORMATION_REPORT.md)
