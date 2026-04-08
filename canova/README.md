# 🍊 Canova Backend — Complete REST API

A production-ready Node.js/Express backend for the Canova fruit juice e-commerce platform.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create your .env file
cp .env.example .env

# 3. Start development server
npm run dev

# 4. Start production server
npm start
```

Server runs at: `http://localhost:5000`

---

## 📁 Project Structure

```
canova/
├── server.js                  # Entry point
├── package.json
├── .env.example
├── config/
│   └── db.js                  # In-memory JSON database
├── middleware/
│   └── auth.js                # JWT auth + admin guard
├── controllers/
│   ├── authController.js      # Register, login, profile
│   ├── productController.js   # CRUD for products
│   ├── cartController.js      # Shopping cart
│   ├── orderController.js     # Order placement & tracking
│   ├── reviewController.js    # Product reviews
│   ├── subscriptionController.js  # Juice subscriptions
│   └── adminController.js     # Admin dashboard
├── routes/
│   └── index.js               # All routes
├── public/
│   └── (place canova.html here to serve frontend)
└── data/
    └── db.json                # Auto-created on first run
```

---

## 🔐 Authentication

All protected routes require a Bearer token in the header:

```
Authorization: Bearer <your_jwt_token>
```

The **first user to register** automatically becomes **admin**.

---

## 📖 API Reference

### AUTH

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login |
| GET | `/api/auth/me` | ✅ | Get my profile |
| PUT | `/api/auth/me` | ✅ | Update profile / change password |
| POST | `/api/auth/address` | ✅ | Add delivery address |

**Register**
```json
POST /api/auth/register
{
  "name": "Priya S",
  "email": "priya@example.com",
  "password": "secret123",
  "phone": "9876543210"
}
```

**Login**
```json
POST /api/auth/login
{
  "email": "priya@example.com",
  "password": "secret123"
}
```

**Add Address**
```json
POST /api/auth/address
{
  "label": "Home",
  "line1": "42 Jubilee Hills",
  "city": "Hyderabad",
  "state": "Telangana",
  "pincode": "500033"
}
```

---

### PRODUCTS

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/products` | ❌ | List all products |
| GET | `/api/products/categories` | ❌ | Get all categories |
| GET | `/api/products/:slug` | ❌ | Get single product |
| POST | `/api/products` | 🔑 Admin | Create product |
| PUT | `/api/products/:id` | 🔑 Admin | Update product |
| DELETE | `/api/products/:id` | 🔑 Admin | Soft-delete product |

**Query Parameters for GET /api/products:**
- `category` — filter by category (citrus, tropical, refresher, wellness, exotic)
- `tag` — filter by tag (bestseller, seasonal, etc.)
- `q` — search by name or description
- `sort` — `price_asc`, `price_desc`, `newest`
- `page`, `limit` — pagination

**Create Product (Admin)**
```json
POST /api/products
{
  "name": "Pomegranate Burst",
  "emoji": "🍎",
  "description": "Deep ruby red, antioxidant rich.",
  "longDescription": "Full description here...",
  "price": 160,
  "stock": 80,
  "category": "wellness",
  "tags": ["antioxidant", "premium"]
}
```

---

### CART

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/cart` | ✅ | View cart |
| POST | `/api/cart/add` | ✅ | Add item to cart |
| PUT | `/api/cart/update` | ✅ | Update item quantity |
| DELETE | `/api/cart/:productId` | ✅ | Remove item |
| DELETE | `/api/cart` | ✅ | Clear cart |

**Add to Cart**
```json
POST /api/cart/add
{ "productId": "p1", "qty": 2 }
```

**Update Quantity**
```json
PUT /api/cart/update
{ "productId": "p1", "qty": 5 }
```

> Free shipping on orders above ₹500. Otherwise ₹50 shipping charge.

---

