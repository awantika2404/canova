const DB = require('../config/db');

const getCartWithDetails = (userId) => {
  const items = DB.cart[userId] || [];
  let subtotal = 0;
  const enriched = items.map(item => {
    const product = DB.products.find(p => p.id === item.productId);
    if (!product) return null;
    const lineTotal = product.price * item.qty;
    subtotal += lineTotal;
    return { productId: item.productId, qty: item.qty, product, lineTotal };
  }).filter(Boolean);

  const shipping = subtotal >= 500 ? 0 : 50; // free shipping over ₹500
  return { items: enriched, subtotal, shipping, total: subtotal + shipping };
};

// ── GET /api/cart ───────────────────────────────────────────
exports.getCart = (req, res) => {
  res.json({ success: true, data: getCartWithDetails(req.user.id) });
};

// ── POST /api/cart/add ──────────────────────────────────────
exports.addItem = (req, res) => {
  const { productId, qty = 1 } = req.body;
  if (!productId) return res.status(400).json({ success: false, message: 'productId required.' });

  const product = DB.products.find(p => p.id === productId && p.active);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  const quantity = Math.max(1, Number(qty));
  if (product.stock < quantity)
    return res.status(400).json({ success: false, message: `Only ${product.stock} in stock.` });

  if (!DB.cart[req.user.id]) DB.cart[req.user.id] = [];
  const cart = DB.cart[req.user.id];
  const existing = cart.find(i => i.productId === productId);

  if (existing) {
    existing.qty = Math.min(existing.qty + quantity, product.stock);
  } else {
    cart.push({ productId, qty: quantity });
  }

  DB.save();
  res.json({ success: true, data: getCartWithDetails(req.user.id) });
};

// ── PUT /api/cart/update ────────────────────────────────────
exports.updateItem = (req, res) => {
  const { productId, qty } = req.body;
  const cart = DB.cart[req.user.id] || [];
  const item = cart.find(i => i.productId === productId);
  if (!item) return res.status(404).json({ success: false, message: 'Item not in cart.' });

  if (qty <= 0) {
    DB.cart[req.user.id] = cart.filter(i => i.productId !== productId);
  } else {
    const product = DB.products.find(p => p.id === productId);
    item.qty = Math.min(Number(qty), product?.stock || 999);
  }

  DB.save();
  res.json({ success: true, data: getCartWithDetails(req.user.id) });
};

// ── DELETE /api/cart/:productId ─────────────────────────────
exports.removeItem = (req, res) => {
  DB.cart[req.user.id] = (DB.cart[req.user.id] || []).filter(
    i => i.productId !== req.params.productId
  );
  DB.save();
  res.json({ success: true, data: getCartWithDetails(req.user.id) });
};

// ── DELETE /api/cart ────────────────────────────────────────
exports.clearCart = (req, res) => {
  DB.cart[req.user.id] = [];
  DB.save();
  res.json({ success: true, message: 'Cart cleared.' });
};
