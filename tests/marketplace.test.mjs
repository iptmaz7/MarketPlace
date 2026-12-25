import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function client() {
  let cookie = '';
  return async function request(method, path, data, expected = 200) {
    const form = data instanceof FormData;
    const response = await fetch(process.env.API_URL + '/api' + path, {
      method,
      headers: form ? { cookie } : { cookie, 'Content-Type': 'application/json' },
      body: form ? data : JSON.stringify(data),
    });
    const body = await response.text();
    if (expected === null) return response.status;
    assert.equal(response.status, expected, `${method} ${path}: ${response.status} ${body}`);
    if (response.headers.has('set-cookie')) {
      cookie = response.headers.get('set-cookie').split(';')[0];
    }
    if (body && response.headers.get('content-type')?.includes('json')) return JSON.parse(body);
    return body;
  };
}

const password = 'test-password';
async function verify(request, email) {
  await request('POST', '/registration/send-code', { email }, 202);
  const line = readFileSync(process.env.API_LOG, 'utf8')
    .split('\n').find(line => line.includes(`Verification code for ${email}:`));
  const code = line.trim().slice(-6);
  const result = await request('POST', '/registration/verify-code', { email, code });
  return result.registrationToken;
}

async function account(userName, role = 0) {
  const request = client();
  const registrationToken = await verify(request, userName + '@example.com');
  await request('POST', '/registration/register', { userName, password, role, registrationToken }, 201);
  return request;
}

const product = { name: 'Lamp', price: 9.95, category: 3 };
const add = (request, productId, quantity = 1) =>
  request('POST', '/cart/items', { productId, quantity });

test('a second product can be added to an existing cart, including after checkout', async () => {
  const seller = await account('stock', 1);
  const first = await seller('POST', '/products', product, 201);
  const second = await seller('POST', '/products', { ...product, name: 'Table' }, 201);
  const buyer = await account('customer');
  await add(buyer, first.id);
  const cart = await add(buyer, second.id, 2);
  assert.equal(cart.items.length, 2);
  const order = await buyer('POST', '/orders', undefined, 201);
  assert.equal(order.totalAmount, 29.85);
  assert.deepEqual((await buyer('GET', '/cart')).items, []);
  await add(buyer, second.id);
  assert.equal((await buyer('GET', '/orders'))[0].items.length, 2);
});

test('concurrent cart updates and checkout preserve each unit exactly once', async () => {
  const seller = await account('concurrent', 1);
  const { id } = await seller('POST', '/products', product, 201);
  await Promise.all(Array.from({ length: 6 }, () => add(seller, id)));
  assert.equal((await seller('GET', '/cart')).items[0].quantity, 6);
  await Promise.all([seller('POST', '/orders', undefined, 201), add(seller, id)]);
  const remaining = (await seller('GET', '/cart')).items[0]?.quantity ?? 0;
  const [order] = await seller('GET', '/orders');
  assert.equal(order.items[0].quantity + remaining, 7);
});

test('a name conflict does not consume the registration ticket', async () => {
  await account('taken');
  const request = client();
  const registrationToken = await verify(request, 'retry@example.com');
  const registration = { userName: 'TAKEN', password, registrationToken };
  await request('POST', '/registration/register', registration, 409);
  registration.userName = 'available';
  await request('POST', '/registration/register', registration, 201);
  await request('POST', '/registration/register', registration, 400);
});

test('catalog filters, ownership, validation and ratings agree across endpoints', async () => {
  const seller = await account('owner', 1);
  const buyer = await account('reader');
  const other = await account('another', 1);
  await buyer('POST', '/products', product, 403);
  await seller('POST', '/products', { ...product, price: 1.234 }, 400);
  const item = await seller('POST', '/products', { ...product, name: ' Lamp ', description: '50% OFF' }, 201);
  assert.equal(item.name, 'Lamp');
  assert.equal(item.averageRating, 0);
  await other('PUT', '/products/' + item.id, product, 403);
  await other('DELETE', '/products/' + item.id, undefined, 403);
  const review = { productId: item.id, rating: 3, comment: ' Worth it ' };
  const created = await buyer('POST', '/reviews', review, 201);
  await buyer('POST', '/reviews', review, 409);
  await other('POST', '/reviews', { ...review, rating: 4 }, 201);
  await seller('DELETE', '/reviews/' + created.id, undefined, 403);
  const filter = `search=%25%20off&category=3&authorId=${item.authorId}&ids=${item.id}`;
  const list = await seller('GET', '/products?' + filter);
  assert.equal(list.totalCount, 1);
  assert.equal(list.items[0].averageRating, 3.5);
  assert.equal(list.items[0].reviewCount, 2);
  assert.deepEqual(await buyer('GET', '/products/' + item.id), list.items[0]);
  const reviews = await buyer('GET', '/products/' + item.id + '/reviews?rating=3');
  assert.equal(reviews.items[0].text, 'Worth it');
  await buyer('PUT', '/reviews/' + created.id, { ...review, rating: 2 });
  assert.deepEqual(await seller('GET', '/products/' + item.id + '/rating'), { average: 3, count: 2 });
  await buyer('DELETE', '/reviews/' + created.id, undefined, 204);
  assert.equal((await seller('GET', '/products/' + item.id)).reviewCount, 1);
});

