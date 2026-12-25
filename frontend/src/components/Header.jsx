function Header({
  query,
  onQueryChange,
  cartCount,
  favoriteCount,
  user,
  onLoginOpen,
  onLogout,
  onCartOpen,
  onHistoryOpen,
  historyCount,
  onFavoritesOpen,
  showFavorites,
  onSellerOpen,
}) {
  return (
    <header>
      <div className="announcement">
        Independent sellers · One marketplace
        <span><a href="#products">Browse the collection →</a></span>
      </div>
      <div className="header-main">
        <a className="logo" href="#" aria-label="Markket — home">
          <span className="logo-mark">M</span>
          MARKKET
        </a>
        <a className="catalog-button" href="#categories">
          <span aria-hidden="true">☰</span>
          Catalog
        </a>
        <label className="search-box">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m16.5 16.5 4 4" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search for anything"
            aria-label="Search products"
          />
        </label>
        <nav className="header-actions" aria-label="Account and purchases">
          <button
            className="action-button"
            onClick={onSellerOpen}
            aria-label="Open seller workspace"
          >
            <span className="action-icon">＋</span>
            Sell
          </button>
          <button
            className="action-button"
            onClick={user ? onLogout : onLoginOpen}
            aria-label={user ? `Log out ${user.name}` : 'Log in'}
          >
            <span className="action-icon">♙</span>
            {user ? user.name : 'Log in'}
          </button>
          <button
            className={`action-button ${showFavorites ? 'is-selected' : ''}`}
            onClick={onFavoritesOpen}
            aria-label={showFavorites ? 'Show all products' : 'Show favorites'}
            aria-pressed={showFavorites}
          >
            <span className="action-icon">{showFavorites ? '♥' : '♡'}</span>
            Favorites
            {favoriteCount > 0 && <span className="small-counter">{favoriteCount}</span>}
          </button>
          <button
            className="action-button"
            onClick={onHistoryOpen}
            aria-label={`Purchase history, ${historyCount} orders`}
          >
            <span className="action-icon">▤</span>
            History
            {historyCount > 0 && <span className="small-counter">{historyCount}</span>}
          </button>
          <button
            className="action-button"
            onClick={onCartOpen}
            aria-label={`Cart, ${cartCount} items`}
          >
            <span className="action-icon">▢</span>
            Cart
            {cartCount > 0 && <span className="small-counter" key={cartCount}>{cartCount}</span>}
          </button>
        </nav>
      </div>
    </header>
  );
}

export default Header;
