const express = require('express');
const router  = express.Router();

const authC  = require('../controllers/authController');
const prodC  = require('../controllers/productController');
const cartC  = require('../controllers/cartController');
const orderC = require('../controllers/orderController');
const revC   = require('../controllers/reviewController');
const subC   = require('../controllers/subscriptionController');
const adminC = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

// ── AUTH ─────────────────────────────────────────────────────
router.post('/auth/register',   authC.register);
router.post('/auth/login',      authC.login);
router.get ('/auth/me',         protect, authC.getMe);
router.put ('/auth/me',         protect, authC.updateMe);
router.post('/auth/address',    protect, authC.addAddress);

// ── PRODUCTS ─────────────────────────────────────────────────
router.get ('/products',             prodC.getAllProducts);
router.get ('/products/categories',  prodC.getCategories);
router.get ('/products/:slug',       prodC.getProduct);
router.post('/products',             protect, adminOnly, prodC.createProduct);
router.put ('/products/:id',         protect, adminOnly, prodC.updateProduct);
router.delete('/products/:id',       protect, adminOnly, prodC.deleteProduct);

// ── REVIEWS ──────────────────────────────────────────────────
router.get ('/products/:slug/reviews', revC.getProductReviews);
router.post('/products/:slug/reviews', protect, revC.addReview);
router.delete('/reviews/:id',          protect, revC.deleteReview);

// ── CART ─────────────────────────────────────────────────────
router.get   ('/cart',               protect, cartC.getCart);
router.post  ('/cart/add',           protect, cartC.addItem);
router.put   ('/cart/update',        protect, cartC.updateItem);
router.delete('/cart/:productId',    protect, cartC.removeItem);
router.delete('/cart',               protect, cartC.clearCart);

// ── ORDERS ───────────────────────────────────────────────────
router.post('/orders',              protect, orderC.placeOrder);
router.get ('/orders',              protect, orderC.getMyOrders);
router.get ('/orders/:id',          protect, orderC.getOrder);
router.put ('/orders/:id/cancel',   protect, orderC.cancelOrder);

// ── SUBSCRIPTIONS ────────────────────────────────────────────
router.post  ('/subscriptions',          protect, subC.createSubscription);
router.get   ('/subscriptions',          protect, subC.getMySubscriptions);
router.put   ('/subscriptions/:id/pause',protect, subC.pauseSubscription);
router.delete('/subscriptions/:id',      protect, subC.cancelSubscription);

// ── ADMIN ─────────────────────────────────────────────────────
router.get('/admin/dashboard',       protect, adminOnly, adminC.getDashboard);
router.get('/admin/users',           protect, adminOnly, adminC.getAllUsers);
router.put('/admin/users/:id/role',  protect, adminOnly, adminC.setUserRole);
router.get('/admin/orders',          protect, adminOnly, orderC.getAllOrders);
router.put('/admin/orders/:id/status', protect, adminOnly, orderC.updateOrderStatus);

module.exports = router;
