# BarberBook

System rezerwacji wizyt w salonie barberskim. Projekt zaliczeniowy (front-end + back-end).

Klient wybiera wolny termin w kalendarzu i rezerwuje wizytę. Administrator po zalogowaniu przegląda,
filtruje, edytuje i anuluje rezerwacje. Każda rezerwacja, zmiana i anulowanie wysyła e-mail do klienta.

## Funkcje

**Strona klienta**
- kalendarz z widokami **dzień / tydzień / miesiąc** (na telefonie domyślnie dzień),
- wolne terminy na **zielono**, zajęte na **szaro**, z legendą kolorów,
- kliknięcie wolnego terminu otwiera formularz rezerwacji z walidacją,
- komunikat o sukcesie albo czytelny błąd (np. „Ten termin jest już zajęty”).

**Panel administratora** (`/admin`)
- logowanie (JWT), wylogowanie,
- tabela rezerwacji z **filtrowaniem** (data od–do, status, nazwisko), **sortowaniem** i **stronicowaniem**,
- **edycja** rezerwacji (termin, dane klienta, notatka),
- **anulowanie** z potwierdzeniem „Czy na pewno?” (zmiana statusu, rekord zostaje w bazie),
- na telefonie tabela zamienia się w karty.

**Zasady salonu** (do zmiany w [server/config/schedule.js](server/config/schedule.js))
- jeden barber, jedna usługa, wizyta trwa **60 minut**,
- poniedziałek–sobota **9:00–17:00** (ostatnia wizyta o 16:00), niedziela zamknięta,
- nie można zarezerwować terminu w przeszłości ani już zajętego,
- strefa czasowa: **Europe/Warsaw**.

## Technologie

| Warstwa | Technologie |
|---|---|
| Front-end | React 19, Vite, FullCalendar 7 (`@fullcalendar/react`), React Router, Sass (SCSS) |
| Back-end | Node.js (LTS), Express 5, API REST |
| Baza danych | MongoDB Atlas (darmowy plan M0) + Mongoose |
| Walidacja | Zod (serwer) + własna walidacja formularzy (przeglądarka) |
| Uwierzytelnianie | JWT (`jsonwebtoken`), hasło jako hash bcrypt (`bcryptjs`) |
| E-maile | Nodemailer + testowe konto Ethereal |
| Daty i strefy czasowe | Luxon |
| Testy | Jest + Supertest |

## Wymagania

- **Node.js w wersji LTS** – sprawdzenie: `node -v`
- konto **MongoDB Atlas** z bazą i użytkownikiem bazy (adres połączenia trafia do `server/.env`)

## Instalacja i uruchomienie

Potrzebne są **dwa okna terminala**: jedno dla serwera, drugie dla front-endu.

### 1. Serwer (http://localhost:5000)

```
cd server
npm install
copy .env.example .env
```

Uzupełnij w pliku `server/.env` zmienną `MONGODB_URI` (opis każdej zmiennej jest w [.env.example](server/.env.example)), a potem:

```
npm run setup-admin      # login i hasło administratora → zapis do .env (hash hasła + klucz JWT)
npm run seed             # opcjonalnie: 20 przykładowych rezerwacji (UWAGA: czyści kolekcję!)
npm run dev              # start serwera (restartuje się sam po zmianach w kodzie)
```

Przy pierwszym starcie bez `ETHEREAL_USER`/`ETHEREAL_PASS` serwer sam założy testowe konto Ethereal
i wypisze jego dane – warto je przepisać do `.env`, żeby wszystkie e-maile trafiały do jednej skrzynki.

### 2. Front-end (http://localhost:5173)

```
cd client
npm install
npm run dev
```

Otwórz **http://localhost:5173**. Panel administratora: link na dole strony albo **http://localhost:5173/admin**.

### 3. Testy API

```
cd server
npm test
```

Testy używają osobnej bazy `barberbook_test` (na tym samym klastrze Atlas), nie wysyłają e-maili
i po zakończeniu usuwają bazę testową – prawdziwe rezerwacje są bezpieczne.

## Polecenia

| Folder | Polecenie | Co robi |
|---|---|---|
| `server` | `npm run dev` | serwer w trybie deweloperskim (automatyczny restart) |
| `server` | `npm start` | serwer bez automatycznego restartu |
| `server` | `npm run setup-admin` | tworzy/zmienia konto administratora w `.env` |
| `server` | `npm run seed` | wypełnia bazę przykładowymi rezerwacjami |
| `server` | `npm test` | testy API (Jest + Supertest) |
| `client` | `npm run dev` | front-end w trybie deweloperskim |
| `client` | `npm run build` | wersja produkcyjna front-endu (folder `dist`) |
| `client` | `npm run lint` | sprawdzenie jakości kodu (oxlint) |

