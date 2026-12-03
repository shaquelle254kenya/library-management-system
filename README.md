# Library Management System

A full-stack library system with two separate experiences. **Patrons** browse and search a book catalog, build a reading list, borrow books, read them while they are borrowed, request returns, book study spaces and review books. **Librarians** manage the library: they approve borrow requests, track returns and fines, see every space booking and upload book texts. The whole website sits behind login, so visitors first see Log in and Register.

## Live demo

- **Website:** https://library-management-system-snowy-ten.vercel.app/
- **API:** https://library-api-dcnn.onrender.com (try `/genres` or `/books`)

The API runs on a free plan that sleeps when idle, so the **first load can take about 50 seconds**. Open the API link once to wake it up before using the site.

**Try it:** register a patron account on the site. The librarian account is `librarian@library.test`. Its password on the live site is private and available to instructors on request.

## Roles

| | Patron | Librarian |
|---|---|---|
| Browse and search the catalog | Yes | No (has its own area) |
| Reading list, borrow requests, return requests | Yes | No |
| Read a borrowed book | Yes, while the request is approved | No |
| Book study spaces, post reviews | Yes | No |
| Approve, reject and mark requests returned | No | Yes |
| See all space bookings | No | Yes |
| Upload book texts | No | Yes |

Both roles use the same login. The `role` stored on the account decides everything, and the API enforces it with guards, so it cannot be bypassed by typing a web address or calling the API directly. Nobody can register as a librarian.

## Features

**Patrons**
- Browse the catalog with live search (title or author, debounced) and a genre filter
- Book detail pages with the author, ISBN, year, copies and star ratings
- A reading list kept in `localStorage`, so it survives a refresh
- Send a borrow request for every book in the reading list at once
- **My books:** see the status of every request, the due date and any late fine, and **request a return**
- **Reader:** read a borrowed book in pages with Next and Previous. It remembers where you stopped, and access ends when the book is returned
- Book a study space for a date and time, with a server-side check that blocks overlapping bookings
- **Advanced feature: book reviews and star ratings.** One review per user per book, with average ratings on each book page

**Librarians**
- Approve or reject borrow requests, see which patrons asked to return a book, and mark books as returned
- Due dates are set by the server (14 days), and late returns get an automatic fine (10 KES per late day)
- Admin pages for all borrow requests and all space bookings
- **Book texts:** upload the full text of a book (`.txt`) so patrons can read it while borrowing

**Security**
- Passwords are hashed with bcrypt, and login uses signed JWTs
- Every protected route is checked on the server with `JwtAuthGuard` and `RolesGuard`, not just hidden in the interface
- Request bodies are validated and unknown fields are stripped, so nobody can give themselves a role
- Book text is only sent to a patron whose own request is approved, and it is shown as plain text, never as HTML
- Secrets live in environment variables and are never committed

## About the book texts

