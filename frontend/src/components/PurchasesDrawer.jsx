import ProductImage from '../components/ProductImage';
import formatCurrency from '../utils/formatCurrency';

export default function PurchasesDrawer({
  closeCart, drawerView, setDrawerView, orders, products, actionError,
  orderPlaced, cart, actionLoading, changeQuantity, placeOrder,
}) {
  return (
    <div className="cart-overlay" onClick={closeCart}>
      <aside className="cart-drawer" onClick={(event) => event.stopPropagation()}>
        <div className="cart-heading">
          <div>
            <span className="eyebrow">Your Purchases</span>
            <h2>{drawerView === 'history' ? 'Purchase History' : 'Shopping Cart'}</h2>
          </div>
          <button className="icon-button" onClick={closeCart} aria-label="Close cart">✕</button>
        </div>
        <div className="drawer-tabs" aria-label="Purchases views">
          <button className={drawerView === 'cart' ? 'active' : ''} onClick={() => setDrawerView('cart')}>Cart</button>
          <button className={drawerView === 'history' ? 'active' : ''} onClick={() => setDrawerView('history')}>
            History {orders.length > 0 && <span>{orders.length}</span>}
          </button>
        </div>
        {actionError && <p className="drawer-error" role="alert">{actionError}</p>}
        {drawerView === 'history' ? (
          orders.length === 0 ? (
            <div className="cart-empty history-empty">
              <div>🧾</div><h3>No purchases yet</h3>
              <p>Your completed orders will appear here.</p>
              <button className="primary-button" onClick={() => setDrawerView('cart')}>View Cart</button>
            </div>
          ) : (
            <div className="purchase-history">
              {orders.map((order) => (
                <article className="purchase-order" key={order.id}>
                  <div className="purchase-order-heading">
                    <div>
                      <strong>{order.id}</strong>
                      <span>{new Date(order.createdAtUtc).toLocaleDateString('en-US')}</span>
                    </div>
                    <span className="order-status">Placed</span>
                  </div>
                  <div className="purchase-order-items">
                    {order.items.map((item) => (
                      <div className="purchase-order-item" key={item.productId}>
                        <ProductIcon
                          product={products.find((product) => product.id === item.productId)}
                        />
                        <div>
                          <strong>{item.productName}</strong>
                          <span>{item.quantity} × {formatCurrency(item.unitPrice)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="purchase-order-total"><span>Total</span><strong>{formatCurrency(order.totalAmount)}</strong></div>
                </article>
              ))}
            </div>
          )
        ) : orderPlaced ? (
          <div className="cart-empty">
            <div>✓</div><h3>Order Placed</h3>
            <p>Thank you for your purchase.</p>
            <button className="primary-button" onClick={() => setDrawerView('history')}>View Purchase History</button>
          </div>
        ) : cart.length === 0 ? (
          <div className="cart-empty">
            <div>🛍️</div><h3>Your cart is empty</h3><p>Add products that catch your eye.</p>
            <button className="primary-button" onClick={closeCart}>Start Shopping</button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <ProductIcon product={item} />
                  <div className="cart-item-info">
                    <strong>{item.name}</strong><span>{formatCurrency(item.price)}</span>
                    <div className="quantity-control">
                      <button disabled={actionLoading} onClick={() => changeQuantity(item.id, -1)}>−</button>
                      <span>{item.quantity}</span>
                      <button disabled={actionLoading} onClick={() => changeQuantity(item.id, 1)}>+</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-total">
              <span>Total</span>
              <strong>{formatCurrency(cart.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong>
            </div>
            <button className="primary-button checkout-button" disabled={actionLoading} onClick={placeOrder}>
              {actionLoading ? 'Processing…' : 'Place Order'}
            </button>
          </>
        )}
      </aside>
    </div>
  );
}

function ProductIcon({ product }) {
  return (
    <div className="mini-product-image" style={{ background: product?.color ?? '#e9eef5' }} aria-hidden="true">
      <ProductImage product={product} />
    </div>
  );
}
