const DB = require('../config/db');

// ── GET /api/admin/dashboard ─────────────────────────────────
exports.getDashboard = (req, res) => {
  const orders    = DB.orders;
  const products  = DB.products;
  const users     = DB.users;
  const subs      = DB.subscriptions;

  const totalRevenue    = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
  const pendingOrders   = orders.filter(o => o.status === 'confirmed').length;
  const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;
  const lowStock        = products.filter(p => p.active && p.stock < 20);

  // Revenue by day (last 7 days)
  const today   = new Date();
  const revenue7 = Array.from({ length: 7 }, (_, i) => {
    const d    = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toISOString().slice(0, 10);
    const rev  = orders
      .filter(o => o.status !== 'cancelled' && o.createdAt.slice(0, 10) === dayStr)
      .reduce((s, o) => s + o.total, 0);
    return { date: dayStr, revenue: rev };
  });

  // Top products by units sold
  const unitsSold = {};
  orders.filter(o => o.status !== 'cancelled').forEach(o => {
    o.items.forEach(li => {
      unitsSold[li.productId] = (unitsSold[li.productId] || 0) + li.qty;
    });
  });
  const topProducts = Object.entries(unitsSold)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, qty]) => {
      const p = products.find(p => p.id === id);
      return { id, name: p?.name, emoji: p?.emoji, unitsSold: qty };
    });

  res.json({
    success: true,
    data: {
      summary: {
        totalRevenue,
        totalOrders:    orders.length,
        pendingOrders,
        cancelledOrders,
        totalUsers:     users.filter(u => u.role === 'customer').length,
        activeSubscriptions: subs.filter(s => s.status === 'active').length,
        lowStockCount:  lowStock.length
      },
      revenue7Days: revenue7,
      topProducts,
      lowStock:  lowStock.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, stock: p.stock })),
      recentOrders: orders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10)
        .map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          total: o.total,
          createdAt: o.createdAt
        }))
    }
  });
};

// ── GET /api/admin/users ─────────────────────────────────────
exports.getAllUsers = (req, res) => {
  const safeUsers = DB.users.map(({ password: _, ...u }) => u);
  res.json({ success: true, total: safeUsers.length, data: safeUsers });
};

// ── PUT /api/admin/users/:id/role ────────────────────────────
exports.setUserRole = (req, res) => {
  const { role } = req.body;
  if (!['admin', 'customer'].includes(role))
    return res.status(400).json({ success: false, message: 'Role must be admin or customer.' });

  const user = DB.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  user.role = role;
  DB.save();
  const { password: _, ...safeUser } = user;
  res.json({ success: true, data: safeUser });
};
