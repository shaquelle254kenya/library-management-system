import { useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

const API_URL = import.meta.env.VITE_API_URL;

export default function HomePage() {
  // Shared filter state: BookGrid reads it, SearchBar and the dropdown change it
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [genres, setGenres] = useState([]);

  // Load the genres for the filter dropdown
  useEffect(() => {
    const controller = new AbortController();

    async function loadGenres() {
      try {
        const response = await fetch(`${API_URL}/genres`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        setGenres(await response.json());
      } catch (err) {
        // If genres fail to load, the dropdown just shows "All genres"
        if (err.name !== 'AbortError') setGenres([]);
      }
    }

    loadGenres();

    return () => controller.abort();
  }, []);

  return (
    <section className="home-page">
      <h1>Browse the catalog</h1>

      <div className="filters">
        {/* setSearch never changes, so the debounce effect will not loop */}
        <SearchBar onSearch={setSearch} />

        <div className="genre-filter">
          <label htmlFor="genre-select">Genre</label>
          <select
            id="genre-select"
            value={genreId}
            onChange={(event) => setGenreId(event.target.value)}
          >
            <option value="">All genres</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <BookGrid genreId={genreId} search={search} />
    </section>
  );
}
