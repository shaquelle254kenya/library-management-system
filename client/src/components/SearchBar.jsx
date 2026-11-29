import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 400;

export default function SearchBar({ onSearch }) {
  const [text, setText] = useState('');

  useEffect(() => {
    // Wait until the user pauses typing, then tell the parent
    const timer = setTimeout(() => {
      onSearch(text.trim());
    }, DEBOUNCE_MS);

    // Cleanup: every new keystroke cancels the previous timer
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <div className="search-bar">
      <label htmlFor="book-search">Search by title or author</label>
      <input
        id="book-search"
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="e.g. Dune or Achebe"
      />
    </div>
  );
}
