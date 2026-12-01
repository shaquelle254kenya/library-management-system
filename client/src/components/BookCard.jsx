import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookCard({ book }) {
  const { isInList, addBook, removeBook } = useReadingList();
  const inList = isInList(book.id);

  return (
    <article className="book-card">
      <span className="genre-tag">{book.genre?.name ?? 'Uncategorised'}</span>
      <h3 className="book-title">{book.title}</h3>
      <p className="book-author">by {book.author}</p>
      <p className="book-meta">
        {book.publishedYear ? `${book.publishedYear} · ` : ''}
        {book.totalCopies} {book.totalCopies === 1 ? 'copy' : 'copies'}
      </p>

      <button
        type="button"
        className={inList ? 'list-button in-list' : 'list-button'}
        onClick={() => (inList ? removeBook(book.id) : addBook(book))}
      >
        {inList ? 'Remove from reading list' : 'Add to reading list'}
      </button>

      <Link to={`/books/${book.id}`} className="details-link">
        View details
      </Link>
    </article>
  );
}
