import { Link, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import './App.css';

export default function App() {
  return (
    <div className="app">
      <header className="site-header">
        <Link to="/" className="site-title">
          Library Catalog
        </Link>
      </header>

      <main className="site-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route
            path="*"
            element={
              <p className="message">
                Page not found. <Link to="/">Back to the catalog</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