### ORDERS

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/orders` | ✅ | Place order from cart |
| GET | `/api/orders` | ✅ | My orders |
| GET | `/api/orders/:id` | ✅ | Get order details |
| PUT | `/api/orders/:id/cancel` | ✅ | Cancel order |

**Place Order**
```json
POST /api/orders
{
  "addressId": "your-address-id",
  "paymentMethod": "COD",
  "notes": "Leave at door"
}
```

**Payment Methods:** `COD` (Cash on Delivery), `online`

**Order Statuses:** `pending` → `confirmed` → `processing` → `shipped` → `delivered` / `cancelled`

---

### REVIEWS

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/products/:slug/reviews` | ❌ | Get reviews for product |
| POST | `/api/products/:slug/reviews` | ✅ | Add a review |
| DELETE | `/api/reviews/:id` | ✅ | Delete own review |

**Add Review**
```json
POST /api/products/alphonso-mango/reviews
{
  "rating": 5,
  "title": "Absolutely divine!",
  "body": "Tastes exactly like fresh Alphonso mangoes. Will order again."
}
```

---

### SUBSCRIPTIONS

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/subscriptions` | ✅ | Create subscription |
| GET | `/api/subscriptions` | ✅ | My subscriptions |
| PUT | `/api/subscriptions/:id/pause` | ✅ | Pause / Resume |
| DELETE | `/api/subscriptions/:id` | ✅ | Cancel |

**Plans & Discounts:**
| Plan | Frequency | Discount |
|------|-----------|----------|
| `weekly` | Every 7 days | 10% off |
| `biweekly` | Every 14 days | 15% off |
| `monthly` | Every month | 20% off |

**Create Subscription**
```json
POST /api/subscriptions
{
  "productId": "p2",
  "plan": "monthly",
  "qty": 4,
  "addressId": "your-address-id"
}
```

---

### ADMIN

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/dashboard` | 🔑 Admin | Sales overview & stats |
| GET | `/api/admin/users` | 🔑 Admin | All users |
| PUT | `/api/admin/users/:id/role` | 🔑 Admin | Change user role |
| GET | `/api/admin/orders` | 🔑 Admin | All orders |
| PUT | `/api/admin/orders/:id/status` | 🔑 Admin | Update order status |

**Dashboard returns:**
- Total revenue, total orders, pending orders
- Active subscriptions count
- Low stock alerts (< 20 units)
- Revenue for last 7 days
- Top 5 selling products
- 10 most recent orders

---

## 🗄️ Database

The app uses a **JSON file** as a database (`data/db.json`), auto-created on first run. This is perfect for development and small deployments.

**To switch to MongoDB**, replace `config/db.js` with Mongoose models. All controllers already follow clean separation of concerns so the swap is minimal.

**To switch to PostgreSQL**, use Sequelize or Prisma — the controller logic stays the same.

---

## 🌐 Connecting the Frontend

1. Copy `canova.html` into the `public/` folder
2. The Express server will serve it at `http://localhost:5000`
3. In `canova.html`, point API calls to `http://localhost:5000/api`

Example fetch in frontend:
```javascript
const res = await fetch('http://localhost:5000/api/products');
const data = await res.json();
```

---

## 🛡️ Security Features

- Passwords hashed with **bcryptjs** (12 salt rounds)
- Auth via **JWT** tokens (7-day expiry)
- Admin-only routes protected with role middleware
- Soft deletes for products (data preserved)
- Stock validation before order placement
- One review per user per product enforced

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | Web framework |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | JWT authentication |
| `cors` | Cross-origin requests |
| `dotenv` | Environment variables |
| `uuid` | Unique ID generation |
| `nodemon` | Dev auto-reload |

---

## 🧪 Test the API quickly

```bash
# Health check
curl http://localhost:5000/api/health

# Get all products
curl http://localhost:5000/api/products

# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@canova.com","password":"admin123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@canova.com","password":"admin123"}'
```

---

*Built with ❤️ for Canova — Pure Fruit, Pure Life 🍊*
