import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { getProductPresentation } from '../utils/products';

function cartItems(response) {
  return response.items.map(item => getProductPresentation({ ...item, id: item.productId }));
}

export function usePurchases(user, setUser, setError) {
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const version = useRef(0);
  const historyVersion = useRef(0);

  const clear = useCallback(() => {
    version.current++;
    historyVersion.current++;
    setCart([]);
    setOrders([]);
    setOrderPlaced(false);
    setActionLoading(false);
    setUser(null);
  }, [setUser]);

  const report = useCallback(error => {
    if (error.status === 401) clear();
    setError(error.message);
  }, [setError, clear]);

  const refresh = useCallback(async () => {
    if (!user) return;
    const current = ++version.current;
    const history = ++historyVersion.current;
    await Promise.all([
      api.getCart().then(items => {
        if (current === version.current) setCart(cartItems(items));
      }).catch(error => {
        if (current === version.current) report(error);
      }),
      api.getOrders().then(items => {
        if (history === historyVersion.current) setOrders(items);
      }).catch(error => {
        if (history === historyVersion.current) report(error);
      }),
    ]);
  }, [user, report]);

  useEffect(() => {
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  const changeQuantity = async (id, change) => {
    if (actionLoading) return false;
    const current = ++version.current;
    setError('');
    setActionLoading(true);
    try {
      const response = change > 0
        ? await api.addCartItem(id, change)
        : await api.decrementCartItem(id);
      if (current !== version.current) return false;
      setCart(cartItems(response));
      setOrderPlaced(false);
      return true;
    } catch (error) {
      if (current === version.current) report(error);
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const placeOrder = async () => {
    if (actionLoading) return;
    const current = ++version.current;
    setError('');
    setActionLoading(true);
    try {
      await api.createOrder();
      if (current !== version.current) return;
      setCart([]);
      setOrderPlaced(true);
      await refresh();
    } catch (error) {
      if (current === version.current) report(error);
    } finally {
      setActionLoading(false);
    }
  };

  return { cart, orders, actionLoading, orderPlaced, setOrderPlaced, changeQuantity, placeOrder, refresh, clear };
}
