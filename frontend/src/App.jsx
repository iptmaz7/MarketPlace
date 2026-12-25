import { useEffect, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import PurchasesDrawer from './components/PurchasesDrawer';
import Home from './pages/Home';
import Login from './pages/Login';
import Product from './pages/Product';
import SellerStudio from './pages/SellerStudio';
import { ALL_PRODUCTS, productCategories } from './utils/categories';
import { getProductPresentation } from './utils/products';
import { useCatalog } from './hooks/usePagedList';
import { usePurchases } from './hooks/usePurchases';
import { api } from './api';
import './App.css';

const FAVORITES_KEY = 'market-favorites';
const SELLER_ROLE = 1;

function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return Array.isArray(stored) ? stored.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL_PRODUCTS);
  const [favorites, setFavorites] = useState(readFavorites);
  const [showFavorites, setShowFavorites] = useState(false);
  const [drawerView, setDrawerView] = useState(null);
  const [user, setUser] = useState(null);
  const [login, setLogin] = useState(null);
  const [activeProduct, setActiveProduct] = useState(null);
  const [actionError, setActionError] = useState('');
  const [sellerOpen, setSellerOpen] = useState(false);
  const catalog = useCatalog({
    search: query.trim(),
    category: productCategories.find(item => item.name === category)?.value,
    ids: showFavorites ? favorites : undefined,
  });
  const purchases = usePurchases(user, setUser, setActionError);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const controller = new AbortController();
    api.currentUser(controller.signal)
      .then(account => setUser({ ...account, name: account.userName }))
      .catch(error => {
        if (error.status !== 401 && !controller.signal.aborted) setActionError(error.message);
      });
    return () => controller.abort();
  }, []);

  const openSeller = account => {
    if (!account) setLogin({ seller: true });
    else if (account.role === SELLER_ROLE) setSellerOpen(true);
    else setActionError('Seller accounts are required to manage products.');
  };

  const openCart = view => {
    if (user) setDrawerView(view);
    else setLogin({ view });
  };

  const closeCart = () => {
    setDrawerView(null);
    purchases.setOrderPlaced(false);
    setActionError('');
  };

  const addToCart = async product => {
    if (user) return purchases.changeQuantity(product.id, 1);
    setActiveProduct(null);
    setLogin({ cartProduct: product });
    return false;
  };

  const handleAuthenticated = async account => {
    setActionError('');
    if (login.cartProduct) {
      try {
        await api.addCartItem(login.cartProduct.id);
      } catch (error) {
        setActionError(error.message);
      }
    }
    setUser({ ...account, name: account.userName });
    setLogin(null);
    setDrawerView(login.view ?? null);
    if (login.seller) openSeller(account);
    if (login.reviewProduct) setActiveProduct(login.reviewProduct);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (error) {
      if (error.status !== 401) {
        setActionError(error.message);
        return;
      }
    }
    purchases.clear();
    setDrawerView(null);
    setSellerOpen(false);
  };

  const refreshProducts = async deletedId => {
    if (deletedId) setFavorites(items => items.filter(id => id !== deletedId));
    await Promise.all([catalog.load(), purchases.refresh()]);
  };

  const refreshRating = async id => {
    try {
      const updated = getProductPresentation(await api.getProduct(id));
      setActiveProduct(current => current?.id === id ? updated : current);
      catalog.replaceItem(updated);
    } catch (error) {
      setActionError(error.message);
    }
  };

  return (
    <div className="app-shell">
      <Header
        query={query}
        onQueryChange={setQuery}
        cartCount={purchases.cart.reduce((sum, item) => sum + item.quantity, 0)}
        favoriteCount={favorites.length}
        user={user}
        onLoginOpen={() => setLogin({})}
        onLogout={logout}
        onCartOpen={() => openCart('cart')}
        onHistoryOpen={() => openCart('history')}
        historyCount={purchases.orders.length}
        onFavoritesOpen={() => setShowFavorites(current => !current)}
        showFavorites={showFavorites}
        onSellerOpen={() => openSeller(user)}
      />
      {actionError && (
        <div className="app-feedback" role="alert">
          {actionError}
          <button type="button" onClick={() => setActionError('')} aria-label="Dismiss">✕</button>
        </div>
      )}
      <Home
        catalog={catalog}
        category={category}
        onCategoryChange={setCategory}
        onSellerOpen={() => openSeller(user)}
        onViewAll={() => {
          setCategory(ALL_PRODUCTS);
          setQuery('');
          setShowFavorites(false);
        }}
        onAddToCart={addToCart}
        favorites={favorites}
        onToggleFavorite={id =>
          setFavorites(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id])
        }
        query={query}
        showFavorites={showFavorites}
        onProductOpen={setActiveProduct}
      />
      <Footer />
      {login && <Login onClose={() => setLogin(null)} onAuthenticated={handleAuthenticated} />}
      {activeProduct && (
        <Product
          key={activeProduct.id}
          product={activeProduct}
          user={user}
          onClose={() => setActiveProduct(null)}
          onReviewChanged={() => refreshRating(activeProduct.id)}
          onRequestAccount={() => {
            setLogin({ reviewProduct: activeProduct });
            setActiveProduct(null);
          }}
          onAddToCart={addToCart}
          canManage={user?.role === SELLER_ROLE && user.id === activeProduct.authorId}
          onDeleteProduct={async () => {
            await api.deleteProduct(activeProduct.id);
            setActiveProduct(null);
            await refreshProducts(activeProduct.id);
          }}
        />
      )}
      {sellerOpen && user?.role === SELLER_ROLE && (
        <SellerStudio user={user} onClose={() => setSellerOpen(false)} onSaved={refreshProducts} />
      )}
      {drawerView && user && (
        <PurchasesDrawer
          {...purchases}
          closeCart={closeCart}
          drawerView={drawerView}
          setDrawerView={setDrawerView}
          products={catalog.items}
          actionError={actionError}
        />
      )}
    </div>
  );
}

export default App;
