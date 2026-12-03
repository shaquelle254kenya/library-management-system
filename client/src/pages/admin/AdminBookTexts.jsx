import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;
const MAX_CHARS = 5000000; // same limit as the API
const MAX_FILE_BYTES = 12 * 1024 * 1024;

async function readErrorMessage(response, fallback) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(' ');
  return body.message || fallback;
}

export default function AdminBookTexts() {
  const token = localStorage.getItem('token');

  const [books, setBooks] = useState([]);
  const [bookId, setBookId] = useState('');
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing this clears the file picker
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Load the catalog for the dropdown (this part of the API is public)
  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      try {
        const response = await fetch(`${API_URL}/books?limit=100`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Request failed');
        const result = await response.json();
        setBooks(result.data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setLoadError('Sorry, we could not load the books. Please refresh.');
        }
      }
    }

    loadBooks();

    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!bookId) {
      setError('Please choose a book.');
      return;
    }
    if (!file) {
      setError('Please choose a .txt file.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.txt')) {
      setError('Only .txt files can be uploaded.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('That file is too large. The limit is about 5 million characters.');
      return;
    }

    setBusy(true);

    try {
      const raw = await file.text();
      const text = raw.replace(/\r\n/g, '\n').trim();

      if (!text) {
        setError('That file is empty.');
        return;
      }
      if (text.length > MAX_CHARS) {
        setError('That book is too long. The limit is 5 million characters.');
        return;
      }

      const response = await fetch(`${API_URL}/books/${bookId}/content`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        setError(
          await readErrorMessage(response, 'Sorry, we could not save that book.'),
        );
        return;
      }

      const saved = await response.json();
      setNotice(
        `Saved the text of "${saved.title}" (${saved.characters.toLocaleString()} characters).`,
      );
      setFile(null);
      setFileKey((key) => key + 1);
    } catch {
      setError('Sorry, we could not upload that file. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <h1>Book texts</h1>
      <p className="book-meta">
        Upload the full text of a book so patrons can read it while they borrow it. Only
        upload books that are in the public domain (for example from gutenberg.org,
        &quot;Plain Text UTF-8&quot;) or that you have the right to share.
      </p>

      {loadError && <p className="form-error">{loadError}</p>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="text-book">Book</label>
        <select
          id="text-book"
          value={bookId}
          onChange={(event) => setBookId(event.target.value)}
        >
          <option value="">Choose a book</option>
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title} ({book.author})
            </option>
          ))}
        </select>

        <label htmlFor="text-file">Text file (.txt)</label>
        <input
          key={fileKey}
          id="text-file"
          type="file"
          accept=".txt,text/plain"
          onChange={(event) => setFile(event.target.files[0] ?? null)}
        />

        {error && <p className="form-error">{error}</p>}
        {notice && <p className="form-success">{notice}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Uploading...' : 'Save book text'}
        </button>
      </form>
    </section>
  );
}