## API

Wszystkie odpowiedzi to JSON. Błędy mają pole `message` (po polsku), a błędy walidacji dodatkowo `errors` z komunikatem dla każdego pola.

| Metoda | Adres | Dostęp | Opis |
|---|---|---|---|
| GET | `/api/health` | każdy | czy serwer działa |
| GET | `/api/slots?from=&to=` | każdy | terminy w zakresie dat ze statusem `free` / `booked` / `past` – **bez danych osobowych** (zakres max 62 dni) |
| POST | `/api/bookings` | każdy | nowa rezerwacja: walidacja, sprawdzenie dostępności, zapis, e-mail z potwierdzeniem |
| POST | `/api/auth/login` | admin | logowanie, zwraca token JWT |
| GET | `/api/bookings` | admin | lista z filtrami `dateFrom`, `dateTo`, `status`, `lastName`, sortowaniem `sortBy` (`start`, `lastName`, `status`, `createdAt`) + `sortOrder` (`asc`/`desc`) i stronicowaniem `page`, `limit` (max 50) |
| PUT | `/api/bookings/:id` | admin | edycja (termin, dane, notatka), ponowne sprawdzenie dostępności, e-mail o zmianie |
| DELETE | `/api/bookings/:id` | admin | anulowanie (zmiana statusu na `anulowana`), e-mail o anulowaniu |

Endpointy administratora wymagają nagłówka `Authorization: Bearer <token>`.

**Kody odpowiedzi:** 200 OK · 201 utworzono · 400 błędne dane · 401 brak/zły token lub złe hasło ·
404 nie znaleziono · 409 termin zajęty · 413 za duże dane · 500 błąd serwera · 503 baza niedostępna.

## Struktura projektu

```
barberbook/
├── client/                      # front-end (React + Vite)
│   ├── vite.config.js           # proxy /api → serwer, alias @config → server/config
│   └── src/
│       ├── api/                 # WSZYSTKIE zapytania do serwera (httpClient, slotsApi, authApi, adminApi)
│       ├── auth/                # przechowywanie tokenu JWT
│       ├── components/          # komponenty: kalendarz, formularze, okna, tabela admina…
│       ├── pages/               # strony: HomePage (klient), LoginPage, AdminPage
│       ├── styles/              # SCSS: zmienne, przyciski, kalendarz, formularze, panel admina
│       └── utils/               # walidacja formularzy, formatowanie dat, godziny wizyt
├── server/                      # back-end (Node.js + Express)
│   ├── app.js                   # konfiguracja Express (bez uruchamiania portu – dla testów)
│   ├── index.js                 # start: sprawdzenie .env → baza → e-mail → nasłuchiwanie
│   ├── config/                  # schedule.js (godziny pracy), db.js (MongoDB), env.js (wymagane zmienne)
│   ├── controllers/             # logika endpointów: auth, bookings, slots
│   ├── middleware/              # requireAdmin (JWT), validate (Zod), errorHandler, requestLogger
│   ├── models/                  # Booking (Mongoose) + indeksy
│   ├── routes/                  # adresy API
│   ├── services/                # scheduleService (godziny, strefa czasowa), emailService + szablony
│   ├── validators/              # schematy walidacji Zod
│   ├── scripts/                 # seed.js, setupAdmin.js
│   ├── tests/                   # testy API (Jest + Supertest)
│   ├── utils/                   # HttpError
│   └── .env.example             # opis wszystkich zmiennych środowiskowych
└── README.md
```

## Bezpieczeństwo

- hasła, klucze i adres bazy są **tylko w `server/.env`** (plik jest w `.gitignore`); wzór z opisem: `server/.env.example`,
- hasło administratora przechowywane jako **hash bcrypt** – samo hasło nie jest nigdzie zapisane,
- dane wejściowe walidowane **na serwerze** (Zod) niezależnie od walidacji w przeglądarce,
- `GET /api/slots` nie zwraca danych osobowych klientów,
- dane klientów w e-mailach są zabezpieczone przed wstrzyknięciem HTML (escape),
- unikalny indeks w bazie blokuje podwójną rezerwację nawet przy równoczesnych zapytaniach.

## Ograniczenia i możliwy rozwój

- jeden barber i jedna usługa (celowe uproszczenie z założeń projektu),
- e-maile tylko testowe (Ethereal) – do prawdziwej wysyłki wystarczy podmienić dane SMTP,
- brak limitu prób logowania (rate limiting) i odświeżania tokenów – kolejne kroki przy wdrożeniu produkcyjnym,
- kalendarz pokazuje godziny w strefie czasowej przeglądarki (dla użytkowników w Polsce = Europe/Warsaw); serwer zawsze liczy w Europe/Warsaw.
