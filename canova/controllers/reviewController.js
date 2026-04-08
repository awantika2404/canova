const { v4: uuid } = require('uuid');
const DB = require('../config/db');

// ── GET /api/products/:slug/reviews ─────────────────────────
exports.getProductReviews = (req, res) => {
  const product = DB.products.find(p => p.slug === req.params.slug || p.id === req.params.slug);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  const reviews = DB.reviews
    .filter(r => r.productId === product.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  res.json({ success: true, data: { reviews, avgRating: avg, count: reviews.length } });
};

// ── POST /api/products/:slug/reviews ────────────────────────
exports.addReview = (req, res) => {
  const { rating, title, body } = req.body;

  if (!rating || rating < 1 || rating > 5)
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });

  const product = DB.products.find(p => p.slug === req.params.slug || p.id === req.params.slug);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  // One review per user per product
  if (DB.reviews.find(r => r.productId === product.id && r.userId === req.user.id))
    return res.status(409).json({ success: false, message: 'You have already reviewed this product.' });

  const review = {
    id:        uuid(),
    productId: product.id,
    userId:    req.user.id,
    userName:  req.user.name,
    rating:    Number(rating),
    title:     title || '',
    body:      body || '',
    createdAt: new Date().toISOString()
  };

  DB.reviews.push(review);
  DB.save();
  res.status(201).json({ success: true, data: review });
};

// ── DELETE /api/reviews/:id ──────────────────────────────────
exports.deleteReview = (req, res) => {
  const idx = DB.reviews.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Review not found.' });

  const review = DB.reviews[idx];
  if (review.userId !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Access denied.' });

  DB.reviews.splice(idx, 1);
  DB.save();
  res.json({ success: true, message: 'Review deleted.' });
};
