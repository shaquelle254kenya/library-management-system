import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  return (
    <article className="book-card">
      <span className="genre-tag">{book.genre?.name ?? 'Uncategorised'}</span>
      <h3 className="book-title">{book.title}</h3>
      <p className="book-author">by {book.author}</p>
      <p className="book-meta">
        {book.publishedYear ? `${book.publishedYear} · ` : ''}
        {book.totalCopies} {book.totalCopies === 1 ? 'copy' : 'copies'}
      </p>
      <Link to={`/books/${book.id}`} className="details-link">
        View details
      </Link>
    </article>
  );
}
