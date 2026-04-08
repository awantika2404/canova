const { v4: uuid } = require('uuid');
const DB = require('../config/db');

// ── GET /api/products ───────────────────────────────────────
exports.getAllProducts = (req, res) => {
  const { category, tag, q, sort, page = 1, limit = 20 } = req.query;

  let products = DB.products.filter(p => p.active);

  if (category) products = products.filter(p => p.category === category);
  if (tag)      products = products.filter(p => p.tags.includes(tag));
  if (q) {
    const lq = q.toLowerCase();
    products = products.filter(p =>
      p.name.toLowerCase().includes(lq) ||
      p.description.toLowerCase().includes(lq)
    );
  }

  // Sorting
  if (sort === 'price_asc')  products.sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') products.sort((a, b) => b.price - a.price);
  if (sort === 'newest')     products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Pagination
  const total = products.length;
  const start = (page - 1) * limit;
  const paged = products.slice(start, start + Number(limit));

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    data: paged
  });
};

// ── GET /api/products/:slug ─────────────────────────────────
exports.getProduct = (req, res) => {
  const p = DB.products.find(p => p.slug === req.params.slug || p.id === req.params.slug);
  if (!p || !p.active) return res.status(404).json({ success: false, message: 'Product not found.' });

  // Attach reviews
  const reviews = DB.reviews.filter(r => r.productId === p.id);
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  res.json({ success: true, data: { ...p, reviews, avgRating } });
};

// ── POST /api/products  [admin] ─────────────────────────────
exports.createProduct = (req, res) => {
  const { name, description, longDescription, price, stock, category, tags, emoji } = req.body;
  if (!name || !price) return res.status(400).json({ success: false, message: 'name and price required.' });

  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

  if (DB.products.find(p => p.slug === slug))
    return res.status(409).json({ success: false, message: 'Product with this name already exists.' });

  const product = {
    id:          uuid(),
    name:        name.trim(),
    slug,
    emoji:       emoji || '🧃',
    description: description || '',
    longDescription: longDescription || '',
    price:       Number(price),
    stock:       Number(stock) || 0,
    category:    category || 'other',
    tags:        Array.isArray(tags) ? tags : (tags ? tags.split(',').map(t => t.trim()) : []),
    image:       null,
    active:      true,
    createdAt:   new Date().toISOString()
  };

  DB.products.push(product);
  DB.save();
  res.status(201).json({ success: true, data: product });
};

// ── PUT /api/products/:id  [admin] ──────────────────────────
exports.updateProduct = (req, res) => {
  const product = DB.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  const fields = ['name','description','longDescription','price','stock','category','tags','emoji','active'];
  fields.forEach(f => {
    if (req.body[f] !== undefined) product[f] = req.body[f];
  });
  if (req.body.price) product.price = Number(req.body.price);
  if (req.body.stock) product.stock = Number(req.body.stock);

  DB.save();
  res.json({ success: true, data: product });
};

// ── DELETE /api/products/:id  [admin] ───────────────────────
exports.deleteProduct = (req, res) => {
  const product = DB.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
  product.active = false; // soft delete
  DB.save();
  res.json({ success: true, message: 'Product deactivated.' });
};

// ── GET /api/products/categories ────────────────────────────
exports.getCategories = (req, res) => {
  const cats = [...new Set(DB.products.filter(p => p.active).map(p => p.category))];
  res.json({ success: true, data: cats });
};
