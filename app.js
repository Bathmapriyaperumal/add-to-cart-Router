// app.js - Vanilla JS single file app

// ---- Utilities ----
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function formatMoney(n) {
  // Keep consistent formatting
  return Number(n).toFixed(2);
}

function $(id) { return document.getElementById(id); }

// ---- State: products (fetched) and cart (localStorage) ----
let PRODUCTS = [];
const CART_KEY = 'simple_store_cart_v1';

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse cart from localStorage', e);
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

// Get product by id
function findProduct(id) {
  return PRODUCTS.find(p => p.id === Number(id));
}

// ---- Cart helpers ----
function isInCart(id) {
  const cart = loadCart();
  return cart.some(it => it.id === Number(id));
}

function addToCart(product) {
  const cart = loadCart();
  const exists = cart.find(it => it.id === product.id);
  if (exists) {
    // As per requirement: Adding when already exists does nothing.
    return;
  }
  cart.push({ id: product.id, title: product.title, price: product.price, image: product.image, qty: 1 });
  saveCart(cart);
  renderCurrentRoute();
}

function removeFromCart(id) {
  let cart = loadCart();
  cart = cart.filter(it => it.id !== Number(id));
  saveCart(cart);
  renderCurrentRoute();
}

function changeQty(id, delta) {
  const cart = loadCart();
  const item = cart.find(it => it.id === Number(id));
  if (!item) return;
  item.qty = Math.max(0, item.qty + delta);
  const newCart = cart.filter(it => it.qty > 0);
  saveCart(newCart);
  renderCurrentRoute();
}

// ---- Render helpers ----
function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  const cart = loadCart();
  const totalCount = cart.reduce((s, it) => s + (it.qty || 0), 0);
  badge.textContent = totalCount;
}

async function fetchProducts() {
  try {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error('Failed to fetch products');
    PRODUCTS = await res.json();
  } catch (err) {
    console.error(err);
    PRODUCTS = [];
  }
}

function renderProductsPage() {
  const app = document.getElementById('app');
  let html = `<h1>Products</h1>`;

  if (!PRODUCTS.length) {
    html += `<div>Loading products…</div>`;
    app.innerHTML = html;
    return;
  }

  html += `<div class="grid">`;
  const cart = loadCart();
  for (const p of PRODUCTS) {
    const inCart = cart.some(it => it.id === p.id);
    html += `
      <div class="card" data-id="${p.id}">
        <img src="${p.image}" alt="${escapeHtml(p.title)}" loading="lazy" />
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.description)}</p>
        <div class="row">
          <div class="price">$${formatMoney(p.price)}</div>
          <div>
            ${inCart
              ? `<button class="btn ghost" data-action="remove" data-id="${p.id}">Remove from Cart</button>`
              : `<button class="btn" data-action="add" data-id="${p.id}">Add to Cart</button>`
            }
          </div>
        </div>
      </div>
    `;
  }
  html += `</div>`;
  app.innerHTML = html;

  // attach events
  $$('.card [data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      const action = e.currentTarget.dataset.action;
      const product = findProduct(id);
      if (action === 'add' && product) addToCart(product);
      if (action === 'remove') removeFromCart(id);
    });
  });
}

function renderCartPage() {
  const app = document.getElementById('app');
  const cart = loadCart();
  if (!cart.length) {
    app.innerHTML = `<h1>Your Cart</h1><div>Your cart is empty. <a href="#/">Browse products</a></div>`;
    return;
  }

  let html = `<h1>Your Cart</h1><div class="grid" style="grid-template-columns: 1fr 320px; gap:16px; align-items:start">`;
  // Left: items
  html += '<div>';
  for (const item of cart) {
    const itemTotal = item.price * item.qty;
    html += `
      <div class="cart-item" data-id="${item.id}">
        <img src="${item.image}" alt="${escapeHtml(item.title)}" />
        <div style="flex:1">
          <h3 style="margin:0">${escapeHtml(item.title)}</h3>
          <div style="color:var(--muted); font-size:13px">$${formatMoney(item.price)} each</div>
          <div style="margin-top:8px; display:flex; align-items:center; gap:8px">
            <div class="qty-controls">
              <button data-action="decrement" data-id="${item.id}">-</button>
              <span style="padding:0 10px">${item.qty}</span>
              <button data-action="increment" data-id="${item.id}">+</button>
            </div>
            <button class="btn ghost" data-action="remove" data-id="${item.id}">Remove</button>
          </div>
        </div>
        <div style="text-align:right; min-width:80px">
          <div style="font-weight:700">$${formatMoney(itemTotal)}</div>
        </div>
      </div>
    `;
  }
  html += '</div>'; // end left column

  // Right: summary
  const subtotal = cart.reduce((s, it) => s + it.price * it.qty, 0);
  const discount = subtotal * 0.10; // 10%
  const finalTotal = subtotal - discount;

  html += `
    <aside class="summary">
      <h3>Order Summary</h3>
      <div class="row"><span>Subtotal</span><span>$${formatMoney(subtotal)}</span></div>
      <div class="row"><span>Discount (10%)</span><span>-$${formatMoney(discount)}</span></div>
      <hr />
      <div class="row total"><span>Total</span><span>$${formatMoney(finalTotal)}</span></div>
      <p style="color:var(--muted);font-size:13px;margin-top:8px">Totals update immediately when you change quantity.</p>
    </aside>
  `;

  html += `</div>`; // end grid
  app.innerHTML = html;

  // attach events
  $$('.cart-item [data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      const action = e.currentTarget.dataset.action;
      if (action === 'increment') changeQty(id, +1);
      if (action === 'decrement') changeQty(id, -1);
      if (action === 'remove') removeFromCart(id);
    });
  });
}

// Router: simple hash-based
function renderCurrentRoute() {
  const hash = location.hash.replace(/^#/, '') || '/';
  // update active nav style
  document.querySelectorAll('.nav .nav-link').forEach(a => a.classList.remove('active'));
  if (hash.startsWith('/cart')) {
    document.getElementById('nav-cart').classList.add('active');
    renderCartPage();
  } else {
    document.getElementById('nav-products').classList.add('active');
    renderProductsPage();
  }
  updateCartBadge();
}

// Escape HTML helper to avoid injection
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ---- Init ----
async function init() {
  await fetchProducts();
  updateCartBadge();
  // initial render
  renderCurrentRoute();

  // handle hash change navigation
  window.addEventListener('hashchange', renderCurrentRoute);
}

init();
