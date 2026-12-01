import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

async function readErrorMessage(response, fallback) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(' ');
  return body.message || fallback;
}

function Stars({ value }) {
  const filled = Math.round(value);
  return (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(filled)}
      {'☆'.repeat(5 - filled)}
    </span>
  );
}

export default function BookDetail() {
  const { id } = useParams(); // the :id from /books/:id
  const token = localStorage.getItem('token');
  const user = getUser();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewData, setReviewData] = useState({
    averageRating: null,
    reviewCount: 0,
    reviews: [],
  });
  const [reviewsError, setReviewsError] = useState('');
  const [reloadReviews, setReloadReviews] = useState(0);

  // Controlled review form
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          setBook(null);
          setError('We could not find that book.');
          return;
        }

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        setBook(await response.json());
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError('Sorry, we could not load this book. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadBook();

    // Cleanup: cancel the request if the user leaves the page or the id changes
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setReviewsError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}/reviews`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Request failed');
        setReviewData(await response.json());
      } catch (err) {
        if (err.name !== 'AbortError') {
          setReviewsError('Sorry, we could not load the reviews.');
        }
      }
    }

    loadReviews();

    return () => controller.abort();
  }, [id, reloadReviews]);

  async function handleReviewSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!rating) {
      setFormError('Please choose a star rating.');
      return;
    }
    if (comment.length > 500) {
      setFormError('Your comment must be 500 characters or fewer.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/books/${id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: Number(rating),
          comment: comment.trim() || undefined,
        }),
      });

      if (response.status === 401) {
        setFormError('Your session has expired. Please log in again.');
        return;
      }

      if (!response.ok) {
        // 409 means this user already reviewed the book
        setFormError(
          await readErrorMessage(response, 'Sorry, we could not save your review.'),
        );
        return;
      }

      setRating('');
      setComment('');
      setReloadReviews((count) => count + 1);
    } catch {
      setFormError('Sorry, we could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId) {
    setFormError('');

    try {
      const response = await fetch(`${API_URL}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        setFormError(
          await readErrorMessage(response, 'Sorry, we could not delete that review.'),
        );
        return;
      }

      setReloadReviews((count) => count + 1);
    } catch {
      setFormError('Sorry, we could not reach the server. Please try again.');
    }
  }

  if (loading) {
    return <p className="message">Loading book...</p>;
  }

  if (error) {
    return (
      <div className="message error">
        <p>{error}</p>
        <Link to="/">Back to the catalog</Link>
      </div>
    );
  }

  return (
    <>
      <article className="book-detail">
        <Link to="/" className="back-link">
          &larr; Back to the catalog
        </Link>

        <span className="genre-tag">{book.genre?.name ?? 'Uncategorised'}</span>
        <h1>{book.title}</h1>
        <p className="book-author">by {book.author}</p>

        <p className="rating-summary">
          {reviewData.reviewCount === 0 ? (
            'No ratings yet'
          ) : (
            <>
              <Stars value={reviewData.averageRating} /> {reviewData.averageRating} (
              {reviewData.reviewCount}{' '}
              {reviewData.reviewCount === 1 ? 'review' : 'reviews'})
            </>
          )}
        </p>

        <dl className="detail-list">
          <dt>ISBN</dt>
          <dd>{book.isbn}</dd>

          <dt>Published</dt>
          <dd>{book.publishedYear ?? 'Unknown'}</dd>

          <dt>Copies in the library</dt>
          <dd>{book.totalCopies}</dd>

          <dt>Added to the catalog</dt>
          <dd>{new Date(book.createdAt).toLocaleDateString()}</dd>
        </dl>
      </article>

      <section className="reviews">
        <h2>Reviews</h2>

        {token ? (
          <form className="auth-form review-form" onSubmit={handleReviewSubmit}>
            <label htmlFor="review-rating">Your rating</label>
            <select
              id="review-rating"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
            >
              <option value="">Choose a rating</option>
              <option value="5">5 stars - Excellent</option>
              <option value="4">4 stars - Good</option>
              <option value="3">3 stars - Okay</option>
              <option value="2">2 stars - Poor</option>
              <option value="1">1 star - Bad</option>
            </select>

            <label htmlFor="review-comment">Comment (optional)</label>
            <textarea
              id="review-comment"
              rows="3"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />

            {formError && <p className="form-error">{formError}</p>}

            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Post review'}
            </button>
          </form>
        ) : (
          <p>
            <Link to="/login" state={{ from: { pathname: `/books/${id}` } }}>
              Log in
            </Link>{' '}
            to leave a review.
          </p>
        )}

        {reviewsError && <p className="form-error">{reviewsError}</p>}

        {reviewData.reviews.length === 0 && !reviewsError ? (
          <p className="message">No reviews yet. Be the first!</p>
        ) : (
          <ul className="review-list">
            {reviewData.reviews.map((review) => (
              <li key={review.id} className="review-item">
                <div className="review-header">
                  <strong>{review.user.name}</strong>
                  <Stars value={review.rating} />
                  <span className="book-meta">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {review.comment && <p>{review.comment}</p>}
                {(review.user.id === user?.id || user?.role === 'LIBRARIAN') && (
                  <button
                    type="button"
                    className="list-button"
                    onClick={() => handleDelete(review.id)}
                  >
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
