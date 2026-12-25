import ProductImage from '../components/ProductImage';
import Pagination from '../components/Pagination';
import { usePagedList } from '../hooks/usePagedList';
import { api } from '../api';
import { useCallback, useEffect, useState } from 'react';
import formatReviewCount from '../utils/formatReviewCount';
import formatCurrency from '../utils/formatCurrency';

function Product({
  product,
  user,
  onClose,
  onReviewChanged,
  onRequestAccount,
  onAddToCart,
  canManage = false,
  onDeleteProduct,
}) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [addedToCart, setAddedToCart] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editText, setEditText] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [productError, setProductError] = useState('');
  const fetchReviews = useCallback((page, signal) =>
    api.getProductReviews(product.id, page, signal), [product.id]);
  const reviews = usePagedList(fetchReviews);
  const reviewCount = product.reviews;
  const averageRating = product.rating;
  const reloadReviews = page => Promise.all([reviews.load(page), onReviewChanged()]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const reviewText = text.trim();
    if (!reviewText) {
      setFeedback('Please add review text.');
      return;
    }

    try {
      setReviewLoading(true);
      await api.createReview(product.id, rating, reviewText);
      await reloadReviews(1);
      setText('');
      setRating(5);
      setFeedback('Review published.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to publish review.');
    } finally {
      setReviewLoading(false);
    }
  };

  const startReviewEdit = (review) => {
    setEditingReview(review.id);
    setEditRating(review.rating);
    setEditText(review.text);
    setFeedback('');
  };

  const saveReviewEdit = async (reviewId) => {
    setReviewLoading(true);
    try {
      await api.updateReview(reviewId, editRating, editText.trim());
      await reloadReviews(reviews.page);
      setEditingReview(null);
      setFeedback('Review updated.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to update review.');
    } finally {
      setReviewLoading(false);
    }
  };

  const removeReview = async (reviewId) => {
    if (!window.confirm('Delete your review?')) return;
    setReviewLoading(true);
    try {
      await api.deleteReview(reviewId);
      await reloadReviews(reviews.items.length === 1 ? Math.max(1, reviews.page - 1) : reviews.page);
      setFeedback('Review deleted.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to delete review.');
    } finally {
      setReviewLoading(false);
    }
  };

  const removeProduct = async () => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setDeletingProduct(true);
    setProductError('');
    try {
      await onDeleteProduct();
    } catch (error) {
      setProductError(error instanceof Error ? error.message : 'Unable to delete product.');
      setDeletingProduct(false);
    }
  };

  return (
    <div className="product-detail-overlay" onClick={onClose}>
      <section
        className="product-detail-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="product-detail-heading">
          <div>
            <span className="eyebrow">{product.category}</span>
            <h2 id="product-detail-title">{product.name}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close product details">
            ✕
          </button>
        </div>

        <div className="product-detail-info">
          <div className="product-detail-image" style={{ background: product.color }} aria-hidden="true">
            <ProductImage product={product} />
          </div>
          <div className="product-detail-copy">
            {product.badge && (
              <span className={`product-detail-badge ${product.badge.startsWith('−') ? 'sale' : ''}`}>
                {product.badge}
              </span>
            )}
            <p>{product.description}</p>
            <p className="product-detail-rating">
              <span className="rating-stars" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((value) => (
                  <span key={value} className={averageRating >= value - 0.5 ? 'is-filled' : ''}>
                    ★
                  </span>
                ))}
              </span>
              <strong>{averageRating.toFixed(1)} out of 5</strong>
              <small>{formatReviewCount(reviewCount)}</small>
            </p>
            <div className="product-detail-price">
              <strong>{formatCurrency(product.price)}</strong>
              {product.oldPrice && (
                <del>{formatCurrency(product.oldPrice)}</del>
              )}
            </div>
            <button
              className={`primary-button product-detail-add ${addedToCart ? 'is-added' : ''}`}
              onClick={async () => setAddedToCart(await onAddToCart(product))}
            >
              {addedToCart ? 'Added ✓' : 'Add to Cart'}
            </button>
            {canManage && (
              <div className="product-detail-manage">
                <button
                  type="button"
                  className="danger-button"
                  disabled={deletingProduct}
                  onClick={removeProduct}
                >
                  {deletingProduct ? 'Deleting…' : 'Delete Product'}
                </button>
                {productError && <p role="alert">{productError}</p>}
              </div>
            )}
          </div>
        </div>

        <section className="product-reviews" aria-labelledby="product-reviews-title">
          <div className="product-reviews-heading">
            <h3 id="product-reviews-title">Customer Reviews</h3>
            <span>
              <strong>{averageRating.toFixed(1)}</strong> ★ · {formatReviewCount(reviewCount)}
            </span>
          </div>
          <div className="product-review-list">
            {reviews.loading ? (
              <p role="status">Loading reviews…</p>
            ) : reviews.error ? null : reviews.items.length ? (
              reviews.items.map((review) => (
                <article className="review-item" key={review.id}>
                  <div className="review-item-heading">
                    <strong>{review.authorId === user?.id ? 'You' : 'Customer'}</strong>
                    <time>{new Date(review.createdAtUtc).toLocaleDateString('en-US')}</time>
                  </div>
                  {editingReview === review.id ? (
                    <div className="review-editor">
                      <label>
                        Rating
                        <select
                          value={editRating}
                          onChange={(event) => setEditRating(Number(event.target.value))}
                        >
                          {[1, 2, 3, 4, 5].map((value) => (
                            <option value={value} key={value}>{value} / 5</option>
                          ))}
                        </select>
                      </label>
                      <textarea
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        maxLength="1200"
                        rows="3"
                        required
                      />
                      <div className="review-actions">
                        <button
                          type="button"
                          disabled={reviewLoading || !editText.trim()}
                          onClick={() => saveReviewEdit(review.id)}
                        >
                          Save
                        </button>
                        <button type="button" onClick={() => setEditingReview(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="review-stars" aria-label={`Rating: ${review.rating} out of 5`}>
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </div>
                      <p>{review.text}</p>
                      {review.authorId === user?.id && (
                        <div className="review-actions">
                          <button type="button" onClick={() => startReviewEdit(review)}>Edit</button>
                          <button
                            type="button"
                            className="danger-button"
                            disabled={reviewLoading}
                            onClick={() => removeReview(review.id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))
            ) : (
              <p className="review-empty">
                No written reviews yet. Leave the first review.
              </p>
            )}
          </div>

          <Pagination list={reviews} />
          {user ? (
            <form className="review-form" onSubmit={handleSubmit}>
              <h3>Write a Review</h3>
              <fieldset className="review-rating">
                <legend>Your Rating</legend>
                <div>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <label key={value} className={value <= rating ? 'is-selected' : ''}>
                      <input
                        type="radio"
                        name="review-rating"
                        value={value}
                        checked={rating === value}
                        onChange={() => setRating(value)}
                      />
                      <span aria-hidden="true">★</span>
                      <span className="visually-hidden">{value}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="review-text-label">
                Your Review
                <textarea
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    setFeedback('');
                  }}
                  rows="4"
                  maxLength="1200"
                  placeholder="Share your experience with this product"
                  required
                />
              </label>
              <button className="primary-button" disabled={reviewLoading} type="submit">Publish Review</button>
              <p className="review-note" role={feedback ? 'status' : undefined}>
                {feedback || 'Your review will be published to the marketplace.'}
              </p>
            </form>
          ) : (
            <div className="review-signin">
              <p>To write a review, log in or create an account.</p>
              <button className="primary-button" onClick={onRequestAccount}>
                Log In or Register
              </button>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}

export default Product;