test('cart contains its own prices, decrements atomically and rejects an oversized order', async () => {
  const seller = await account('cart', 1);
  const item = await seller('POST', '/products', { ...product, price: 10000000 }, 201);
  const path = '/cart/items/' + item.id;
  const cart = await add(seller, item.id, 2);
  assert.equal(cart.items[0].price, item.price);
  assert.equal((await seller('POST', path + '/decrement')).items[0].quantity, 1);
  assert.deepEqual((await seller('POST', path + '/decrement')).items, []);
  await seller('POST', path + '/decrement', undefined, 404);
  await add(seller, item.id, 2147483647);
  await seller('POST', '/cart/items', { productId: item.id, quantity: 1 }, 400);
  await seller('POST', '/orders', undefined, 400);
  assert.equal((await seller('GET', '/cart')).items[0].quantity, 2147483647);
  await seller('DELETE', path);
  await seller('POST', '/orders', undefined, 400);
});

test('uploads are served on first launch and cleaned on replacement and deletion', async () => {
  const request = await account('photos', 1);
  const { id } = await request('POST', '/products', product, 201);
  const data = new FormData();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  data.append('image', new Blob([png]), 'photo.png');
  const path = '/products/' + id + '/image';
  const first = await request('POST', path, data);
  const file = url => fetch(process.env.API_URL + url);
  assert.deepEqual(Buffer.from(await (await file(first.imageUrl)).arrayBuffer()), png);
  const second = await request('POST', path, data);
  assert.equal((await file(first.imageUrl)).status, 404);
  await request('DELETE', '/products/' + id, undefined, 204);
  assert.equal((await file(second.imageUrl)).status, 404);
});

test('login, session restoration, logout and UTF-8 password validation', async () => {
  const request = await account('session');
  const me = await request('GET', '/login/me');
  assert.equal(me.userName, 'session');
  assert.equal(me.passwordHash, undefined);
  await request('POST', '/login/logout');
  await request('GET', '/login/me', undefined, 401);
  await request('GET', '/orders', undefined, 401);
  const email = 'SESSION@example.com';
  await request('POST', '/login', { email, password: 'ю'.repeat(37) }, 400);
  await request('POST', '/login', { email, password: 'incorrect' }, 401);
  assert.deepEqual(await request('POST', '/login', { email, password }), me);
});

test('case-insensitive account names remain unique under concurrency', async () => {
  const registrations = await Promise.all(['first', 'second'].map(async (prefix, index) => ({
    registrationToken: await verify(client(), prefix + '@example.com'),
    userName: index ? 'Parallel' : 'PARALLEL',
    password,
  })));
  const statuses = await Promise.all(registrations.map(async data => {
    const response = await fetch(process.env.API_URL + '/api/registration/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.status;
  }));
  assert.deepEqual(statuses.sort(), [201, 409]);
});

test('pagination allows access to older products and never hides cart items', async () => {
  const request = await account('pages', 1);
  const first = await request('POST', '/products', product, 201);
  await add(request, first.id);
  for (let i = 0; i < 100; i++) {
    await request('POST', '/products', { ...product, name: 'Item ' + i }, 201);
  }
  const page = await request('GET', `/products?authorId=${first.authorId}&pageSize=100&page=2`);
  assert.equal(page.totalCount, 101);
  assert.equal(page.totalPages, 2);
  assert.equal(page.items[0].id, first.id);
  const cart = await request('GET', '/cart');
  assert.equal(cart.items[0].name, first.name);
  await request('PUT', '/products/' + first.id, { ...product, price: 15.50 });
  const order = await request('POST', '/orders', undefined, 201);
  assert.equal(order.totalAmount, 15.50);
  await request('DELETE', '/products/' + first.id, undefined, 204);
  assert.equal((await request('GET', '/orders'))[0].items[0].productName, first.name);
});

test('development API descriptions are generated and the site bundle is served', async () => {
  for (const path of ['/openapi/v1.json', '/swagger/v1/swagger.json']) {
    const response = await fetch(process.env.API_URL + path);
    assert.equal(response.status, 200, path);
    const description = await response.json();
    assert.ok(description.paths['/api/products'].get);
    assert.ok(description.paths['/api/cart/items/{productId}/decrement'].post);
  }
  if (process.env.TEST_FRONTEND) {
    const page = await fetch(process.env.API_URL);
    assert.equal(page.status, 200);
    const asset = (await page.text()).match(/src="(\/assets\/[^"]+\.js)"/)[1];
    assert.equal((await fetch(process.env.API_URL + asset)).status, 200);
  }
});

test('email verification limits retries and issues only one ticket per code', async () => {
  const request = client();
  const email = 'verify@example.com';
  await request('POST', '/registration/send-code', { email }, 202);
  const cooldown = await request('POST', '/registration/send-code', { email }, 429);
  assert.ok(cooldown.retryAfterSeconds > 0);
  const line = readFileSync(process.env.API_LOG, 'utf8').split('\n').find(line => line.includes(`Verification code for ${email}:`));
  const code = line.trim().slice(-6);
  const wrong = code === '000000' ? '000001' : '000000';
  const verifyPath = '/registration/verify-code';
  const result = await request('POST', verifyPath, { email, code: wrong }, 400);
  assert.equal(result.attemptsLeft, 4);
  await request('POST', verifyPath, { email, code });
  await request('POST', verifyPath, { email, code }, 400);
});

test('double checkout creates one order', async () => {
  const request = await account('double', 1);
  const { id } = await request('POST', '/products', product, 201);
  await add(request, id);
  const submit = () => request('POST', '/orders', undefined, null);
  assert.deepEqual((await Promise.all([submit(), submit()])).sort(), [201, 400]);
  assert.equal((await request('GET', '/orders')).length, 1);
});
