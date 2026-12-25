const API_PREFIX = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_PREFIX}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const body = contentType.includes('json')
      ? await response.json()
      : await response.text();

    const message =
      body?.detail ||
      body?.message ||
      body?.errors?.[Object.keys(body.errors)[0]]?.[0] ||
      body?.title ||
      (typeof body === 'string' ? body : '') ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function post(path, body) {
  return request(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const api = {
  getProducts: async ({ search, category, authorId, ids }, page, signal) => {
    const pageSize = 100;
    const query = new URLSearchParams({ page, pageSize });
    if (search) query.set('search', search);
    if (category != null) query.set('category', category);
    if (authorId) query.set('authorId', authorId);
    if (!ids) return request(`/products?${query}`, { signal });

    // Keep each URL bounded even for a long list of favorites.
    const items = [];
    query.set('page', 1);
    for (let i = 0; i < ids.length; i += pageSize) {
      query.delete('ids');
      for (const id of ids.slice(i, i + pageSize)) query.append('ids', id);
      const result = await request(`/products?${query}`, { signal });
      items.push(...result.items);
    }
    return { items, page: 1, totalPages: 1, totalCount: items.length };
  },
  getProduct: (id) => request(`/products/${id}`),
  createProduct: (name, description, price, category) =>
    post('/products', { name, description, price, category }),
  updateProduct: (id, name, description, price, category) =>
    request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, description, price, category }),
    }),
  deleteProduct: (id) =>
    request(`/products/${id}`, { method: 'DELETE' }),
  uploadProductImage: (id, image) => {
    const form = new FormData();
    form.append('image', image);
    return request(`/products/${id}/image`, {
      method: 'POST',
      body: form,
    });
  },
  getProductReviews: (id, page, signal) =>
    request(`/products/${id}/reviews?page=${page}&pageSize=20`, { signal }),
  createReview: (productId, rating, comment) =>
    post('/reviews', { productId, rating, comment }),
  updateReview: (id, rating, comment) =>
    request(`/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ rating, comment }),
    }),
  deleteReview: (id) =>
    request(`/reviews/${id}`, { method: 'DELETE' }),
  currentUser: (signal) => request('/login/me', { signal }),
  login: (email, password) => post('/login', { email, password }),
  logout: () => post('/login/logout'),
  sendRegistrationCode: (email) =>
    post('/registration/send-code', { email }),
  verifyRegistrationCode: (email, code) =>
    post('/registration/verify-code', { email, code }),
  register: (userName, password, registrationToken, role = 0) =>
    post('/registration/register', {
      userName,
      password,
      registrationToken,
      role,
    }),
  getCart: () => request('/cart'),
  addCartItem: (productId, quantity = 1) =>
    post('/cart/items', { productId, quantity }),
  decrementCartItem: (productId) => post(`/cart/items/${productId}/decrement`),
  removeCartItem: (productId) =>
    request(`/cart/items/${productId}`, { method: 'DELETE' }),
  getOrders: () => request('/orders'),
  createOrder: () => post('/orders'),
};
