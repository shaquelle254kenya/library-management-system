import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import RequireRole from './components/RequireRole.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import AdminBookings from './pages/admin/AdminBookings.jsx';
import AdminBookTexts from './pages/admin/AdminBookTexts.jsx';
import AdminBorrowRequests from './pages/admin/AdminBorrowRequests.jsx';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyBooksPage from './pages/MyBooksPage.jsx';
import ReaderPage from './pages/ReaderPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import './App.css';

// Wraps a page so only logged-in patrons can open it
function patron(page) {
  return <RequireRole role="PATRON">{page}</RequireRole>;
}

// Wraps a page so only logged-in librarians can open it
function librarian(page) {
  return <RequireRole role="LIBRARIAN">{page}</RequireRole>;
}

export default function App() {
  return (
    <ReadingListProvider>
      <div className="app">
        <Navbar />

        <main className="site-main">
          <Routes>
            {/* Open to everyone */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Patrons only */}
            <Route path="/" element={patron(<HomePage />)} />
            <Route path="/books/:id" element={patron(<BookDetail />)} />
            <Route path="/reading-list" element={patron(<ReadingListPage />)} />
            <Route path="/my-books" element={patron(<MyBooksPage />)} />
            <Route path="/read/:id" element={patron(<ReaderPage />)} />
            <Route path="/book-space" element={patron(<SpaceBookingPage />)} />

            {/* Librarians only */}
            <Route
              path="/admin/borrow-requests"
              element={librarian(<AdminBorrowRequests />)}
            />
            <Route path="/admin/bookings" element={librarian(<AdminBookings />)} />
            <Route path="/admin/book-texts" element={librarian(<AdminBookTexts />)} />

            <Route
              path="*"
              element={
                <p className="message">
                  Page not found. <Link to="/">Go back</Link>
                </p>
              }
            />
          </Routes>
        </main>
      </div>
    </ReadingListProvider>
  );
}