Only **public-domain** books (for example from [Project Gutenberg](https://www.gutenberg.org)) are stored with readable text, because copyrighted books cannot be shared. The seed includes the openings of *Alice's Adventures in Wonderland*, *The Time Machine* and *Pride and Prejudice*, and a librarian can upload the full text of more public-domain titles. A book with no stored text tells the patron to collect it from the library.

## Tech stack

| Part | Technology |
|------|------------|
| Frontend | React 18, Vite, React Router, Context API with `useReducer` |
| Backend | NestJS, TypeScript, Passport JWT, class-validator |
| Database | PostgreSQL (Neon) with Prisma ORM |
| Testing | Jest (unit tests) and Supertest (end-to-end tests) |
| Hosting | Vercel (frontend), Render (backend), Neon (database) |

## Screenshots

### Catalog
<p>
  <img src="Screenshot_2026-12-03-08-54-03-254_com.android.chrome.jpg" alt="Catalog page showing the book grid" width="260">
  <img src="Screenshot_2026-12-03-08-54-16-145_com.android.chrome.jpg" alt="Catalog page, more books" width="260">
</p>

### Book a space
<p>
  <img src="Screenshot_2026-12-03-08-55-09-742_com.android.chrome.jpg" alt="Space booking form" width="260">
</p>

### Reading list
<p>
  <img src="Screenshot_2026-12-03-08-55-41-664_com.android.chrome.jpg" alt="Reading list page" width="260">
</p>

### Log in and register
<p>
  <img src="Screenshot_2026-12-03-08-56-02-653_com.android.chrome.jpg" alt="Log in page designed as a library card" width="260">
  <img src="Screenshot_2026-12-03-08-56-08-194_com.android.chrome.jpg" alt="Register page designed as a library card" width="260">
</p>

### Librarian: borrow requests
<p>
  <img src="Screenshot_2026-12-03-08-56-33-063_com.android.chrome.jpg" alt="Admin borrow requests page" width="260">
  <img src="Screenshot_2026-12-03-08-56-38-310_com.android.chrome.jpg" alt="Admin borrow requests page, approving a request" width="260">
</p>

### Librarian: space bookings
<p>
  <img src="Screenshot_2026-12-03-08-56-52-966_com.android.chrome.jpg" alt="Admin page listing all space bookings" width="260">
  <img src="Screenshot_2026-12-03-08-56-57-579_com.android.chrome.jpg" alt="Admin page listing all space bookings, more rows" width="260">
</p>

## Setup (run it on your computer)

You need Node.js 20 or newer and a PostgreSQL database. A free [Neon](https://neon.tech) database works well.

### 1. Clone the repository
```bash
git clone https://github.com/shaquelle254kenya/library-management-system.git
cd library-management-system
```

### 2. Start the API
```bash
cd api
npm install
cp .env.example .env
```
Open `.env` and fill in:
- `DATABASE_URL`: your PostgreSQL connection string
- `JWT_SECRET`: any long random string
- `LIBRARIAN_PASSWORD` (optional): the password for the seeded librarian account

Then create the tables, add the sample data and start the server:
```bash
npx prisma generate
npx prisma db push
npx prisma db seed
npm run start:dev
```
The API runs at http://localhost:3000. The seed adds 6 genres, 21 books (3 with readable text), 4 bookable spaces and a librarian account (`librarian@library.test`). Without `LIBRARIAN_PASSWORD`, the seed uses a sample password from `prisma/seed.ts`, which is for local development only.

### 3. Start the website
In a second terminal:
```bash
cd client
npm install
```
`client/.env` points at the deployed API. To use your local API instead, change it to:
```
VITE_API_URL=http://localhost:3000
```
Then run:
```bash
npm run dev
```
The site runs at http://localhost:5173.

### 4. Run the tests
```bash
cd api
npm test          # unit tests
npm run test:e2e  # end-to-end tests
```
The tests use a mocked database, so they never touch your real data. They cover the riskiest logic: role checks (patron and librarian separation), the booking conflict check, borrow request status rules, return requests, borrower-only reading, and the late-fine calculation.

## API overview

| Area | Endpoints | Access |
|------|-----------|--------|
| Auth | `POST /auth/register`, `POST /auth/login` | Public |
| Genres | `GET /genres`, `GET /genres/:id` | Public |
| | `POST /genres`, `PATCH /genres/:id`, `DELETE /genres/:id` | Librarian |
| Books | `GET /books` (`genreId`, `search`, `page`, `limit`), `GET /books/:id` | Public |
| | `POST /books`, `PATCH /books/:id`, `DELETE /books/:id` | Librarian |
| Book text | `PUT /books/:id/content` | Librarian |
| | `GET /books/:id/read` | Patron with an approved request |
| Reviews | `GET /books/:id/reviews` | Public |
| | `POST /books/:id/reviews` | Patron |
| | `DELETE /reviews/:id` | Owner or librarian |
| Borrow requests | `POST /borrow-requests`, `GET /borrow-requests/mine` | Patron |
| | `PATCH /borrow-requests/:id/return-request` | Patron (own request) |
| | `GET /borrow-requests`, `PATCH /borrow-requests/:id` | Librarian |
| Spaces | `GET /spaces` | Public |
| Bookings | `POST /bookings` (409 on a clash), `GET /bookings/mine` | Patron |
| | `GET /bookings` | Librarian |

The catalog read endpoints (`GET /books`, `GET /genres`, `GET /spaces`, reviews) are public by design, because they hold no private data. Borrowing, booking, reviewing and reading are all protected. A Postman collection with a request for the original endpoints is in [`docs/postman_collection.json`](docs/postman_collection.json).

## More documents

- [DEPLOYMENT.md](DEPLOYMENT.md): how it was deployed, and the problems solved along the way
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md): who built what

## Schema Decisions

### Why Book references Genre instead of embedding it

A `Book` stores a `genreId` foreign key that points to a row in the `Genre` table. It does not copy the genre's data inside the book. I chose this for four reasons:

- **One source of truth.** Each genre exists once. If I rename "Sci-Fi" to "Science Fiction", I change one row, and every book shows the new name. If the genre were embedded, I would have to edit every book, and I could easily miss some.
- **Consistency.** Embedded genre text could drift ("Fantasy", "fantasy", "Fantasy ") and the same genre would look like three different ones. A foreign key forces every book to point to a real, existing genre, and the database rejects a `genreId` that does not exist.
- **Easy queries both ways.** With a relation I can ask for all books in a genre, or load a book together with its genre, and Prisma gives me fully typed results.
- **It fits PostgreSQL.** PostgreSQL is a relational database, and relationships between tables are expressed through foreign keys. Embedding is a better fit for document databases like MongoDB.

I also added an index on `genreId`, so finding all books in a genre stays fast as the catalog grows.

### Other decisions

- **Book text lives in its own table (`BookContent`)**, not on `Book`. A whole novel is large, and keeping it separate means catalog queries never load it. It is only read when an approved borrower opens the reader.
- **Enums** for `Role`, `BorrowStatus` and `BookingStatus` mean the database only accepts valid values, so a typo like `"librarain"` is impossible.
- **Unique fields:** `User.email`, `Genre.name` and `Book.isbn` are `@unique`, and a review is unique per `(userId, bookId)`, so a user can review a book only once.
- **Fines are whole numbers** (KES) to avoid decimal rounding problems, and the server calculates them from the stored due date and its own clock. Clients can never set their own fine.
- **Safe seeding:** the seed script uses `upsert`, so running it more than once does not create duplicates.
