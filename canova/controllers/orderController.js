const { v4: uuid } = require('uuid');
const DB = require('../config/db');

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

// ── POST /api/orders  (place order from cart) ───────────────
exports.placeOrder = (req, res) => {
  try {
    const { addressId, paymentMethod = 'COD', notes } = req.body;

    const cartItems = DB.cart[req.user.id] || [];
    if (!cartItems.length)
      return res.status(400).json({ success: false, message: 'Cart is empty.' });

    // Validate address
    const address = req.user.addresses.find(a => a.id === addressId);
    if (!address)
      return res.status(400).json({ success: false, message: 'Please provide a valid address ID.' });

    // Build line items & check stock
    let subtotal = 0;
    const lineItems = [];

    for (const ci of cartItems) {
      const product = DB.products.find(p => p.id === ci.productId);
      if (!product || !product.active)
        return res.status(400).json({ success: false, message: `Product ${ci.productId} unavailable.` });
      if (product.stock < ci.qty)
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}.` });

      const lineTotal = product.price * ci.qty;
      subtotal += lineTotal;
      lineItems.push({
        productId:   product.id,
        productName: product.name,
        emoji:       product.emoji,
        qty:         ci.qty,
        unitPrice:   product.price,
        lineTotal
      });
    }

    const shipping = subtotal >= 500 ? 0 : 50;
    const total    = subtotal + shipping;

    // Deduct stock
    lineItems.forEach(li => {
      const product = DB.products.find(p => p.id === li.productId);
      product.stock -= li.qty;
    });

    // Create order
    const order = {
      id:            uuid(),
      orderNumber:   `CAN-${Date.now()}`,
      userId:        req.user.id,
      items:         lineItems,
      address,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'pending' : 'paid',
      status:        'confirmed',
      subtotal,
      shipping,
      total,
      notes:         notes || null,
      statusHistory: [{ status: 'confirmed', at: new Date().toISOString() }],
      createdAt:     new Date().toISOString(),
      updatedAt:     new Date().toISOString()
    };

    DB.orders.push(order);
    DB.cart[req.user.id] = []; // clear cart
    DB.save();

    res.status(201).json({ success: true, data: order });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// ── GET /api/orders  (my orders) ────────────────────────────
exports.getMyOrders = (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  let orders = DB.orders.filter(o => o.userId === req.user.id);
  if (status) orders = orders.filter(o => o.status === status);
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = orders.length;
  const start = (page - 1) * limit;
  const paged = orders.slice(start, start + Number(limit));

  res.json({ success: true, total, page: Number(page), pages: Math.ceil(total / limit), data: paged });
};

// ── GET /api/orders/:id ─────────────────────────────────────
exports.getOrder = (req, res) => {
  const order = DB.orders.find(o => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (order.userId !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Access denied.' });
  res.json({ success: true, data: order });
};

// ── PUT /api/orders/:id/cancel ──────────────────────────────
exports.cancelOrder = (req, res) => {
  const order = DB.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (order.userId !== req.user.id)
    return res.status(403).json({ success: false, message: 'Access denied.' });

  if (!['pending', 'confirmed'].includes(order.status))
    return res.status(400).json({ success: false, message: `Cannot cancel a ${order.status} order.` });

  // Restore stock
  order.items.forEach(li => {
    const product = DB.products.find(p => p.id === li.productId);
    if (product) product.stock += li.qty;
  });

  order.status = 'cancelled';
  order.statusHistory.push({ status: 'cancelled', at: new Date().toISOString() });
  order.updatedAt = new Date().toISOString();
  DB.save();

  res.json({ success: true, data: order });
};

// ── [ADMIN] GET /api/admin/orders ───────────────────────────
exports.getAllOrders = (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  let orders = [...DB.orders];
  if (status) orders = orders.filter(o => o.status === status);
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = orders.length;
  const start = (page - 1) * limit;
  const paged = orders.slice(start, start + Number(limit));

  res.json({ success: true, total, page: Number(page), pages: Math.ceil(total / limit), data: paged });
};

// ── [ADMIN] PUT /api/admin/orders/:id/status ─────────────────
exports.updateOrderStatus = (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status))
    return res.status(400).json({ success: false, message: `Invalid status. Use: ${ORDER_STATUSES.join(', ')}` });

  const order = DB.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  order.status = status;
  order.statusHistory.push({ status, at: new Date().toISOString() });
  order.updatedAt = new Date().toISOString();
  DB.save();

  res.json({ success: true, data: order });
};
