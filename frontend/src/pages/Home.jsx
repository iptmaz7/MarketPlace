import Pagination from '../components/Pagination';
import ProductCard from '../components/ProductCard';
import { ALL_PRODUCTS, productCategories } from '../utils/categories';

const categories = [
  { name: ALL_PRODUCTS, icon: '✦' },
  ...productCategories.map(({ name, icon }) => ({ name, icon })),
];

function Home({
  catalog,
  category,
  onCategoryChange,
  onViewAll,
  onSellerOpen,
  onAddToCart,
  favorites,
  onToggleFavorite,
  query,
  showFavorites,
  onProductOpen,
}) {
  const products = catalog.items;

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-label">The everyday collection</span>
          <h1>Everything you need.<br />All in one place.</h1>
          <p>
            Explore tech, home essentials and accessories.<br />
            Save your favorites or share your own finds.
          </p>
          <a className="hero-button" href="#products">
            Shop Now <span>→</span>
          </a>
          <div className="hero-trust">
            <span>✓ Seller listings</span>
            <span>✓ Customer reviews</span>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <span className="orbit orbit-one" />
          <span className="orbit orbit-two" />
          <div className="hero-device">🎧</div>
          <div className="floating-card floating-top">
            <span>Sound &amp; style</span>
            <strong>Headphones</strong>
          </div>
          <div className="floating-card floating-bottom">
            <small>Explore</small>
            <strong>Audio</strong>
          </div>
        </div>
      </section>

      <section className="category-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Quick Select</span>
            <h2>Shop by category</h2>
          </div>
        </div>
        <div className="category-grid">
          {categories.map((item) => (
            <button
              key={item.name}
              className={`category-card ${category === item.name ? 'active' : ''}`}
              onClick={() => onCategoryChange(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </div>
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {showFavorites ? 'Your Selection' : query ? 'Search Results' : 'The catalog'}
            </span>
            <h2>
              {showFavorites
                ? 'Favorites'
                : query
                  ? `Results for: ${query}`
                  : 'Latest arrivals'}
            </h2>
          </div>
          <button className="text-button" onClick={onViewAll}>
            View All <span>→</span>
          </button>
        </div>

        {catalog.loading ? (
          <p role="status">Loading products…</p>
        ) : catalog.error ? null : products.length > 0 ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onProductOpen={onProductOpen}
              />
            ))}
          </div>
        ) : (
          <div className="empty-results">
            <span>🔎</span>
            <h3>No results found</h3>
            <p>
              Try another search or select View All to reset the filters.
            </p>
          </div>
        )}
        <Pagination list={catalog} />
      </section>

      <section className="seller-invite">
        <div>
          <span className="eyebrow">Seller workspace</span>
          <h2>Have something to sell?</h2>
          <p>List products, upload photos and update prices in one place.</p>
        </div>
        <button type="button" onClick={onSellerOpen}>Open workspace →</button>
      </section>
    </main>
  );
}

export default Home;
