const { v4: uuid } = require('uuid');
const DB = require('../config/db');

const PLANS = {
  weekly:    { label: 'Weekly',    discount: 0.10 },
  biweekly:  { label: 'Bi-Weekly', discount: 0.15 },
  monthly:   { label: 'Monthly',   discount: 0.20 }
};

// ── POST /api/subscriptions ──────────────────────────────────
exports.createSubscription = (req, res) => {
  const { productId, plan, qty = 1, addressId } = req.body;

  if (!PLANS[plan])
    return res.status(400).json({ success: false, message: `Plan must be one of: ${Object.keys(PLANS).join(', ')}` });

  const product = DB.products.find(p => p.id === productId && p.active);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  const address = req.user.addresses.find(a => a.id === addressId);
  if (!address) return res.status(400).json({ success: false, message: 'Valid addressId required.' });

  const planInfo   = PLANS[plan];
  const unitPrice  = product.price;
  const discount   = planInfo.discount;
  const finalPrice = Math.round(unitPrice * (1 - discount));

  const subscription = {
    id:           uuid(),
    userId:       req.user.id,
    productId,
    productName:  product.name,
    emoji:        product.emoji,
    plan,
    planLabel:    planInfo.label,
    qty:          Number(qty),
    unitPrice,
    discount:     `${discount * 100}%`,
    pricePerUnit: finalPrice,
    totalPerCycle: finalPrice * Number(qty),
    address,
    status:        'active',
    nextDelivery:  nextDeliveryDate(plan),
    createdAt:     new Date().toISOString()
  };

  DB.subscriptions.push(subscription);
  DB.save();
  res.status(201).json({ success: true, data: subscription });
};

// ── GET /api/subscriptions ───────────────────────────────────
exports.getMySubscriptions = (req, res) => {
  const subs = DB.subscriptions.filter(s => s.userId === req.user.id);
  res.json({ success: true, data: subs });
};

// ── PUT /api/subscriptions/:id/pause ────────────────────────
exports.pauseSubscription = (req, res) => {
  const sub = DB.subscriptions.find(s => s.id === req.params.id && s.userId === req.user.id);
  if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });
  sub.status = sub.status === 'paused' ? 'active' : 'paused';
  DB.save();
  res.json({ success: true, data: sub });
};

// ── DELETE /api/subscriptions/:id ───────────────────────────
exports.cancelSubscription = (req, res) => {
  const sub = DB.subscriptions.find(s => s.id === req.params.id && s.userId === req.user.id);
  if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found.' });
  sub.status = 'cancelled';
  DB.save();
  res.json({ success: true, message: 'Subscription cancelled.' });
};

// ── Helpers ──────────────────────────────────────────────────
function nextDeliveryDate(plan) {
  const d = new Date();
  if (plan === 'weekly')   d.setDate(d.getDate() + 7);
  if (plan === 'biweekly') d.setDate(d.getDate() + 14);
  if (plan === 'monthly')  d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}
