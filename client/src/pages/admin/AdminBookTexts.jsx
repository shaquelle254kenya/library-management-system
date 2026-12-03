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
  const [genres, setGenres] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);

  // "Add a new book" form
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [copies, setCopies] = useState('1');
  const [genreId, setGenreId] = useState('');
  const [year, setYear] = useState('');
  const [addError, setAddError] = useState('');
  const [addNotice, setAddNotice] = useState('');
  const [adding, setAdding] = useState(false);

  // "Upload text" form
  const [bookId, setBookId] = useState('');
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing this clears the file picker
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Load the books and genres for the dropdowns (both parts of the API are public)
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [booksResponse, genresResponse] = await Promise.all([
          fetch(`${API_URL}/books?limit=100`, { signal: controller.signal }),
          fetch(`${API_URL}/genres`, { signal: controller.signal }),
        ]);

        if (!booksResponse.ok || !genresResponse.ok) {
          throw new Error('Request failed');
        }

        const booksResult = await booksResponse.json();
        setBooks(booksResult.data);
        setGenres(await genresResponse.json());
      } catch (err) {
        if (err.name !== 'AbortError') {
          setLoadError('Sorry, we could not load the books. Please refresh.');
        }
      }
    }

    load();

    return () => controller.abort();
  }, [reload]);

  async function handleAddBook(event) {
    event.preventDefault();
    setAddError('');
    setAddNotice('');

    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    const cleanIsbn = isbn.trim();
    const copyCount = Number(copies);

    if (!cleanTitle || cleanTitle.length > 200) {
      setAddError('Please enter a title (up to 200 characters).');
      return;
    }
    if (!cleanAuthor || cleanAuthor.length > 150) {
      setAddError('Please enter the author (up to 150 characters).');
      return;
    }
    if (cleanIsbn.length < 5 || cleanIsbn.length > 20) {
      setAddError('The ISBN or catalog code must be 5 to 20 characters, for example NOVEL-001.');
      return;
    }
    if (!Number.isInteger(copyCount) || copyCount < 1 || copyCount > 1000) {
      setAddError('Copies must be a whole number from 1 to 1000.');
      return;
    }
    if (!genreId) {
      setAddError('Please choose a genre.');
      return;
    }
    if (year && (Number(year) < 1000 || Number(year) > 2100)) {
      setAddError('The year must be between 1000 and 2100.');
      return;
    }

    setAdding(true);

    try {
      const response = await fetch(`${API_URL}/books`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          author: cleanAuthor,
          isbn: cleanIsbn,
          totalCopies: copyCount,
          genreId: Number(genreId),
          ...(year ? { publishedYear: Number(year) } : {}),
        }),
      });

      if (!response.ok) {
        // 409 means that ISBN or code is already used by another book
        setAddError(
          await readErrorMessage(response, 'Sorry, we could not add that book.'),
        );
        return;
      }

      const created = await response.json();

      setAddNotice(`Added "${created.title}". Now upload its text below.`);
      setTitle('');
      setAuthor('');
      setIsbn('');
      setCopies('1');
      setGenreId('');
      setYear('');
      setBookId(String(created.id));
      setReload((count) => count + 1);
    } catch {
      setAddError('Sorry, we could not reach the server. Please try again.');
    } finally {
      setAdding(false);
    }
  }

  async function handleUpload(event) {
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
    <>
      <section className="auth-page" style={{ marginBottom: '20px' }}>
        <h1>Add a new book</h1>
        <p className="book-meta">
          Add a book to the catalog first, then upload its text below. For your own
          writing, make up a catalog code such as NOVEL-001.
        </p>

        {loadError && <p className="form-error">{loadError}</p>}

        <form className="auth-form" onSubmit={handleAddBook}>
          <label htmlFor="new-title">Title</label>
          <input
            id="new-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <label htmlFor="new-author">Author</label>
          <input
            id="new-author"
            type="text"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
          />

          <label htmlFor="new-isbn">ISBN or catalog code</label>
          <input
            id="new-isbn"
            type="text"
            value={isbn}
            onChange={(event) => setIsbn(event.target.value)}
          />

          <label htmlFor="new-genre">Genre</label>
          <select
            id="new-genre"
            value={genreId}
            onChange={(event) => setGenreId(event.target.value)}
          >
            <option value="">Choose a genre</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>

          <label htmlFor="new-copies">Copies in the library</label>
          <input
            id="new-copies"
            type="number"
            min="1"
            value={copies}
            onChange={(event) => setCopies(event.target.value)}
          />

          <label htmlFor="new-year">Year published (optional)</label>
          <input
            id="new-year"
            type="number"
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />

          {addError && <p className="form-error">{addError}</p>}
          {addNotice && <p className="form-success">{addNotice}</p>}

          <button type="submit" disabled={adding}>
            {adding ? 'Adding...' : 'Add book'}
          </button>
        </form>
      </section>

      <section className="auth-page">
        <h1>Book texts</h1>
        <p className="book-meta">
          Upload the full text of a book so patrons can read it while they borrow it.
          Only upload books that are in the public domain (for example from
          gutenberg.org, &quot;Plain Text UTF-8&quot;) or that you wrote yourself or
          have the right to share.
        </p>

        <form className="auth-form" onSubmit={handleUpload}>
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
    </>
  );
}
