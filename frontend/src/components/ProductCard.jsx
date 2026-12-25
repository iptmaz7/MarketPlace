import ProductImage from '../components/ProductImage';
import { useEffect, useRef, useState } from 'react';
import formatReviewCount from '../utils/formatReviewCount';
import formatCurrency from '../utils/formatCurrency';

function ProductCard({
  product,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  onProductOpen,
}) {
  const [isAdded, setIsAdded] = useState(false);
  const feedbackTimeout = useRef(null);
  const totalReviews = product.reviews;
  const averageRating = totalReviews ? product.rating : 0;

  useEffect(() => () => window.clearTimeout(feedbackTimeout.current), []);

  const handleAddToCart = async () => {
    if (!await onAddToCart(product)) return;
    setIsAdded(true);
    window.clearTimeout(feedbackTimeout.current);
    feedbackTimeout.current = window.setTimeout(() => setIsAdded(false), 900);
  };

  return (
    <article className="product-card">
      <button
        className="product-card-main"
        onClick={() => onProductOpen(product)}
        aria-label={`Details for ${product.name}. Rated ${averageRating.toFixed(1)} out of 5, ${formatReviewCount(totalReviews)}`}
      >
        <div className="product-image" style={{ background: product.color }}>
          {product.badge && (
            <span className={`product-badge ${product.badge.startsWith('−') ? 'sale' : ''}`}>
              {product.badge}
            </span>
          )}
          <span className="product-art" aria-hidden="true">
            <ProductImage product={product} />
          </span>
        </div>
        <div className="product-content">
          <div className="rating" aria-hidden="true">
            <span>★</span>
            <strong>{averageRating.toFixed(1)}</strong>
            <small>{formatReviewCount(totalReviews)}</small>
          </div>
          <h3>{product.name}</h3>
          <div className="product-bottom">
            <div className="price">
              <strong>{formatCurrency(product.price)}</strong>
              {product.oldPrice && (
                <del>{formatCurrency(product.oldPrice)}</del>
              )}
            </div>
            <span className="add-button-space" aria-hidden="true" />
          </div>
        </div>
      </button>
      <button
        className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`}
        onClick={() => onToggleFavorite(product.id)}
        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      >
        {isFavorite ? '♥' : '♡'}
      </button>
      <button
        className={`add-button ${isAdded ? 'is-added' : ''}`}
        onClick={handleAddToCart}
        aria-label={isAdded ? `${product.name} added to cart` : `Add ${product.name} to cart`}
      >
        {isAdded ? '✓' : '+'}
      </button>
      {isAdded && <span className="add-feedback" role="status">Added</span>}
    </article>
  );
}

export default ProductCard;
