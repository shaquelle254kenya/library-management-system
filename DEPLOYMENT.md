# Deployment

The backend (`api/`) runs on **Render** with a **Neon** PostgreSQL database. The frontend (`client/`) runs on **Vercel**. Both deploy automatically whenever new code is pushed to `main`.

## Backend (api/) on Render with Neon

### Database (Neon)
1. Created a free Neon project (Postgres) and copied its connection string.
2. Used the **direct** connection string (not the pooled one), ending with `?sslmode=require`.

### Web service (Render)
1. Created a **Web Service** from this GitHub repo, with these settings:
   - Root Directory: `api`
   - Runtime: Node
   - Plan: Free
   - Build Command:
     ```
     npm install --include=dev && npx prisma generate && npx prisma db push && npx prisma db seed && npm run build
     ```
   - Start Command: `node dist/main`
2. Added environment variables in the Render dashboard (never committed to GitHub):
   - `DATABASE_URL`: the Neon connection string
   - `JWT_SECRET`: a long random string used to sign login tokens
   - `NODE_VERSION`: `20`
   - `LIBRARIAN_PASSWORD`: the password for the seeded librarian account
3. Each deploy runs the build command, which generates the Prisma Client, syncs the database tables, seeds the sample data, and compiles the app.

### Why `prisma db push` and not `prisma migrate`
I built this project from a phone, with no terminal for running `prisma migrate dev` and committing migration files. `prisma db push` applies the schema straight from `schema.prisma` during the build, so the production tables always match the code. For a team project with real user data I would switch to committed migrations and `prisma migrate deploy`.

## Frontend (client/) on Vercel
1. Imported the same GitHub repo into Vercel with **Root Directory** set to `client` (Vercel detects Vite automatically).
2. `client/.env` sets `VITE_API_URL` to the Render backend URL.
3. Added `client/vercel.json` with a rewrite rule that sends every path to `index.html`, so React Router handles deep links such as `/books/3` when the page is refreshed.

## Issues I ran into and how I fixed them

| Problem | Cause | Fix |
|---|---|---|
| First Render build failed with five `Cannot find module './roles.decorator'` errors | The file `roles.decorator.ts` had never been committed | Created the file and pushed. The next build passed |
| Prisma could be unreliable with the Neon connection string | The string ended with an extra `channel_binding=require` setting | Removed it, so the string ends with `?sslmode=require` |
| Real secrets were pasted into a chat while setting up Render | A mistake while copying the environment variables | Replaced `JWT_SECRET` and reset the Neon database password, then updated Render |
| Refreshing a book page on the deployed site would give a 404 | Vercel looked for a file at `/books/3` | Added the SPA rewrite in `client/vercel.json` |
| Frontend requests to the API would be blocked by the browser | CORS | `app.enableCors()` in `api/src/main.ts` |
| The first request after a quiet period takes about 50 seconds | Render's free plan puts idle services to sleep | Accepted for this project. Open the API URL once before a demo to wake it up |

## Checking a deployment
1. Open `<API URL>/genres`. It should return a JSON list of genres.
2. Open the Vercel site. The catalog should show the sample books.
3. Register an account, add a book to the reading list, send a borrow request, and book a space.
4. Log in as the librarian and check that the admin pages show the request and the booking.
