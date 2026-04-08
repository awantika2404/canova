// ============================================================
//  db.js  –  In-memory "database" (JSON-file backed)
//  Replace this module with a real DB (MongoDB / PostgreSQL)
//  when moving to production.
// ============================================================
const fs   = require('fs');
const path = require('path');

const DATA_DIR  = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

// ── Seed data ──────────────────────────────────────────────
const SEED = {
  users: [],
  products: [
    {
      id: 'p1',
      name: 'Valencia Orange',
      slug: 'valencia-orange',
      emoji: '🍊',
      description: 'Bright, citrusy & classic. The original sunshine in a bottle.',
      longDescription: 'Sourced from the sun-drenched groves of Nagpur, our Valencia Orange juice is cold-pressed within 4 hours of harvest. Zero sugar added — the natural sweetness speaks for itself.',
      price: 120,
      stock: 200,
      category: 'citrus',
      tags: ['vitamin-c', 'bestseller', 'classic'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'p2',
      name: 'Alphonso Mango',
      slug: 'alphonso-mango',
      emoji: '🥭',
      description: 'Rich Ratnagiri Alphonso pulp. Thick, sweet & utterly tropical.',
      longDescription: 'GI-tagged Alphonso mangoes from Ratnagiri pressed at peak ripeness. Dense, golden, and indulgent — this is mango the way it was meant to taste.',
      price: 140,
      stock: 150,
      category: 'tropical',
      tags: ['seasonal', 'bestseller', 'premium'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'p3',
      name: 'Watermelon Mint',
      slug: 'watermelon-mint',
      emoji: '🍉',
      description: 'Crushingly refreshing. Cool mint lifts the summer sweetness.',
      longDescription: 'Locally grown Kiran watermelons blended with fresh Pudina mint. Hydrating, light, and perfect for hot afternoons.',
      price: 115,
      stock: 180,
      category: 'refresher',
      tags: ['hydrating', 'summer', 'light'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'p4',
      name: 'Lemon Ginger',
      slug: 'lemon-ginger',
      emoji: '🍋',
      description: 'A sharp, zingy wake-up call. Cold-pressed lemon with raw ginger.',
      longDescription: 'Our sharpest blend. Pure lemon juice pressed with unpeeled raw ginger for a fiery, immunity-boosting shot you'll feel from the first sip.',
      price: 110,
      stock: 220,
      category: 'wellness',
      tags: ['immunity', 'detox', 'zingy'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'p5',
      name: 'Guava Rose',
      slug: 'guava-rose',
      emoji: '🍈',
      description: 'Exotic pink guava with a hint of rose water. Floral & fresh.',
      longDescription: 'Pink guavas from Allahabad blended with a whisper of Kerala rose water. Unexpected, beautiful, and surprisingly addictive.',
      price: 130,
      stock: 100,
      category: 'exotic',
      tags: ['floral', 'exotic', 'new'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'p6',
      name: 'Green Detox',
      slug: 'green-detox',
      emoji: '🥬',
      description: 'Cucumber, spinach, apple & lime. Clean energy, no crash.',
      longDescription: 'Our only green blend. Cold-pressed cucumber, baby spinach, green apple, and lime. A gentle daily cleanse that actually tastes good.',
      price: 135,
      stock: 90,
      category: 'wellness',
      tags: ['detox', 'green', 'wellness'],
      image: null,
      active: true,
      createdAt: new Date().toISOString()
    }
  ],
  orders: [],
  cart: {},       // { userId: [{ productId, qty }] }
  reviews: [],
  subscriptions: []
};

// ── Load / Save helpers ─────────────────────────────────────
function load() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
      return JSON.parse(JSON.stringify(SEED));
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return JSON.parse(JSON.stringify(SEED));
  }
}

function save(db) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('DB save error:', e.message);
  }
}

// ── Exported DB object ──────────────────────────────────────
let _db = load();

const DB = {
  get users()         { return _db.users; },
  get products()      { return _db.products; },
  get orders()        { return _db.orders; },
  get cart()          { return _db.cart; },
  get reviews()       { return _db.reviews; },
  get subscriptions() { return _db.subscriptions; },

  save() { save(_db); },

  reset() {
    _db = JSON.parse(JSON.stringify(SEED));
    save(_db);
  }
};

module.exports = DB;
