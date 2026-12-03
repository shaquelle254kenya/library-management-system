a# Contributions

## Shaquelle (GitHub: shaquelle254kenya)

I completed this capstone individually, with permission from the course. I built and own the whole project:

**Backend (NestJS, Prisma, PostgreSQL)**
- Database schema: users with roles, genres, books, borrow requests, spaces, bookings and reviews
- Seed script with sample genres, books, spaces and a librarian account
- Genre and book APIs with validation, search, genre filtering and pagination
- Authentication: register and login with bcrypt password hashing and JWT tokens
- Role-based access with `JwtAuthGuard`, `RolesGuard` and the `@Roles()` decorator
- Borrow requests: patron requests, librarian approval, due dates, and the late-fine calculator
- Space bookings with a server-side overlap check that returns 409 on a clash
- - Return requests from patrons, and a reader endpoint that only serves a book's text while the patron's own request is approved
- Librarian upload of full book texts, kept in a separate table from the catalog
- Strict separation of the patron and librarian roles across every protected route
- **Advanced feature:** book reviews and star ratings, one review per user per book, with average ratings

**Frontend (React, Vite)**
- Catalog page with debounced search and genre filter, and a book detail page
- Reading list using Context and `useReducer`, saved to `localStorage`
- Login, register, protected routes and librarian-only routes
- Space booking form connected to the API
- Admin pages for borrow requests and bookings
- Reviews and ratings on the book detail page
- - The whole site locked behind login, with separate menus and landing pages for patrons, librarians and visitors
- A My books page with return requests, and a paged reader that remembers your place
- A librarian page for uploading book texts
- A custom "library card" login and register design with a Christmas theme, drawn in code

**Testing**
- Unit tests for the fine calculator, `RolesGuard`, `BookingsService` and `BorrowRequestsService`
- End-to-end tests for role checks, registration and login, and booking conflicts

**Deployment and documentation**
- Deployed the backend on Render with Neon Postgres, and the frontend on Vercel
- Wrote the README, DEPLOYMENT.md and the Postman collection

## Teamwork note
Because there was an option by the teacher to choose between doing it as a group or individually having mentioned that doing it individually won't make you penalized, I chose to do it as a solo project, there are no teammate pull requests or peer reviews. All commits are mine.
