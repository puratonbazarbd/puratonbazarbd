// Apnar Sheba (আপনার সেবা) — বাংলাদেশের সেবা ও কেনাবেচার প্ল্যাটফর্ম
// v9 (2026-12-19): /privacy ও /terms page, footer-এ link। Assets ?v=10.
// v8 (2026-12-19): English brand “Apnar Sheba” + জরুরি নম্বর, রক্তদাতা
// (blood) ও হারানো-পাওয়া (lostfound) সেবা। Assets ?v=9.
// v7 (2026-12-19): login — মোবাইল নম্বর+পাসওয়ার্ড এবং Google (GOOGLE_CLIENT_ID
// env থাকলে; না থাকলে Google বোতাম লুকানো, মোবাইল লগইন তবু চলবে)। ?v=8.
// v6 (2026-12-18): resilient startup — listen first, DB init retries in
// background; homepage/healthz serve even if Postgres is down. ?v=7.
// v5 (2026-12-18): প্রশ্নোত্তর (Q&A) — ask/answer/report, admin team
// answers + hide/delete, asker secret code; logo cache-bust ?v=6.
// v4 (2026-12-18): rebrand পুরাতন বাজার -> আপনার সেবা; service types
// market/job/doctor/business/rent on same listings storage (old ads = market).
// Single Node.js app, no framework; frontend assets are embedded in this file
// so only server.js + package.json (+ lock/render.yaml) need uploading.
// Storage: Postgres if DATABASE_URL is set,
// otherwise a local JSON file (data/listings.json) for testing only.
// v2 (2026-12-17): edit/reactivate/hide, favourites+share (client), SEO,
// sitemap/robots/health, gzip+ETag, code-guessing throttles, summary list
// payloads (no mobile numbers in bulk), atomic mutations.
// v3 (2026-12-17): photo compression (client), price-drop badge, seller's
// other ads, WhatsApp prefilled text, featured row, tolerant/synonym
// search + suggestions, 30-day ad expiry with relist, PWA manifest+SW.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const DATABASE_URL = process.env.DATABASE_URL || '';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const DATA_FILE = path.join(__dirname, 'data', 'listings.json');
const QA_FILE = path.join(__dirname, 'data', 'questions.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const SITE_URL = 'https://puratonbazarbd.onrender.com';

const CATEGORIES = ['মোবাইল', 'ইলেকট্রনিক্স', 'ফার্নিচার', 'বাইক/গাড়ি', 'পোশাক', 'বই', 'অন্যান্য'];
const CONDITIONS = ['প্রায় নতুন', 'ভালো', 'চলনসই', 'মেরামত দরকার'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
// সেবার ধরন: পুরনো বিজ্ঞাপনে type নেই মানেই market (data compat)।
const TYPES = {
  market:   { label: 'মার্কেট', categories: CATEGORIES },
  job:      { label: 'চাকরি', categories: ['ফুল-টাইম', 'পার্ট-টাইম', 'অস্থায়ী', 'ইন্টার্নশিপ', 'অন্যান্য'] },
  doctor:   { label: 'ডাক্তার', categories: ['মেডিসিন', 'শিশু', 'গাইনি', 'চোখ', 'দাঁত', 'হৃদরোগ', 'অর্থোপেডিক', 'চর্মরোগ', 'নাক-কান-গলা', 'অন্যান্য'] },
  business: { label: 'ব্যবসা/দোকান', categories: ['মোবাইল দোকান', 'ফার্নিচার দোকান', 'ইলেকট্রনিক্স দোকান', 'মুদি/সুপারশপ', 'রেস্টুরেন্ট', 'ফার্মেসি', 'সার্ভিস সেন্টার', 'অন্যান্য'] },
  rent:     { label: 'বাসা ভাড়া', categories: ['ফ্ল্যাট', 'বাসা', 'রুম', 'মেস', 'দোকান/অফিস', 'অন্যান্য'] },
  blood:    { label: 'রক্তদাতা', categories: BLOOD_GROUPS },
  lostfound:{ label: 'হারানো-পাওয়া', categories: ['হারিয়েছে', 'পেয়েছি'] }
};
const typeOf = l => (l && TYPES[l.type]) ? l.type : 'market';
const DISTRICTS = [
  'ঢাকা','গাজীপুর','নারায়ণগঞ্জ','টাঙ্গাইল','কিশোরগঞ্জ','মানিকগঞ্জ','মুন্সীগঞ্জ','নরসিংদী','ফরিদপুর','গোপালগঞ্জ','মাদারীপুর','রাজবাড়ী','শরীয়তপুর',
  'চট্টগ্রাম','কক্সবাজার','কুমিল্লা','ফেনী','ব্রাহ্মণবাড়িয়া','রাঙ্গামাটি','নোয়াখালী','চাঁদপুর','লক্ষ্মীপুর','খাগড়াছড়ি','বান্দরবান',
  'রাজশাহী','বগুড়া','পাবনা','সিরাজগঞ্জ','নাটোর','জয়পুরহাট','চাঁপাইনবাবগঞ্জ','নওগাঁ',
  'খুলনা','যশোর','সাতক্ষীরা','মেহেরপুর','নড়াইল','চুয়াডাঙ্গা','কুষ্টিয়া','মাগুরা','ঝিনাইদহ','বাগেরহাট',
  'বরিশাল','ঝালকাঠি','পটুয়াখালী','পিরোজপুর','ভোলা','বরগুনা',
  'সিলেট','মৌলভীবাজার','হবিগঞ্জ','সুনামগঞ্জ',
  'রংপুর','দিনাজপুর','কুড়িগ্রাম','গাইবান্ধা','নীলফামারী','পঞ্চগড়','ঠাকুরগাঁও','লালমনিরহাট',
  'ময়মনসিংহ','জামালপুর','শেরপুর','নেত্রকোণা'
]; // মোট ৬৪ জেলা

const QA_TOPICS = ['মার্কেট/কেনাবেচা','চাকরি','ডাক্তার/স্বাস্থ্য','গাড়ি','ব্যবসা/দোকান','বাসা ভাড়া','সাধারণ','অন্যান্য'];
const AD_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000; // বিজ্ঞাপনের মেয়াদ ৩০ দিন
// খোঁজার সমার্থক শব্দ: ইংরেজি/বাংলা/চলতি নাম — একটা লিখলেই অন্যগুলোও মিলবে।
const SEARCH_SYNONYMS = [
  ['মোবাইল','mobile','phone','ফোন','smartphone','স্মার্টফোন','iphone','আইফোন','android','অ্যান্ড্রয়েড'],
  ['বাইক','bike','motorcycle','মোটরসাইকেল','মোটরবাইক','scooter','স্কুটার'],
  ['সাইকেল','cycle','bicycle'],
  ['গাড়ি','car','কার','প্রাইভেটকার'],
  ['সোফা','sofa','couch'],
  ['খাট','bed','বিছানা','পালঙ্ক'],
  ['আলমারি','almirah','wardrobe','ওয়ারড্রোব'],
  ['টেবিল','table','ডেস্ক','desk'],
  ['চেয়ার','chair'],
  ['ফ্রিজ','fridge','refrigerator','রেফ্রিজারেটর'],
  ['টিভি','tv','television','টেলিভিশন'],
  ['ল্যাপটপ','laptop','notebook','নোটবুক'],
  ['কম্পিউটার','computer','pc','পিসি','desktop','ডেস্কটপ'],
  ['বই','book','books','পাঠ্যবই','উপন্যাস'],
  ['পোশাক','cloth','clothes','জামা','শাড়ি','saree','পাঞ্জাবি','শার্ট','shirt'],
  ['ফ্যান','fan','সিলিংফ্যান'],
  ['এসি','ac','airconditioner','এয়ারকন্ডিশনার'],
  ['ওয়াশিং','washing','ওয়াশিংমেশিন'],
  ['ঘড়ি','watch','clock'],
  ['ক্যামেরা','camera','dslr'],
  ['হেডফোন','headphone','earphone','ইয়ারফোন','airpods','এয়ারপড'],
  ['চুলা','stove','গ্যাসেরচুলা'],
  ['ডাইনিং','dining'],
  ['ড্রেসিং','dressing'],
  ['শোকেস','showcase'],
  ['জুতা','shoe','shoes','স্যান্ডেল'],
  ['ব্যাগ','bag','হ্যান্ডব্যাগ'],
  ['খেলনা','toy','toys'],
  ['গিটার','guitar'],
  ['হারমোনিয়াম','harmonium'],
  ['চাকরি','job','jobs','নিয়োগ','কাজ'],
  ['ডাক্তার','doctor','চিকিৎসক','বিশেষজ্ঞ'],
  ['বাসা','ভাড়া','rent','flat','ফ্ল্যাট','রুম'],
  ['দোকান','shop','ব্যবসা','business'],
  ['রক্ত','blood','রক্তদাতা','donor','রক্তদান'],
  ['হারানো','হারিয়েছে','lost','পেয়েছি','found','হারানো-পাওয়া']
];
const SYNONYM_OF = new Map();
for (const group of SEARCH_SYNONYMS) for (const w of group) SYNONYM_OF.set(w, group);

// ---------- helpers ----------
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function toEnglishDigits(s) {
  return String(s == null ? '' : s).replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)));
}
function cleanText(s, maxLen, keepNewlines) {
  let out = String(s == null ? '' : s).replace(/<[^>]*>/g, '');
  out = keepNewlines
    ? out.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').replace(/\n{3,}/g, '\n\n')
    : out.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return out.trim().slice(0, maxLen);
}
function normalizeMobile(raw) {
  let n = toEnglishDigits(raw).replace(/[\s\-()]/g, '');
  if (n.startsWith('+880')) n = '0' + n.slice(4);
  else if (n.startsWith('880')) n = '0' + n.slice(3);
  return n;
}
function isValidBdMobile(n) { return /^01[3-9]\d{8}$/.test(n); }
function renewedAtOf(l) { return Number(l.renewedAt || l.createdAt || 0); }
function isExpired(l, now = Date.now()) {
  const st = l.status || 'active';
  return st === 'active' && renewedAtOf(l) > 0 && now - renewedAtOf(l) > AD_LIFETIME_MS;
}
function effectiveStatus(l, now = Date.now()) {
  return isExpired(l, now) ? 'expired' : (l.status || 'active');
}
function normalizeSearch(s) {
  return toEnglishDigits(String(s == null ? '' : s).toLowerCase())
    .replace(/[^\p{L}\p{M}\p{N}\s\u200c\u200d]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function editDistance(a, b) {
  const A = [...a], B = [...b];
  if (Math.abs(A.length - B.length) > 2) return 99;
  let prev = B.map((_, j) => j + 1); prev.unshift(0);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}
// একটা খোঁজার শব্দ বিজ্ঞাপনের লেখায় মিলল কি না: সরাসরি / সমার্থক /
// আংশিক (শব্দের শুরু) / ছোট বানান-ভুল (edit distance) — সবই চলবে।
function termMatches(term, hay, hayWords) {
  const alts = SYNONYM_OF.get(term) || [term];
  for (const alt of alts) {
    if (hay.includes(alt)) return true;
    if (alt.length >= 3 && hayWords.some(w => w.startsWith(alt) || alt.startsWith(w) && w.length >= 3)) return true;
  }
  const tLen = [...term].length;
  if (tLen >= 4) {
    const maxDist = tLen >= 6 ? 2 : 1;
    if (hayWords.some(w => Math.abs([...w].length - tLen) <= maxDist && editDistance(term, w) <= maxDist)) return true;
  }
  return false;
}
function matchesSearch(l, q) {
  const terms = normalizeSearch(q).split(' ').filter(Boolean);
  if (!terms.length) return true;
  const hay = normalizeSearch([l.title, l.description, l.area, l.district, l.category, l.condition, l.org, l.specialty, l.bloodGroup, TYPES[typeOf(l)].label].join(' '));
  const hayWords = hay.split(' ').filter(Boolean);
  return terms.every(t => termMatches(t, hay, hayWords));
}
function hashCode(code) { return crypto.createHash('sha256').update('puraton-bazar:' + code).digest('hex'); }
function safeEqual(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function isAdmin(req) {
  return ADMIN_PASSWORD.length >= 6 && safeEqual(req.headers['x-admin-password'] || '', ADMIN_PASSWORD);
}
function clientIp(req) {
  // Render appends the real client IP at the END of x-forwarded-for;
  // earlier entries are client-supplied and spoofable.
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : (req.socket.remoteAddress || 'unknown');
}

// ---------- storage adapter ----------
let pgPool = null;
let storageReady = false;   // true once tables exist (or JSON fallback ready)
let storageError = null;    // last DB init error message (for /healthz)
async function initStorage() {
  if (ADMIN_PASSWORD && ADMIN_PASSWORD.length < 6) {
    console.warn('WARNING: ADMIN_PASSWORD is shorter than 6 characters — admin mode is disabled.');
  }
  if (!ADMIN_PASSWORD) console.warn('WARNING: ADMIN_PASSWORD is not set — admin mode is disabled.');
  if (!DATABASE_URL) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');
    if (!fs.existsSync(QA_FILE)) fs.writeFileSync(QA_FILE, '[]');
    if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '{"users":[],"sessions":[]}');
    storageReady = true;
    console.log('Storage: local file data/listings.json (testing only — use DATABASE_URL on a real host)');
    return;
  }
  // Postgres: retry forever with backoff. The HTTP server is already
  // listening, so a DB outage must never take the whole site down (502).
  const { Pool } = require('pg');
  let delay = 2000;
  for (;;) {
    const pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(DATABASE_URL) ? false : { rejectUnauthorized: false },
      max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000,
      query_timeout: 15000, statement_timeout: 15000
    });
    pool.on('error', err => console.error('Postgres pool error:', err.message));
    try {
      await pool.query(`CREATE TABLE IF NOT EXISTS listings (
        id TEXT PRIMARY KEY, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await pool.query('CREATE INDEX IF NOT EXISTS listings_created_idx ON listings (created_at DESC)');
      await pool.query(`CREATE TABLE IF NOT EXISTS questions (
        id TEXT PRIMARY KEY, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await pool.query('CREATE INDEX IF NOT EXISTS questions_created_idx ON questions (created_at DESC)');
      // v7 login: additive only — পুরনো পোস্ট/প্রশ্নে হাত পড়ে না।
      await pool.query('ALTER TABLE listings ADD COLUMN IF NOT EXISTS user_id TEXT');
      await pool.query('ALTER TABLE questions ADD COLUMN IF NOT EXISTS user_id TEXT');
      await pool.query('CREATE INDEX IF NOT EXISTS listings_user_idx ON listings (user_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS questions_user_idx ON questions (user_id)');
      await pool.query(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, phone TEXT, email TEXT, google_sub TEXT,
        data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_phone_uniq ON users (phone) WHERE phone IS NOT NULL AND phone <> ''`);
      await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_google_uniq ON users (google_sub) WHERE google_sub IS NOT NULL AND google_sub <> ''`);
      await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_email_uniq ON users (email) WHERE email IS NOT NULL AND email <> ''`);
      await pool.query(`CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at BIGINT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await pool.query('CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)');
      pgPool = pool;
      storageReady = true;
      storageError = null;
      console.log('Storage: Postgres (DATABASE_URL)');
      return;
    } catch (err) {
      storageError = err.message;
      console.error(`Storage init failed (retry in ${delay / 1000}s):`, err.message);
      await pool.end().catch(() => {});
      await new Promise(r => setTimeout(r, delay));
      delay = Math.min(delay * 2, 60000);
    }
  }
}

// JSON-file fallback: serialized, atomic writes; corrupt file is preserved, never silently wiped.
let jsonQueue = Promise.resolve();
function readJsonListings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code !== 'ENOENT') {
      const backup = DATA_FILE + '.corrupt-' + Date.now();
      try { fs.renameSync(DATA_FILE, backup); console.error('Corrupt data file moved to', backup); } catch {}
      fs.writeFileSync(DATA_FILE, '[]');
    }
    return [];
  }
}
function writeJsonListings(all) {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
function jsonMutate(fn) {
  const run = jsonQueue.then(() => {
    const all = readJsonListings();
    const result = fn(all);
    if (result && result.changed) writeJsonListings(all);
    return result ? result.value : undefined;
  });
  jsonQueue = run.catch(() => {});
  return run;
}

async function getListing(id) {
  if (pgPool) {
    const r = await pgPool.query('SELECT data FROM listings WHERE id = $1', [id]);
    return r.rows.length ? r.rows[0].data : null;
  }
  return readJsonListings().find(l => l.id === id) || null;
}

async function insertListing(listing) {
  if (pgPool) {
    await pgPool.query('INSERT INTO listings (id, data, user_id) VALUES ($1, $2, $3)',
      [listing.id, JSON.stringify(listing), listing.userId || null]);
  } else {
    await jsonMutate(all => { all.unshift(listing); return { changed: true }; });
  }
}

// Atomic read-modify-write. fn(listing) returns false to abort without saving.
// Returns the listing, or null if it does not exist (never resurrects deletes).
async function mutateListing(id, fn) {
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const r = await client.query('SELECT data FROM listings WHERE id = $1 FOR UPDATE', [id]);
      if (!r.rows.length) { await client.query('ROLLBACK'); return null; }
      const listing = r.rows[0].data;
      if (fn(listing) === false) { await client.query('ROLLBACK'); return listing; }
      await client.query('UPDATE listings SET data = $2, user_id = $3 WHERE id = $1',
        [id, JSON.stringify(listing), listing.userId || null]);
      await client.query('COMMIT');
      return listing;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally { client.release(); }
  }
  return jsonMutate(all => {
    const listing = all.find(l => l.id === id);
    if (!listing) return { value: null };
    const changed = fn(listing) !== false;
    return { changed, value: listing };
  });
}

async function removeListing(id) {
  if (pgPool) {
    const r = await pgPool.query('DELETE FROM listings WHERE id = $1', [id]);
    return r.rowCount > 0;
  }
  return jsonMutate(all => {
    const i = all.findIndex(l => l.id === id);
    if (i < 0) return { value: false };
    all.splice(i, 1);
    return { changed: true, value: true };
  });
}

// Summary rows for list/search: first photo only, no seller mobile/name.
// description is included server-side for search, stripped before responding.
async function listSummaries() {
  if (pgPool) {
    const r = await pgPool.query(`SELECT
      data->>'id' AS id, data->>'title' AS title, data->>'category' AS category,
      (data->>'price')::bigint AS price, (data->>'negotiable')::boolean AS negotiable,
      data->>'condition' AS condition, data->>'description' AS description,
      data->>'district' AS district, data->>'area' AS area,
      data->>'status' AS status, (data->>'featured')::boolean AS featured,
      data->>'mobile' AS mobile, data->>'type' AS type, data->>'org' AS org,
      (data->>'salaryMax')::bigint AS "salaryMax", data->>'visitingTime' AS "visitingTime",
      data->>'rooms' AS rooms, data->>'bloodGroup' AS "bloodGroup",
      data->>'lastDonation' AS "lastDonation", data->>'eventDate' AS "eventDate",
      (data->>'previousPrice')::bigint AS "previousPrice",
      (data->>'createdAt')::bigint AS "createdAt",
      (data->>'renewedAt')::bigint AS "renewedAt",
      data->'photos'->>0 AS photo,
      jsonb_array_length(COALESCE(data->'photos', '[]'::jsonb)) AS "photoCount"
      FROM listings ORDER BY created_at DESC LIMIT 2000`);
    return r.rows.map(row => ({
      id: row.id, title: row.title, category: row.category, price: Number(row.price),
      negotiable: !!row.negotiable, condition: row.condition, description: row.description || '',
      district: row.district, area: row.area, status: row.status || 'active',
      featured: !!row.featured, mobile: row.mobile || '',
      type: TYPES[row.type] ? row.type : 'market', org: row.org || '',
      salaryMax: row.salaryMax == null ? null : Number(row.salaryMax),
      visitingTime: row.visitingTime || '', rooms: row.rooms || '',
      bloodGroup: row.bloodGroup || '', lastDonation: row.lastDonation || '', eventDate: row.eventDate || '',
      previousPrice: row.previousPrice == null ? null : Number(row.previousPrice),
      createdAt: Number(row.createdAt),
      renewedAt: row.renewedAt == null ? Number(row.createdAt) : Number(row.renewedAt),
      photos: row.photo ? [row.photo] : [], photoCount: Number(row.photoCount || 0)
    }));
  }
  return readJsonListings().map(l => ({
    id: l.id, type: typeOf(l), title: l.title, category: l.category, price: l.price,
    org: l.org || '', salaryMax: l.salaryMax == null ? null : Number(l.salaryMax),
    visitingTime: l.visitingTime || '', rooms: l.rooms || '',
    bloodGroup: l.bloodGroup || '', lastDonation: l.lastDonation || '', eventDate: l.eventDate || '',
    negotiable: !!l.negotiable, condition: l.condition, description: l.description || '',
    district: l.district, area: l.area, status: l.status || 'active',
    featured: !!l.featured, mobile: l.mobile || '',
    previousPrice: l.previousPrice == null ? null : Number(l.previousPrice),
    createdAt: l.createdAt, renewedAt: renewedAtOf(l),
    photos: (l.photos || []).slice(0, 1), photoCount: (l.photos || []).length
  }));
}

async function findRecentDuplicate(mobile, title, sinceMs) {
  if (pgPool) {
    const r = await pgPool.query(
      `SELECT 1 FROM listings WHERE data->>'mobile' = $1 AND lower(data->>'title') = lower($2)
       AND (data->>'createdAt')::bigint > $3 AND COALESCE(data->>'status','active') <> 'hidden' LIMIT 1`,
      [mobile, title, sinceMs]);
    return r.rows.length > 0;
  }
  return readJsonListings().some(l =>
    l.mobile === mobile && String(l.title).toLowerCase() === title.toLowerCase() &&
    l.createdAt > sinceMs && l.status !== 'hidden');
}

async function listReports() {
  let rows;
  if (pgPool) {
    const r = await pgPool.query(
      `SELECT data FROM listings WHERE jsonb_array_length(COALESCE(data->'reports','[]'::jsonb)) > 0
       ORDER BY created_at DESC LIMIT 200`);
    rows = r.rows.map(row => row.data);
  } else {
    rows = readJsonListings().filter(l => (l.reports || []).length);
  }
  return rows.map(l => ({
    id: l.id, title: l.title, district: l.district, status: l.status || 'active',
    count: (l.reports || []).length,
    lastReason: (l.reports || []).length ? l.reports[l.reports.length - 1].reason : '',
    reports: (l.reports || []).slice(-10)
  }));
}

// Whitelisted views — never leak codeHash or reporter details.
function publicView(l) {
  return {
    id: l.id, type: typeOf(l), title: l.title, category: l.category, price: l.price,
    org: l.org || '', salaryMax: l.salaryMax == null ? null : Number(l.salaryMax),
    visitingTime: l.visitingTime || '', rooms: l.rooms || '',
    bloodGroup: l.bloodGroup || '', lastDonation: l.lastDonation || '', eventDate: l.eventDate || '',
    negotiable: !!l.negotiable, condition: l.condition, description: l.description || '',
    district: l.district, area: l.area, sellerName: l.sellerName, mobile: l.mobile,
    photos: l.photos || [], photoCount: (l.photos || []).length,
    status: effectiveStatus(l), featured: !!l.featured,
    previousPrice: (l.previousPrice && l.previousPrice > l.price) ? l.previousPrice : null,
    views: l.views || 0, createdAt: l.createdAt, renewedAt: renewedAtOf(l),
    expiresAt: renewedAtOf(l) + AD_LIFETIME_MS,
    updatedAt: l.updatedAt || l.createdAt,
    reportCount: (l.reports || []).length
  };
}
function summaryView(l) {
  // description শুধু সার্ভারে খোঁজার জন্য, mobile কখনো তালিকায় নয়।
  const { description, mobile, ...rest } = l;
  return {
    ...rest,
    status: effectiveStatus(l),
    previousPrice: (l.previousPrice && l.previousPrice > l.price) ? l.previousPrice : null,
    renewedAt: renewedAtOf(l),
    expiresAt: renewedAtOf(l) + AD_LIFETIME_MS
  };
}


// ---------- প্রশ্নোত্তর (Q&A) storage ----------
// Same pattern as listings: Postgres JSONB table, or data/questions.json
// locally. Old listings are untouched. No mobile number is collected.
let qaJsonQueue = Promise.resolve();
function readJsonQuestions() {
  try {
    const parsed = JSON.parse(fs.readFileSync(QA_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code !== 'ENOENT') {
      const backup = QA_FILE + '.corrupt-' + Date.now();
      try { fs.renameSync(QA_FILE, backup); console.error('Corrupt questions file moved to', backup); } catch {}
      fs.writeFileSync(QA_FILE, '[]');
    }
    return [];
  }
}
function writeJsonQuestions(all) {
  const tmp = QA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2));
  fs.renameSync(tmp, QA_FILE);
}
function qaJsonMutate(fn) {
  const run = qaJsonQueue.then(() => {
    const all = readJsonQuestions();
    const result = fn(all);
    if (result && result.changed) writeJsonQuestions(all);
    return result ? result.value : undefined;
  });
  qaJsonQueue = run.catch(() => {});
  return run;
}
async function getQuestion(id) {
  if (pgPool) {
    const r = await pgPool.query('SELECT data FROM questions WHERE id = $1', [id]);
    return r.rows.length ? r.rows[0].data : null;
  }
  return readJsonQuestions().find(q => q.id === id) || null;
}
async function insertQuestion(question) {
  if (pgPool) {
    await pgPool.query('INSERT INTO questions (id, data, user_id) VALUES ($1, $2, $3)',
      [question.id, JSON.stringify(question), question.userId || null]);
  } else {
    await qaJsonMutate(all => { all.unshift(question); return { changed: true }; });
  }
}
async function mutateQuestion(id, fn) {
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const r = await client.query('SELECT data FROM questions WHERE id = $1 FOR UPDATE', [id]);
      if (!r.rows.length) { await client.query('ROLLBACK'); return null; }
      const question = r.rows[0].data;
      if (fn(question) === false) { await client.query('ROLLBACK'); return question; }
      await client.query('UPDATE questions SET data = $2, user_id = $3 WHERE id = $1',
        [id, JSON.stringify(question), question.userId || null]);
      await client.query('COMMIT');
      return question;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally { client.release(); }
  }
  return qaJsonMutate(all => {
    const question = all.find(q => q.id === id);
    if (!question) return { value: null };
    const changed = fn(question) !== false;
    return { changed, value: question };
  });
}
async function removeQuestion(id) {
  if (pgPool) {
    const r = await pgPool.query('DELETE FROM questions WHERE id = $1', [id]);
    return r.rowCount > 0;
  }
  return qaJsonMutate(all => {
    const i = all.findIndex(q => q.id === id);
    if (i < 0) return { value: false };
    all.splice(i, 1);
    return { changed: true, value: true };
  });
}
async function listQuestions() {
  if (pgPool) {
    const r = await pgPool.query('SELECT data FROM questions ORDER BY created_at DESC LIMIT 1000');
    return r.rows.map(row => row.data);
  }
  return readJsonQuestions();
}
function visibleAnswers(q, admin) {
  return (q.answers || []).filter(a => admin || a.status !== 'hidden');
}
function answerView(a, admin) {
  return {
    id: a.id, name: a.name, text: a.text, isTeam: !!a.isTeam,
    status: a.status || 'active', createdAt: a.createdAt,
    reportCount: admin ? (a.reports || []).length : undefined
  };
}
function questionSummary(q, admin) {
  return {
    id: q.id, title: q.title, topic: q.topic, district: q.district || '',
    askerName: q.askerName || 'নাম ছাড়া', status: q.status || 'active',
    answerCount: visibleAnswers(q, admin).filter(a => a.status !== 'hidden').length,
    hasTeamAnswer: (q.answers || []).some(a => a.isTeam && a.status !== 'hidden'),
    views: q.views || 0, createdAt: q.createdAt,
    lastAnswerAt: q.lastAnswerAt || null,
    reportCount: admin ? (q.reports || []).length : undefined
  };
}
function questionView(q, admin) {
  return {
    ...questionSummary(q, admin),
    details: q.details || '',
    answers: visibleAnswers(q, admin).map(a => answerView(a, admin))
  };
}
function questionMatches(q, query) {
  const terms = normalizeSearch(query).split(' ').filter(Boolean);
  if (!terms.length) return true;
  const hay = normalizeSearch([q.title, q.details, q.topic, q.district,
    ...(q.answers || []).filter(a => a.status !== 'hidden').map(a => a.text)].join(' '));
  const hayWords = hay.split(' ').filter(Boolean);
  return terms.every(t => termMatches(t, hay, hayWords));
}
async function listQuestionReports() {
  const all = await listQuestions();
  const out = [];
  for (const q of all) {
    if ((q.reports || []).length) out.push({
      kind: 'question', id: q.id, title: q.title, status: q.status || 'active',
      count: q.reports.length, lastReason: q.reports[q.reports.length - 1].reason || ''
    });
    for (const a of q.answers || []) {
      if ((a.reports || []).length) out.push({
        kind: 'answer', id: q.id, answerId: a.id, title: q.title,
        status: a.status || 'active', count: a.reports.length,
        lastReason: a.reports[a.reports.length - 1].reason || ''
      });
    }
  }
  return out.slice(0, 200);
}

// ---------- anti-spam / brute-force throttles (in-memory, pruned) ----------
const hits = new Map(); // key -> [timestamps]
function pruneHits(now) {
  if (hits.size < 5000) return;
  for (const [k, arr] of hits) {
    const fresh = arr.filter(t => now - t < 60 * 60 * 1000);
    if (fresh.length) hits.set(k, fresh); else hits.delete(k);
  }
}
function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  pruneHits(now);
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > limit;
}
// Failed secret-code / admin attempts: 10 failures per 15 min per IP+listing.
function authBlocked(key) {
  const now = Date.now();
  const arr = (hits.get('auth:' + key) || []).filter(t => now - t < 15 * 60 * 1000);
  hits.set('auth:' + key, arr);
  return arr.length >= 10;
}
function authFailed(key) {
  const arr = hits.get('auth:' + key) || [];
  arr.push(Date.now());
  hits.set('auth:' + key, arr);
}
function authSucceeded(key) { hits.delete('auth:' + key); }

// ---------- HTTP plumbing ----------
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};
function sendJson(req, res, status, obj) {
  let body = Buffer.from(JSON.stringify(obj), 'utf8');
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS
  };
  if (body.length > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    body = zlib.gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  }
  headers['Content-Length'] = body.length;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}
function readBody(req, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = []; let tooLarge = false;
    const timer = setTimeout(() => { reject(new Error('timeout')); req.destroy(); }, 30000);
    req.on('data', c => {
      size += c.length;
      if (size > maxBytes) { tooLarge = true; chunks.length = 0; }
      else if (!tooLarge) chunks.push(c);
    });
    req.on('end', () => {
      clearTimeout(timer);
      if (tooLarge) return reject(new Error('too-large'));
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {});
      } catch { reject(new Error('bad-json')); }
    });
    req.on('error', err => { clearTimeout(timer); reject(err); });
  });
}


// ---------- login: মোবাইল নম্বর + Google (v7) ----------
// Guest পোস্ট আগের মতোই; লগইন থাকলে পোস্টে userId বসে, “আমার পোস্ট”
// থেকে কোড ছাড়াই মোছা যায়। পাসওয়ার্ড scrypt hash, কখনো log/return নয়।
const SESSION_COOKIE = 'as_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const scryptAsync = require('util').promisify(crypto.scrypt);
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return 'scrypt$' + salt.toString('base64') + '$' + hash.toString('base64');
}
async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const expected = Buffer.from(parts[2], 'base64');
    const hash = await scryptAsync(password, Buffer.from(parts[1], 'base64'), expected.length);
    return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
  } catch { return false; }
}
function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name || '', phone: u.phone || '', email: u.email || '',
    hasGoogle: !!u.googleSub, createdAt: u.createdAt || null };
}
// users/sessions storage: Postgres tables, or data/users.json locally.
let usersJsonQueue = Promise.resolve();
function readJsonUsers() {
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    return { users: Array.isArray(parsed.users) ? parsed.users : [],
             sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [] };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      const backup = USERS_FILE + '.corrupt-' + Date.now();
      try { fs.renameSync(USERS_FILE, backup); console.error('Corrupt users file moved to', backup); } catch {}
      fs.writeFileSync(USERS_FILE, '{"users":[],"sessions":[]}');
    }
    return { users: [], sessions: [] };
  }
}
function usersJsonMutate(fn) {
  const run = usersJsonQueue.then(() => {
    const store = readJsonUsers();
    const result = fn(store);
    if (result && result.changed) {
      const tmp = USERS_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
      fs.renameSync(tmp, USERS_FILE);
    }
    return result ? result.value : undefined;
  });
  usersJsonQueue = run.catch(() => {});
  return run;
}
async function findUser(field, value) {
  if (!value) return null;
  if (pgPool) {
    const col = { id: 'id', phone: 'phone', email: 'email', googleSub: 'google_sub' }[field];
    const r = await pgPool.query(`SELECT data FROM users WHERE ${col} = $1 LIMIT 1`, [value]);
    return r.rows.length ? r.rows[0].data : null;
  }
  return readJsonUsers().users.find(u => u[field] === value) || null;
}
async function createUser(user) {
  if (pgPool) {
    try {
      await pgPool.query('INSERT INTO users (id, phone, email, google_sub, data) VALUES ($1,$2,$3,$4,$5)',
        [user.id, user.phone || null, user.email || null, user.googleSub || null, JSON.stringify(user)]);
    } catch (err) {
      if (err.code === '23505') { const e = new Error('duplicate'); e.code = 'duplicate'; throw e; }
      throw err;
    }
    return user;
  }
  return usersJsonMutate(store => {
    const dup = store.users.some(u =>
      (user.phone && u.phone === user.phone) ||
      (user.googleSub && u.googleSub === user.googleSub) ||
      (user.email && u.email === user.email));
    if (dup) { const e = new Error('duplicate'); e.code = 'duplicate'; throw e; }
    store.users.push(user);
    return { changed: true, value: user };
  });
}
async function updateUser(user) {
  if (pgPool) {
    await pgPool.query('UPDATE users SET phone=$2, email=$3, google_sub=$4, data=$5 WHERE id=$1',
      [user.id, user.phone || null, user.email || null, user.googleSub || null, JSON.stringify(user)]);
    return user;
  }
  return usersJsonMutate(store => {
    const i = store.users.findIndex(u => u.id === user.id);
    if (i >= 0) store.users[i] = user;
    return { changed: i >= 0, value: user };
  });
}
const sessionTokenHash = token => crypto.createHash('sha256').update('apnarsheba-session:' + token).digest('hex');
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_MS;
  if (pgPool) {
    await pgPool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)',
      [sessionTokenHash(token), userId, expiresAt]);
    pgPool.query('DELETE FROM sessions WHERE expires_at < $1', [Date.now()]).catch(() => {});
  } else {
    await usersJsonMutate(store => {
      store.sessions = store.sessions.filter(x => x.expiresAt > Date.now());
      store.sessions.push({ tokenHash: sessionTokenHash(token), userId, expiresAt });
      return { changed: true };
    });
  }
  return token;
}
async function deleteSession(token) {
  if (!token) return;
  if (pgPool) await pgPool.query('DELETE FROM sessions WHERE token_hash = $1', [sessionTokenHash(token)]);
  else await usersJsonMutate(store => {
    store.sessions = store.sessions.filter(x => x.tokenHash !== sessionTokenHash(token));
    return { changed: true };
  });
}
function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function isHttps(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https' || !!(req.socket && req.socket.encrypted);
}
function setSessionCookie(req, res, token) {
  const secure = isHttps(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${secure}`);
}
function clearSessionCookie(req, res) {
  const secure = isHttps(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}
async function currentUser(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token || !storageReady) return null;
  let session = null;
  if (pgPool) {
    const r = await pgPool.query('SELECT user_id, expires_at FROM sessions WHERE token_hash = $1',
      [sessionTokenHash(token)]);
    if (r.rows.length) session = { userId: r.rows[0].user_id, expiresAt: Number(r.rows[0].expires_at) };
  } else {
    session = readJsonUsers().sessions.find(x => x.tokenHash === sessionTokenHash(token)) || null;
  }
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { deleteSession(token).catch(() => {}); return null; }
  return findUser('id', session.userId);
}
// Google ID token: JWKS দিয়ে signature যাচাই (RS256), aud/iss/exp/email_verified।
let googleCerts = { at: 0, keys: [] };
async function fetchGoogleCerts(force) {
  if (!force && googleCerts.keys.length && Date.now() - googleCerts.at < 60 * 60 * 1000) return googleCerts.keys;
  const res = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!res.ok) throw new Error('certs');
  const data = await res.json();
  googleCerts = { at: Date.now(), keys: Array.isArray(data.keys) ? data.keys : [] };
  return googleCerts.keys;
}
async function verifyGoogleIdToken(credential) {
  const parts = String(credential || '').split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch { return null; }
  if (header.alg !== 'RS256' || !header.kid) return null;
  let keys = await fetchGoogleCerts(false);
  let jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) { keys = await fetchGoogleCerts(true); jwk = keys.find(k => k.kid === header.kid); }
  if (!jwk) return null;
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const ok = crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]),
    key, Buffer.from(parts[2], 'base64url'));
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== GOOGLE_CLIENT_ID) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) return null;
  if (!payload.exp || payload.exp <= now || !payload.sub) return null;
  if (!(payload.email_verified === true || payload.email_verified === 'true')) return null;
  return payload;
}
async function myListings(userId) {
  if (pgPool) {
    const r = await pgPool.query(
      `SELECT data FROM listings WHERE user_id = $1 OR data->>'userId' = $1
       ORDER BY created_at DESC LIMIT 200`, [userId]);
    return r.rows.map(row => row.data);
  }
  return readJsonListings().filter(l => l.userId === userId);
}
async function myQuestions(userId) {
  if (pgPool) {
    const r = await pgPool.query(
      `SELECT data FROM questions WHERE user_id = $1 OR data->>'userId' = $1
       ORDER BY created_at DESC LIMIT 200`, [userId]);
    return r.rows.map(row => row.data);
  }
  return readJsonQuestions().filter(q => q.userId === userId);
}

// ---------- validation ----------
function photoOk(p) {
  if (typeof p !== 'string' || p.length > 700000) return false;
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(p);
  if (!m) return false;
  let buf;
  try { buf = Buffer.from(m[2].slice(0, 64), 'base64'); } catch { return false; }
  if (m[1] === 'jpeg') return buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
  if (m[1] === 'png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47;
  return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
}
function validateListing(b, fixedType) {
  const type = TYPES[fixedType] ? fixedType : (TYPES[b.type] ? b.type : 'market');
  const cats = TYPES[type].categories;
  const fields = {
    type,
    title: cleanText(b.title, 90),
    category: cats.includes(b.category) ? b.category : '',
    price: (type === 'blood' || type === 'lostfound') ? 0 : (Math.round(Number(toEnglishDigits(b.price))) || 0),
    salaryMax: type === 'job' ? (Math.round(Number(toEnglishDigits(b.salaryMax))) || 0) : null,
    org: cleanText(b.org, 90),
    visitingTime: type === 'doctor' ? cleanText(b.visitingTime, 90) : '',
    rooms: type === 'rent' ? cleanText(b.rooms, 30) : '',
    bloodGroup: type === 'blood' ? (BLOOD_GROUPS.includes(b.bloodGroup) ? b.bloodGroup : (BLOOD_GROUPS.includes(b.category) ? b.category : '')) : '',
    lastDonation: type === 'blood' ? cleanText(b.lastDonation, 10) : '',
    eventDate: type === 'lostfound' ? cleanText(b.eventDate, 10) : '',
    negotiable: !!b.negotiable,
    condition: type === 'market' ? (CONDITIONS.includes(b.condition) ? b.condition : '') : '',
    description: cleanText(b.description, 2000, true),
    district: DISTRICTS.includes(b.district) ? b.district : '',
    area: cleanText(b.area, 160),
    sellerName: cleanText(b.sellerName, 60),
    mobile: normalizeMobile(b.mobile || ''),
    photos: Array.isArray(b.photos) ? b.photos.slice(0, 4) : []
  };
  const titleErr = { market: 'জিনিসের নাম ঠিক করে লিখুন।', job: 'চাকরির নাম ঠিক করে লিখুন।',
    doctor: 'ডাক্তারের নাম ঠিক করে লিখুন।', business: 'দোকান/ব্যবসার নাম ঠিক করে লিখুন।',
    rent: 'বাসার শিরোনাম ঠিক করে লিখুন।', blood: 'রক্তদাতার নাম ঠিক করে লিখুন।',
    lostfound: 'কী হারিয়েছে/পেয়েছেন, ঠিক করে লিখুন।' }[type];
  if (fields.title.length < 3) return { error: titleErr };
  if (type === 'blood') {
    if (!fields.bloodGroup) return { error: 'রক্তের গ্রুপ বেছে নিন।' };
    fields.category = fields.bloodGroup;
    if (fields.lastDonation && !/^\d{4}-\d{2}-\d{2}$/.test(fields.lastDonation))
      return { error: 'শেষ রক্ত দেওয়ার তারিখ ঠিক করে দিন।' };
    if (fields.lastDonation && fields.lastDonation > new Date().toISOString().slice(0, 10))
      return { error: 'শেষ রক্ত দেওয়ার তারিখ আজকের পরের হতে পারে না।' };
  }
  if (type === 'lostfound') {
    if (!fields.category) return { error: 'হারিয়েছে নাকি পেয়েছেন, বেছে নিন।' };
    if (fields.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(fields.eventDate))
      return { error: 'তারিখ ঠিক করে দিন।' };
  }
  if (!fields.category) return { error: type === 'doctor' ? 'ডাক্তার কোন বিষয়ের, বেছে নিন।' : 'ক্যাটাগরি বেছে নিন।' };
  if (type === 'market' || type === 'rent') {
    if (!Number.isFinite(fields.price) || fields.price < 1 || fields.price > 100000000)
      return { error: type === 'rent' ? 'সঠিক মাসিক ভাড়া লিখুন।' : 'সঠিক দাম লিখুন।' };
  } else if (fields.price < 0 || fields.price > 100000000) {
    return { error: 'সঠিক টাকার পরিমাণ লিখুন।' };
  }
  if (type === 'job' && fields.salaryMax && fields.price && fields.salaryMax < fields.price)
    return { error: 'সর্বোচ্চ বেতন সর্বনিম্ন বেতনের চেয়ে কম হতে পারে না।' };
  if (type === 'market' && !fields.condition) return { error: 'জিনিসের অবস্থা বেছে নিন।' };
  if (!fields.district) return { error: 'জেলা বেছে নিন।' };
  if (!fields.area) return { error: type === 'doctor' ? 'চেম্বারের ঠিকানা লিখুন।' : 'এলাকা/ঠিকানা লিখুন।' };
  if (!fields.sellerName) return { error: 'আপনার নাম লিখুন।' };
  if (!isValidBdMobile(fields.mobile))
    return { error: 'সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন 01712345678)।' };
  if (!fields.photos.every(photoOk))
    return { error: 'ছবি ঠিক নেই বা অনেক বড়। আবার ছবি দিন।' };
  return { fields };
}

// ---------- embedded frontend assets ----------
// index.html, style.css, app.js and the logo/hero images are embedded
// (base64) so the site deploys from server.js alone — no public/ folder
// upload needed (easy GitHub upload from a phone). The public/ folder is
// the editable source; re-embed with tools/build.js after editing it.
// __EMBEDDED_START__
const EMBEDDED_ASSETS = {
  '/index.html': { type: 'text/html; charset=utf-8', body: Buffer.from(
    'PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImJuIj4KPGhlYWQ+CjxtZXRhIGNoYXJzZXQ9IlVURi04Ij4KPG1ldGEgbmFtZT0i' +
    'dmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xIj4KPHRpdGxlPkFwbmFyIFNoZWJh' +
    'IOKAlCDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Ka44KasIOCmuOCnh+CmrOCmviDgpo/gppUg4Kac4Ka+4Kav4Ka8' +
    '4KaX4Ka+4Kav4Ka8PC90aXRsZT4KPG1ldGEgbmFtZT0iZGVzY3JpcHRpb24iIGNvbnRlbnQ9IkFwbmFyIFNoZWJhICjgpobgpqrg' +
    'pqjgpr7gprAg4Ka44KeH4Kas4Ka+KTog4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCnh+CmrOCmviDgpqrgp43g' +
    'prLgp43gpq/gpr7gpp/gpqvgprDgp43gpq7gpaQg4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+LCDgpprgpr7gppXgprDgpr8sIOCm' +
    'oeCmvuCmleCnjeCmpOCmvuCmsCwg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+LCDgprngpr7gprDgpr7gpqjgp4st4Kaq4Ka+4KaT' +
    '4Kav4Ka84Ka+LCDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN4Kas4KawLCDgpqbgp4vgppXgpr7gpqgg4KaG4KawIOCmrOCmvuCm' +
    'uOCmviDgpq3gpr7gpqHgprzgpr4g4oCUIOCnrOCnqiDgppzgp4fgprLgpr4g4Kal4KeH4KaV4KeHIOCmq+CnjeCmsOCmv+CmpOCn' +
    'hyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoIOCmkyDgppbgp4HgpoHgppzgp4HgpqjgpaQiPgo8bWV0YSBuYW1lPSJrZXl3' +
    'b3JkcyIgY29udGVudD0iQXBuYXIgU2hlYmEsIOCmhuCmquCmqOCmvuCmsCDgprjgp4fgpqzgpr4sIGFwbmFyc2hlYmEsIOCmmuCm' +
    'vuCmleCmsOCmvywg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqTgpqbgpr7gpqTgpr4sIGJsb29kIGRvbm9yLCDg' +
    'prngpr7gprDgpr7gpqjgp4sg4Kaq4Ka+4KaT4Kav4Ka84Ka+LCDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN4Kas4KawLCDgpqzg' +
    'pr7gprjgpr4g4Kat4Ka+4Kah4Ka84Ka+LCDgpqbgp4vgppXgpr7gpqgsIOCmrOCmvuCmguCmsuCmvuCmpuCnh+Cmtiwg4KaV4KeH' +
    '4Kao4Ka+4Kas4KeH4Kaa4Ka+Ij4KPG1ldGEgbmFtZT0icm9ib3RzIiBjb250ZW50PSJpbmRleCwgZm9sbG93Ij4KPG1ldGEgbmFt' +
    'ZT0iZ29vZ2xlLXNpdGUtdmVyaWZpY2F0aW9uIiBjb250ZW50PSJ3VmdGUEdRcGhXVDhRT25HMjVSYkk0aG92U2ZiODl4ZWFUdjlv' +
    'R09za0h3IiAvPgo8bGluayByZWw9ImNhbm9uaWNhbCIgaHJlZj0iaHR0cHM6Ly9wdXJhdG9uYmF6YXJiZC5vbnJlbmRlci5jb20v' +
    'Ij4KPG1ldGEgbmFtZT0idGhlbWUtY29sb3IiIGNvbnRlbnQ9IiMwMDZhNGUiPgo8bWV0YSBwcm9wZXJ0eT0ib2c6dHlwZSIgY29u' +
    'dGVudD0id2Vic2l0ZSI+CjxtZXRhIHByb3BlcnR5PSJvZzpzaXRlX25hbWUiIGNvbnRlbnQ9IkFwbmFyIFNoZWJhIj4KPG1ldGEg' +
    'cHJvcGVydHk9Im9nOmxvY2FsZSIgY29udGVudD0iYm5fQkQiPgo8bWV0YSBwcm9wZXJ0eT0ib2c6dGl0bGUiIGNvbnRlbnQ9IkFw' +
    'bmFyIFNoZWJhIOKAlCDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Ka44KasIOCmuOCnh+CmrOCmviDgpo/gppUg4Kac' +
    '4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8Ij4KPG1ldGEgcHJvcGVydHk9Im9nOmRlc2NyaXB0aW9uIiBjb250ZW50PSLgppXgp4fgpqjg' +
    'pr7gpqzgp4fgpprgpr4sIOCmmuCmvuCmleCmsOCmvywg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqTgpqbgpr7g' +
    'pqTgpr4sIOCmueCmvuCmsOCmvuCmqOCniy3gpqrgpr7gppPgpq/gprzgpr4sIOCmnOCmsOCngeCmsOCmvyDgpqjgpq7gp43gpqzg' +
    'prAsIOCmpuCni+CmleCmvuCmqCDgpobgprAg4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmviDigJQg4Kes4KeqIOCmnOCnh+Cm' +
    'suCmviDgpqXgp4fgppXgp4cg4Kar4KeN4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqgg4KaTIOCmluCn' +
    'geCmgeCmnOCngeCmqOClpCI+CjxtZXRhIHByb3BlcnR5PSJvZzp1cmwiIGNvbnRlbnQ9Imh0dHBzOi8vcHVyYXRvbmJhemFyYmQu' +
    'b25yZW5kZXIuY29tLyI+CjxtZXRhIHByb3BlcnR5PSJvZzppbWFnZSIgY29udGVudD0iaHR0cHM6Ly9wdXJhdG9uYmF6YXJiZC5v' +
    'bnJlbmRlci5jb20vaW1nL2hlcm8uanBnIj4KPG1ldGEgcHJvcGVydHk9Im9nOmltYWdlOmFsdCIgY29udGVudD0iQXBuYXIgU2hl' +
    'YmEg4oCUIOCmrOCmvuCmguCmsuCmvuCmpuCnh+CmtuCnh+CmsCDgprjgp4fgpqzgpr4g4Kaq4KeN4Kay4KeN4Kav4Ka+4Kaf4Kar' +
    '4Kaw4KeN4KauIj4KPG1ldGEgbmFtZT0idHdpdHRlcjpjYXJkIiBjb250ZW50PSJzdW1tYXJ5X2xhcmdlX2ltYWdlIj4KPG1ldGEg' +
    'bmFtZT0idHdpdHRlcjp0aXRsZSIgY29udGVudD0iQXBuYXIgU2hlYmEg4oCUIOCmuOCmrCDgprjgp4fgpqzgpr4g4KaP4KaVIOCm' +
    'nOCmvuCmr+CmvOCml+CmvuCmr+CmvCI+CjxtZXRhIG5hbWU9InR3aXR0ZXI6ZGVzY3JpcHRpb24iIGNvbnRlbnQ9IuCmleCnh+Cm' +
    'qOCmvuCmrOCnh+CmmuCmviwg4Kaa4Ka+4KaV4Kaw4Ka/LCDgpqHgpr7gppXgp43gpqTgpr7gprAsIOCmsOCmleCnjeCmpOCmpuCm' +
    'vuCmpOCmviwg4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCmviwg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCm' +
    'rOCmsCwg4Kam4KeL4KaV4Ka+4KaoLCDgpqzgpr7gprjgpr4g4Kat4Ka+4Kah4Ka84Ka+IOKAlCDgpqvgp43gprDgpr/gpqTgp4cg' +
    '4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqCDgppMg4KaW4KeB4KaB4Kac4KeB4Kao4KWkIj4KPG1ldGEgbmFtZT0idHdpdHRl' +
    'cjppbWFnZSIgY29udGVudD0iaHR0cHM6Ly9wdXJhdG9uYmF6YXJiZC5vbnJlbmRlci5jb20vaW1nL2hlcm8uanBnIj4KPGxpbmsg' +
    'cmVsPSJpY29uIiB0eXBlPSJpbWFnZS9wbmciIGhyZWY9Ii9pbWcvbG9nby5wbmc/dj0xMCI+CjxsaW5rIHJlbD0ibWFuaWZlc3Qi' +
    'IGhyZWY9Ii9tYW5pZmVzdC53ZWJtYW5pZmVzdCI+CjxtZXRhIG5hbWU9Im1vYmlsZS13ZWItYXBwLWNhcGFibGUiIGNvbnRlbnQ9' +
    'InllcyI+CjxtZXRhIG5hbWU9ImFwcGxlLW1vYmlsZS13ZWItYXBwLWNhcGFibGUiIGNvbnRlbnQ9InllcyI+CjxtZXRhIG5hbWU9' +
    'ImFwcGxlLW1vYmlsZS13ZWItYXBwLXN0YXR1cy1iYXItc3R5bGUiIGNvbnRlbnQ9ImRlZmF1bHQiPgo8bWV0YSBuYW1lPSJhcHBs' +
    'ZS1tb2JpbGUtd2ViLWFwcC10aXRsZSIgY29udGVudD0iQXBuYXIgU2hlYmEiPgo8bGluayByZWw9ImFwcGxlLXRvdWNoLWljb24i' +
    'IGhyZWY9Ii9pbWcvbG9nby5wbmc/dj0xMCI+CjxsaW5rIHJlbD0icHJlbG9hZCIgYXM9ImltYWdlIiBocmVmPSIvaW1nL2hlcm8u' +
    'anBnIj4KPGxpbmsgcmVsPSJzdHlsZXNoZWV0IiBocmVmPSIvc3R5bGUuY3NzP3Y9MTAiPgo8c2NyaXB0IHR5cGU9ImFwcGxpY2F0' +
    'aW9uL2xkK2pzb24iPgp7IkBjb250ZXh0IjoiaHR0cHM6Ly9zY2hlbWEub3JnIiwiQHR5cGUiOiJXZWJTaXRlIiwibmFtZSI6IkFw' +
    'bmFyIFNoZWJhIiwiYWx0ZXJuYXRlTmFtZSI6IuCmhuCmquCmqOCmvuCmsCDgprjgp4fgpqzgpr4iLCJ1cmwiOiJodHRwczovL3B1' +
    'cmF0b25iYXphcmJkLm9ucmVuZGVyLmNvbS8iLCJpbkxhbmd1YWdlIjoiYm4tQkQiLCJkZXNjcmlwdGlvbiI6IuCmrOCmvuCmguCm' +
    'suCmvuCmpuCnh+CmtuCnh+CmsCDgprjgp4fgpqzgpr4g4Kaq4KeN4Kay4KeN4Kav4Ka+4Kaf4Kar4Kaw4KeN4KauOiDgpq7gpr7g' +
    'prDgp43gppXgp4fgpp8sIOCmmuCmvuCmleCmsOCmvywg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqTgpqbgpr7g' +
    'pqTgpr4sIOCmueCmvuCmsOCmvuCmqOCniy3gpqrgpr7gppPgpq/gprzgpr4sIOCmnOCmsOCngeCmsOCmvyDgpqjgpq7gp43gpqzg' +
    'prAsIOCmrOCnjeCmr+CmrOCmuOCmviwg4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmvuClpCIsInBvdGVudGlhbEFjdGlvbiI6' +
    'eyJAdHlwZSI6IlNlYXJjaEFjdGlvbiIsInRhcmdldCI6Imh0dHBzOi8vcHVyYXRvbmJhemFyYmQub25yZW5kZXIuY29tLz9xPXtz' +
    'ZWFyY2hfdGVybV9zdHJpbmd9IiwicXVlcnktaW5wdXQiOiJyZXF1aXJlZCBuYW1lPXNlYXJjaF90ZXJtX3N0cmluZyJ9fQo8L3Nj' +
    'cmlwdD4KPC9oZWFkPgo8Ym9keT4KPGEgY2xhc3M9InNraXAtbGluayIgaHJlZj0iI2FkcyI+4Kay4Ka/4Ka44KeN4Kaf4Ka/4KaC' +
    '4Kav4Ka84KeHIOCmr+CmvuCmqDwvYT4KCjxoZWFkZXIgY2xhc3M9InRvcGJhciI+CiAgPGEgY2xhc3M9ImJyYW5kIiBocmVmPSIv' +
    'IiBhcmlhLWxhYmVsPSJBcG5hciBTaGViYSDigJQg4Ka54KeL4KauIj4KICAgIDxpbWcgc3JjPSIvaW1nL2xvZ28ucG5nP3Y9MTAi' +
    'IGFsdD0iQXBuYXIgU2hlYmEg4Kay4KeL4KaX4KeLIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiPgogICAgPHNwYW4gY2xhc3M9ImJy' +
    'YW5kLXRleHQiPkFwbmFyIFNoZWJhPHNtYWxsPuCmrOCmvuCmguCmsuCmvuCmpuCnh+CmtuCnh+CmsCDgprjgpqwg4Ka44KeH4Kas' +
    '4Ka+IOCmj+CmlSDgppzgpr7gpq/gprzgppfgpr7gpq/gprw8L3NtYWxsPjwvc3Bhbj4KICA8L2E+CiAgPGRpdiBjbGFzcz0idG9w' +
    'YmFyLWFjdGlvbnMiPgogICAgPGJ1dHRvbiBpZD0iZmF2QnRuIiBjbGFzcz0iYnRuIGJ0bi1naG9zdCIgdHlwZT0iYnV0dG9uIiBh' +
    'cmlhLXByZXNzZWQ9ImZhbHNlIj4KICAgICAgPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIHdpZHRoPSIxOSIgaGVpZ2h0PSIxOSIg' +
    'YXJpYS1oaWRkZW49InRydWUiPjxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTEyIDIxcy03LjUtNC42LTEwLTkuM0MuNCA4' +
    'LjYgMi4zIDUgNS43IDVjMiAwIDMuNCAxLjEgNC4zIDIuNGg0Yy45LTEuMyAyLjMtMi40IDQuMy0yLjQgMy40IDAgNS4zIDMuNiAz' +
    'LjcgNi43QzE5LjUgMTYuNCAxMiAyMSAxMiAyMVoiIHRyYW5zZm9ybT0ic2NhbGUoLjkyKSB0cmFuc2xhdGUoMSwwKSIvPjwvc3Zn' +
    'PgogICAgICA8c3BhbiBjbGFzcz0iZmF2LWxhYmVsIj7gpqrgppvgpqjgp43gpqbgp4fgprA8L3NwYW4+PHNwYW4gaWQ9ImZhdkNv' +
    'dW50IiBjbGFzcz0iZmF2LWNvdW50IiBoaWRkZW4+4KemPC9zcGFuPgogICAgPC9idXR0b24+CiAgICA8YnV0dG9uIGlkPSJhdXRo' +
    'QnRuIiBjbGFzcz0iYnRuIGJ0bi1naG9zdCIgdHlwZT0iYnV0dG9uIj7gprLgppfgpofgpqg8L2J1dHRvbj4KICAgIDxidXR0b24g' +
    'aWQ9InBvc3RCdG4iIGNsYXNzPSJidG4gYnRuLXJlZCIgdHlwZT0iYnV0dG9uIj4rIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hg' +
    'pqg8L2J1dHRvbj4KICA8L2Rpdj4KPC9oZWFkZXI+Cgo8c2VjdGlvbiBjbGFzcz0iYmFubmVyLXNsb3QiIGFyaWEtbGFiZWw9IuCm' +
    'rOCmv+CmnOCnjeCmnuCmvuCmquCmqOCnh+CmsCDgppzgpr7gpq/gprzgppfgpr4iPgogIDxkaXYgY2xhc3M9ImJhbm5lci1pbm5l' +
    'ciI+CiAgICA8ZGl2PjxzdHJvbmc+4KaG4Kaq4Kao4Ka+4KawIOCmrOCnjeCmr+CmrOCmuOCmvuCmsCDgpqzgpr/gppzgp43gpp7g' +
    'pr7gpqrgpqgg4KaP4KaW4Ka+4Kao4KeHIOCmpuCmv+CmqDwvc3Ryb25nPgogICAgPHNwYW4+4Kaq4KeN4Kaw4Kal4KauIOCnqOCn' +
    'piDgppzgpqgg4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmquCmvuCmrOCnh+CmqCDgp60g4Kam4Ka/4KaoIOCmq+CnjeCmsOCm' +
    'vyDigJzgprjgp4fgprDgpr4g4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4oCdPC9zcGFuPjwvZGl2PgogICAgPGJ1dHRvbiBjbGFz' +
    'cz0iYnRuIGJ0bi1yZWQiIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3Q+4Kar4KeN4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCn' +
    'jeCmnyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICA8L2Rpdj4KPC9zZWN0aW9uPgoKPHNlY3Rpb24gY2xhc3M9Imhlcm8iPgogIDxp' +
    'bWcgY2xhc3M9Imhlcm8tY292ZXIiIHNyYz0iL2ltZy9oZXJvLmpwZyIgYWx0PSLgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fg' +
    'prAg4Ka44KeH4Kas4Ka+IOCmkyDgppXgp4fgpqjgpr7gpqzgp4fgpprgpr4iIGZldGNocHJpb3JpdHk9ImhpZ2giPgogIDxkaXYg' +
    'Y2xhc3M9Imhlcm8tdGV4dCI+CiAgICA8aDE+4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCmrCDgprjgp4fgpqzg' +
    'pr4sPGJyPuCmj+CmlSDgppzgpr7gpq/gprzgppfgpr7gpq/gprw8L2gxPgogICAgPHA+4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+' +
    'LCDgpprgpr7gppXgprDgpr8sIOCmoeCmvuCmleCnjeCmpOCmvuCmsCwg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+LCDgprngpr7g' +
    'prDgpr7gpqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+LCDgpqbgp4vgppXgpr7gpqgg4KaG4KawIOCmrOCmvuCmuOCmviDgpq3gpr7g' +
    'pqHgprzgpr4g4oCUIDxzdHJvbmc+4Ka44Kau4KeN4Kaq4KeC4Kaw4KeN4KajIOCmq+CnjeCmsOCmv+CmpOCnhzwvc3Ryb25nPiDg' +
    'pqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoLCDgp6zgp6og4Kac4KeH4Kay4Ka+IOCmpeCnh+CmleCnhyDgppbgp4HgpoHgppzg' +
    'p4HgpqjgpaQ8L3A+CiAgICA8Zm9ybSBpZD0iaGVyb1NlYXJjaCIgY2xhc3M9Imhlcm8tc2VhcmNoIiByb2xlPSJzZWFyY2giPgog' +
    'ICAgICA8bGFiZWwgY2xhc3M9InNyLW9ubHkiIGZvcj0icSI+4KaV4KeAIOCmluCngeCmgeCmnOCmm+Cnh+CmqD88L2xhYmVsPgog' +
    'ICAgICA8aW5wdXQgaWQ9InEiIHR5cGU9InNlYXJjaCIgcGxhY2Vob2xkZXI9IuCmleCngCDgppbgp4HgpoHgppzgppvgp4fgpqg/' +
    'IOCmruCni+CmrOCmvuCmh+Cmsiwg4Kaa4Ka+4KaV4Kaw4Ka/LCDgpqHgpr7gppXgp43gpqTgpr7gprAsIOCmsOCmleCnjeCmpCwg' +
    '4Kas4Ka+4Ka44Ka+4oCmIiBhdXRvY29tcGxldGU9Im9mZiIgZW50ZXJrZXloaW50PSJzZWFyY2giIGxpc3Q9InNlYXJjaFN1Z2dl' +
    'c3Rpb25zIj4KICAgICAgPGRhdGFsaXN0IGlkPSJzZWFyY2hTdWdnZXN0aW9ucyI+PC9kYXRhbGlzdD4KICAgICAgPGJ1dHRvbiBj' +
    'bGFzcz0iYnRuIGJ0bi1yZWQiIHR5cGU9InN1Ym1pdCI+4KaW4KeB4KaB4Kac4KeB4KaoPC9idXR0b24+CiAgICA8L2Zvcm0+CiAg' +
    'ICA8ZGl2IGNsYXNzPSJoZXJvLXRydXN0IiBhcmlhLWxhYmVsPSLgprjgp4Hgpqzgpr/gpqfgpr4iPgogICAgICA8c3Bhbj7inJMg' +
    '4Kaq4KeL4Ka44KeN4KafIOCmq+CnjeCmsOCmvzwvc3Bhbj48c3Bhbj7inJMg4Kes4KeqIOCmnOCnh+CmsuCmvjwvc3Bhbj48c3Bh' +
    'bj7inJMg4Ka44Kaw4Ka+4Ka44Kaw4Ka/IOCmleCmsi/gprngp4vgpq/gprzgpr7gpp/gprjgpoXgp43gpq/gpr7gpqo8L3NwYW4+' +
    'CiAgICA8L2Rpdj4KICA8L2Rpdj4KPC9zZWN0aW9uPgoKPHNlY3Rpb24gY2xhc3M9InNlcnZpY2VzIiBhcmlhLWxhYmVsbGVkYnk9' +
    'InNlcnZpY2VzVGl0bGUiPgogIDxoMiBpZD0ic2VydmljZXNUaXRsZSI+4KaG4Kau4Ka+4Kam4KeH4KawIOCmuOCnh+CmrOCmvuCm' +
    'uOCmruCnguCmuTwvaDI+CiAgPGRpdiBjbGFzcz0ic2VydmljZS1ncmlkIj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFz' +
    'cz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9Im1hcmtldCI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3' +
    'Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIg' +
    'c3Ryb2tlLXdpZHRoPSIxLjgiIGQ9Ik00IDdoMTZsLTEuNSAxMmEyIDIgMCAwIDEtMiAxLjhoLTlBMiAyIDAgMCAxIDUuNSAxOUw0' +
    'IDdaIi8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNOC41IDEw' +
    'VjZhMy41IDMuNSAwIDAgMSA3IDB2NCIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kau4Ka+4Kaw' +
    '4KeN4KaV4KeH4KafPC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1YiI+4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+PC9zcGFu' +
    'PjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJzZXJ2aWNlLXRpbGUiIGRhdGEtc2VydmljZT0iam9i' +
    'Ij48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3ZnIHZpZXdCb3g9IjAgMCAyNCAyNCIgYXJpYS1oaWRkZW49InRydWUiPjxy' +
    'ZWN0IHg9IjMiIHk9IjcuNSIgd2lkdGg9IjE4IiBoZWlnaHQ9IjEyIiByeD0iMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50' +
    'Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44Ii8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13' +
    'aWR0aD0iMS44IiBkPSJNOSA3LjVWNmEzIDMgMCAwIDEgMy0zdjBhMyAzIDAgMCAxIDMgM3YxLjVNMyAxM2gxOCIvPjwvc3ZnPjwv' +
    'c3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kaa4Ka+4KaV4Kaw4Ka/PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNl' +
    'LXN1YiI+4Kao4Ka/4Kav4Ka84KeL4KaXPC9zcGFuPjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJz' +
    'ZXJ2aWNlLXRpbGUiIGRhdGEtc2VydmljZT0iZG9jdG9yIj48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3ZnIHZpZXdCb3g9' +
    'IjAgMCAyNCAyNCIgYXJpYS1oaWRkZW49InRydWUiPjxjaXJjbGUgY3g9IjEyIiBjeT0iOCIgcj0iMy42IiBmaWxsPSJub25lIiBz' +
    'dHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiLz48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRD' +
    'b2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiIGQ9Ik01IDIwYzEuMi0zLjIgMy44LTQuOCA3LTQuOHM1LjggMS42IDcgNC44TTEyIDEx' +
    'LjV2NE0xMCAxMy41aDQiLz48L3N2Zz48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2UtbGFiZWwiPuCmrOCmv+CmtuCnh+Cmt+Cm' +
    'nOCnjeCmniDgpqHgpr7gppXgp43gpqTgpr7gprA8L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2Utc3ViIj7gpqDgpr/gppXgpr7g' +
    'pqjgpr7gprjgprk8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIg' +
    'ZGF0YS1zZXJ2aWNlPSJjYXIiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDI0IDI0IiBhcmlh' +
    'LWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBk' +
    'PSJNNCAxNmwxLjYtNS4yQTIgMiAwIDAgMSA3LjUgOS40aDlhMiAyIDAgMCAxIDEuOSAxLjRMMjAgMTZNNCAxNmgxNk00IDE2djMu' +
    'NWgyLjVNMjAgMTZ2My41aC0yLjUiLz48Y2lyY2xlIGN4PSI3LjUiIGN5PSIxNy41IiByPSIxLjYiIGZpbGw9ImN1cnJlbnRDb2xv' +
    'ciIvPjxjaXJjbGUgY3g9IjE2LjUiIGN5PSIxNy41IiByPSIxLjYiIGZpbGw9ImN1cnJlbnRDb2xvciIvPjwvc3ZnPjwvc3Bhbj48' +
    'c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4KaX4Ka+4Kah4Ka84Ka/PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1YiI+' +
    '4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCmvOCmvzwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFz' +
    'cz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9ImJ1c2luZXNzIj48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3ZnIHZp' +
    'ZXdCb3g9IjAgMCAyNCAyNCIgYXJpYS1oaWRkZW49InRydWUiPjxwYXRoIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9y' +
    'IiBzdHJva2Utd2lkdGg9IjEuOCIgZD0iTTQgMTBsMS4yLTVoMTMuNkwyMCAxME00IDEwYTIuOCAyLjggMCAwIDAgNS4zIDEuMkEy' +
    'LjkgMi45IDAgMCAwIDEyIDEyLjZhMi45IDIuOSAwIDAgMCAyLjctMS40QTIuOCAyLjggMCAwIDAgMjAgMTBNNS41IDEzLjVWMjBo' +
    'MTN2LTYuNU05LjUgMjB2LTRoNXY0Ii8+PC9zdmc+PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWxhYmVsIj7gpqzgp43gpq/g' +
    'pqzgprjgpr4v4Kam4KeL4KaV4Ka+4KaoPC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1YiI+4Kak4Ka+4Kay4Ka/4KaV4Ka+' +
    'PC9zcGFuPjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJzZXJ2aWNlLXRpbGUiIGRhdGEtc2Vydmlj' +
    'ZT0icmVudCI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0' +
    'cnVlIj48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiIGQ9Ik00IDExLjUg' +
    'MTIgNGw4IDcuNU02LjUgOS41VjIwaDExVjkuNU0xMCAyMHYtNWg0djUiLz48L3N2Zz48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZp' +
    'Y2UtbGFiZWwiPuCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2Utc3ViIj7gpqvg' +
    'p43gprLgp43gpq/gpr7gpp8v4Kaw4KeB4KauPC9zcGFuPjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNz' +
    'PSJzZXJ2aWNlLXRpbGUiIGRhdGEtc2VydmljZT0iYmxvb2QiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0Jv' +
    'eD0iMCAwIDI0IDI0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0' +
    'cm9rZS13aWR0aD0iMS44IiBkPSJNMTIgMy41YzIuOCAzLjYgNS41IDcgNS41IDEwLjJhNS41IDUuNSAwIDEgMS0xMSAwQzYuNSAx' +
    'MC41IDkuMiA3LjEgMTIgMy41WiIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kaw4KaV4KeN4Kak' +
    '4Kam4Ka+4Kak4Ka+PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1YiI+4KaX4KeN4Kaw4KeB4KaqIOCmheCmqOCngeCmr+Cm' +
    'vuCmr+CmvOCngDwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ic2VydmljZS10aWxlIiBk' +
    'YXRhLXNlcnZpY2U9Imxvc3Rmb3VuZCI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQi' +
    'IGFyaWEtaGlkZGVuPSJ0cnVlIj48Y2lyY2xlIGN4PSIxMC41IiBjeT0iMTAuNSIgcj0iNiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJj' +
    'dXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44Ii8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0' +
    'cm9rZS13aWR0aD0iMS44IiBkPSJtMTUgMTUgNS41IDUuNSIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJl' +
    'bCI+4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCmvjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCm' +
    'luCngeCmgeCmnOCngeCmqC/gppzgpr7gpqjgpr7gpqg8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIg' +
    'Y2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJlbWVyZ2VuY3kiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxz' +
    'dmcgdmlld0JveD0iMCAwIDI0IDI0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50' +
    'Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNNSA0aDRsMS41IDQuNUw4IDEwYTEyIDEyIDAgMCAwIDYgNmwxLjUtMi41TDIw' +
    'IDE1djRhMiAyIDAgMCAxLTIuMiAyQTE3LjUgMTcuNSAwIDAgMSAzIDYuMiAyIDIgMCAwIDEgNSA0WiIvPjwvc3ZnPjwvc3Bhbj48' +
    'c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsDwvc3Bhbj48c3BhbiBjbGFz' +
    'cz0ic2VydmljZS1zdWIiPjk5OSDgprjgprk8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9' +
    'InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJxYSI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIw' +
    'IDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tl' +
    'LXdpZHRoPSIxLjgiIGQ9Ik00IDVoMTZ2MTFIOWwtNSA0VjVaIi8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29s' +
    'b3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNOS41IDkuMmEyLjUgMi41IDAgMSAxIDMuNCAyLjNjLS42LjMtLjkuNy0uOSAxLjUi' +
    'Lz48Y2lyY2xlIGN4PSIxMiIgY3k9IjE1LjYiIHI9Ii40IiBmaWxsPSJjdXJyZW50Q29sb3IiLz48L3N2Zz48L3NwYW4+PHNwYW4g' +
    'Y2xhc3M9InNlcnZpY2UtbGFiZWwiPuCmquCnjeCmsOCmtuCnjeCmqOCni+CmpOCnjeCmpOCmsDwvc3Bhbj48c3BhbiBjbGFzcz0i' +
    'c2VydmljZS1zdWIiPuCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqg8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5' +
    'cGU9ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJhbGwiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWlj' +
    'b24iPjxzdmcgdmlld0JveD0iMCAwIDI0IDI0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJj' +
    'dXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNNCA1aDd2N0g0ek0xMyA1aDd2N2gtN3pNNCAxNGg3djdINHpNMTMg' +
    'MTRoN3Y3aC03eiIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Ka44KasIOCmuOCnh+CmrOCmvjwv' +
    'c3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmuOCmrCDgpqbgp4fgppbgp4Hgpqg8L3NwYW4+PC9idXR0b24+CiAgPC9k' +
    'aXY+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJuZWFyYnktc3RyaXAiIGlkPSJuZWFyYnlCdG4iPjxzcGFuIGFyaWEt' +
    'aGlkZGVuPSJ0cnVlIj7wn5ONPC9zcGFuPiDgpobgprbgp4fgpqrgpr7gprbgp4fgprAg4Ka44KeH4Kas4Ka+IOCmkyDgpqbgp4vg' +
    'ppXgpr7gpqgg4KaW4KeB4KaB4Kac4KeB4KaoIDxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7igLo8L3NwYW4+PC9idXR0b24+Cjwv' +
    'c2VjdGlvbj4KCjxzZWN0aW9uIGNsYXNzPSJwb3B1bGFyIiBhcmlhLWxhYmVsbGVkYnk9InBvcHVsYXJUaXRsZSI+CiAgPGgyIGlk' +
    'PSJwb3B1bGFyVGl0bGUiPvCflKUg4KaG4Kac4KaV4KeH4KawIOCmnOCmqOCmquCnjeCmsOCmv+Cmr+CmvDwvaDI+CiAgPGRpdiBj' +
    'bGFzcz0icG9wdWxhci10YWJzIiBpZD0icG9wdWxhclRhYnMiIHJvbGU9InRhYmxpc3QiIGFyaWEtbGFiZWw9IuCmnOCmqOCmquCn' +
    'jeCmsOCmv+Cmr+CmvCDgprjgp4fgpqzgpr4iPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0iIiBhcmlhLXBy' +
    'ZXNzZWQ9InRydWUiPuCmuOCmrDwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0iam9iIiBhcmlh' +
    'LXByZXNzZWQ9ImZhbHNlIj7gpprgpr7gppXgprDgpr8g4KaW4KeB4KaB4Kac4KeB4KaoPC9idXR0b24+CiAgICA8YnV0dG9uIHR5' +
    'cGU9ImJ1dHRvbiIgZGF0YS10eXBlPSJtYXJrZXQiIGFyaWEtcHJlc3NlZD0iZmFsc2UiPuCmruCmvuCmsOCnjeCmleCnh+Cmnzwv' +
    'YnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0iZG9jdG9yIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7g' +
    'pqHgpr7gppXgp43gpqTgpr7gprA8L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXR5cGU9InJlbnQiIGFy' +
    'aWEtcHJlc3NlZD0iZmFsc2UiPuCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0i' +
    'YnV0dG9uIiBkYXRhLXR5cGU9ImJ1c2luZXNzIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gpqbgp4vgppXgpr7gpqg8L2J1dHRvbj4K' +
    'ICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXR5cGU9ImJsb29kIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gprDgppXgp43g' +
    'pqTgpqbgpr7gpqTgpr48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXR5cGU9Imxvc3Rmb3VuZCIgYXJp' +
    'YS1wcmVzc2VkPSJmYWxzZSI+4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCmvjwvYnV0dG9uPgogIDwvZGl2Pgo8' +
    'L3NlY3Rpb24+Cgo8bmF2IGNsYXNzPSJjYXQtd3JhcCIgaWQ9ImNhdFdyYXAiIGFyaWEtbGFiZWw9IuCmleCnjeCmr+CmvuCmn+Cm' +
    'vuCml+CmsOCmvyI+CiAgPGRpdiBpZD0iY2F0Q2hpcHMiIGNsYXNzPSJjYXQtY2hpcHMiPjwvZGl2Pgo8L25hdj4KCjxzZWN0aW9u' +
    'IGlkPSJmZWF0dXJlZFNlY3Rpb24iIGNsYXNzPSJmZWF0dXJlZC1zZWN0aW9uIiBhcmlhLWxhYmVsbGVkYnk9ImZlYXR1cmVkVGl0' +
    'bGUiIGhpZGRlbj4KICA8ZGl2IGNsYXNzPSJhZHMtaGVhZCI+PGgyIGlkPSJmZWF0dXJlZFRpdGxlIj7imIUg4Ka44KeH4Kaw4Ka+' +
    'IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqDwvaDI+PC9kaXY+CiAgPGRpdiBpZD0iZmVhdHVyZWRSb3ciIGNsYXNzPSJmZWF0dXJl' +
    'ZC1yb3ciPjwvZGl2Pgo8L3NlY3Rpb24+Cgo8c2VjdGlvbiBjbGFzcz0iZmlsdGVycyIgYXJpYS1sYWJlbD0i4Kab4Ka+4KaB4KaV' +
    '4Kao4Ka/Ij4KICA8bGFiZWwgY2xhc3M9ImZpbHRlci1maWVsZCI+PHNwYW4+4Kac4KeH4Kay4Ka+PC9zcGFuPjxzZWxlY3QgaWQ9' +
    'ImRpc3RyaWN0RmlsdGVyIj48L3NlbGVjdD48L2xhYmVsPgogIDxsYWJlbCBjbGFzcz0iZmlsdGVyLWZpZWxkIj48c3Bhbj7gprjg' +
    'prDgp43gpqzgpqjgpr/gpq7gp43gpqgg4Kaf4Ka+4KaV4Ka+PC9zcGFuPjxpbnB1dCBpZD0icHJpY2VNaW4iIHR5cGU9InRleHQi' +
    'IGlucHV0bW9kZT0ibnVtZXJpYyIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCmqDog4Ker4Kem4Kem4KemIj48L2xhYmVsPgogIDxs' +
    'YWJlbCBjbGFzcz0iZmlsdGVyLWZpZWxkIj48c3Bhbj7gprjgprDgp43gpqzgp4vgpprgp43gppog4Kaf4Ka+4KaV4Ka+PC9zcGFu' +
    'PjxpbnB1dCBpZD0icHJpY2VNYXgiIHR5cGU9InRleHQiIGlucHV0bW9kZT0ibnVtZXJpYyIgcGxhY2Vob2xkZXI9IuCmr+Cnh+Cm' +
    'ruCmqDog4Ker4Kem4Kem4Kem4KemIj48L2xhYmVsPgogIDxsYWJlbCBjbGFzcz0iZmlsdGVyLWZpZWxkIj48c3Bhbj7gprjgpr7g' +
    'ppzgpr7gpqg8L3NwYW4+CiAgICA8c2VsZWN0IGlkPSJzb3J0RmlsdGVyIj4KICAgICAgPG9wdGlvbiB2YWx1ZT0ibmV3Ij7gpqjg' +
    'pqTgp4Hgpqgg4KaG4KaX4KeHPC9vcHRpb24+CiAgICAgIDxvcHRpb24gdmFsdWU9InByaWNlLWxvdyI+4Kaf4Ka+4KaV4Ka+IOCm' +
    'leCmriDgpqXgp4fgppXgp4cg4Kas4KeH4Ka24Ka/PC9vcHRpb24+CiAgICAgIDxvcHRpb24gdmFsdWU9InByaWNlLWhpZ2giPuCm' +
    'n+CmvuCmleCmviDgpqzgp4fgprbgpr8g4Kal4KeH4KaV4KeHIOCmleCmrjwvb3B0aW9uPgogICAgPC9zZWxlY3Q+CiAgPC9sYWJl' +
    'bD4KICA8YnV0dG9uIGlkPSJjbGVhckZpbHRlcnMiIGNsYXNzPSJidG4gYnRuLW91dGxpbmUgY2xlYXItYnRuIiB0eXBlPSJidXR0' +
    'b24iPuCmuOCmrCDgpq7gp4Hgppvgp4Hgpqg8L2J1dHRvbj4KPC9zZWN0aW9uPgoKPG1haW4gaWQ9ImFkcyI+CiAgPGRpdiBjbGFz' +
    'cz0iYWRzLWhlYWQiPgogICAgPGgyIGlkPSJhZHNUaXRsZSI+4Ka44KasIOCmsuCmv+CmuOCnjeCmn+Cmv+CmgjwvaDI+CiAgICA8' +
    'cCBpZD0icmVzdWx0SW5mbyIgY2xhc3M9InJlc3VsdC1pbmZvIiByb2xlPSJzdGF0dXMiPjwvcD4KICA8L2Rpdj4KICA8ZGl2IGlk' +
    'PSJncmlkIiBjbGFzcz0iZ3JpZCIgYXJpYS1saXZlPSJwb2xpdGUiPjwvZGl2PgogIDxkaXYgaWQ9ImVtcHR5IiBjbGFzcz0iZW1w' +
    'dHkiIGhpZGRlbj4KICAgIDxkaXYgY2xhc3M9ImVtcHR5LWFydCIgYXJpYS1oaWRkZW49InRydWUiPgogICAgICA8c3ZnIHZpZXdC' +
    'b3g9IjAgMCAyNCAyNCIgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0Ij48cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xv' +
    'ciIgc3Ryb2tlLXdpZHRoPSIxLjUiIGQ9Ik00IDdoMTZsLTEuNSAxMmEyIDIgMCAwIDEtMiAxLjhoLTlBMiAyIDAgMCAxIDUuNSAx' +
    'OUw0IDdaIi8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS41IiBkPSJNOC41' +
    'IDEwVjZhMy41IDMuNSAwIDAgMSA3IDB2NCIvPjwvc3ZnPgogICAgPC9kaXY+CiAgICA8aDMgaWQ9ImVtcHR5VGl0bGUiPuCmj+Cm' +
    'luCmqOCniyDgppXgp4vgpqjgp4sg4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+CmhzwvaDM+CiAgICA8cCBpZD0iZW1wdHlUZXh0Ij7g' +
    'pqrgp43gprDgpqXgpq4g4Kaq4KeL4Ka44KeN4Kaf4Kaf4Ka+IOCmhuCmquCmqOCmv+CmhyDgppXgprDgp4HgpqghIOCmruCmvuCm' +
    'pOCnjeCmsCDgpo/gppUg4Kau4Ka/4Kao4Ka/4KafIOCmsuCmvuCml+CmrOCnh+ClpDwvcD4KICAgIDxidXR0b24gY2xhc3M9ImJ0' +
    'biBidG4tZ3JlZW4gYnRuLWJpZy1pbmxpbmUiIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3Q+KyDgpqvgp43gprDgpr/gpqTg' +
    'p4cg4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqDwvYnV0dG9uPgogIDwvZGl2PgogIDxkaXYgaWQ9ImxvYWRFcnJvciIgY2xh' +
    'c3M9ImVtcHR5IiBoaWRkZW4+CiAgICA8aDM+4Kay4Ka/4Ka44KeN4Kaf4Ka/4KaCIOCmsuCni+CmoSDgppXgprDgpr4g4Kav4Ka+' +
    '4Kav4Ka84Kao4Ka/PC9oMz4KICAgIDxwPuCmh+CmqOCnjeCmn+CmvuCmsOCmqOCnh+CmnyDgprjgpoLgpq/gp4vgppcg4Kam4KeH' +
    '4KaW4KeHIOCmhuCmrOCmvuCmsCDgpprgp4fgprfgp43gpp/gpr4g4KaV4Kaw4KeB4Kao4KWkPC9wPgogICAgPGJ1dHRvbiBpZD0i' +
    'cmV0cnlCdG4iIGNsYXNzPSJidG4gYnRuLWdyZWVuIGJ0bi1iaWctaW5saW5lIiB0eXBlPSJidXR0b24iPuCmhuCmrOCmvuCmsCDg' +
    'pprgp4fgprfgp43gpp/gpr4g4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgPC9kaXY+CjwvbWFpbj4KCjxkaXYgaWQ9InR5cGVTZWN0' +
    'aW9ucyI+PC9kaXY+Cgo8c2VjdGlvbiBjbGFzcz0icWEtc2VjdGlvbiIgaWQ9InFhU2VjdGlvbiIgYXJpYS1sYWJlbGxlZGJ5PSJx' +
    'YVRpdGxlIj4KICA8ZGl2IGNsYXNzPSJhZHMtaGVhZCI+CiAgICA8aDIgaWQ9InFhVGl0bGUiPvCfkqwg4Kaq4KeN4Kaw4Ka24KeN' +
    '4Kao4KeL4Kak4KeN4Kak4KawPC9oMj4KICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tcmVkIiB0eXBlPSJidXR0b24iIGlkPSJh' +
    'c2tCdG4iPisg4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCmsOCngeCmqDwvYnV0dG9uPgogIDwvZGl2PgogIDxwIGNsYXNzPSJxYS1p' +
    'bnRybyI+4Kav4KeH4KaV4KeL4Kao4KeLIOCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqgg4oCUIOCmruCmvuCmqOCngeCm' +
    'tyDgpongpqTgp43gpqTgprAg4Kam4KeH4Kas4KeHLCDgpobgpq7gpr7gpqbgp4fgprAg4Kaf4Ka/4Kau4KaTIOCmquCnjeCmsOCm' +
    'pOCmv+CmpuCmv+CmqCDgpongpqTgp43gpqTgprAg4Kam4KeH4Kav4Ka84KWkIOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43g' +
    'pqzgprAg4Kay4Ka+4KaX4Kas4KeHIOCmqOCmvuClpDwvcD4KICA8Zm9ybSBpZD0icWFTZWFyY2giIGNsYXNzPSJxYS1zZWFyY2gi' +
    'IHJvbGU9InNlYXJjaCI+CiAgICA8aW5wdXQgaWQ9InFhUSIgdHlwZT0ic2VhcmNoIiBwbGFjZWhvbGRlcj0i4Kaq4KeN4Kaw4Ka2' +
    '4KeN4KaoIOCmluCngeCmgeCmnOCngeCmqOKApiDgpq/gp4fgpq7gpqg6IOCmtuCmv+CmtuCngSDgpqHgpr7gppXgp43gpqTgpr7g' +
    'prAiIGF1dG9jb21wbGV0ZT0ib2ZmIiBlbnRlcmtleWhpbnQ9InNlYXJjaCI+CiAgICA8c2VsZWN0IGlkPSJxYVRvcGljRmlsdGVy' +
    'IiBhcmlhLWxhYmVsPSLgpqzgpr/gprfgpq/gprwiPjwvc2VsZWN0PgogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1ncmVlbiIg' +
    'dHlwZT0ic3VibWl0Ij7gppbgp4HgpoHgppzgp4Hgpqg8L2J1dHRvbj4KICA8L2Zvcm0+CiAgPGRpdiBpZD0icWFMaXN0IiBjbGFz' +
    'cz0icWEtbGlzdCIgYXJpYS1saXZlPSJwb2xpdGUiPjwvZGl2PgogIDxkaXYgaWQ9InFhRW1wdHkiIGNsYXNzPSJlbXB0eSIgaGlk' +
    'ZGVuPgogICAgPGgzPuCmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmqOCnh+CmhzwvaDM+CiAg' +
    'ICA8cD7gpqrgp43gprDgpqXgpq4g4Kaq4KeN4Kaw4Ka24KeN4Kao4Kaf4Ka+IOCmhuCmquCmqOCmv+CmhyDgppXgprDgp4Hgpqgh' +
    'PC9wPgogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1ncmVlbiBidG4tYmlnLWlubGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iYXNr' +
    'QnRuRW1wdHkiPisg4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCmsOCngeCmqDwvYnV0dG9uPgogIDwvZGl2PgogIDxidXR0b24gY2xh' +
    'c3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0icWFNb3JlQnRuIiBoaWRkZW4+4KaG4Kaw4KeLIOCmquCnjeCm' +
    'sOCmtuCnjeCmqCDgpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj4KPC9zZWN0aW9uPgoKCgo8c2VjdGlvbiBjbGFzcz0iZW1lcmdlbmN5' +
    'IiBpZD0iZW1lcmdlbmN5U2VjdGlvbiIgYXJpYS1sYWJlbGxlZGJ5PSJlbWVyZ2VuY3lUaXRsZSI+CiAgPGRpdiBjbGFzcz0iYWRz' +
    'LWhlYWQiPjxoMiBpZD0iZW1lcmdlbmN5VGl0bGUiPvCfmqgg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsDwvaDI+PC9k' +
    'aXY+CiAgPHAgY2xhc3M9InFhLWludHJvIj7gppzgprDgp4HgprDgpr8g4Kaq4KeN4Kaw4Kav4Ka84KeL4Kac4Kao4KeHIOCmuOCm' +
    'sOCmvuCmuOCmsOCmvyDgppXgprIg4KaV4Kaw4KeB4Kao4KWkIOCnr+Cnr+Cnrywg4Ken4Kem4KevLCDgp6fgp6bgp6/gp64g4KaT' +
    'IOCnqeCnqeCnqSDgpqjgpq7gp43gpqzgprDgp4cg4KaV4KayIOCmuOCmruCnjeCmquCnguCmsOCnjeCmoyDgpqvgp43gprDgpr/g' +
    'paQ8L3A+CiAgPGRpdiBjbGFzcz0iZW1lcmdlbmN5LWdyaWQiPgogICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIGlzLW1haW4i' +
    'IGhyZWY9InRlbDo5OTkiPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktbnVtIj7gp6/gp6/gp688L3NwYW4+PHNwYW4gY2xhc3M9ImVt' +
    'ZXJnZW5jeS1sYWJlbCI+4Kac4Ka+4Kak4KeA4Kav4Ka8IOCmnOCmsOCngeCmsOCmvyDgprjgp4fgpqzgpr48L3NwYW4+PHNwYW4g' +
    'Y2xhc3M9ImVtZXJnZW5jeS1zdWIiPuCmquCngeCmsuCmv+CmtiDCtyDgpqvgpr7gpq/gprzgpr7gprAgwrcg4KaF4KeN4Kav4Ka+' +
    '4Kau4KeN4Kas4KeB4Kay4KeH4Kao4KeN4Ka4IOKAlCDgpqvgp43gprDgpr88L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1j' +
    'YWxsIj7wn5OeIOCmleCmsiDgppXgprDgp4Hgpqg8L3NwYW4+PC9hPgogICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIiBocmVm' +
    'PSJ0ZWw6MTAyIj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Ken4Kem4KeoPC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2Vu' +
    'Y3ktbGFiZWwiPuCmq+CmvuCmr+CmvOCmvuCmsCDgprjgpr7gprDgp43gpq3gpr/gprg8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJn' +
    'ZW5jeS1zdWIiPuCmhuCml+CngeCmqCDgprLgpr7gppfgprLgp4c8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1jYWxsIj7w' +
    'n5OeIOCmleCmsiDgppXgprDgp4Hgpqg8L3NwYW4+PC9hPgogICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIiBocmVmPSJ0ZWw6' +
    'MTA5Ij48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Ken4Kem4KevPC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktbGFi' +
    'ZWwiPuCmqOCmvuCmsOCngCDgppMg4Ka24Ka/4Ka24KeBIOCmqOCmv+CmsOCnjeCmr+CmvuCmpOCmqCDgpqrgp43gprDgpqTgpr/g' +
    'prDgp4vgpqc8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1zdWIiPuCmq+CnjeCmsOCmvzwvc3Bhbj48c3BhbiBjbGFzcz0i' +
    'ZW1lcmdlbmN5LWNhbGwiPvCfk54g4KaV4KayIOCmleCmsOCngeCmqDwvc3Bhbj48L2E+CiAgICA8YSBjbGFzcz0iZW1lcmdlbmN5' +
    'LWNhcmQiIGhyZWY9InRlbDoxMDk4Ij48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Ken4Kem4Kev4KeuPC9zcGFuPjxzcGFu' +
    'IGNsYXNzPSJlbWVyZ2VuY3ktbGFiZWwiPuCmtuCmv+CmtuCngSDgprngp4fgprLgp43gpqrgprLgpr7gpofgpqg8L3NwYW4+PHNw' +
    'YW4gY2xhc3M9ImVtZXJnZW5jeS1zdWIiPuCmq+CnjeCmsOCmvzwvc3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LWNhbGwiPvCf' +
    'k54g4KaV4KayIOCmleCmsOCngeCmqDwvc3Bhbj48L2E+CiAgICA8YSBjbGFzcz0iZW1lcmdlbmN5LWNhcmQiIGhyZWY9InRlbDoz' +
    'MzMiPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktbnVtIj7gp6ngp6ngp6k8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1sYWJl' +
    'bCI+4Ka44Kaw4KaV4Ka+4Kaw4Ka/IOCmpOCmpeCnjeCmryDgppMg4Ka44KeH4Kas4Ka+PC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVy' +
    'Z2VuY3ktc3ViIj7gpqvgp43gprDgpr88L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1jYWxsIj7wn5OeIOCmleCmsiDgppXg' +
    'prDgp4Hgpqg8L3NwYW4+PC9hPgogICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIiBocmVmPSJ0ZWw6MTYyNjMiPjxzcGFuIGNs' +
    'YXNzPSJlbWVyZ2VuY3ktbnVtIj7gp6fgp6zgp6jgp6zgp6k8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1sYWJlbCI+4Ka4' +
    '4KeN4Kas4Ka+4Ka44KeN4Kal4KeN4KavIOCmrOCmvuCmpOCmvuCmr+CmvOCmqDwvc3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5' +
    'LXN1YiI+4Kah4Ka+4KaV4KeN4Kak4Ka+4Kaw4KeH4KawIOCmquCmsOCmvuCmruCmsOCnjeCmtjwvc3Bhbj48c3BhbiBjbGFzcz0i' +
    'ZW1lcmdlbmN5LWNhbGwiPvCfk54g4KaV4KayIOCmleCmsOCngeCmqDwvc3Bhbj48L2E+CiAgICA8YSBjbGFzcz0iZW1lcmdlbmN5' +
    'LWNhcmQiIGhyZWY9InRlbDoxNjQzMCI+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1udW0iPuCnp+CnrOCnquCnqeCnpjwvc3Bhbj48' +
    'c3BhbiBjbGFzcz0iZW1lcmdlbmN5LWxhYmVsIj7gprjgprDgppXgpr7gprDgpr8g4KaG4KaH4Kao4Ka/IOCmuOCmueCmvuCmr+Cm' +
    'vOCmpOCmvjwvc3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LXN1YiI+4KaG4KaH4Kao4Ka/IOCmquCmsOCmvuCmruCmsOCnjeCm' +
    'tjwvc3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LWNhbGwiPvCfk54g4KaV4KayIOCmleCmsOCngeCmqDwvc3Bhbj48L2E+CiAg' +
    'PC9kaXY+Cjwvc2VjdGlvbj4KCjxzZWN0aW9uIGNsYXNzPSJob3d0byIgYXJpYS1sYWJlbGxlZGJ5PSJob3d0b1RpdGxlIj4KICA8' +
    'aDIgaWQ9Imhvd3RvVGl0bGUiPuCmleCngOCmreCmvuCmrOCnhyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4Kas4KeH4KaoPzwvaDI+' +
    'CiAgPGRpdiBjbGFzcz0ic3RlcHMiPgogICAgPGRpdiBjbGFzcz0ic3RlcCI+PHNwYW4gY2xhc3M9InN0ZXAtbnVtIj7gp6c8L3Nw' +
    'YW4+PGgzPuCmuOCnh+CmrOCmviDgpqzgp4fgppvgp4cg4Kao4Ka/4KaoPC9oMz48cD7gpq7gpr7gprDgp43gppXgp4fgpp8sIOCm' +
    'muCmvuCmleCmsOCmvywg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqTgpqbgpr7gpqTgpr4sIOCmueCmvuCmsOCm' +
    'vuCmqOCniy3gpqrgpr7gppPgpq/gprzgpr4sIOCmpuCni+CmleCmvuCmqCDgpqjgpr7gppXgpr8g4Kas4Ka+4Ka44Ka+IOCmreCm' +
    'vuCmoeCmvOCmviDigJQg4Kaq4KeN4Kaw4Kal4Kau4KeHIOCmp+CmsOCmqCDgpqzgp4fgppvgp4cg4Kao4Ka/4Kao4KWkPC9wPjwv' +
    'ZGl2PgogICAgPGRpdiBjbGFzcz0ic3RlcCI+PHNwYW4gY2xhc3M9InN0ZXAtbnVtIj7gp6g8L3NwYW4+PGgzPuCmpOCmpeCnjeCm' +
    'ryDgprLgpr/gppbgp4Hgpqg8L2gzPjxwPuCmm+CmrOCmvyAo4Kal4Ka+4KaV4Kay4KeHKSwg4Kam4Ka+4KauL+CmrOCnh+CmpOCm' +
    'qC/gpq3gpr7gpqHgprzgpr4sIOCmoOCmv+CmleCmvuCmqOCmviDgpobgprAg4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCm' +
    'rOCmsCDgpqbgpr/gpqjgpaQ8L3A+PC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJzdGVwIj48c3BhbiBjbGFzcz0ic3RlcC1udW0iPuCn' +
    'qTwvc3Bhbj48aDM+4Ka44Kaw4Ka+4Ka44Kaw4Ka/IOCmq+Cni+CmqCDgpqrgpr7gpqg8L2gzPjxwPuCmhuCml+CnjeCmsOCmueCn' +
    'gCDgpq7gpr7gpqjgp4Hgprcg4Ka44Kaw4Ka+4Ka44Kaw4Ka/IOCmhuCmquCmqOCmvuCmleCnhyDgppXgprIg4Kas4Ka+IOCmueCn' +
    'i+Cmr+CmvOCmvuCmn+CmuOCmheCnjeCmr+CmvuCmqiDgppXgprDgpqzgp4fgpaQ8L3A+PC9kaXY+CiAgPC9kaXY+CiAgPGJ1dHRv' +
    'biBjbGFzcz0iYnRuIGJ0bi1yZWQgYnRuLWJpZy1pbmxpbmUiIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3Q+4KaP4KaW4Kao' +
    '4KaHIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqgg4oCUIOCmq+CnjeCmsOCmvzwvYnV0dG9uPgo8L3NlY3Rpb24+Cgo8c2Vj' +
    'dGlvbiBjbGFzcz0ic2FmZXR5IiBhcmlhLWxhYmVsbGVkYnk9InNhZmV0eVRpdGxlIj4KICA8aDIgaWQ9InNhZmV0eVRpdGxlIj7g' +
    'pqjgpr/gprDgpr7gpqrgpqbgp4cg4Kal4Ka+4KaV4KeB4KaoPC9oMj4KICA8dWw+CiAgICA8bGk+PHN0cm9uZz7gpoXgppfgp43g' +
    'prDgpr/gpq4g4Kaf4Ka+4KaV4Ka+IOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQ8L3N0cm9uZz4g4Kac4Ka/4Kao4Ka/' +
    '4Ka4IOCmueCmvuCmpOCnhyDgpqjgpr4g4Kaq4KeH4Kav4Ka84KeHIOCmrOCmv+CmleCmvuCmti/gpqjgppfgpqbgp4cg4Kaf4Ka+' +
    '4KaV4Ka+IOCmquCmvuCmoOCmvuCmqOCni+CmhyDgprjgpqzgpprgp4fgpq/gprzgp4cg4Kas4Kah4Ka8IOCmquCnjeCmsOCmpOCm' +
    'vuCmsOCmo+CmvuClpDwvbGk+CiAgICA8bGk+4Kac4Kao4Ka44Kau4Ka+4KaX4Kau4KeH4KawIOCmnOCmvuCmr+CmvOCml+CmvuCm' +
    'r+CmvCwg4Kam4Ka/4Kao4KeH4KawIOCmrOCnh+CmsuCmvuCmr+CmvCDgpqbgp4fgppbgpr4g4KaV4Kaw4KeB4Kao4KWkIOCmj+Cm' +
    'leCmviDgpqjgpr/gprDgp43gppzgpqgg4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8IOCmr+CmvuCmrOCnh+CmqCDgpqjgpr7gpaQ8' +
    'L2xpPgogICAgPGxpPuCmnOCmv+CmqOCmv+CmuCDgprngpr7gpqTgp4cg4Kao4Ka/4Kav4Ka84KeHIOCmreCmvuCmsuCniyDgppXg' +
    'prDgp4cg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCnhyDgpqTgpr7gprDgpqrgprAg4Kaf4Ka+4KaV4Ka+IOCmpuCmv+CmqOClpDwv' +
    'bGk+CiAgICA8bGk+4KaV4KeH4KaJIE9UUCDgpqzgpr4g4Kaq4Ka/4KaoIOCmqOCmruCnjeCmrOCmsCDgpprgpr7gpofgprLgp4cg' +
    '4Kam4KeH4Kas4KeH4KaoIOCmqOCmviDigJQg4KaG4Ka44KayIOCmleCnjeCmsOCnh+CmpOCmvi3gpqzgpr/gppXgp43gprDgp4fg' +
    'pqTgpr4g4KaP4KaX4KeB4Kay4KeLIOCmmuCmvuCmr+CmvCDgpqjgpr7gpaQ8L2xpPgogICAgPGxpPuCmuOCmqOCnjeCmpuCnh+Cm' +
    'ueCmnOCmqOCmlSDgpqzgpr/gppzgp43gpp7gpr7gpqrgpqgg4Kam4KeH4KaW4Kay4KeHIOCmrOCmv+CmnOCnjeCmnuCmvuCmquCm' +
    'qOCnh+CmsCDgpq3gpr/gpqTgprDgp4cg4oCc4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmleCmsOCngeCmqOKAnSDgpqzgp4vgpqTg' +
    'pr7gpq7gp4cg4Kac4Ka+4Kao4Ka+4Kao4KWkPC9saT4KICAgIDxsaT48c3Ryb25nPuCmmuCmvuCmleCmsOCmvzo8L3N0cm9uZz4g' +
    '4Kaa4Ka+4KaV4Kaw4Ka/IOCmquCnh+CmpOCnhyDgpobgppfgp4cg4Kaf4Ka+4KaV4Ka+L+Cmq+CmvyDgpprgpr7gpofgprLgp4cg' +
    '4Kam4KeH4Kas4KeH4KaoIOCmqOCmviDigJQg4KaG4Ka44KayIOCmqOCmv+Cmr+CmvOCni+Cml+CmpuCmvuCmpOCmviDgpp/gpr7g' +
    'ppXgpr4g4Kaa4Ka+4Kav4Ka8IOCmqOCmvuClpDwvbGk+CiAgICA8bGk+PHN0cm9uZz7gpqHgpr7gppXgp43gpqTgpr7gprA6PC9z' +
    'dHJvbmc+IOCmmuCnh+CmruCnjeCmrOCmvuCmsOCnhyDgppfgpr/gpq/gprzgp4cg4Kah4Ka+4KaV4KeN4Kak4Ka+4Kaw4KeH4Kaw' +
    'IOCmquCmsOCmv+CmmuCmr+CmvCDgppMg4Kav4KeL4KaX4KeN4Kav4Kak4Ka+IOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4cg4Kao' +
    '4Ka/4Kao4KWkPC9saT4KICAgIDxsaT48c3Ryb25nPuCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr46PC9zdHJvbmc+IOCmrOCm' +
    'vuCmuOCmviDgpqjgpr4g4Kam4KeH4KaW4KeHIOCmheCml+CnjeCmsOCmv+Cmri/gpqzgp4HgppXgpr/gpoIg4Kaf4Ka+4KaV4Ka+' +
    'IOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQ8L2xpPgogICAgPGxpPjxzdHJvbmc+4Kaw4KaV4KeN4KakOjwvc3Ryb25n' +
    'PiDgprDgppXgp43gpqTgp4fgprAg4Kac4Kao4KeN4KavIOCmleCmluCmqOCniyDgpoXgppfgp43gprDgpr/gpq4g4Kaf4Ka+4KaV' +
    '4Ka+IOCmpuCnh+CmrOCnh+CmqCDgpqjgpr7gpaQg4Ka54Ka+4Ka44Kaq4Ka+4Kak4Ka+4Kay4KeHIOCml+Cmv+Cmr+CmvOCnhyDg' +
    'pq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4Kao4KWkPC9saT4KICAgIDxsaT48c3Ryb25nPuCmueCmvuCmsOCmvuCmqOCniy3gpqrg' +
    'pr7gppPgpq/gprzgpr46PC9zdHJvbmc+IOCmnOCmv+CmqOCmv+CmuCDgpqvgp4fgprDgpqQg4Kam4KeH4KaT4Kav4Ka84Ka+4Kaw' +
    'IOCmhuCml+CnhyDgpobgprjgprIg4Kau4Ka+4Kay4Ka/4KaVIOCmleCmv+CmqOCmviDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB' +
    '4Kao4KWkPC9saT4KICA8L3VsPgo8L3NlY3Rpb24+Cgo8c2VjdGlvbiBjbGFzcz0iZmFxIiBpZD0iZmFxIiBhcmlhLWxhYmVsbGVk' +
    'Ynk9ImZhcVRpdGxlIj4KICA8aDIgaWQ9ImZhcVRpdGxlIj7gprjgpr7gpqfgpr7gprDgpqMg4Kaq4KeN4Kaw4Ka24KeN4KaoPC9o' +
    'Mj4KICA8ZGV0YWlscz48c3VtbWFyeT7gpqzgpr/gppzgp43gpp7gpr7gpqrgpqgg4Kam4Ka/4Kak4KeHIOCmleCmvyDgpp/gpr7g' +
    'ppXgpr4g4Kay4Ka+4KaX4KeHPzwvc3VtbWFyeT48cD7gpqjgpr4sIEFwbmFyIFNoZWJhLeCmpOCnhyDgpqrgp4vgprjgp43gpp8g' +
    '4KaV4Kaw4Ka+IOCmuOCmruCnjeCmquCnguCmsOCnjeCmoyDgpqvgp43gprDgpr/gpaQg4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ4Kao' +
    '4KeN4KafIOCmluCni+CmsuCmvuCmsOCmkyDgpqbgprDgppXgpr7gprAg4Kao4KeH4KaH4KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0' +
    'YWlscz48c3VtbWFyeT7gppXgp43gprDgp4fgpqTgpr4g4KaG4Kau4Ka+4KawIOCmuOCmvuCmpeCnhyDgppXgp4Dgpq3gpr7gpqzg' +
    'p4cg4Kav4KeL4KaX4Ka+4Kav4KeL4KaXIOCmleCmsOCmrOCnhz88L3N1bW1hcnk+PHA+4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao' +
    '4KeHIOCmhuCmquCmqOCmvuCmsCDgpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4KawIOCmpeCmvuCmleCmrOCnh+ClpCDg' +
    'ppXgp43gprDgp4fgpqTgpr4g4Ka44Kaw4Ka+4Ka44Kaw4Ka/IOCmleCmsiDgpqzgpr4g4Ka54KeL4Kav4Ka84Ka+4Kaf4Ka44KaF' +
    '4KeN4Kav4Ka+4Kaq4KeHIOCmr+Cni+Cml+CmvuCmr+Cni+CmlyDgppXgprDgpqzgp4fgpaQ8L3A+PC9kZXRhaWxzPgogIDxkZXRh' +
    'aWxzPjxzdW1tYXJ5PuCmnOCmv+CmqOCmv+CmuCDgpqzgpr/gppXgp43gprDgpr8g4Ka54Kav4Ka84KeHIOCml+Cnh+CmsuCnhyDg' +
    'ppXgp4Ag4KaV4Kaw4KasPzwvc3VtbWFyeT48cD7gpqzgpr/gppzgp43gpp7gpr7gpqrgpqgg4Kam4KeH4KaT4Kav4Ka84Ka+4Kaw' +
    'IOCmuOCmruCmr+CmvCDgpqrgpr7gppPgpq/gprzgpr4g4KaX4KeL4Kaq4KaoIOCmleCni+CmoSDgpqbgpr/gpq/gprzgp4cg4Kas' +
    '4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4KeHIOKAnOCmrOCmv+CmleCnjeCmsOCmvyDgprngpq/gprzgp4cg4KaX4KeH4Kab4KeH4oCd' +
    'IOCmsuCmv+CmluCngeCmqCDgpqzgpr4g4Kau4KeB4Kab4KeHIOCmq+Cnh+CmsuCngeCmqOClpDwvcD48L2RldGFpbHM+CiAgPGRl' +
    'dGFpbHM+PHN1bW1hcnk+4KaX4KeL4Kaq4KaoIOCmleCni+CmoSDgprngpr7gprDgpr/gpq/gprzgp4cg4Kar4KeH4Kay4Kay4KeH' +
    'Pzwvc3VtbWFyeT48cD7gppXgp4vgpqEg4KaG4Kau4Kaw4Ka+IOCmq+Cnh+CmsOCmpCDgpqbgpr/gpqTgp4cg4Kaq4Ka+4Kaw4Ka/' +
    'IOCmqOCmviwg4Kak4Ka+4KaHIOCmleCni+CmoeCmn+CmviDgprLgpr/gppbgp4cg4Kaw4Ka+4KaW4KeB4KaoIOCmrOCmviDgprjg' +
    'p43gppXgp43gprDgpr/gpqjgprbgpp8g4Kao4Ka/4Kao4KWkIOCmleCni+CmoSDgppvgpr7gpqHgprzgpr4g4Kas4Ka/4Kac4KeN' +
    '4Kae4Ka+4Kaq4KaoIOCmruCni+Cmm+CmviDgpq/gpr7gpqzgp4cg4Kao4Ka+4KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0YWlscz48' +
    'c3VtbWFyeT7gpqzgpr/gppzgp43gpp7gpr7gpqrgpqgg4KaV4Kak4Kam4Ka/4KaoIOCmpeCmvuCmleCnhz88L3N1bW1hcnk+PHA+' +
    '4Kaq4KeN4Kaw4Kak4Ka/4Kaf4Ka+IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqCDgp6ngp6Yg4Kam4Ka/4KaoIOCmpeCmvuCmleCn' +
    'h+ClpCDgpq7gp4fgpq/gprzgpr7gpqYg4Ka24KeH4Ka3IOCmueCmsuCnhyDgpqzgpr/gppzgp43gpp7gpr7gpqrgpqjgpp/gpr4g' +
    '4Kak4Ka+4Kay4Ka/4KaV4Ka+IOCmpeCnh+CmleCnhyDgprjgprDgp4cg4Kav4Ka+4Kas4KeH4KWkIOCmpOCmluCmqCDgppfgp4vg' +
    'pqrgpqgg4KaV4KeL4KahIOCmpuCmv+Cmr+CmvOCnhyDgpqzgpr/gppzgp43gpp7gpr7gpqrgpqjgpp/gpr4g4KaW4KeB4Kay4KeH' +
    'IOKAnOCmhuCmrOCmvuCmsCDgpqzgpr/gppXgp43gprDgpr/gprAg4Kac4Kao4KeN4KavIOCmpuCmv+CmqOKAnSDgpprgpr7gpqrg' +
    'prLgp4fgpocg4KaG4Kas4Ka+4KawIOCnqeCnpiDgpqbgpr/gpqjgp4fgprAg4Kac4Kao4KeN4KavIOCmmuCmvuCmsuCngSDgprng' +
    'pqzgp4fgpaQg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmrOCmpuCmsuCmvuCmsuCnh+CmkyDgpq7gp4fgpq/gprzgpr7gpqYg' +
    '4Kao4Kak4KeB4KaoIOCmleCmsOCnhyDgprbgp4HgprDgp4Eg4Ka54Kav4Ka84KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0YWlscz48' +
    'c3VtbWFyeT7gpqvgp4vgpqjgp4cg4KaF4KeN4Kav4Ka+4Kaq4KeH4KawIOCmruCmpOCniyDgprDgpr7gppbgpr4g4Kav4Ka+4Kas' +
    '4KeHPzwvc3VtbWFyeT48cD7gprngp43gpq/gpr7gpoHgpaQg4Kas4KeN4Kaw4Ka+4KaJ4Kac4Ka+4Kaw4KeH4KawIOCmruCnh+Cm' +
    'qOCngSDgpqXgp4fgppXgp4cg4oCcQWRkIHRvIEhvbWUgc2NyZWVu4oCdIC8g4oCc4Ka54KeL4KauIOCmuOCnjeCmleCnjeCmsOCm' +
    'v+CmqOCnhyDgpq/gp4vgppcg4KaV4Kaw4KeB4Kao4oCdIOCmmuCmvuCmquCmsuCnh+CmhyBBcG5hciBTaGViYS3gprAg4KaG4KaH' +
    '4KaV4KaoIOCmq+Cni+CmqOCnhyDgpoXgp43gpq/gpr7gpqrgp4fgprAg4Kau4Kak4KeLIOCmpeCmvuCmleCmrOCnh+ClpDwvcD48' +
    'L2RldGFpbHM+CiAgPGRldGFpbHM+PHN1bW1hcnk+4KaV4KeL4KaoIOCmnOCnh+CmsuCmvuCmsCDgpqzgpr/gppzgp43gpp7gpr7g' +
    'pqrgpqgg4Kam4KeH4KaT4Kav4Ka84Ka+IOCmr+CmvuCmrOCnhz88L3N1bW1hcnk+PHA+4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka2' +
    '4KeH4KawIOCnrOCnqiDgppzgp4fgprLgpr7gprAg4Kav4KeH4KaV4KeL4Kao4KeLIOCmnOCmvuCmr+CmvOCml+CmviDgpqXgp4fg' +
    'ppXgp4cg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCnh+Cmk+Cmr+CmvOCmviDgpq/gpr7gpqzgp4fgpaQ8L3A+PC9kZXRh' +
    'aWxzPgogIDxkZXRhaWxzPjxzdW1tYXJ5PuCmoeCmvuCmleCnjeCmpOCmvuCmsC/gpqbgp4vgppXgpr7gpqjgp4fgprAg4Kak4Kal' +
    '4KeN4KavIOCmleCngOCmreCmvuCmrOCnhyDgpq/gp4vgppcg4KaV4Kaw4KasPzwvc3VtbWFyeT48cD7igJwrIOCmquCni+CmuOCn' +
    'jeCmnyDgppXgprDgp4HgpqjigJ0g4Kaa4KeH4Kaq4KeHIOCmoeCmvuCmleCnjeCmpOCmvuCmsCDgpqzgpr4g4Kas4KeN4Kav4Kas' +
    '4Ka44Ka+L+CmpuCni+CmleCmvuCmqCDgpqzgp4fgppvgp4cg4Kao4Ka/4KaoLCDgpqjgpr7gpq4t4Kag4Ka/4KaV4Ka+4Kao4Ka+' +
    'LeCmruCni+CmrOCmvuCmh+CmsiDgprLgpr/gppbgprLgp4fgpocg4Kak4Ka+4Kay4Ka/4KaV4Ka+4Kav4Ka8IOCmieCmoOCmrOCn' +
    'h+ClpCDgprjgpq7gp43gpqrgp4LgprDgp43gpqMg4Kar4KeN4Kaw4Ka/4KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0YWlscz48c3Vt' +
    'bWFyeT7gpprgpr7gppXgprDgpr/gprAg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCmv+CmpOCnhyDgpp/gpr7gppXgpr4g' +
    '4Kay4Ka+4KaX4KeHPzwvc3VtbWFyeT48cD7gpqjgpr4sIOCmmuCmvuCmleCmsOCmv+CmsCDgpqzgpr/gppzgp43gpp7gpr7gpqrg' +
    'pqjgppMg4Kar4KeN4Kaw4Ka/4KWkIOCmpOCmrOCnhyDgpprgpr7gppXgprDgpr/gpqrgp43gprDgpr7gprDgp43gpqXgp4DgprAg' +
    '4KaV4Ka+4Kab4KeHIOCmleCmluCmqOCniyDgpp/gpr7gppXgpr4g4Kaa4Ka+4KaH4Kas4KeH4KaoIOCmqOCmvuClpDwvcD48L2Rl' +
    'dGFpbHM+Cjwvc2VjdGlvbj4KCjxmb290ZXI+CiAgPGltZyBzcmM9Ii9pbWcvbG9nby5wbmc/dj0xMCIgYWx0PSIiIHdpZHRoPSI1' +
    'NCIgaGVpZ2h0PSI1NCIgY2xhc3M9ImZvb3Rlci1sb2dvIj4KICA8cCBjbGFzcz0iZm9vdGVyLW5hbWUiPkFwbmFyIFNoZWJhPC9w' +
    'PgogIDxwPuCmrOCmvuCmguCmsuCmvuCmpuCnh+CmtuCnh+CmsCDgprjgpqwg4Ka44KeH4Kas4Ka+IOCmj+CmlSDgppzgpr7gpq/g' +
    'przgppfgpr7gpq/gprzgpaQ8YnI+4Kau4Ka+4Kaw4KeN4KaV4KeH4KafIMK3IOCmmuCmvuCmleCmsOCmvyDCtyDgpqHgpr7gppXg' +
    'p43gpqTgpr7gprAgwrcg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+IMK3IOCmueCmvuCmsOCmvuCmqOCniy3gpqrgpr7gppPgpq/g' +
    'przgpr4gwrcg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCDCtyDgpqzgp43gpq/gpqzgprjgpr4gwrcg4Kas4Ka+4Ka4' +
    '4Ka+IOCmreCmvuCmoeCmvOCmvjwvcD4KICA8cCBjbGFzcz0ic21hbGwiPuCmsuCnh+CmqOCmpuCnh+CmqCDgppMg4Kav4KeL4KaX' +
    '4Ka+4Kav4KeL4KaX4KeH4KawIOCmpuCmvuCmr+CmvOCmv+CmpOCnjeCmrCDgpqbgp4Hgpocg4Kaq4KaV4KeN4Ka34KeH4KawIOCm' +
    'qOCmv+CmnOCnh+CmsOClpCDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmuOCmv+CmpuCnjeCmp+CmvuCmqOCnjeCmpCDgpqjg' +
    'pr/gpqjgpaQg4KaF4KaX4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWkPC9w' +
    'PgogIDxwIGNsYXNzPSJzbWFsbCI+PGEgaHJlZj0iL3ByaXZhY3kiIHN0eWxlPSJjb2xvcjojZmZmIj7gppfgp4vgpqrgpqjgp4Dg' +
    'pq/gprzgpqTgpr4g4Kao4KeA4Kak4Ka/PC9hPiDCtyA8YSBocmVmPSIvdGVybXMiIHN0eWxlPSJjb2xvcjojZmZmIj7gpqzgp43g' +
    'pq/gpqzgprngpr7gprDgp4fgprAg4Ka24Kaw4KeN4KakPC9hPjwvcD4KPC9mb290ZXI+Cgo8bmF2IGNsYXNzPSJib3R0b20tbmF2' +
    'IiBhcmlhLWxhYmVsPSLgpq7gp4vgpqzgpr7gpofgprIg4Kau4KeH4Kao4KeBIj4KICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgZGF0' +
    'YS1uYXY9ImhvbWUiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn4+gPC9zcGFuPuCmueCni+CmrjwvYnV0dG9uPgogIDxidXR0' +
    'b24gdHlwZT0iYnV0dG9uIiBkYXRhLW5hdj0ibGlzdGluZ3MiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7ilqY8L3NwYW4+4Kay' +
    '4Ka/4Ka44KeN4Kaf4Ka/4KaCPC9idXR0b24+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJib3R0b20tcG9zdCIgZGF0' +
    'YS1vcGVuLXBvc3QgYXJpYS1sYWJlbD0i4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqCI+PHNwYW4gYXJpYS1oaWRkZW49InRy' +
    'dWUiPis8L3NwYW4+PHNtYWxsPuCmquCni+CmuOCnjeCmnzwvc21hbGw+PC9idXR0b24+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24i' +
    'IGRhdGEtbmF2PSJmYXYiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7inaQ8L3NwYW4+4Kaq4Kab4Kao4KeN4KamPC9idXR0b24+' +
    'CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtbmF2PSJtb3JlIj48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+4piwPC9zcGFu' +
    'PuCmhuCmsOCnizwvYnV0dG9uPgo8L25hdj4KCjwhLS0g4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4KeH4KawIOCmrOCmv+CmuOCn' +
    'jeCmpOCmvuCmsOCmv+CmpCAtLT4KPGRpdiBpZD0iZGV0YWlsTW9kYWwiIGNsYXNzPSJtb2RhbCIgaGlkZGVuIHJvbGU9ImRpYWxv' +
    'ZyIgYXJpYS1tb2RhbD0idHJ1ZSIgYXJpYS1sYWJlbD0i4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4KeH4KawIOCmrOCmv+CmuOCn' +
    'jeCmpOCmvuCmsOCmv+CmpCI+CiAgPGRpdiBjbGFzcz0ibW9kYWwtY2FyZCI+CiAgICA8YnV0dG9uIGNsYXNzPSJtb2RhbC1jbG9z' +
    'ZSIgdHlwZT0iYnV0dG9uIiBkYXRhLWNsb3NlIGFyaWEtbGFiZWw9IuCmrOCmqOCnjeCmpyDgppXgprDgp4HgpqgiPuKclTwvYnV0' +
    'dG9uPgogICAgPGRpdiBpZD0iZGV0YWlsQm9keSI+PC9kaXY+CiAgPC9kaXY+CjwvZGl2PgoKPCEtLSDgpqzgpr/gppzgp43gpp7g' +
    'pr7gpqrgpqgg4Kaq4KeL4Ka44KeN4KafIC8g4KaP4Kah4Ka/4Kaf4KeH4KawIOCmq+CmsOCnjeCmriAtLT4KPGRpdiBpZD0icG9z' +
    'dE1vZGFsIiBjbGFzcz0ibW9kYWwiIGhpZGRlbiByb2xlPSJkaWFsb2ciIGFyaWEtbW9kYWw9InRydWUiIGFyaWEtbGFiZWw9IuCm' +
    'rOCmv+CmnOCnjeCmnuCmvuCmquCmqCDgpqbgpr/gpqgiPgogIDxkaXYgY2xhc3M9Im1vZGFsLWNhcmQiPgogICAgPGJ1dHRvbiBj' +
    'bGFzcz0ibW9kYWwtY2xvc2UiIHR5cGU9ImJ1dHRvbiIgZGF0YS1jbG9zZSBhcmlhLWxhYmVsPSLgpqzgpqjgp43gpqcg4KaV4Kaw' +
    '4KeB4KaoIj7inJU8L2J1dHRvbj4KICAgIDxoMiBpZD0icG9zdFRpdGxlIj7gpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoPC9o' +
    'Mj4KICAgIDxwIGNsYXNzPSJoaW50IiBpZD0icG9zdFN1YiI+4Ka44Kau4KeN4Kaq4KeC4Kaw4KeN4KajIOCmq+CnjeCmsOCmv+Cl' +
    'pCDgpoXgp43gpq/gpr7gppXgpr7gpongpqjgp43gpp8g4Kay4Ka+4KaX4Kas4KeHIOCmqOCmvuClpDwvcD4KICAgIDxmb3JtIGlk' +
    'PSJwb3N0Rm9ybSIgbm92YWxpZGF0ZT4KICAgICAgPGZpZWxkc2V0IGNsYXNzPSJ0eXBlLWNob29zZXIiIGlkPSJ0eXBlQ2hvb3Nl' +
    'ciI+CiAgICAgICAgPGxlZ2VuZD7gppXgp4Ag4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCmrOCnh+CmqD8gKjwvbGVnZW5kPgogICAg' +
    'ICAgIDxkaXYgY2xhc3M9InR5cGUtZ3JpZCIgaWQ9InR5cGVHcmlkIj48L2Rpdj4KICAgICAgPC9maWVsZHNldD4KICAgICAgPGxh' +
    'YmVsPjxzcGFuIGlkPSJwaG90b0xhYmVsIj7gppvgpqzgpr8gKOCmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgp6rgpp/gpr4sIOCm' +
    'qOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKTwvc3Bhbj4KICAgICAgICA8aW5wdXQgaWQ9InBob3RvcyIgdHlwZT0i' +
    'ZmlsZSIgYWNjZXB0PSJpbWFnZS9qcGVnLGltYWdlL3BuZyxpbWFnZS93ZWJwIiBtdWx0aXBsZT4KICAgICAgICA8c3BhbiBjbGFz' +
    'cz0iaGludCI+4Kat4Ka+4Kay4KeLIOCmm+CmrOCmvyDgpqbgpr/gprLgp4cg4Kau4Ka+4Kao4KeB4Ka3IOCmrOCnh+CmtuCmvyDg' +
    'pobgppfgp43gprDgprngp4Ag4Ka54Kav4Ka84KWkIOCmrOCmoeCmvCDgppvgpqzgpr8g4Kao4Ka/4Kac4KeHIOCmpeCnh+CmleCn' +
    'h+CmhyDgppvgp4vgpp8g4Ka54Kav4Ka84KeHIOCmr+CmvuCmrOCnh+ClpDwvc3Bhbj4KICAgICAgPC9sYWJlbD4KICAgICAgPGRp' +
    'diBpZD0icGhvdG9QcmV2aWV3IiBjbGFzcz0icGhvdG8tcHJldmlldyI+PC9kaXY+CiAgICAgIDxsYWJlbCBpZD0idGl0bGVGaWVs' +
    'ZCI+PHNwYW4gaWQ9InRpdGxlTGFiZWwiPuCmnOCmv+CmqOCmv+CmuOCnh+CmsCDgpqjgpr7gpq4gKjwvc3Bhbj4KICAgICAgICA8' +
    'aW5wdXQgbmFtZT0idGl0bGUiIHJlcXVpcmVkIG1heGxlbmd0aD0iOTAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IFNhbXN1' +
    'bmcgR2FsYXh5IEE1MiDgpq7gp4vgpqzgpr7gpofgprIiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgPC9sYWJlbD4KICAgICAg' +
    'PGxhYmVsIGlkPSJvcmdGaWVsZCIgaGlkZGVuPjxzcGFuIGlkPSJvcmdMYWJlbCI+4Kaq4KeN4Kaw4Kak4Ka/4Ka34KeN4Kag4Ka+' +
    '4KaoL+CmmuCnh+CmruCnjeCmrOCmvuCmsOCnh+CmsCDgpqjgpr7gpq48L3NwYW4+CiAgICAgICAgPGlucHV0IG5hbWU9Im9yZyIg' +
    'bWF4bGVuZ3RoPSI5MCIgcGxhY2Vob2xkZXI9IiIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICA8L2xhYmVsPgogICAgICA8ZGl2' +
    'IGNsYXNzPSJyb3ciPgogICAgICAgIDxsYWJlbD48c3BhbiBpZD0iY2F0ZWdvcnlMYWJlbCI+4KaV4KeN4Kav4Ka+4Kaf4Ka+4KaX' +
    '4Kaw4Ka/ICo8L3NwYW4+CiAgICAgICAgICA8c2VsZWN0IG5hbWU9ImNhdGVnb3J5IiBpZD0iY2F0ZWdvcnlJbnB1dCIgcmVxdWly' +
    'ZWQ+PC9zZWxlY3Q+CiAgICAgICAgPC9sYWJlbD4KICAgICAgICA8bGFiZWwgaWQ9ImNvbmRpdGlvbkZpZWxkIj7gppzgpr/gpqjg' +
    'pr/gprjgp4fgprAg4KaF4Kas4Ka44KeN4Kal4Ka+ICoKICAgICAgICAgIDxzZWxlY3QgbmFtZT0iY29uZGl0aW9uIiBpZD0iY29u' +
    'ZGl0aW9uSW5wdXQiPjwvc2VsZWN0PgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsIGlkPSJ2aXNpdGluZ0ZpZWxkIiBo' +
    'aWRkZW4+4Kaw4KeL4KaX4KeAIOCmpuCnh+CmluCmvuCmsCDgprjgpq7gpq/gprwKICAgICAgICAgIDxpbnB1dCBuYW1lPSJ2aXNp' +
    'dGluZ1RpbWUiIG1heGxlbmd0aD0iOTAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCmtuCmqOCmv+KAk+CmrOCng+CmueCm' +
    'gywg4Kas4Ka/4KaV4Ka+4KayIOCnq+Cmn+CmvuKAk+CmsOCmvuCmpCDgp6/gpp/gpr4iIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAg' +
    'ICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJlbCBpZD0icm9vbXNGaWVsZCIgaGlkZGVuPuCmsOCngeCmri/gpqzgpr7gpqXgprDg' +
    'p4Hgpq4KICAgICAgICAgIDxpbnB1dCBuYW1lPSJyb29tcyIgbWF4bGVuZ3RoPSIzMCIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCm' +
    'qDog4KepIOCmsOCngeCmriwg4KeoIOCmrOCmvuCmpSIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICAgIDwvbGFiZWw+CiAgICAg' +
    'ICAgPGxhYmVsIGlkPSJsYXN0RG9uYXRpb25GaWVsZCIgaGlkZGVuPuCmtuCnh+CmtyDgprDgppXgp43gpqQg4Kam4KeH4KaT4Kav' +
    '4Ka84Ka+4KawIOCmpOCmvuCmsOCmv+CmliAo4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4cpCiAgICAgICAgICA8' +
    'aW5wdXQgbmFtZT0ibGFzdERvbmF0aW9uIiB0eXBlPSJkYXRlIj4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJlbCBpZD0i' +
    'ZXZlbnREYXRlRmllbGQiIGhpZGRlbj7gprngpr7gprDgpr7gpqjgp4sv4Kaq4Ka+4KaT4Kav4Ka84Ka+4KawIOCmpOCmvuCmsOCm' +
    'v+CmliAo4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4cpCiAgICAgICAgICA8aW5wdXQgbmFtZT0iZXZlbnREYXRl' +
    'IiB0eXBlPSJkYXRlIj4KICAgICAgICA8L2xhYmVsPgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0icm93Ij4KICAgICAg' +
    'ICA8bGFiZWwgaWQ9InByaWNlRmllbGQiPjxzcGFuIGlkPSJwcmljZUxhYmVsIj7gpqbgpr7gpq4gKOCmn+CmvuCmleCmvikgKjwv' +
    'c3Bhbj4KICAgICAgICAgIDxpbnB1dCBuYW1lPSJwcmljZSIgaW5wdXRtb2RlPSJudW1lcmljIiBwbGFjZWhvbGRlcj0i4Kav4KeH' +
    '4Kau4KaoOiDgp6fgp67gp6bgp6bgp6YiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJl' +
    'bCBpZD0ic2FsYXJ5TWF4RmllbGQiIGhpZGRlbj7gprjgprDgp43gpqzgp4vgpprgp43gppog4Kas4KeH4Kak4KaoICjgpp/gpr7g' +
    'ppXgpr4pCiAgICAgICAgICA8aW5wdXQgbmFtZT0ic2FsYXJ5TWF4IiBpbnB1dG1vZGU9Im51bWVyaWMiIHBsYWNlaG9sZGVyPSLg' +
    'pq/gp4fgpq7gpqg6IOCnqOCnq+CnpuCnpuCnpiIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAg' +
    'PGxhYmVsIGNsYXNzPSJjaGVjayIgaWQ9Im5lZ290aWFibGVGaWVsZCI+CiAgICAgICAgICA8aW5wdXQgbmFtZT0ibmVnb3RpYWJs' +
    'ZSIgdHlwZT0iY2hlY2tib3giPiA8c3BhbiBpZD0ibmVnb3RpYWJsZUxhYmVsIj7gpqbgpr7gpq4g4KaG4Kay4KeL4Kaa4Kao4Ka+' +
    'IOCmleCmsOCmviDgpq/gpr7gpqzgp4c8L3NwYW4+CiAgICAgICAgPC9sYWJlbD4KICAgICAgPC9kaXY+CiAgICAgIDxsYWJlbD7g' +
    'pqzgpr/gprjgp43gpqTgpr7gprDgpr/gpqQg4Kas4Ka/4Kas4Kaw4KajCiAgICAgICAgPHRleHRhcmVhIG5hbWU9ImRlc2NyaXB0' +
    'aW9uIiByb3dzPSI0IiBtYXhsZW5ndGg9IjIwMDAiIHBsYWNlaG9sZGVyPSLgpqzgpr/gprjgp43gpqTgpr7gprDgpr/gpqQg4Kay' +
    '4Ka/4KaW4KeB4KaoIOKAlCDgpq7gpr7gpqjgp4Hgprcg4Kav4KakIOCmnOCmvuCmqOCmrOCnhywg4Kak4KakIOCmhuCml+CnjeCm' +
    'sOCmueCngCDgprngpqzgp4fgpaQiPjwvdGV4dGFyZWE+CiAgICAgIDwvbGFiZWw+CiAgICAgIDxkaXYgY2xhc3M9InJvdyI+CiAg' +
    'ICAgICAgPGxhYmVsPuCmnOCnh+CmsuCmviAqCiAgICAgICAgICA8c2VsZWN0IG5hbWU9ImRpc3RyaWN0IiBpZD0iZGlzdHJpY3RJ' +
    'bnB1dCIgcmVxdWlyZWQ+PC9zZWxlY3Q+CiAgICAgICAgPC9sYWJlbD4KICAgICAgICA8bGFiZWw+PHNwYW4gaWQ9ImFyZWFMYWJl' +
    'bCI+4KaP4Kay4Ka+4KaV4Ka+IC8g4Kag4Ka/4KaV4Ka+4Kao4Ka+ICo8L3NwYW4+CiAgICAgICAgICA8aW5wdXQgbmFtZT0iYXJl' +
    'YSIgcmVxdWlyZWQgbWF4bGVuZ3RoPSIxNjAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCmruCmv+CmsOCmquCngeCmsCDg' +
    'p6fgp6YiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgICA8L2xhYmVsPgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0i' +
    'cm93Ij4KICAgICAgICA8bGFiZWw+PHNwYW4gaWQ9InNlbGxlckxhYmVsIj7gpobgpqrgpqjgpr7gprAg4Kao4Ka+4KauICo8L3Nw' +
    'YW4+CiAgICAgICAgICA8aW5wdXQgbmFtZT0ic2VsbGVyTmFtZSIgcmVxdWlyZWQgbWF4bGVuZ3RoPSI2MCIgcGxhY2Vob2xkZXI9' +
    'IuCmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4iIGF1dG9jb21wbGV0ZT0ibmFtZSI+CiAgICAgICAgPC9sYWJlbD4KICAgICAgICA8' +
    'bGFiZWw+4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsCAqCiAgICAgICAgICA8aW5wdXQgbmFtZT0ibW9iaWxlIiBy' +
    'ZXF1aXJlZCBpbnB1dG1vZGU9InRlbCIgcGxhY2Vob2xkZXI9IjAxWFhYWFhYWFhYIiBhdXRvY29tcGxldGU9InRlbCI+CiAgICAg' +
    'ICAgICA8c3BhbiBjbGFzcz0iaGludCI+4KaP4KaHIOCmqOCmruCnjeCmrOCmsOCnhyDgpq7gpr7gpqjgp4Hgprcg4KaV4KayIOCm' +
    'leCmsOCmrOCnh+ClpDwvc3Bhbj4KICAgICAgICA8L2xhYmVsPgogICAgICA8L2Rpdj4KICAgICAgPGlucHV0IG5hbWU9IndlYnNp' +
    'dGUiIHR5cGU9InRleHQiIHRhYmluZGV4PSItMSIgYXV0b2NvbXBsZXRlPSJvZmYiIGNsYXNzPSJob25leXBvdCIgYXJpYS1oaWRk' +
    'ZW49InRydWUiPgogICAgICA8cCBpZD0icG9zdEVycm9yIiBjbGFzcz0iZXJyb3IiIHJvbGU9ImFsZXJ0IiBoaWRkZW4+PC9wPgog' +
    'ICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdyZWVuIGJ0bi1iaWciIHR5cGU9InN1Ym1pdCIgaWQ9InBvc3RTdWJtaXQiPuCm' +
    'quCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgIDwvZm9ybT4KICAgIDxkaXYgaWQ9InBvc3RTdWNjZXNzIiBo' +
    'aWRkZW4+CiAgICAgIDxkaXYgY2xhc3M9InN1Y2Nlc3MtYXJ0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+4pyTPC9kaXY+CiAgICAgIDxo' +
    'Mz7gpqrgp4vgprjgp43gpp8g4Ka54Kav4Ka84KeH4Kab4KeHITwvaDM+CiAgICAgIDxwPuCmhuCmquCmqOCmvuCmsCDgppfgp4vg' +
    'pqrgpqgg4KaV4KeL4KahPC9wPgogICAgICA8cCBjbGFzcz0ic2VjcmV0LWNvZGUiIGlkPSJzZWNyZXRDb2RlIj48L3A+CiAgICAg' +
    'IDxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iY29weUNvZGVCdG4iPuCmleCni+CmoSDg' +
    'ppXgpqrgpr8g4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAgIDxwIGNsYXNzPSJoaW50IHdhcm4iPuKaoO+4jyDgpo/gpocg4KaV' +
    '4KeL4Kah4Kaf4Ka+IOCmj+CmluCmqOCmhyDgprLgpr/gppbgp4cg4Kaw4Ka+4KaW4KeB4KaoIOCmrOCmviDgprjgp43gppXgp43g' +
    'prDgpr/gpqjgprbgpp8g4Kao4Ka/4Kao4KWkIOCmquCni+CmuOCnjeCmnyDgpqzgpqbgprLgpr7gpqTgp4csIOCmtuCnh+CmtyDg' +
    'prngprLgp4cg4Kas4Kao4KeN4KanIOCmleCmsOCmpOCnhyDgpqzgpr4g4Kau4KeB4Kab4Kak4KeHIOCmj+CmhyDgppXgp4vgpqEg' +
    '4Kay4Ka+4KaX4Kas4KeH4KWkIOCmleCni+CmoSDgprngpr7gprDgpr7gprLgp4cg4KaG4Kau4Kaw4Ka+IOCmq+Cnh+CmsOCmpCDg' +
    'pqbgpr/gpqTgp4cg4Kaq4Ka+4Kaw4KasIOCmqOCmvuClpDwvcD4KICAgICAgPGRpdiBjbGFzcz0ic3VjY2Vzcy1hY3Rpb25zIj4K' +
    'ICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdyZWVuIiB0eXBlPSJidXR0b24iIGlkPSJ2aWV3TXlBZEJ0biI+4KaG4Kau' +
    '4Ka+4KawIOCmquCni+CmuOCnjeCmnyDgpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4g' +
    'YnRuLW91dGxpbmUiIHR5cGU9ImJ1dHRvbiIgaWQ9InNoYXJlTXlBZEJ0biI+4Ka24KeH4Kav4Ka84Ka+4KawIOCmleCmsOCngeCm' +
    'qDwvYnV0dG9uPgogICAgICA8L2Rpdj4KICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1naG9zdC1kYXJrIiB0eXBlPSJidXR0' +
    'b24iIGRhdGEtY2xvc2U+4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqDwvYnV0dG9uPgogICAgPC9kaXY+CiAgPC9kaXY+CjwvZGl2' +
    'PgoKCjwhLS0g4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCmsOCmviAtLT4KPGRpdiBpZD0iYXNrTW9kYWwiIGNsYXNzPSJtb2RhbCIg' +
    'aGlkZGVuIHJvbGU9ImRpYWxvZyIgYXJpYS1tb2RhbD0idHJ1ZSIgYXJpYS1sYWJlbD0i4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCm' +
    'sOCngeCmqCI+CiAgPGRpdiBjbGFzcz0ibW9kYWwtY2FyZCI+CiAgICA8YnV0dG9uIGNsYXNzPSJtb2RhbC1jbG9zZSIgdHlwZT0i' +
    'YnV0dG9uIiBkYXRhLWNsb3NlIGFyaWEtbGFiZWw9IuCmrOCmqOCnjeCmpyDgppXgprDgp4HgpqgiPuKclTwvYnV0dG9uPgogICAg' +
    'PGgyPuCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqg8L2gyPgogICAgPHAgY2xhc3M9ImhpbnQiPuCmuOCmruCnjeCmquCn' +
    'guCmsOCnjeCmoyDgpqvgp43gprDgpr/gpaQg4Kao4Ka+4KauIOCmhuCmsCDgpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas' +
    '4KawIOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeH4KWkPC9wPgogICAgPGZvcm0gaWQ9ImFza0Zvcm0iIG5vdmFs' +
    'aWRhdGU+CiAgICAgIDxsYWJlbD7gpobgpqrgpqjgpr7gprAg4Kaq4KeN4Kaw4Ka24KeN4KaoICoKICAgICAgICA8aW5wdXQgbmFt' +
    'ZT0idGl0bGUiIHJlcXVpcmVkIG1heGxlbmd0aD0iMTQwIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgpprgpp/gp43gpp/g' +
    'ppfgp43gprDgpr7gpq7gp4cg4Kat4Ka+4Kay4KeLIOCmtuCmv+CmtuCngSDgpqHgpr7gppXgp43gpqTgpr7gprAg4KaV4KeL4Kal' +
    '4Ka+4Kav4Ka8IOCmquCmvuCmrD8iIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgPC9sYWJlbD4KICAgICAgPGxhYmVsPuCmrOCm' +
    'v+CmuOCnjeCmpOCmvuCmsOCmv+CmpCAo4Kal4Ka+4KaV4Kay4KeHKQogICAgICAgIDx0ZXh0YXJlYSBuYW1lPSJkZXRhaWxzIiBy' +
    'b3dzPSI0IiBtYXhsZW5ndGg9IjIwMDAiIHBsYWNlaG9sZGVyPSLgpobgprDgp4sg4KaV4Ka/4Kab4KeBIOCmnOCmvuCmqOCmvuCm' +
    'suCnhyDgpongpqTgp43gpqTgprAg4Kaq4KeH4Kak4KeHIOCmuOCngeCmrOCmv+Cmp+CmviDgprngpqzgp4fgpaQiPjwvdGV4dGFy' +
    'ZWE+CiAgICAgIDwvbGFiZWw+CiAgICAgIDxkaXYgY2xhc3M9InJvdyI+CiAgICAgICAgPGxhYmVsPuCmrOCmv+Cmt+Cmr+CmvCAq' +
    'CiAgICAgICAgICA8c2VsZWN0IG5hbWU9InRvcGljIiBpZD0icWFUb3BpY0lucHV0IiByZXF1aXJlZD48L3NlbGVjdD4KICAgICAg' +
    'ICA8L2xhYmVsPgogICAgICAgIDxsYWJlbD7gppzgp4fgprLgpr4gKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeH' +
    'KQogICAgICAgICAgPHNlbGVjdCBuYW1lPSJkaXN0cmljdCIgaWQ9InFhRGlzdHJpY3RJbnB1dCI+PC9zZWxlY3Q+CiAgICAgICAg' +
    'PC9sYWJlbD4KICAgICAgPC9kaXY+CiAgICAgIDxsYWJlbD7gpobgpqrgpqjgpr7gprAg4Kao4Ka+4KauIC8g4Kah4Ka+4KaV4Kao' +
    '4Ka+4KauICjgpqjgpr4g4Kam4Ka/4Kay4KeH4KaTIOCmmuCmsuCmrOCnhykKICAgICAgICA8aW5wdXQgbmFtZT0iYXNrZXJOYW1l' +
    'IiBtYXhsZW5ndGg9IjYwIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgprDgprngpr/gpq4iIGF1dG9jb21wbGV0ZT0ib2Zm' +
    'Ij4KICAgICAgPC9sYWJlbD4KICAgICAgPGlucHV0IG5hbWU9IndlYnNpdGUiIHR5cGU9InRleHQiIHRhYmluZGV4PSItMSIgYXV0' +
    'b2NvbXBsZXRlPSJvZmYiIGNsYXNzPSJob25leXBvdCIgYXJpYS1oaWRkZW49InRydWUiPgogICAgICA8cCBpZD0iYXNrRXJyb3Ii' +
    'IGNsYXNzPSJlcnJvciIgcm9sZT0iYWxlcnQiIGhpZGRlbj48L3A+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4g' +
    'YnRuLWJpZyIgdHlwZT0ic3VibWl0IiBpZD0iYXNrU3VibWl0Ij7gpqrgp43gprDgprbgp43gpqgg4Kaq4Ka+4Kag4Ka+4KaoPC9i' +
    'dXR0b24+CiAgICA8L2Zvcm0+CiAgICA8ZGl2IGlkPSJhc2tTdWNjZXNzIiBoaWRkZW4+CiAgICAgIDxkaXYgY2xhc3M9InN1Y2Nl' +
    'c3MtYXJ0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+4pyTPC9kaXY+CiAgICAgIDxoMz7gpqrgp43gprDgprbgp43gpqgg4Kaq4Ka+4Kag' +
    '4Ka+4Kao4KeLIOCmueCmr+CmvOCnh+Cmm+CnhyE8L2gzPgogICAgICA8cD7gpobgpqrgpqjgpr7gprAg4KaX4KeL4Kaq4KaoIOCm' +
    'leCni+CmoTwvcD4KICAgICAgPHAgY2xhc3M9InNlY3JldC1jb2RlIiBpZD0icWFTZWNyZXRDb2RlIj48L3A+CiAgICAgIDxidXR0' +
    'b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iY29weVFhQ29kZUJ0biI+4KaV4KeL4KahIOCmleCm' +
    'quCmvyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgPHAgY2xhc3M9ImhpbnQgd2FybiI+4pqg77iPIOCmquCnjeCmsOCmtuCn' +
    'jeCmqCDgpq7gp4HgppvgpqTgp4cg4Kaa4Ka+4KaH4Kay4KeHIOCmj+CmhyDgppXgp4vgpqEg4Kay4Ka+4KaX4Kas4KeH4KWkIOCm' +
    'suCmv+CmluCnhyDgprDgpr7gppbgp4Hgpqgg4Kas4Ka+IOCmuOCnjeCmleCnjeCmsOCmv+CmqOCmtuCmnyDgpqjgpr/gpqjgpaQ8' +
    'L3A+CiAgICAgIDxkaXYgY2xhc3M9InN1Y2Nlc3MtYWN0aW9ucyI+CiAgICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1ncmVl' +
    'biIgdHlwZT0iYnV0dG9uIiBpZD0idmlld015UXVlc3Rpb25CdG4iPuCmhuCmruCmvuCmsCDgpqrgp43gprDgprbgp43gpqgg4Kam' +
    '4KeH4KaW4KeB4KaoPC9idXR0b24+CiAgICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIiB0eXBlPSJidXR0b24i' +
    'IGRhdGEtY2xvc2U+4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqDwvYnV0dG9uPgogICAgICA8L2Rpdj4KICAgIDwvZGl2PgogIDwv' +
    'ZGl2Pgo8L2Rpdj4KCjwhLS0g4Kaq4KeN4Kaw4Ka24KeN4Kao4KeH4KawIOCmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgppMg' +
    '4KaJ4Kak4KeN4Kak4KawIC0tPgo8ZGl2IGlkPSJxdWVzdGlvbk1vZGFsIiBjbGFzcz0ibW9kYWwiIGhpZGRlbiByb2xlPSJkaWFs' +
    'b2ciIGFyaWEtbW9kYWw9InRydWUiIGFyaWEtbGFiZWw9IuCmquCnjeCmsOCmtuCnjeCmqCDgppMg4KaJ4Kak4KeN4Kak4KawIj4K' +
    'ICA8ZGl2IGNsYXNzPSJtb2RhbC1jYXJkIj4KICAgIDxidXR0b24gY2xhc3M9Im1vZGFsLWNsb3NlIiB0eXBlPSJidXR0b24iIGRh' +
    'dGEtY2xvc2UgYXJpYS1sYWJlbD0i4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqCI+4pyVPC9idXR0b24+CiAgICA8ZGl2IGlkPSJx' +
    'dWVzdGlvbkJvZHkiPjwvZGl2PgogIDwvZGl2Pgo8L2Rpdj4KCjwhLS0g4Kay4KaX4KaH4KaoIC8g4KaF4KeN4Kav4Ka+4KaV4Ka+' +
    '4KaJ4Kao4KeN4KafIC0tPgo8ZGl2IGlkPSJhdXRoTW9kYWwiIGNsYXNzPSJtb2RhbCIgaGlkZGVuIHJvbGU9ImRpYWxvZyIgYXJp' +
    'YS1tb2RhbD0idHJ1ZSIgYXJpYS1sYWJlbD0i4Kay4KaX4KaH4KaoIj4KICA8ZGl2IGNsYXNzPSJtb2RhbC1jYXJkIGF1dGgtY2Fy' +
    'ZCI+CiAgICA8YnV0dG9uIGNsYXNzPSJtb2RhbC1jbG9zZSIgdHlwZT0iYnV0dG9uIiBkYXRhLWNsb3NlIGFyaWEtbGFiZWw9IuCm' +
    'rOCmqOCnjeCmpyDgppXgprDgp4HgpqgiPuKclTwvYnV0dG9uPgogICAgPGRpdiBpZD0iYXV0aEd1ZXN0Ij4KICAgICAgPGgyIGlk' +
    'PSJhdXRoVGl0bGUiPuCmsuCml+Cmh+CmqCDgppXgprDgp4Hgpqg8L2gyPgogICAgICA8cCBjbGFzcz0iaGludCI+4Kay4KaX4KaH' +
    '4KaoIOCmleCmsOCmsuCnhyDgpobgpqrgpqjgpr7gprAg4Kaq4KeL4Ka44KeN4Kaf4KaX4KeB4Kay4KeLIOCmj+CmlSDgppzgpr7g' +
    'pq/gprzgppfgpr7gpq/gprwg4Kam4KeH4KaW4Kak4KeHIOCmkyDgpq7gp4HgppvgpqTgp4cg4Kaq4Ka+4Kaw4Kas4KeH4Kao4KWk' +
    'IOCmsuCml+Cmh+CmqCDgppvgpr7gpqHgprzgpr7gppMg4Kar4KeN4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCnjeCmnyDgppXgprDg' +
    'pr4g4Kav4Ka+4Kas4KeH4KWkPC9wPgogICAgICA8ZGl2IGlkPSJnb29nbGVXcmFwIiBjbGFzcz0iZ29vZ2xlLXdyYXAiIGhpZGRl' +
    'bj4KICAgICAgICA8ZGl2IGlkPSJnb29nbGVCdG4iPjwvZGl2PgogICAgICA8L2Rpdj4KICAgICAgPHAgaWQ9Imdvb2dsZU5vdGUi' +
    'IGNsYXNzPSJoaW50IGdvb2dsZS1ub3RlIiBoaWRkZW4+R29vZ2xlIOCmpuCmv+Cmr+CmvOCnhyDgprLgppfgpofgpqgg4Ka24KeA' +
    '4KaY4KeN4Kaw4KaHIOCmhuCmuOCmm+Cnh+ClpCDgpo/gppbgpqgg4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsCDg' +
    'pqbgpr/gpq/gprzgp4cg4Kay4KaX4KaH4KaoIOCmleCmsOCngeCmqOClpDwvcD4KICAgICAgPGRpdiBjbGFzcz0iYXV0aC1kaXZp' +
    'ZGVyIiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHNwYW4+4KaF4Kal4Kas4Ka+IOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzg' +
    'prAg4Kam4Ka/4Kav4Ka84KeHPC9zcGFuPjwvZGl2PgogICAgICA8Zm9ybSBpZD0ibG9naW5Gb3JtIiBub3ZhbGlkYXRlPgogICAg' +
    'ICAgIDxsYWJlbD7gpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4KawICoKICAgICAgICAgIDxpbnB1dCBuYW1lPSJwaG9u' +
    'ZSIgcmVxdWlyZWQgaW5wdXRtb2RlPSJ0ZWwiIHBsYWNlaG9sZGVyPSIwMVhYWFhYWFhYWCIgYXV0b2NvbXBsZXRlPSJ0ZWwiPgog' +
    'ICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsPuCmquCmvuCmuOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSAqCiAgICAgICAgICA8' +
    'aW5wdXQgbmFtZT0icGFzc3dvcmQiIHR5cGU9InBhc3N3b3JkIiByZXF1aXJlZCBwbGFjZWhvbGRlcj0i4KaG4Kaq4Kao4Ka+4Kaw' +
    'IOCmquCmvuCmuOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSIgYXV0b2NvbXBsZXRlPSJjdXJyZW50LXBhc3N3b3JkIj4KICAgICAgICA8' +
    'L2xhYmVsPgogICAgICAgIDxwIGlkPSJsb2dpbkVycm9yIiBjbGFzcz0iZXJyb3IiIHJvbGU9ImFsZXJ0IiBoaWRkZW4+PC9wPgog' +
    'ICAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZyIgdHlwZT0ic3VibWl0IiBpZD0ibG9naW5TdWJtaXQi' +
    'PuCmsuCml+Cmh+CmqCDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgPC9mb3JtPgogICAgICA8Zm9ybSBpZD0icmVnaXN0ZXJG' +
    'b3JtIiBub3ZhbGlkYXRlIGhpZGRlbj4KICAgICAgICA8bGFiZWw+4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmriAqCiAgICAgICAg' +
    'ICA8aW5wdXQgbmFtZT0ibmFtZSIgcmVxdWlyZWQgbWF4bGVuZ3RoPSI2MCIgcGxhY2Vob2xkZXI9IuCmhuCmquCmqOCmvuCmsCDg' +
    'pqjgpr7gpq4iIGF1dG9jb21wbGV0ZT0ibmFtZSI+CiAgICAgICAgPC9sYWJlbD4KICAgICAgICA8bGFiZWw+4Kau4KeL4Kas4Ka+' +
    '4KaH4KayIOCmqOCmruCnjeCmrOCmsCAqCiAgICAgICAgICA8aW5wdXQgbmFtZT0icGhvbmUiIHJlcXVpcmVkIGlucHV0bW9kZT0i' +
    'dGVsIiBwbGFjZWhvbGRlcj0iMDFYWFhYWFhYWFgiIGF1dG9jb21wbGV0ZT0idGVsIj4KICAgICAgICA8L2xhYmVsPgogICAgICAg' +
    'IDxsYWJlbD7gpqrgpr7gprjgppPgpq/gprzgpr7gprDgp43gpqEgKiA8c3BhbiBjbGFzcz0iaGludCI+4KaV4Kau4Kaq4KaV4KeN' +
    '4Ka34KeHIOCnrCDgpoXgppXgp43gprfgprDgpaQg4Kau4Kao4KeHIOCmsOCmvuCmluCngeCmqCwg4Kaq4Ka+4Ka44KaT4Kav4Ka8' +
    '4Ka+4Kaw4KeN4KahIOCmreCngeCmsuCnhyDgppfgp4fgprLgp4cg4KaP4KaW4KaoIOCmq+Cnh+CmsOCmpCDgpqrgpr7gppPgpq/g' +
    'przgpr7gprAg4KaJ4Kaq4Ka+4Kav4Ka8IOCmqOCnh+Cmh+ClpDwvc3Bhbj4KICAgICAgICAgIDxpbnB1dCBuYW1lPSJwYXNzd29y' +
    'ZCIgdHlwZT0icGFzc3dvcmQiIHJlcXVpcmVkIHBsYWNlaG9sZGVyPSLgpqjgpqTgp4Hgpqgg4Kaq4Ka+4Ka44KaT4Kav4Ka84Ka+' +
    '4Kaw4KeN4KahIOCmpuCmv+CmqCIgYXV0b2NvbXBsZXRlPSJuZXctcGFzc3dvcmQiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAg' +
    'PHAgaWQ9InJlZ2lzdGVyRXJyb3IiIGNsYXNzPSJlcnJvciIgcm9sZT0iYWxlcnQiIGhpZGRlbj48L3A+CiAgICAgICAgPGJ1dHRv' +
    'biBjbGFzcz0iYnRuIGJ0bi1ncmVlbiBidG4tYmlnIiB0eXBlPSJzdWJtaXQiIGlkPSJyZWdpc3RlclN1Ym1pdCI+4KaF4KeN4Kav' +
    '4Ka+4KaV4Ka+4KaJ4Kao4KeN4KafIOCmluCngeCmsuCngeCmqDwvYnV0dG9uPgogICAgICA8L2Zvcm0+CiAgICAgIDxwIGNsYXNz' +
    'PSJhdXRoLXN3aXRjaCIgaWQ9InRvUmVnaXN0ZXJSb3ciPuCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgpqjgp4fgpoc/' +
    'CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJsaW5rLWJ0biIgaWQ9InNob3dSZWdpc3RlckJ0biI+4Kao4Kak' +
    '4KeB4KaoIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgppbgp4HgprLgp4Hgpqg8L2J1dHRvbj48L3A+CiAgICAgIDxw' +
    'IGNsYXNzPSJhdXRoLXN3aXRjaCIgaWQ9InRvTG9naW5Sb3ciIGhpZGRlbj7gpobgppfgp4fgpocg4KaF4KeN4Kav4Ka+4KaV4Ka+' +
    '4KaJ4Kao4KeN4KafIOCmhuCmm+Cnhz8KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImxpbmstYnRuIiBpZD0i' +
    'c2hvd0xvZ2luQnRuIj7gprLgppfgpofgpqgg4KaV4Kaw4KeB4KaoPC9idXR0b24+PC9wPgogICAgPC9kaXY+CiAgICA8ZGl2IGlk' +
    'PSJhdXRoQWNjb3VudCIgaGlkZGVuPgogICAgICA8aDI+4KaG4Kau4Ka+4KawIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCm' +
    'nzwvaDI+CiAgICAgIDxwIGNsYXNzPSJoaW50IiBpZD0iYWNjb3VudEluZm8iPjwvcD4KICAgICAgPGgzIGNsYXNzPSJhdXRoLWgz' +
    'Ij7gpobgpq7gpr7gprAg4Kaq4KeL4Ka44KeN4KafPC9oMz4KICAgICAgPGRpdiBpZD0ibXlQb3N0cyI+PC9kaXY+CiAgICAgIDxo' +
    'MyBjbGFzcz0iYXV0aC1oMyI+4KaG4Kau4Ka+4KawIOCmquCnjeCmsOCmtuCnjeCmqDwvaDM+CiAgICAgIDxkaXYgaWQ9Im15UXVl' +
    'c3Rpb25zIj48L2Rpdj4KICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIGJ0bi1iaWciIHR5cGU9ImJ1dHRvbiIg' +
    'aWQ9ImxvZ291dEJ0biI+4Kay4KaX4KaG4KaJ4KafIOCmleCmsOCngeCmqDwvYnV0dG9uPgogICAgPC9kaXY+CiAgPC9kaXY+Cjwv' +
    'ZGl2PgoKCjwhLS0g4KaG4Kaw4KeLIOCmruCnh+CmqOCngSAtLT4KPGRpdiBpZD0ibW9yZU1vZGFsIiBjbGFzcz0ibW9kYWwiIGhp' +
    'ZGRlbiByb2xlPSJkaWFsb2ciIGFyaWEtbW9kYWw9InRydWUiIGFyaWEtbGFiZWw9IuCmhuCmsOCniyI+CiAgPGRpdiBjbGFzcz0i' +
    'bW9kYWwtY2FyZCI+CiAgICA8YnV0dG9uIGNsYXNzPSJtb2RhbC1jbG9zZSIgdHlwZT0iYnV0dG9uIiBkYXRhLWNsb3NlIGFyaWEt' +
    'bGFiZWw9IuCmrOCmqOCnjeCmpyDgppXgprDgp4HgpqgiPuKclTwvYnV0dG9uPgogICAgPGgyPuCmhuCmsOCnizwvaDI+CiAgICA8' +
    'ZGl2IGNsYXNzPSJtb3JlLWxpc3QiPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Im1vcmUtaXRlbSIgaWQ9Im1v' +
    'cmVFbWVyZ2VuY3kiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn5qoPC9zcGFuPiDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN' +
    '4Kas4KawIDxzbWFsbD7gp6/gp6/gp68sIOCmq+CmvuCmr+CmvOCmvuCmsCwg4Ka54KeH4Kay4KeN4Kaq4Kay4Ka+4KaH4KaoPC9z' +
    'bWFsbD48L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlQmxvb2Qi' +
    'PjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn6m4PC9zcGFuPiDgprDgppXgp43gpqTgpqbgpr7gpqTgpr4gPHNtYWxsPuCml+Cn' +
    'jeCmsOCngeCmqiDgpoXgpqjgp4Hgpq/gpr7gpq/gprzgp4Ag4KaW4KeB4KaB4Kac4KeB4KaoPC9zbWFsbD48L2J1dHRvbj4KICAg' +
    'ICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlTG9zdCI+PHNwYW4gYXJpYS1oaWRkZW49' +
    'InRydWUiPvCflI08L3NwYW4+IOCmueCmvuCmsOCmvuCmqOCniy3gpqrgpr7gppPgpq/gprzgpr4gPHNtYWxsPuCmueCmvuCmsOCm' +
    'v+Cmr+CmvOCnh+Cmm+CnhyAvIOCmquCnh+Cmr+CmvOCnh+Cmm+Cmvzwvc21hbGw+PC9idXR0b24+CiAgICAgIDxidXR0b24gdHlw' +
    'ZT0iYnV0dG9uIiBjbGFzcz0ibW9yZS1pdGVtIiBpZD0ibW9yZVFhIj48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+SrDwvc3Bh' +
    'bj4g4Kaq4KeN4Kaw4Ka24KeN4Kao4KeL4Kak4KeN4Kak4KawIDxzbWFsbD7gpqrgp43gprDgprbgp43gpqgg4KaV4Kaw4KeB4Kao' +
    'LCDgpongpqTgp43gpqTgprAg4Kaq4Ka+4KaoPC9zbWFsbD48L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNs' +
    'YXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlQWNjb3VudCI+PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPvCfkaQ8L3NwYW4+IOCmhuCm' +
    'ruCmvuCmsCDgpoXgp43gpq/gpr7gppXgpr7gpongpqjgp43gpp8gPHNtYWxsPuCmsuCml+Cmh+CmqCAvIOCmhuCmruCmvuCmsCDg' +
    'pqrgp4vgprjgp43gpp88L3NtYWxsPjwvYnV0dG9uPgogICAgPC9kaXY+CiAgPC9kaXY+CjwvZGl2PgoKPGRpdiBpZD0idG9hc3Qi' +
    'IGNsYXNzPSJ0b2FzdCIgcm9sZT0ic3RhdHVzIiBoaWRkZW4+PC9kaXY+Cgo8c2NyaXB0IHNyYz0iL2FwcC5qcz92PTEwIj48L3Nj' +
    'cmlwdD4KPC9ib2R5Pgo8L2h0bWw+Cg==', 'base64') },
  '/style.css': { type: 'text/css; charset=utf-8', body: Buffer.from(
    'OnJvb3R7CiAgLS1ncmVlbjojMDA2YTRlOyAtLWdyZWVuLWRhcms6IzAwNGQzODsgLS1ncmVlbi1zb2Z0OiNlNmYyZWM7CiAgLS1y' +
    'ZWQ6I2Q5MmIyYjsgLS1yZWQtZGFyazojYjAxZjFmOyAtLWFtYmVyOiNiNzc5MWY7CiAgLS1iZzojZjRmN2Y1OyAtLWNhcmQ6I2Zm' +
    'ZjsgLS10ZXh0OiMxYzJiMjQ7IC0tbXV0ZWQ6IzUyNjY1YjsgLS1ib3JkZXI6I2Q4ZTRkYzsKICAtLXNoYWRvdzowIDRweCAxNnB4' +
    'IHJnYmEoMCw2MCw0MCwuMTApOyAtLXJhZGl1czoxNHB4Owp9Cip7Ym94LXNpemluZzpib3JkZXItYm94fQpodG1se3Njcm9sbC1i' +
    'ZWhhdmlvcjpzbW9vdGh9CmJvZHl7bWFyZ2luOjA7Zm9udC1mYW1pbHk6IkhpbmQgU2lsaWd1cmkiLCJOb3RvIFNhbnMgQmVuZ2Fs' +
    'aSIsIkJhbG9vIERhIDIiLHN5c3RlbS11aSwtYXBwbGUtc3lzdGVtLCJTZWdvZSBVSSIsc2Fucy1zZXJpZjtiYWNrZ3JvdW5kOnZh' +
    'cigtLWJnKTtjb2xvcjp2YXIoLS10ZXh0KTtsaW5lLWhlaWdodDoxLjU1Oy13ZWJraXQtdGV4dC1zaXplLWFkanVzdDoxMDAlO292' +
    'ZXJmbG93LXg6aGlkZGVufQouc3Itb25seXtwb3NpdGlvbjphYnNvbHV0ZTt3aWR0aDoxcHg7aGVpZ2h0OjFweDtvdmVyZmxvdzpo' +
    'aWRkZW47Y2xpcDpyZWN0KDAgMCAwIDApO3doaXRlLXNwYWNlOm5vd3JhcH0KLnNraXAtbGlua3twb3NpdGlvbjphYnNvbHV0ZTts' +
    'ZWZ0Oi05OTk5cHg7dG9wOjA7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO3BhZGRpbmc6MTBweCAxNnB4' +
    'O3otaW5kZXg6MTAwO2JvcmRlci1yYWRpdXM6MCAwIDEwcHggMDtmb250LXdlaWdodDo3MDB9Ci5za2lwLWxpbms6Zm9jdXN7bGVm' +
    'dDowfQo6Zm9jdXMtdmlzaWJsZXtvdXRsaW5lOjNweCBzb2xpZCAjZjJiNzA1O291dGxpbmUtb2Zmc2V0OjJweDtib3JkZXItcmFk' +
    'aXVzOjZweH0KaW1ne21heC13aWR0aDoxMDAlfQpoMntmb250LXNpemU6MS40NXJlbTtsaW5lLWhlaWdodDoxLjN9CgovKiAtLS0t' +
    'LS0tLS0tIGhlYWRlciAtLS0tLS0tLS0tICovCi50b3BiYXJ7cG9zaXRpb246c3RpY2t5O3RvcDowO3otaW5kZXg6NDA7ZGlzcGxh' +
    'eTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6MTBweDtwYWRkaW5nOjhw' +
    'eCAxNHB4O2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2NvbG9yOiNmZmY7Ym94LXNoYWRvdzowIDJweCAxMHB4IHJnYmEoMCwwLDAs' +
    'LjIyKX0KLmJyYW5ke2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEwcHg7Y29sb3I6I2ZmZjt0ZXh0LWRlY29y' +
    'YXRpb246bm9uZTttaW4taGVpZ2h0OjQ4cHh9Ci5icmFuZCBpbWd7d2lkdGg6NDRweDtoZWlnaHQ6NDRweDtib3JkZXItcmFkaXVz' +
    'OjUwJTtvYmplY3QtZml0OmNvdmVyO2JhY2tncm91bmQ6I2ZmZjtmbGV4Om5vbmV9Ci5icmFuZC10ZXh0e2ZvbnQtc2l6ZToxLjNy' +
    'ZW07Zm9udC13ZWlnaHQ6ODAwO2xpbmUtaGVpZ2h0OjEuMTU7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6' +
    'MnB4O21pbi13aWR0aDowfQouYnJhbmQtdGV4dCBzbWFsbHtmb250LXNpemU6LjY4cmVtO2ZvbnQtd2VpZ2h0OjUwMDtvcGFjaXR5' +
    'Oi44ODt3aGl0ZS1zcGFjZTpub3dyYXB9Ci50b3BiYXItYWN0aW9uc3tkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2dh' +
    'cDo4cHh9Ci5idG57Ym9yZGVyOjA7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6MTFweCAxOHB4O21pbi1oZWlnaHQ6NDZweDtm' +
    'b250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6NzAwO2N1cnNvcjpwb2ludGVyO3RleHQtZGVjb3JhdGlvbjpub25lO2Rpc3BsYXk6aW5s' +
    'aW5lLWZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50ZXI7Z2FwOjdweDt0ZXh0LWFsaWduOmNlbnRl' +
    'cjt0cmFuc2l0aW9uOmJhY2tncm91bmQgLjE1cyx0cmFuc2Zvcm0gLjFzfQouYnRuOmFjdGl2ZXt0cmFuc2Zvcm06c2NhbGUoLjk4' +
    'KX0KLmJ0bi1yZWR7YmFja2dyb3VuZDp2YXIoLS1yZWQpO2NvbG9yOiNmZmZ9LmJ0bi1yZWQ6aG92ZXJ7YmFja2dyb3VuZDp2YXIo' +
    'LS1yZWQtZGFyayl9Ci5idG4tZ3JlZW57YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Y29sb3I6I2ZmZn0uYnRuLWdyZWVuOmhvdmVy' +
    'e2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tZGFyayl9Ci5idG4tb3V0bGluZXtiYWNrZ3JvdW5kOiNmZmY7Y29sb3I6dmFyKC0tZ3Jl' +
    'ZW4tZGFyayk7Ym9yZGVyOjJweCBzb2xpZCB2YXIoLS1ncmVlbil9Ci5idG4tb3V0bGluZTpob3ZlcntiYWNrZ3JvdW5kOnZhcigt' +
    'LWdyZWVuLXNvZnQpfQouYnRuLWdob3N0e2JhY2tncm91bmQ6cmdiYSgyNTUsMjU1LDI1NSwuMTQpO2NvbG9yOiNmZmY7Ym9yZGVy' +
    'OjFweCBzb2xpZCByZ2JhKDI1NSwyNTUsMjU1LC40NSl9Ci5idG4tZ2hvc3RbYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3Vu' +
    'ZDojZmZmO2NvbG9yOnZhcigtLXJlZC1kYXJrKX0KLmJ0bi1naG9zdC1kYXJre2JhY2tncm91bmQ6dHJhbnNwYXJlbnQ7Y29sb3I6' +
    'dmFyKC0tbXV0ZWQpO3RleHQtZGVjb3JhdGlvbjp1bmRlcmxpbmV9Ci5idG4tYmlne3dpZHRoOjEwMCU7cGFkZGluZzoxNXB4O2Zv' +
    'bnQtc2l6ZToxLjEycmVtfQouYnRuLWJpZy1pbmxpbmV7cGFkZGluZzoxM3B4IDI2cHg7Zm9udC1zaXplOjEuMDVyZW19Ci5idG5b' +
    'ZGlzYWJsZWRde29wYWNpdHk6LjY7Y3Vyc29yOndhaXR9Ci5mYXYtY291bnR7YmFja2dyb3VuZDp2YXIoLS1yZWQpO2NvbG9yOiNm' +
    'ZmY7Ym9yZGVyLXJhZGl1czo5OTlweDttaW4td2lkdGg6MjJweDtoZWlnaHQ6MjJweDtkaXNwbGF5OmlubGluZS1mbGV4O2FsaWdu' +
    'LWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2ZvbnQtc2l6ZTouOHJlbTtwYWRkaW5nOjAgNnB4fQpAbWVkaWEo' +
    'bWF4LXdpZHRoOjU2MHB4KXsuYnJhbmQtdGV4dCBzbWFsbHtkaXNwbGF5Om5vbmV9LmJyYW5kLXRleHR7Zm9udC1zaXplOjEuMTJy' +
    'ZW19LmZhdi1sYWJlbHtkaXNwbGF5Om5vbmV9I3Bvc3RCdG57cGFkZGluZzoxMXB4IDEzcHh9fQoKLyogLS0tLS0tLS0tLSBoZXJv' +
    'IC0tLS0tLS0tLS0gKi8KLmhlcm97cG9zaXRpb246cmVsYXRpdmU7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1kYXJrKTtjb2xvcjoj' +
    'ZmZmO292ZXJmbG93OmhpZGRlbn0KLmhlcm8tY292ZXJ7d2lkdGg6MTAwJTtoZWlnaHQ6MzMwcHg7b2JqZWN0LWZpdDpjb3Zlcjtv' +
    'YmplY3QtcG9zaXRpb246NjglIGNlbnRlcjtkaXNwbGF5OmJsb2NrfQouaGVybzo6YWZ0ZXJ7Y29udGVudDoiIjtwb3NpdGlvbjph' +
    'YnNvbHV0ZTtpbnNldDowO2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDkwZGVnLHJnYmEoMCw0MiwzMCwuOTQpIDAlLHJnYmEo' +
    'MCw1NSwzOSwuODYpIDU1JSxyZ2JhKDAsNTUsMzksLjQyKSA4NSUscmdiYSgwLDU1LDM5LC4xNikgMTAwJSl9Ci5oZXJvLXRleHR7' +
    'cG9zaXRpb246YWJzb2x1dGU7aW5zZXQ6MDt6LWluZGV4OjE7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtqdXN0' +
    'aWZ5LWNvbnRlbnQ6Y2VudGVyO2FsaWduLWl0ZW1zOmZsZXgtc3RhcnQ7cGFkZGluZzoyMnB4IDE4cHg7bWF4LXdpZHRoOjExMDBw' +
    'eDttYXJnaW46YXV0b30KLmhlcm8tdGV4dCBoMXttYXJnaW46MCAwIDhweDttYXgtd2lkdGg6NjQwcHg7Zm9udC1zaXplOmNsYW1w' +
    'KDEuOHJlbSw1LjR2dywyLjhyZW0pO2xpbmUtaGVpZ2h0OjEuMjg7dGV4dC1zaGFkb3c6MCAycHggMTBweCByZ2JhKDAsMCwwLC41' +
    'NSl9Ci5oZXJvLXRleHQgcHttYXJnaW46MCAwIDE2cHg7bWF4LXdpZHRoOjU2MHB4O2ZvbnQtc2l6ZToxLjAycmVtO3RleHQtc2hh' +
    'ZG93OjAgMXB4IDhweCByZ2JhKDAsMCwwLC42NSl9Ci5oZXJvLXNlYXJjaHtkaXNwbGF5OmZsZXg7Z2FwOjhweDt3aWR0aDoxMDAl' +
    'O21heC13aWR0aDo1NjBweDtiYWNrZ3JvdW5kOiNmZmY7cGFkZGluZzo2cHg7Ym9yZGVyLXJhZGl1czoxNHB4O2JveC1zaGFkb3c6' +
    'MCA4cHggMjRweCByZ2JhKDAsMCwwLC4yOCl9Ci5oZXJvLXNlYXJjaCBpbnB1dHtmbGV4OjE7bWluLXdpZHRoOjA7Ym9yZGVyOjA7' +
    'cGFkZGluZzoxMHB4IDEycHg7Zm9udDppbmhlcml0O2ZvbnQtc2l6ZToxLjAycmVtO2NvbG9yOnZhcigtLXRleHQpO2JhY2tncm91' +
    'bmQ6dHJhbnNwYXJlbnR9Ci5oZXJvLXNlYXJjaCBpbnB1dDpmb2N1c3tvdXRsaW5lOm5vbmV9Ci5oZXJvLXNlYXJjaDpmb2N1cy13' +
    'aXRoaW57b3V0bGluZTozcHggc29saWQgI2YyYjcwNTtvdXRsaW5lLW9mZnNldDoycHh9Ci5oZXJvLXRydXN0e2Rpc3BsYXk6Zmxl' +
    'eDtmbGV4LXdyYXA6d3JhcDtnYXA6NnB4IDE2cHg7bWFyZ2luLXRvcDoxNHB4O2ZvbnQtd2VpZ2h0OjYwMDtmb250LXNpemU6Ljk1' +
    'cmVtO3RleHQtc2hhZG93OjAgMXB4IDZweCByZ2JhKDAsMCwwLC43KX0KQG1lZGlhKG1pbi13aWR0aDo3MjBweCl7Lmhlcm8tY292' +
    'ZXJ7aGVpZ2h0OjM3MHB4O29iamVjdC1wb3NpdGlvbjpjZW50ZXJ9Lmhlcm86OmFmdGVye2JhY2tncm91bmQ6bGluZWFyLWdyYWRp' +
    'ZW50KDkwZGVnLHJnYmEoMCw0MiwzMCwuOTIpIDAlLHJnYmEoMCw1NSwzOSwuNzYpIDQ1JSxyZ2JhKDAsNTUsMzksLjI0KSA3NCUs' +
    'cmdiYSgwLDU1LDM5LC4wNSkgMTAwJSl9Lmhlcm8tdGV4dHtwYWRkaW5nOjI4cHggMjRweH19CgovKiAtLS0tLS0tLS0tIGNhdGVn' +
    'b3JpZXMgLS0tLS0tLS0tLSAqLwouY2F0LXdyYXB7bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjE2cHggMTRw' +
    'eCAycHh9Ci5jYXQtY2hpcHN7ZGlzcGxheTpmbGV4O2dhcDoxMHB4O292ZXJmbG93LXg6YXV0bztwYWRkaW5nOjRweCAycHggMTJw' +
    'eDtzY3JvbGxiYXItd2lkdGg6bm9uZTstd2Via2l0LW92ZXJmbG93LXNjcm9sbGluZzp0b3VjaH0KLmNhdC1jaGlwczo6LXdlYmtp' +
    'dC1zY3JvbGxiYXJ7ZGlzcGxheTpub25lfQouY2F0LWNoaXB7ZmxleDpub25lO2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpj' +
    'b2x1bW47YWxpZ24taXRlbXM6Y2VudGVyO2dhcDo2cHg7bWluLXdpZHRoOjgycHg7bWluLWhlaWdodDo3OHB4O3BhZGRpbmc6MTJw' +
    'eCAxMHB4O2JhY2tncm91bmQ6I2ZmZjtib3JkZXI6MnB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4O2Zv' +
    'bnQ6aW5oZXJpdDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tdGV4dCk7Y3Vyc29yOnBvaW50ZXJ9Ci5jYXQtY2hpcCBzdmd7' +
    'd2lkdGg6MjhweDtoZWlnaHQ6MjhweDtjb2xvcjp2YXIoLS1ncmVlbil9Ci5jYXQtY2hpcDpob3Zlcntib3JkZXItY29sb3I6dmFy' +
    'KC0tZ3JlZW4pfQouY2F0LWNoaXBbYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Ym9yZGVyLWNv' +
    'bG9yOnZhcigtLWdyZWVuKTtjb2xvcjojZmZmfQouY2F0LWNoaXBbYXJpYS1wcmVzc2VkPSJ0cnVlIl0gc3Zne2NvbG9yOiNmZmZ9' +
    'CgovKiAtLS0tLS0tLS0tIGZpbHRlcnMgLS0tLS0tLS0tLSAqLwouZmlsdGVyc3tkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1j' +
    'b2x1bW5zOjFmciAxZnI7Z2FwOjEwcHg7cGFkZGluZzoxMHB4IDE0cHggNHB4O21heC13aWR0aDoxMTAwcHg7bWFyZ2luOmF1dG87' +
    'YWxpZ24taXRlbXM6ZW5kfQouZmlsdGVyLWZpZWxke2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjRweDtm' +
    'b250LXdlaWdodDo2MDA7Zm9udC1zaXplOi45MnJlbTtjb2xvcjp2YXIoLS1tdXRlZCk7bWluLXdpZHRoOjB9Ci5maWx0ZXJzIGlu' +
    'cHV0LC5maWx0ZXJzIHNlbGVjdCxmb3JtIGlucHV0LGZvcm0gc2VsZWN0LGZvcm0gdGV4dGFyZWF7d2lkdGg6MTAwJTttaW4td2lk' +
    'dGg6MDtwYWRkaW5nOjEycHg7bWluLWhlaWdodDo0OHB4O2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFk' +
    'aXVzOjEwcHg7Zm9udDppbmhlcml0O2JhY2tncm91bmQ6I2ZmZjtjb2xvcjp2YXIoLS10ZXh0KX0KLmNsZWFyLWJ0bnttaW4taGVp' +
    'Z2h0OjQ4cHg7Z3JpZC1jb2x1bW46MS8tMX0KQG1lZGlhKG1pbi13aWR0aDo5MDBweCl7LmZpbHRlcnN7Z3JpZC10ZW1wbGF0ZS1j' +
    'b2x1bW5zOjEuNGZyIDFmciAxZnIgMS4yZnIgYXV0b30uY2xlYXItYnRue2dyaWQtY29sdW1uOmF1dG99fQoKLyogLS0tLS0tLS0t' +
    'LSBhZHMgZ3JpZCAtLS0tLS0tLS0tICovCm1haW57bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjZweCAxNHB4' +
    'IDI4cHh9Ci5hZHMtaGVhZHtkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7YWxpZ24taXRlbXM6YmFzZWxpbmU7Z2FwOjRweCAx' +
    'NnB4O21hcmdpbjoxNHB4IDAgNHB4fQouYWRzLWhlYWQgaDJ7bWFyZ2luOjB9Ci5yZXN1bHQtaW5mb3tjb2xvcjp2YXIoLS1tdXRl' +
    'ZCk7bWFyZ2luOjB9Ci5ncmlke2Rpc3BsYXk6Z3JpZDtncmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KGF1dG8tZmlsbCxtaW5t' +
    'YXgoMTU4cHgsMWZyKSk7Z2FwOjE0cHg7bWFyZ2luLXRvcDoxMnB4fQpAbWVkaWEobWluLXdpZHRoOjcyMHB4KXsuZ3JpZHtncmlk' +
    'LXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KGF1dG8tZmlsbCxtaW5tYXgoMjMycHgsMWZyKSk7Z2FwOjE4cHh9fQouY2FyZHtiYWNr' +
    'Z3JvdW5kOnZhcigtLWNhcmQpO2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOnZhcigtLXJhZGl1' +
    'cyk7b3ZlcmZsb3c6aGlkZGVuO3Bvc2l0aW9uOnJlbGF0aXZlO2JveC1zaGFkb3c6MCAxcHggNHB4IHJnYmEoMCw2MCw0MCwuMDYp' +
    'O3RyYW5zaXRpb246Ym94LXNoYWRvdyAuMTVzLHRyYW5zZm9ybSAuMTVzfQouY2FyZDpob3Zlcntib3gtc2hhZG93OnZhcigtLXNo' +
    'YWRvdyk7dHJhbnNmb3JtOnRyYW5zbGF0ZVkoLTJweCl9Ci5jYXJkLW1haW57ZGlzcGxheTpibG9jazt3aWR0aDoxMDAlO3RleHQt' +
    'YWxpZ246bGVmdDtwYWRkaW5nOjA7Ym9yZGVyOjA7YmFja2dyb3VuZDpub25lO2ZvbnQ6aW5oZXJpdDtjb2xvcjppbmhlcml0O2N1' +
    'cnNvcjpwb2ludGVyfQouY2FyZC1waG90b3twb3NpdGlvbjpyZWxhdGl2ZX0KLmNhcmQgaW1nLnBoe3dpZHRoOjEwMCU7aGVpZ2h0' +
    'OjE1MHB4O29iamVjdC1maXQ6Y292ZXI7ZGlzcGxheTpibG9jaztiYWNrZ3JvdW5kOiNlOGYwZWN9CkBtZWRpYShtaW4td2lkdGg6' +
    'NzIwcHgpey5jYXJkIGltZy5waHtoZWlnaHQ6MTgwcHh9fQoubm8tcGhvdG97aGVpZ2h0OjE1MHB4O2Rpc3BsYXk6ZmxleDthbGln' +
    'bi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OmNlbnRlcjtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNvZnQpO2NvbG9yOnZh' +
    'cigtLWdyZWVuKX0KQG1lZGlhKG1pbi13aWR0aDo3MjBweCl7Lm5vLXBob3Rve2hlaWdodDoxODBweH19Ci5waG90by1jb3VudHtw' +
    'b3NpdGlvbjphYnNvbHV0ZTtyaWdodDo4cHg7Ym90dG9tOjhweDtiYWNrZ3JvdW5kOnJnYmEoMCwwLDAsLjYyKTtjb2xvcjojZmZm' +
    'O2ZvbnQtc2l6ZTouNzhyZW07cGFkZGluZzoycHggOHB4O2JvcmRlci1yYWRpdXM6OTk5cHh9Ci5jYXJkLWJvZHl7cGFkZGluZzox' +
    'MnB4fQouY2FyZCBoM3ttYXJnaW46MCAwIDVweDtmb250LXNpemU6MS4wMnJlbTtsaW5lLWhlaWdodDoxLjM1O2Rpc3BsYXk6LXdl' +
    'YmtpdC1ib3g7LXdlYmtpdC1saW5lLWNsYW1wOjI7LXdlYmtpdC1ib3gtb3JpZW50OnZlcnRpY2FsO292ZXJmbG93OmhpZGRlbjtt' +
    'aW4taGVpZ2h0OjIuN2VtfQoucHJpY2V7Y29sb3I6dmFyKC0tZ3JlZW4tZGFyayk7Zm9udC13ZWlnaHQ6ODAwO2ZvbnQtc2l6ZTox' +
    'LjE4cmVtfQoubWV0YXtjb2xvcjp2YXIoLS1tdXRlZCk7Zm9udC1zaXplOi45cmVtO21hcmdpbi10b3A6MnB4fQouYmFkZ2V7cG9z' +
    'aXRpb246YWJzb2x1dGU7dG9wOjEwcHg7bGVmdDoxMHB4O2JhY2tncm91bmQ6I2YyYjcwNTtjb2xvcjojNGEzNTAwO3BhZGRpbmc6' +
    'M3B4IDEwcHg7Ym9yZGVyLXJhZGl1czo5OTlweDtmb250LXNpemU6LjhyZW07Zm9udC13ZWlnaHQ6ODAwO3otaW5kZXg6Mjtib3gt' +
    'c2hhZG93OjAgMnB4IDZweCByZ2JhKDAsMCwwLC4yNSl9Ci5iYWRnZS5zb2xke2JhY2tncm91bmQ6IzNkNGE0Mztjb2xvcjojZmZm' +
    'fQoucGlsbHtkaXNwbGF5OmlubGluZS1ibG9jaztwYWRkaW5nOjFweCA5cHg7Ym9yZGVyLXJhZGl1czo5OTlweDtmb250LXNpemU6' +
    'LjhyZW07Zm9udC13ZWlnaHQ6NzAwO3ZlcnRpY2FsLWFsaWduOm1pZGRsZX0KLnBpbGwtbmVne2JhY2tncm91bmQ6I2ZmZjNkNjtj' +
    'b2xvcjojN2E1MjAwfQoucGlsbC1jb25ke2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCk7Y29sb3I6dmFyKC0tZ3JlZW4tZGFy' +
    'ayl9Ci5mYXYtaGVhcnR7cG9zaXRpb246YWJzb2x1dGU7dG9wOjZweDtyaWdodDo2cHg7ei1pbmRleDozO3dpZHRoOjQ0cHg7aGVp' +
    'Z2h0OjQ0cHg7Ym9yZGVyOjA7Ym9yZGVyLXJhZGl1czo1MCU7YmFja2dyb3VuZDpyZ2JhKDI1NSwyNTUsMjU1LC45Mik7Y29sb3I6' +
    'IzhhYTM5ODtjdXJzb3I6cG9pbnRlcjtkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50' +
    'ZXI7Ym94LXNoYWRvdzowIDJweCA4cHggcmdiYSgwLDAsMCwuMTgpfQouZmF2LWhlYXJ0W2FyaWEtcHJlc3NlZD0idHJ1ZSJde2Nv' +
    'bG9yOnZhcigtLXJlZCl9Ci5jYXJkLmlzLXNvbGQgLmNhcmQtcGhvdG8gaW1nLnBoe2ZpbHRlcjpncmF5c2NhbGUoLjcpO29wYWNp' +
    'dHk6Ljc1fQouc2tlbGV0b257Ym9yZGVyLXJhZGl1czp2YXIoLS1yYWRpdXMpO292ZXJmbG93OmhpZGRlbjtiYWNrZ3JvdW5kOiNm' +
    'ZmY7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpfQouc2tlbGV0b24gLnNrLWltZ3toZWlnaHQ6MTUwcHg7YmFja2dyb3Vu' +
    'ZDpsaW5lYXItZ3JhZGllbnQoMTAwZGVnLCNlOGYwZWMgNDAlLCNmNWZhZjcgNTAlLCNlOGYwZWMgNjAlKTtiYWNrZ3JvdW5kLXNp' +
    'emU6MjAwJSAxMDAlO2FuaW1hdGlvbjpzaGltbWVyIDEuM3MgaW5maW5pdGV9Ci5za2VsZXRvbiAuc2stbGluZXtoZWlnaHQ6MTRw' +
    'eDttYXJnaW46MTJweDtib3JkZXItcmFkaXVzOjZweDtiYWNrZ3JvdW5kOiNlOGYwZWN9CkBrZXlmcmFtZXMgc2hpbW1lcnt0b3ti' +
    'YWNrZ3JvdW5kLXBvc2l0aW9uOi0yMDAlIDB9fQpAbWVkaWEocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjpyZWR1Y2Upey5za2VsZXRv' +
    'biAuc2staW1ne2FuaW1hdGlvbjpub25lfWh0bWx7c2Nyb2xsLWJlaGF2aW9yOmF1dG99LmNhcmR7dHJhbnNpdGlvbjpub25lfX0K' +
    'LmVtcHR5e3RleHQtYWxpZ246Y2VudGVyO3BhZGRpbmc6NTJweCAxOHB4O2NvbG9yOnZhcigtLW11dGVkKTtiYWNrZ3JvdW5kOiNm' +
    'ZmY7Ym9yZGVyOjEuNXB4IGRhc2hlZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6dmFyKC0tcmFkaXVzKTttYXJnaW4tdG9w' +
    'OjE0cHh9Ci5lbXB0eSBoM3tjb2xvcjp2YXIoLS10ZXh0KTttYXJnaW46MTBweCAwIDRweDtmb250LXNpemU6MS4yNXJlbX0KLmVt' +
    'cHR5LWFydHtjb2xvcjp2YXIoLS1ncmVlbik7b3BhY2l0eTouNzV9CgovKiAtLS0tLS0tLS0tIHNlY3Rpb25zIC0tLS0tLS0tLS0g' +
    'Ki8KLmhvd3RvLC5zYWZldHksLmZhcXttYXgtd2lkdGg6MTEwMHB4O21hcmdpbjowIGF1dG8gMjJweDtwYWRkaW5nOjI0cHggMThw' +
    'eDtib3JkZXItcmFkaXVzOnZhcigtLXJhZGl1cyl9Ci5ob3d0b3tiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjFweCBzb2xpZCB2YXIo' +
    'LS1ib3JkZXIpO3RleHQtYWxpZ246Y2VudGVyO21hcmdpbi1sZWZ0OjE0cHg7bWFyZ2luLXJpZ2h0OjE0cHh9CkBtZWRpYShtaW4t' +
    'd2lkdGg6MTEyOHB4KXsuaG93dG97bWFyZ2luLWxlZnQ6YXV0bzttYXJnaW4tcmlnaHQ6YXV0b319Ci5ob3d0byBoMiwuc2FmZXR5' +
    'IGgyLC5mYXEgaDJ7bWFyZ2luLXRvcDowfQouc3RlcHN7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnI7Z2Fw' +
    'OjE0cHg7bWFyZ2luOjE4cHggMCAyMnB4O3RleHQtYWxpZ246bGVmdH0KQG1lZGlhKG1pbi13aWR0aDo5MDBweCl7LnN0ZXBze2dy' +
    'aWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoMywxZnIpfX0KLnN0ZXB7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtib3Jk' +
    'ZXItcmFkaXVzOnZhcigtLXJhZGl1cyk7cGFkZGluZzoxOHB4O3Bvc2l0aW9uOnJlbGF0aXZlO21pbi13aWR0aDowO292ZXJmbG93' +
    'LXdyYXA6YnJlYWstd29yZH0KLnN0ZXAtbnVte2Rpc3BsYXk6aW5saW5lLWZsZXg7d2lkdGg6MzhweDtoZWlnaHQ6MzhweDtib3Jk' +
    'ZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtjb2xvcjojZmZmO2ZvbnQtd2VpZ2h0OjgwMDtmb250LXNpemU6' +
    'MS4xNXJlbTthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OmNlbnRlcn0KLnN0ZXAgaDN7bWFyZ2luOjEwcHggMCA0' +
    'cHg7Zm9udC1zaXplOjEuMThyZW19Ci5zdGVwIHB7bWFyZ2luOjA7Y29sb3I6dmFyKC0tbXV0ZWQpO2ZvbnQtc2l6ZToxLjAzcmVt' +
    'fQouc2FmZXR5e2JhY2tncm91bmQ6I2ZmZjhlNjtib3JkZXI6MXB4IHNvbGlkICNmMGRmYWU7bWFyZ2luLWxlZnQ6MTRweDttYXJn' +
    'aW4tcmlnaHQ6MTRweH0KQG1lZGlhKG1pbi13aWR0aDoxMTI4cHgpey5zYWZldHl7bWFyZ2luLWxlZnQ6YXV0bzttYXJnaW4tcmln' +
    'aHQ6YXV0b319Ci5zYWZldHkgaDJ7Y29sb3I6IzdhNTIwMH0KLnNhZmV0eSB1bHttYXJnaW46MDtwYWRkaW5nLWxlZnQ6MjJweH0K' +
    'LnNhZmV0eSBsaXttYXJnaW46OHB4IDB9Ci5mYXF7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVy' +
    'KTttYXJnaW4tbGVmdDoxNHB4O21hcmdpbi1yaWdodDoxNHB4fQpAbWVkaWEobWluLXdpZHRoOjExMjhweCl7LmZhcXttYXJnaW4t' +
    'bGVmdDphdXRvO21hcmdpbi1yaWdodDphdXRvfX0KLmZhcSBkZXRhaWxze2JvcmRlci1ib3R0b206MXB4IHNvbGlkIHZhcigtLWJv' +
    'cmRlcik7cGFkZGluZzo2cHggMH0KLmZhcSBzdW1tYXJ5e2N1cnNvcjpwb2ludGVyO2ZvbnQtd2VpZ2h0OjcwMDtwYWRkaW5nOjEw' +
    'cHggNHB4O21pbi1oZWlnaHQ6NDRweH0KLmZhcSBkZXRhaWxzIHB7bWFyZ2luOjJweCA0cHggMTJweDtjb2xvcjp2YXIoLS1tdXRl' +
    'ZCl9CmZvb3RlcntiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLWRhcmspO2NvbG9yOiNkY2VmZTY7dGV4dC1hbGlnbjpjZW50ZXI7cGFk' +
    'ZGluZzozMHB4IDE2cHggOTZweH0KLmZvb3Rlci1sb2dve2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6I2ZmZjtvYmplY3Qt' +
    'Zml0OmNvdmVyfQouZm9vdGVyLW5hbWV7Zm9udC1zaXplOjEuNHJlbTtmb250LXdlaWdodDo4MDA7Y29sb3I6I2ZmZjttYXJnaW46' +
    'OHB4IDAgNHB4fQpmb290ZXIgLnNtYWxse2ZvbnQtc2l6ZTouODZyZW07b3BhY2l0eTouODU7bWF4LXdpZHRoOjU2MHB4O21hcmdp' +
    'bjoxNHB4IGF1dG8gMH0KLmZhYntwb3NpdGlvbjpmaXhlZDtyaWdodDoxNnB4O2JvdHRvbToxNnB4O3otaW5kZXg6Mzk7YmFja2dy' +
    'b3VuZDp2YXIoLS1yZWQpO2NvbG9yOiNmZmY7Ym9yZGVyOjA7Ym9yZGVyLXJhZGl1czo5OTlweDtwYWRkaW5nOjE1cHggMjJweDtt' +
    'aW4taGVpZ2h0OjU0cHg7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjgwMDtmb250LXNpemU6MS4wMnJlbTtib3gtc2hhZG93OjAg' +
    'OHB4IDIycHggcmdiYSgxNzYsMzEsMzEsLjQyKTtjdXJzb3I6cG9pbnRlcn0KLmZhYjpob3ZlcntiYWNrZ3JvdW5kOnZhcigtLXJl' +
    'ZC1kYXJrKX0KQG1lZGlhKG1pbi13aWR0aDo4MjBweCl7LmZhYntkaXNwbGF5Om5vbmV9Zm9vdGVye3BhZGRpbmctYm90dG9tOjM0' +
    'cHh9fQoKLyogLS0tLS0tLS0tLSBtb2RhbCAvIGZvcm1zIC0tLS0tLS0tLS0gKi8KLm1vZGFse3Bvc2l0aW9uOmZpeGVkO2luc2V0' +
    'OjA7YmFja2dyb3VuZDpyZ2JhKDEwLDMwLDIyLC41OCk7ei1pbmRleDo1MDtvdmVyZmxvdy15OmF1dG87cGFkZGluZzoxMnB4Oy13' +
    'ZWJraXQtb3ZlcmZsb3ctc2Nyb2xsaW5nOnRvdWNofQoubW9kYWwtY2FyZHtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyLXJhZGl1czox' +
    'OHB4O21heC13aWR0aDo2NjBweDttYXJnaW46MThweCBhdXRvO3BhZGRpbmc6MjJweCAxOHB4O3Bvc2l0aW9uOnJlbGF0aXZlO2Jv' +
    'eC1zaGFkb3c6MCAxOHB4IDUwcHggcmdiYSgwLDAsMCwuMyl9CkBtZWRpYShtaW4td2lkdGg6NjQwcHgpey5tb2RhbC1jYXJke3Bh' +
    'ZGRpbmc6MjZweH19Ci5tb2RhbC1jbG9zZXtwb3NpdGlvbjphYnNvbHV0ZTt0b3A6MTBweDtyaWdodDoxMHB4O2JvcmRlcjowO2Jh' +
    'Y2tncm91bmQ6I2VlZjNmMDt3aWR0aDo0NHB4O2hlaWdodDo0NHB4O2JvcmRlci1yYWRpdXM6NTAlO2ZvbnQtc2l6ZToxLjFyZW07' +
    'Y3Vyc29yOnBvaW50ZXI7ei1pbmRleDozO2NvbG9yOnZhcigtLXRleHQpfQoubW9kYWwtY2FyZCBoMnttYXJnaW46MCA0NHB4IDRw' +
    'eCAwfQpmb3JtIGxhYmVse2Rpc3BsYXk6YmxvY2s7bWFyZ2luOjE0cHggMDtmb250LXdlaWdodDo2MDB9CmZvcm0gbGFiZWwgaW5w' +
    'dXQsZm9ybSBsYWJlbCBzZWxlY3QsZm9ybSBsYWJlbCB0ZXh0YXJlYXttYXJnaW4tdG9wOjZweDtmb250LXdlaWdodDo0MDB9Ci5y' +
    'b3d7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnI7Z2FwOjAgMTRweH0KQG1lZGlhKG1pbi13aWR0aDo1NjBw' +
    'eCl7LnJvd3tncmlkLXRlbXBsYXRlLWNvbHVtbnM6MWZyIDFmcn19Ci5jaGVja3tkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2Vu' +
    'dGVyO2dhcDo5cHh9CkBtZWRpYShtaW4td2lkdGg6NTYwcHgpey5jaGVja3twYWRkaW5nLXRvcDozOHB4fX0KLmNoZWNrIGlucHV0' +
    'e3dpZHRoOjIycHg7aGVpZ2h0OjIycHg7bWluLWhlaWdodDowO21hcmdpbjowO2FjY2VudC1jb2xvcjp2YXIoLS1ncmVlbil9Ci5o' +
    'aW50e2Rpc3BsYXk6YmxvY2s7Y29sb3I6dmFyKC0tbXV0ZWQpO2ZvbnQtc2l6ZTouOXJlbTtmb250LXdlaWdodDo0MDA7bWFyZ2lu' +
    'LXRvcDo0cHh9Ci5oaW50Lndhcm57YmFja2dyb3VuZDojZmZmOGU2O2JvcmRlcjoxcHggc29saWQgI2YwZGZhZTtib3JkZXItcmFk' +
    'aXVzOjEwcHg7cGFkZGluZzoxMHB4IDEycHg7Y29sb3I6IzZiNGUwMDttYXJnaW46MTZweCAwO3RleHQtYWxpZ246bGVmdH0KLmhv' +
    'bmV5cG90e3Bvc2l0aW9uOmFic29sdXRlO2xlZnQ6LTk5OTlweDtvcGFjaXR5OjA7aGVpZ2h0OjA7bWluLWhlaWdodDowfQouZXJy' +
    'b3J7YmFja2dyb3VuZDojZmRlY2VjO2NvbG9yOiM5YzFjMWM7Ym9yZGVyOjFweCBzb2xpZCAjZjVjMmMyO2JvcmRlci1yYWRpdXM6' +
    'MTBweDtwYWRkaW5nOjExcHggMTRweDtmb250LXdlaWdodDo2MDB9Ci5waG90by1wcmV2aWV3e2Rpc3BsYXk6ZmxleDtnYXA6OXB4' +
    'O2ZsZXgtd3JhcDp3cmFwfQoucGhvdG8tcHJldmlldyBmaWd1cmV7bWFyZ2luOjA7cG9zaXRpb246cmVsYXRpdmV9Ci5waG90by1w' +
    'cmV2aWV3IGltZ3t3aWR0aDo4MnB4O2hlaWdodDo4MnB4O29iamVjdC1maXQ6Y292ZXI7Ym9yZGVyLXJhZGl1czoxMXB4O2JvcmRl' +
    'cjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtkaXNwbGF5OmJsb2NrfQoucGhvdG8tcmVtb3Zle3Bvc2l0aW9uOmFic29sdXRlO3Rv' +
    'cDotOHB4O3JpZ2h0Oi04cHg7d2lkdGg6MjhweDtoZWlnaHQ6MjhweDtib3JkZXItcmFkaXVzOjUwJTtib3JkZXI6MDtiYWNrZ3Jv' +
    'dW5kOnZhcigtLXJlZCk7Y29sb3I6I2ZmZjtjdXJzb3I6cG9pbnRlcjtmb250LXNpemU6LjlyZW07bGluZS1oZWlnaHQ6MX0KI3Bv' +
    'c3RTdWNjZXNze3RleHQtYWxpZ246Y2VudGVyO3BhZGRpbmc6OHB4IDB9Ci5zdWNjZXNzLWFydHt3aWR0aDo3MnB4O2hlaWdodDo3' +
    'MnB4O21hcmdpbjo2cHggYXV0bztib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtjb2xvcjojZmZmO2Zv' +
    'bnQtc2l6ZToyLjJyZW07Zm9udC13ZWlnaHQ6ODAwO2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250' +
    'ZW50OmNlbnRlcn0KLnNlY3JldC1jb2Rle2ZvbnQtc2l6ZToyLjFyZW07bGV0dGVyLXNwYWNpbmc6NnB4O2NvbG9yOnZhcigtLXJl' +
    'ZC1kYXJrKTtmb250LXdlaWdodDo4MDA7bWFyZ2luOjRweCAwIDEycHg7d29yZC1icmVhazpicmVhay1hbGx9Ci5zdWNjZXNzLWFj' +
    'dGlvbnN7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIgMWZyO2dhcDoxMHB4O21hcmdpbjoxNHB4IDAgNnB4' +
    'fQoKLyogLS0tLS0tLS0tLSBkZXRhaWwgLS0tLS0tLS0tLSAqLwouZGV0YWlsLXBob3RvcyBpbWcubWFpbnt3aWR0aDoxMDAlO21h' +
    'eC1oZWlnaHQ6MzgwcHg7b2JqZWN0LWZpdDpjb3Zlcjtib3JkZXItcmFkaXVzOjEzcHg7ZGlzcGxheTpibG9jaztiYWNrZ3JvdW5k' +
    'OiNlOGYwZWN9Ci5kZXRhaWwtcGhvdG9zIC50aHVtYnN7ZGlzcGxheTpmbGV4O2dhcDo4cHg7bWFyZ2luLXRvcDo4cHg7b3ZlcmZs' +
    'b3cteDphdXRvfQoudGh1bWItYnRue2JvcmRlcjozcHggc29saWQgdHJhbnNwYXJlbnQ7Ym9yZGVyLXJhZGl1czoxMXB4O3BhZGRp' +
    'bmc6MDtiYWNrZ3JvdW5kOm5vbmU7Y3Vyc29yOnBvaW50ZXI7ZmxleDpub25lfQoudGh1bWItYnRuIGltZ3t3aWR0aDo3NHB4O2hl' +
    'aWdodDo3NHB4O29iamVjdC1maXQ6Y292ZXI7Ym9yZGVyLXJhZGl1czo4cHg7ZGlzcGxheTpibG9ja30KLnRodW1iLWJ0blthcmlh' +
    'LWN1cnJlbnQ9InRydWUiXXtib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pfQouZGV0YWlsLW5vLXBob3Rve2hlaWdodDoxOTBweDtk' +
    'aXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50ZXI7YmFja2dyb3VuZDp2YXIoLS1ncmVl' +
    'bi1zb2Z0KTtjb2xvcjp2YXIoLS1ncmVlbik7Ym9yZGVyLXJhZGl1czoxM3B4fQouZGV0YWlsLXRpdGxle21hcmdpbjoxNnB4IDAg' +
    'MDtmb250LXNpemU6MS41cmVtO2xpbmUtaGVpZ2h0OjEuM30KLmRldGFpbC1wcmljZXtmb250LXNpemU6MS43NXJlbTtjb2xvcjp2' +
    'YXIoLS1ncmVlbi1kYXJrKTtmb250LXdlaWdodDo4MDA7bWFyZ2luOjhweCAwfQouZGV0YWlsLXRhYmxle3dpZHRoOjEwMCU7Ym9y' +
    'ZGVyLWNvbGxhcHNlOmNvbGxhcHNlO21hcmdpbjoxNHB4IDB9Ci5kZXRhaWwtdGFibGUgdGR7cGFkZGluZzo5cHggOHB4O2JvcmRl' +
    'ci1ib3R0b206MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7dmVydGljYWwtYWxpZ246dG9wfQouZGV0YWlsLXRhYmxlIHRkOmZpcnN0' +
    'LWNoaWxke2NvbG9yOnZhcigtLW11dGVkKTt3aWR0aDozNiV9Ci5kZXNje3doaXRlLXNwYWNlOnByZS1saW5lO2JhY2tncm91bmQ6' +
    'I2Y4ZmJmOTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxMnB4O3BhZGRpbmc6MTRweH0KLmNv' +
    'bnRhY3Qtcm93e2Rpc3BsYXk6Z3JpZDtncmlkLXRlbXBsYXRlLWNvbHVtbnM6MWZyIDFmcjtnYXA6MTBweDttYXJnaW46MTZweCAw' +
    'IDhweH0KLmNvbnRhY3Qtcm93IC5idG57bWluLWhlaWdodDo1NHB4O2ZvbnQtc2l6ZToxLjA1cmVtfQouYnRuLXdhe2JhY2tncm91' +
    'bmQ6IzEyOGM0Yjtjb2xvcjojZmZmfS5idG4td2E6aG92ZXJ7YmFja2dyb3VuZDojMGQ3MDM5fQouZGV0YWlsLXRvb2xze2Rpc3Bs' +
    'YXk6ZmxleDtmbGV4LXdyYXA6d3JhcDtnYXA6OHB4O21hcmdpbjoxMHB4IDB9Ci5zb2xkLW5vdGV7YmFja2dyb3VuZDojZWVmMWVm' +
    'O2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjEycHg7cGFkZGluZzoxM3B4IDE1cHg7Zm9udC13' +
    'ZWlnaHQ6NzAwO3RleHQtYWxpZ246Y2VudGVyfQouc2VsbGVyLWFjdGlvbnN7Ym9yZGVyLXRvcDoxcHggZGFzaGVkIHZhcigtLWJv' +
    'cmRlcik7bWFyZ2luLXRvcDoyMHB4O3BhZGRpbmctdG9wOjE1cHg7ZGlzcGxheTpmbGV4O2ZsZXgtd3JhcDp3cmFwO2dhcDo4cHg7' +
    'YWxpZ24taXRlbXM6Y2VudGVyfQouc2VsbGVyLWFjdGlvbnMgLmJ0bntwYWRkaW5nOjlweCAxNHB4O21pbi1oZWlnaHQ6NDRweDtm' +
    'b250LXNpemU6Ljk1cmVtfQoucmVwb3J0LWxpbmt7YmFja2dyb3VuZDpub25lO2JvcmRlcjowO2NvbG9yOnZhcigtLW11dGVkKTt0' +
    'ZXh0LWRlY29yYXRpb246dW5kZXJsaW5lO2N1cnNvcjpwb2ludGVyO2ZvbnQ6aW5oZXJpdDtwYWRkaW5nOjEwcHggNnB4O21pbi1o' +
    'ZWlnaHQ6NDRweH0KLnNpbWlsYXJ7bWFyZ2luLXRvcDoyNHB4fQouc2ltaWxhciBoM3ttYXJnaW46MCAwIDEwcHh9Ci5zaW1pbGFy' +
    'LWdyaWR7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maWxsLG1pbm1heCgxNDBweCwxZnIp' +
    'KTtnYXA6MTJweH0KLmFkbWluLWJhcntiYWNrZ3JvdW5kOiMyYjIxMTg7Y29sb3I6I2ZmZTljNDtwYWRkaW5nOjEycHggMTZweDt0' +
    'ZXh0LWFsaWduOmNlbnRlcjtmb250LXdlaWdodDo3MDB9Ci5hZG1pbi1iYXIgYnV0dG9ue21hcmdpbi1sZWZ0OjEwcHh9Ci50b2Fz' +
    'dHtwb3NpdGlvbjpmaXhlZDtsZWZ0OjUwJTtib3R0b206ODRweDt0cmFuc2Zvcm06dHJhbnNsYXRlWCgtNTAlKTt6LWluZGV4Ojgw' +
    'O2JhY2tncm91bmQ6IzE3MzUyYTtjb2xvcjojZmZmO3BhZGRpbmc6MTNweCAyMHB4O2JvcmRlci1yYWRpdXM6MTJweDtib3gtc2hh' +
    'ZG93OjAgMTBweCAyOHB4IHJnYmEoMCwwLDAsLjMyKTttYXgtd2lkdGg6Y2FsYygxMDB2dyAtIDMycHgpO3RleHQtYWxpZ246Y2Vu' +
    'dGVyO2ZvbnQtd2VpZ2h0OjYwMH0KQG1lZGlhKG1pbi13aWR0aDo4MjBweCl7LnRvYXN0e2JvdHRvbToyOHB4fX0KCi8qIC0tLS0t' +
    'LS0tLS0gdjM6IGZlYXR1cmVkIHJvdywgYmFkZ2VzLCBwcmljZSBkcm9wIC0tLS0tLS0tLS0gKi8KLmZlYXR1cmVkLXNlY3Rpb257' +
    'bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjZweCAxNHB4IDJweH0KLmZlYXR1cmVkLXNlY3Rpb24gLmFkcy1o' +
    'ZWFke21hcmdpbi10b3A6MTBweH0KLmZlYXR1cmVkLXJvd3tkaXNwbGF5OmdyaWQ7Z3JpZC1hdXRvLWZsb3c6Y29sdW1uO2dyaWQt' +
    'YXV0by1jb2x1bW5zOm1pbm1heCgxNThweCw3MnZ3KTtnYXA6MTRweDtvdmVyZmxvdy14OmF1dG87cGFkZGluZzo0cHggMnB4IDE0' +
    'cHg7c2Nyb2xsYmFyLXdpZHRoOm5vbmU7LXdlYmtpdC1vdmVyZmxvdy1zY3JvbGxpbmc6dG91Y2h9Ci5mZWF0dXJlZC1yb3c6Oi13' +
    'ZWJraXQtc2Nyb2xsYmFye2Rpc3BsYXk6bm9uZX0KQG1lZGlhKG1pbi13aWR0aDo3MjBweCl7LmZlYXR1cmVkLXJvd3tncmlkLWF1' +
    'dG8tY29sdW1uczoyMzJweH19Ci5iYWRnZXN7cG9zaXRpb246YWJzb2x1dGU7dG9wOjEwcHg7bGVmdDoxMHB4O3otaW5kZXg6Mjtk' +
    'aXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2FsaWduLWl0ZW1zOmZsZXgtc3RhcnQ7Z2FwOjVweH0KLmJhZGdlcyAu' +
    'YmFkZ2V7cG9zaXRpb246c3RhdGljfQouYmFkZ2UuZHJvcHtiYWNrZ3JvdW5kOiMxMjhjNGI7Y29sb3I6I2ZmZn0KLmJhZGdlLmV4' +
    'cGlyZWR7YmFja2dyb3VuZDojOGE1YTAwO2NvbG9yOiNmZmZ9Ci5vbGQtcHJpY2V7Y29sb3I6dmFyKC0tbXV0ZWQpO2ZvbnQtd2Vp' +
    'Z2h0OjYwMDtmb250LXNpemU6Ljk1ZW19Ci5kZXRhaWwtcHJpY2UgLm9sZC1wcmljZXtmb250LXNpemU6LjU1ZW19CgovKiDgpq7g' +
    'p4vgpqzgpr7gpofgprLgp4cg4Kar4Ka/4Kay4KeN4Kaf4Ka+4KawIOCnqHjgp6gsIOCmsuCnh+CmluCmviDgpqzgpqHgprwg4KaT' +
    'IOCmquCmoeCmvOCmvuCmsCDgpq7gpqTgp4sgKDM2MC00MDBweC3gpo/gppMg4KaJ4Kaq4Kaa4KeHIOCmquCmoeCmvOCmrOCnhyDg' +
    'pqjgpr4pICovCkBtZWRpYShtYXgtd2lkdGg6ODk5cHgpewogIC5maWx0ZXJze2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIgMWZy' +
    'O2dhcDoxMHB4fQogIC5maWx0ZXItZmllbGR7Zm9udC1zaXplOi45OHJlbX0KICAuZmlsdGVycyBpbnB1dCwuZmlsdGVycyBzZWxl' +
    'Y3R7bWluLWhlaWdodDo1MHB4O2ZvbnQtc2l6ZToxcmVtfQogIC5zdGVwc3tncmlkLXRlbXBsYXRlLWNvbHVtbnM6MWZyfQp9CkBt' +
    'ZWRpYShtYXgtd2lkdGg6NDAwcHgpewogIC5maWx0ZXJze2dhcDo4cHg7cGFkZGluZy1sZWZ0OjEwcHg7cGFkZGluZy1yaWdodDox' +
    'MHB4fQogIC5ncmlke2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maWxsLG1pbm1heCgxNTBweCwxZnIpKTtnYXA6' +
    'MTBweH0KICBtYWlue3BhZGRpbmctbGVmdDoxMHB4O3BhZGRpbmctcmlnaHQ6MTBweH0KICAuZmVhdHVyZWQtc2VjdGlvbntwYWRk' +
    'aW5nLWxlZnQ6MTBweDtwYWRkaW5nLXJpZ2h0OjEwcHh9Cn0KCi8qIOCmleCnjeCmr+CmvuCmn+CmvuCml+CmsOCmv+CmsCDgppvg' +
    'pqzgpr/gprAg4Kaf4Ka+4KaH4KayOiDgpq7gp4vgpqzgpr7gpofgprLgp4cg4Keq4Kaf4Ka+IOCmleCmsOCnhyDgp6gg4Ka44Ka+' +
    '4Kaw4Ka/LCDgpqzgpqHgprwg4Kaq4Kaw4KeN4Kam4Ka+4Kav4Ka8IOCnruCmn+CmviDgpo/gppUg4Ka44Ka+4Kaw4Ka/4Kak4KeH' +
    'ICovCi5jYXQtY2hpcHN7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoNCwxZnIpO2dhcDoxMHB4O292' +
    'ZXJmbG93OnZpc2libGU7cGFkZGluZzo0cHggMCAxMnB4fQpAbWVkaWEobWluLXdpZHRoOjcyMHB4KXsuY2F0LWNoaXBze2dyaWQt' +
    'dGVtcGxhdGUtY29sdW1uczpyZXBlYXQoOCwxZnIpfX0KLmNhdC1jaGlwe21pbi13aWR0aDowO21pbi1oZWlnaHQ6MDtwYWRkaW5n' +
    'OjA7b3ZlcmZsb3c6aGlkZGVuO2dhcDowO2JvcmRlci1yYWRpdXM6MTRweH0KLmNhdC1waG90b3t3aWR0aDoxMDAlO2hlaWdodDo2' +
    'MnB4O29iamVjdC1maXQ6Y292ZXI7ZGlzcGxheTpibG9jaztiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNvZnQpfQpAbWVkaWEobWlu' +
    'LXdpZHRoOjcyMHB4KXsuY2F0LXBob3Rve2hlaWdodDo3NnB4fX0KLmNhdC1sYWJlbHtkaXNwbGF5OmJsb2NrO3dpZHRoOjEwMCU7' +
    'cGFkZGluZzo3cHggMnB4IDhweDtmb250LXNpemU6LjkycmVtO2xpbmUtaGVpZ2h0OjEuMjV9Ci5jYXQtY2hpcFthcmlhLXByZXNz' +
    'ZWQ9InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4tZGFyayk7Ym94LXNoYWRv' +
    'dzowIDAgMCAycHggdmFyKC0tZ3JlZW4tZGFyayl9Ci5jYXQtY2hpcFthcmlhLXByZXNzZWQ9InRydWUiXSAuY2F0LWxhYmVse2Nv' +
    'bG9yOiNmZmZ9CkBtZWRpYShtYXgtd2lkdGg6NDAwcHgpey5jYXQtY2hpcHN7Z2FwOjhweH0uY2F0LXBob3Rve2hlaWdodDo1NnB4' +
    'fS5jYXQtbGFiZWx7Zm9udC1zaXplOi44NnJlbTtwYWRkaW5nOjZweCAxcHggN3B4fX0KCi8qIC0tLS0tLS0tLS0gdjQ6IOCmhuCm' +
    'quCmqOCmvuCmsCDgprjgp4fgpqzgpr4g4oCUIGJhbm5lciwgc2VydmljZXMsIHBvcHVsYXIsIGJvdHRvbSBuYXYgLS0tLS0tLS0t' +
    'LSAqLwo6cm9vdHstLWJsdWU6IzBiNWNhZDstLWJsdWUtc29mdDojZThmMWZhfQouYnJhbmQgaW1ne2JvcmRlci1yYWRpdXM6MTJw' +
    'eH0KLmZvb3Rlci1sb2dve2JvcmRlci1yYWRpdXM6MTRweH0KLmJhbm5lci1zbG90e21heC13aWR0aDoxMTAwcHg7bWFyZ2luOmF1' +
    'dG87cGFkZGluZzoxNHB4IDE0cHggMH0KLmJhbm5lci1pbm5lcntkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7Z2FwOjEwcHg7' +
    'YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50' +
    'KDkwZGVnLCNmZmYzZDYsI2ZmZTllYyk7Ym9yZGVyOjEuNXB4IGRhc2hlZCAjZDlhNDQxO2JvcmRlci1yYWRpdXM6MTZweDtwYWRk' +
    'aW5nOjE2cHggMThweH0KLmJhbm5lci1pbm5lciBzdHJvbmd7ZGlzcGxheTpibG9jaztmb250LXNpemU6MS4xMnJlbTtjb2xvcjoj' +
    'NmI0ZTAwfQouYmFubmVyLWlubmVyIHNwYW57Y29sb3I6IzdhNWMxNDtmb250LXNpemU6Ljk1cmVtfQouc2VydmljZXMsLnBvcHVs' +
    'YXJ7bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjE4cHggMTRweCAycHh9Ci5zZXJ2aWNlcyBoMiwucG9wdWxh' +
    'ciBoMnttYXJnaW46MCAwIDEycHh9Ci5zZXJ2aWNlLWdyaWR7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBl' +
    'YXQoNCwxZnIpO2dhcDoxMHB4fQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsuc2VydmljZS1ncmlke2dyaWQtdGVtcGxhdGUtY29s' +
    'dW1uczpyZXBlYXQoOCwxZnIpfX0KLnNlcnZpY2UtdGlsZXtkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2FsaWdu' +
    'LWl0ZW1zOmNlbnRlcjtnYXA6M3B4O3BhZGRpbmc6MTRweCA0cHggMTFweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNv' +
    'bGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4O2ZvbnQ6aW5oZXJpdDtjdXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIo' +
    'LS10ZXh0KTttaW4td2lkdGg6MH0KLnNlcnZpY2UtdGlsZTpob3Zlcntib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pO2JveC1zaGFk' +
    'b3c6dmFyKC0tc2hhZG93KX0KLnNlcnZpY2UtdGlsZVthcmlhLXByZXNzZWQ9InRydWUiXXtib3JkZXItY29sb3I6dmFyKC0tZ3Jl' +
    'ZW4tZGFyayk7Ym94LXNoYWRvdzowIDAgMCAycHggdmFyKC0tZ3JlZW4tZGFyayk7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0' +
    'KX0KLnNlcnZpY2UtaWNvbnt3aWR0aDo0OHB4O2hlaWdodDo0OHB4O2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6dmFyKC0t' +
    'Z3JlZW4tc29mdCk7Y29sb3I6dmFyKC0tZ3JlZW4tZGFyayk7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5' +
    'LWNvbnRlbnQ6Y2VudGVyfQouc2VydmljZS1pY29uIHN2Z3t3aWR0aDoyN3B4O2hlaWdodDoyN3B4fQouc2VydmljZS10aWxlW2Rh' +
    'dGEtc2VydmljZT0iam9iIl0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5kOnZhcigtLWJsdWUtc29mdCk7Y29sb3I6dmFyKC0tYmx1' +
    'ZSl9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJkb2N0b3IiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6I2U2ZjZmMTtj' +
    'b2xvcjojMGQ3YTVmfQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0iY2FyIl0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5kOiNm' +
    'ZGVjZWM7Y29sb3I6dmFyKC0tcmVkLWRhcmspfQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0icmVudCJdIC5zZXJ2aWNlLWlj' +
    'b257YmFja2dyb3VuZDojZmZmM2Q2O2NvbG9yOiM4YTVhMDB9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJidXNpbmVzcyJd' +
    'IC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDojZWZlOWZiO2NvbG9yOiM1YjNlYTh9Ci5zZXJ2aWNlLWxhYmVse2ZvbnQtd2VpZ2h0' +
    'OjgwMDtmb250LXNpemU6LjkycmVtO2xpbmUtaGVpZ2h0OjEuMjU7dGV4dC1hbGlnbjpjZW50ZXJ9Ci5zZXJ2aWNlLXN1Yntmb250' +
    'LXNpemU6Ljc4cmVtO2NvbG9yOnZhcigtLW11dGVkKTt0ZXh0LWFsaWduOmNlbnRlcn0KLm5lYXJieS1zdHJpcHt3aWR0aDoxMDAl' +
    'O21hcmdpbi10b3A6MTJweDtwYWRkaW5nOjE1cHggMTZweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNvbGlkIHZhcigt' +
    'LWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O2ZvbnQ6aW5oZXJpdDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tbXV0ZWQp' +
    'O2N1cnNvcjpwb2ludGVyO3RleHQtYWxpZ246bGVmdDttaW4taGVpZ2h0OjUycHh9Ci5uZWFyYnktc3RyaXA6aG92ZXJ7Ym9yZGVy' +
    'LWNvbG9yOnZhcigtLWdyZWVuKTtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLnBvcHVsYXItdGFic3tkaXNwbGF5OmZsZXg7Z2Fw' +
    'OjhweDtvdmVyZmxvdy14OmF1dG87cGFkZGluZzoycHggMnB4IDEwcHg7c2Nyb2xsYmFyLXdpZHRoOm5vbmU7LXdlYmtpdC1vdmVy' +
    'Zmxvdy1zY3JvbGxpbmc6dG91Y2h9Ci5wb3B1bGFyLXRhYnM6Oi13ZWJraXQtc2Nyb2xsYmFye2Rpc3BsYXk6bm9uZX0KLnBvcHVs' +
    'YXItdGFicyBidXR0b257ZmxleDpub25lO3BhZGRpbmc6MTBweCAxOHB4O21pbi1oZWlnaHQ6NDZweDtib3JkZXItcmFkaXVzOjk5' +
    'OXB4O2JvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JhY2tncm91bmQ6I2ZmZjtmb250OmluaGVyaXQ7Zm9udC13ZWln' +
    'aHQ6NzAwO2N1cnNvcjpwb2ludGVyO2NvbG9yOnZhcigtLXRleHQpfQoucG9wdWxhci10YWJzIGJ1dHRvblthcmlhLXByZXNzZWQ9' +
    'InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWJsdWUpO2JvcmRlci1jb2xvcjp2YXIoLS1ibHVlKTtjb2xvcjojZmZmfQoudHlwZS1z' +
    'ZWN0aW9ue21heC13aWR0aDoxMTAwcHg7bWFyZ2luOmF1dG87cGFkZGluZzo4cHggMTRweCA0cHh9Ci50eXBlLXNlY3Rpb24gLmFk' +
    'cy1oZWFke2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVufQoudHlwZS1zZWN0aW9uIC5zZWUtYWxse2JhY2tncm91bmQ6bm9u' +
    'ZTtib3JkZXI6MS41cHggc29saWQgdmFyKC0tZ3JlZW4pO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2JvcmRlci1yYWRpdXM6OTk5' +
    'cHg7cGFkZGluZzo4cHggMTZweDttaW4taGVpZ2h0OjQycHg7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjcwMDtjdXJzb3I6cG9p' +
    'bnRlcn0KLnR5cGUtZW1wdHl7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBkYXNoZWQgdmFyKC0tYm9yZGVyKTtib3JkZXIt' +
    'cmFkaXVzOnZhcigtLXJhZGl1cyk7cGFkZGluZzoyMHB4O3RleHQtYWxpZ246Y2VudGVyO2NvbG9yOnZhcigtLW11dGVkKX0KLnR5' +
    'cGUtZW1wdHkgcHttYXJnaW46MCAwIDEycHh9Ci5jYXJkIC5kZXRhaWwtY3Rhe2Rpc3BsYXk6YmxvY2s7bWFyZ2luLXRvcDoxMHB4' +
    'O2JhY2tncm91bmQ6dmFyKC0tYmx1ZSk7Y29sb3I6I2ZmZjt0ZXh0LWFsaWduOmNlbnRlcjtmb250LXdlaWdodDo4MDA7Ym9yZGVy' +
    'LXJhZGl1czoxMHB4O3BhZGRpbmc6MTBweH0KLmNhcmQgLnR5cGUtcGlsbHtkaXNwbGF5OmlubGluZS1ibG9jaztiYWNrZ3JvdW5k' +
    'OnZhcigtLWJsdWUtc29mdCk7Y29sb3I6dmFyKC0tYmx1ZSk7cGFkZGluZzoxcHggOXB4O2JvcmRlci1yYWRpdXM6OTk5cHg7Zm9u' +
    'dC1zaXplOi44cmVtO2ZvbnQtd2VpZ2h0OjgwMH0KLm5vLXBob3Rve2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6NnB4O2ZvbnQt' +
    'd2VpZ2h0OjgwMDtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLmJvdHRvbS1uYXZ7ZGlzcGxheTpub25lfQpAbWVkaWEobWF4LXdp' +
    'ZHRoOjgxOXB4KXsKICBib2R5e3BhZGRpbmctYm90dG9tOjc4cHh9CiAgLmJvdHRvbS1uYXZ7ZGlzcGxheTpncmlkO2dyaWQtdGVt' +
    'cGxhdGUtY29sdW1uczoxZnIgMWZyIDEuMWZyIDFmciAxZnI7cG9zaXRpb246Zml4ZWQ7bGVmdDowO3JpZ2h0OjA7Ym90dG9tOjA7' +
    'ei1pbmRleDo0NTtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyLXRvcDoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3gtc2hhZG93OjAg' +
    'LTRweCAxOHB4IHJnYmEoMCw2MCw0MCwuMTIpO3BhZGRpbmc6NnB4IDRweCBjYWxjKDZweCArIGVudihzYWZlLWFyZWEtaW5zZXQt' +
    'Ym90dG9tKSl9CiAgLmJvdHRvbS1uYXYgYnV0dG9ue2JvcmRlcjowO2JhY2tncm91bmQ6bm9uZTtmb250OmluaGVyaXQ7Zm9udC1z' +
    'aXplOi44MnJlbTtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tbXV0ZWQpO2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpj' +
    'b2x1bW47YWxpZ24taXRlbXM6Y2VudGVyO2dhcDoxcHg7bWluLWhlaWdodDo1MnB4O2N1cnNvcjpwb2ludGVyO2JvcmRlci1yYWRp' +
    'dXM6MTJweH0KICAuYm90dG9tLW5hdiBidXR0b24gc3Bhbntmb250LXNpemU6MS4yNXJlbTtsaW5lLWhlaWdodDoxLjF9CiAgLmJv' +
    'dHRvbS1uYXYgLmJvdHRvbS1wb3N0e2NvbG9yOnZhcigtLWdyZWVuLWRhcmspfQogIC5ib3R0b20tbmF2IC5ib3R0b20tcG9zdCBz' +
    'cGFue3dpZHRoOjUycHg7aGVpZ2h0OjUycHg7bWFyZ2luLXRvcDotMjZweDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnZh' +
    'cigtLWdyZWVuKTtjb2xvcjojZmZmO2ZvbnQtc2l6ZToycmVtO2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlm' +
    'eS1jb250ZW50OmNlbnRlcjtib3gtc2hhZG93OjAgOHB4IDIwcHggcmdiYSgwLDEwNiw3OCwuNDUpO2JvcmRlcjo0cHggc29saWQg' +
    'I2ZmZn0KICAuYm90dG9tLW5hdiAuYm90dG9tLXBvc3Qgc21hbGx7Zm9udC1zaXplOi44MnJlbTtmb250LXdlaWdodDo4MDB9CiAg' +
    'Zm9vdGVye3BhZGRpbmctYm90dG9tOjM0cHh9CiAgLnRvYXN0e2JvdHRvbTo5NnB4fQp9Ci50eXBlLWNob29zZXJ7Ym9yZGVyOjEu' +
    'NXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTJweDttYXJnaW46NnB4IDAgNHB4fQou' +
    'dHlwZS1jaG9vc2VyIGxlZ2VuZHtmb250LXdlaWdodDo4MDA7cGFkZGluZzowIDZweH0KLnR5cGUtZ3JpZHtkaXNwbGF5OmdyaWQ7' +
    'Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgzLDFmcik7Z2FwOjhweH0KQG1lZGlhKG1pbi13aWR0aDo1NjBweCl7LnR5cGUt' +
    'Z3JpZHtncmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KDUsMWZyKX19Ci50eXBlLWdyaWQgYnV0dG9ue3BhZGRpbmc6MTJweCA0' +
    'cHg7bWluLWhlaWdodDo1NnB4O2JvcmRlci1yYWRpdXM6MTJweDtib3JkZXI6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtiYWNr' +
    'Z3JvdW5kOiNmZmY7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjgwMDtjdXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0KX0K' +
    'LnR5cGUtZ3JpZCBidXR0b25bYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Ym9yZGVyLWNvbG9y' +
    'OnZhcigtLWdyZWVuLWRhcmspO2NvbG9yOiNmZmZ9Ci50eXBlLWdyaWQgYnV0dG9uOmRpc2FibGVke29wYWNpdHk6LjU1O2N1cnNv' +
    'cjpub3QtYWxsb3dlZH0KQG1lZGlhKG1heC13aWR0aDo0MDBweCl7CiAgLnNlcnZpY2UtZ3JpZHtnYXA6OHB4fS5zZXJ2aWNlLWxh' +
    'YmVse2ZvbnQtc2l6ZTouODRyZW19LnNlcnZpY2Utc3Vie2Rpc3BsYXk6bm9uZX0KICAuc2VydmljZS1pY29ue3dpZHRoOjQycHg7' +
    'aGVpZ2h0OjQycHh9CiAgLmJhbm5lci1pbm5lcntwYWRkaW5nOjE0cHh9CiAgLnNlcnZpY2VzLC5wb3B1bGFyLC50eXBlLXNlY3Rp' +
    'b257cGFkZGluZy1sZWZ0OjEwcHg7cGFkZGluZy1yaWdodDoxMHB4fQogIC5iYW5uZXItc2xvdHtwYWRkaW5nLWxlZnQ6MTBweDtw' +
    'YWRkaW5nLXJpZ2h0OjEwcHh9Cn0KCi8qIC0tLS0tLS0tLS0g4Kaq4KeN4Kaw4Ka24KeN4Kao4KeL4Kak4KeN4Kak4KawIC0tLS0t' +
    'LS0tLS0gKi8KLnFhLXNlY3Rpb257bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjEwcHggMTRweCA2cHh9Ci5x' +
    'YS1zZWN0aW9uIC5hZHMtaGVhZHtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEw' +
    'cHh9Ci5xYS1pbnRyb3tjb2xvcjp2YXIoLS1tdXRlZCk7bWFyZ2luOjJweCAwIDEycHh9Ci5xYS1zZWFyY2h7ZGlzcGxheTpmbGV4' +
    'O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7bWFyZ2luLWJvdHRvbToxMnB4fQoucWEtc2VhcmNoIGlucHV0e2ZsZXg6MiAxIDIwMHB4' +
    'O21pbi13aWR0aDowO3BhZGRpbmc6MTJweDttaW4taGVpZ2h0OjQ4cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2Jv' +
    'cmRlci1yYWRpdXM6MTBweDtmb250OmluaGVyaXQ7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLXRleHQpfQoucWEtc2VhcmNo' +
    'IHNlbGVjdHtmbGV4OjEgMSAxNTBweDttaW4td2lkdGg6MDtwYWRkaW5nOjEycHg7bWluLWhlaWdodDo0OHB4O2JvcmRlcjoxcHgg' +
    'c29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjEwcHg7Zm9udDppbmhlcml0O2JhY2tncm91bmQ6I2ZmZjtjb2xvcjp2' +
    'YXIoLS10ZXh0KX0KLnFhLWxpc3R7ZGlzcGxheTpncmlkO2dhcDoxMHB4fQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsucWEtbGlz' +
    'dHtncmlkLXRlbXBsYXRlLWNvbHVtbnM6MWZyIDFmcn19Ci5xYS1jYXJke2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1' +
    'bW47YWxpZ24taXRlbXM6ZmxleC1zdGFydDtnYXA6NXB4O3RleHQtYWxpZ246bGVmdDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEu' +
    'NXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTRweCAxNnB4O2ZvbnQ6aW5oZXJpdDtj' +
    'dXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0KTttaW4td2lkdGg6MDt3aWR0aDoxMDAlfQoucWEtY2FyZDpob3Zlcntib3Jk' +
    'ZXItY29sb3I6dmFyKC0tZ3JlZW4pO2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLnFhLWNhcmQgc3Ryb25ne2ZvbnQtc2l6ZTox' +
    'LjAycmVtO2xpbmUtaGVpZ2h0OjEuNDtvdmVyZmxvdy13cmFwOmFueXdoZXJlfQoucWEtY2FyZC10b3B7ZGlzcGxheTpmbGV4O2dh' +
    'cDo2cHg7ZmxleC13cmFwOndyYXA7YWxpZ24taXRlbXM6Y2VudGVyfQoucWEtdGVhbS1iYWRnZXtiYWNrZ3JvdW5kOnZhcigtLWdy' +
    'ZWVuLXNvZnQpO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO3BhZGRpbmc6MXB4IDlweDtib3JkZXItcmFkaXVzOjk5OXB4O2ZvbnQt' +
    'c2l6ZTouNzhyZW07Zm9udC13ZWlnaHQ6ODAwfQoucWEtc2VjdGlvbiAuZW1wdHl7bWFyZ2luLXRvcDowfQojcWFNb3JlQnRue21h' +
    'cmdpbi10b3A6MTJweH0KLnFhLWFjdGlvbnN7ZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7bWFyZ2luOjEwcHgg' +
    'MH0KLnFhLWFuc3dlcnN7ZGlzcGxheTpncmlkO2dhcDoxMHB4O21hcmdpbi1ib3R0b206MTRweH0KLnFhLWFuc3dlcntiYWNrZ3Jv' +
    'dW5kOiNmNmZhZjg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTRweDtwYWRkaW5nOjEzcHgg' +
    'MTVweDtvdmVyZmxvdy13cmFwOmFueXdoZXJlfQoucWEtYW5zd2VyLXRlYW17YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTti' +
    'b3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pfQoucWEtYW5zd2VyLWhlYWR7ZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndy' +
    'YXA7YWxpZ24taXRlbXM6Y2VudGVyO21hcmdpbi1ib3R0b206NHB4fQoucWEtYW5zd2VyIC5kZXNje21hcmdpbjo0cHggMDt3aGl0' +
    'ZS1zcGFjZTpwcmUtd3JhcH0KLnFhLWFuc3dlci1mb3Jte2JvcmRlci10b3A6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtwYWRk' +
    'aW5nLXRvcDoxMnB4fQpAbWVkaWEobWF4LXdpZHRoOjQwMHB4KXsucWEtc2VjdGlvbntwYWRkaW5nLWxlZnQ6MTBweDtwYWRkaW5n' +
    'LXJpZ2h0OjEwcHh9LnFhLXNlYXJjaCAuYnRue2ZsZXg6MX19CgovKiAtLS0tLS0tLS0tIHY3OiBsb2dpbiAvIGFjY291bnQgLS0t' +
    'LS0tLS0tLSAqLwojYXV0aEJ0bnttYXgtd2lkdGg6MTUwcHg7d2hpdGUtc3BhY2U6bm93cmFwO292ZXJmbG93OmhpZGRlbjt0ZXh0' +
    'LW92ZXJmbG93OmVsbGlwc2lzfQpAbWVkaWEobWF4LXdpZHRoOjU2MHB4KXsjYXV0aEJ0bntwYWRkaW5nOjExcHggMTBweDttYXgt' +
    'd2lkdGg6MTA0cHh9fQouYXV0aC1jYXJke21heC13aWR0aDo1MjBweH0KLmdvb2dsZS13cmFwe2Rpc3BsYXk6ZmxleDtqdXN0aWZ5' +
    'LWNvbnRlbnQ6Y2VudGVyO21hcmdpbjoxNnB4IDAgNHB4O21pbi1oZWlnaHQ6NDRweH0KLmdvb2dsZS1ub3Rle3RleHQtYWxpZ246' +
    'Y2VudGVyO21hcmdpbjoxMnB4IDAgMH0KLmF1dGgtZGl2aWRlcntkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2dhcDox' +
    'MnB4O21hcmdpbjoxOHB4IDAgNHB4O2NvbG9yOnZhcigtLW11dGVkKTtmb250LXdlaWdodDo2MDB9Ci5hdXRoLWRpdmlkZXI6OmJl' +
    'Zm9yZSwuYXV0aC1kaXZpZGVyOjphZnRlcntjb250ZW50OiIiO2ZsZXg6MTtib3JkZXItdG9wOjFweCBzb2xpZCB2YXIoLS1ib3Jk' +
    'ZXIpfQouYXV0aC1zd2l0Y2h7dGV4dC1hbGlnbjpjZW50ZXI7Y29sb3I6dmFyKC0tbXV0ZWQpO21hcmdpbjoxNnB4IDAgMnB4fQou' +
    'bGluay1idG57YmFja2dyb3VuZDpub25lO2JvcmRlcjowO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2ZvbnQ6aW5oZXJpdDtmb250' +
    'LXdlaWdodDo4MDA7Y3Vyc29yOnBvaW50ZXI7dGV4dC1kZWNvcmF0aW9uOnVuZGVybGluZTtwYWRkaW5nOjhweCA0cHg7bWluLWhl' +
    'aWdodDo0NHB4fQouYXV0aC1oM3ttYXJnaW46MjBweCAwIDhweH0KLm15LXJvd3tkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2Vu' +
    'dGVyO2dhcDoxMHB4O2JhY2tncm91bmQ6I2Y4ZmJmOTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1' +
    'czoxMnB4O3BhZGRpbmc6MTJweDttYXJnaW46OHB4IDB9Ci5teS1yb3ctbWFpbntmbGV4OjE7bWluLXdpZHRoOjB9Ci5teS1yb3ct' +
    'bWFpbiBzdHJvbmd7ZGlzcGxheTpibG9jaztvdmVyZmxvdzpoaWRkZW47dGV4dC1vdmVyZmxvdzplbGxpcHNpczt3aGl0ZS1zcGFj' +
    'ZTpub3dyYXB9Ci5teS1yb3cgLmJ0bntwYWRkaW5nOjlweCAxM3B4O21pbi1oZWlnaHQ6NDRweDtmb250LXNpemU6Ljk1cmVtO2Zs' +
    'ZXg6bm9uZX0KLm15LWVtcHR5e2NvbG9yOnZhcigtLW11dGVkKTtiYWNrZ3JvdW5kOiNmOGZiZjk7Ym9yZGVyOjEuNXB4IGRhc2hl' +
    'ZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTJweDtwYWRkaW5nOjE2cHg7dGV4dC1hbGlnbjpjZW50ZXJ9CiNsb2dvdXRC' +
    'dG57bWFyZ2luLXRvcDoyMnB4fQoKLyogLS0tLS0tLS0tLSDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN4Kas4KawIC8g4KaG4Kaw' +
    '4KeLIOCmruCnh+CmqOCngSAodjgpIC0tLS0tLS0tLS0gKi8KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9ImJsb29kIl0gLnNl' +
    'cnZpY2UtaWNvbntiYWNrZ3JvdW5kOiNmZGVjZWM7Y29sb3I6I2M2MjgyOH0KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9Imxv' +
    'c3Rmb3VuZCJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDojZmZmM2Q2O2NvbG9yOiM4YTVhMDB9Ci5zZXJ2aWNlLXRpbGVbZGF0' +
    'YS1zZXJ2aWNlPSJlbWVyZ2VuY3kiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6I2ZkZWNlYztjb2xvcjojYjcxYzFjfQouZW1l' +
    'cmdlbmN5e21heC13aWR0aDoxMTAwcHg7bWFyZ2luOmF1dG87cGFkZGluZzo4cHggMTRweCA0cHh9Ci5lbWVyZ2VuY3ktZ3JpZHtk' +
    'aXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgyLDFmcik7Z2FwOjEwcHh9CkBtZWRpYShtaW4td2lkdGg6' +
    'ODIwcHgpey5lbWVyZ2VuY3ktZ3JpZHtncmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KDQsMWZyKX19Ci5lbWVyZ2VuY3ktY2Fy' +
    'ZHtkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2dhcDoycHg7cGFkZGluZzoxNHB4O2JhY2tncm91bmQ6I2ZmZjti' +
    'b3JkZXI6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE2cHg7dGV4dC1kZWNvcmF0aW9uOm5vbmU7Y29s' +
    'b3I6dmFyKC0tdGV4dCk7bWluLXdpZHRoOjB9Ci5lbWVyZ2VuY3ktY2FyZC5pcy1tYWlue2JvcmRlci1jb2xvcjojYzYyODI4O2Jh' +
    'Y2tncm91bmQ6I2ZmZjVmNX0KLmVtZXJnZW5jeS1udW17Zm9udC1zaXplOjEuN3JlbTtmb250LXdlaWdodDo5MDA7Y29sb3I6I2M2' +
    'MjgyODtsaW5lLWhlaWdodDoxLjF9Ci5lbWVyZ2VuY3ktbGFiZWx7Zm9udC13ZWlnaHQ6ODAwO292ZXJmbG93LXdyYXA6YW55d2hl' +
    'cmV9Ci5lbWVyZ2VuY3ktc3Vie2NvbG9yOnZhcigtLW11dGVkKTtmb250LXNpemU6Ljg2cmVtfQouZW1lcmdlbmN5LWNhbGx7bWFy' +
    'Z2luLXRvcDo4cHg7Zm9udC13ZWlnaHQ6ODAwO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspfQoubW9yZS1saXN0e2Rpc3BsYXk6Zmxl' +
    'eDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjEwcHg7bWFyZ2luLXRvcDo2cHh9Ci5tb3JlLWl0ZW17ZGlzcGxheTpmbGV4O2Fs' +
    'aWduLWl0ZW1zOmNlbnRlcjtnYXA6MTBweDtwYWRkaW5nOjE1cHg7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBzb2xpZCB2' +
    'YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTRweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6ODAwO2N1cnNvcjpwb2ludGVy' +
    'O2NvbG9yOnZhcigtLXRleHQpO3RleHQtYWxpZ246bGVmdDttaW4taGVpZ2h0OjU2cHh9Ci5tb3JlLWl0ZW0gc21hbGx7Y29sb3I6' +
    'dmFyKC0tbXV0ZWQpO2ZvbnQtd2VpZ2h0OjUwMDttYXJnaW4tbGVmdDphdXRvO3RleHQtYWxpZ246cmlnaHR9CkBtZWRpYShtYXgt' +
    'd2lkdGg6NDAwcHgpey5lbWVyZ2VuY3ktZ3JpZHtnYXA6OHB4fS5lbWVyZ2VuY3ktY2FyZHtwYWRkaW5nOjExcHh9LmVtZXJnZW5j' +
    'eS1udW17Zm9udC1zaXplOjEuNDVyZW19fQo=', 'base64') },
  '/app.js': { type: 'text/javascript; charset=utf-8', body: Buffer.from(
    'J3VzZSBzdHJpY3QnOwpjb25zdCAkID0gcyA9PiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHMpOwpjb25zdCBCTiA9ICfgp6bgp6fg' +
    'p6jgp6ngp6rgp6vgp6zgp63gp67gp68nOwpjb25zdCB0b0JuID0gbiA9PiBTdHJpbmcobikucmVwbGFjZSgvXGQvZywgZCA9PiBC' +
    'TltOdW1iZXIoZCldKTsKY29uc3QgdG9FbiA9IHMgPT4gU3RyaW5nKHMgPT0gbnVsbCA/ICcnIDogcykucmVwbGFjZSgvW+Cnpi3g' +
    'p69dL2csIGQgPT4gU3RyaW5nKEJOLmluZGV4T2YoZCkpKTsKY29uc3QgZXNjID0gcyA9PiBTdHJpbmcocyA9PSBudWxsID8gJycg' +
    'OiBzKS5yZXBsYWNlKC9bJjw+IiddL2csIGMgPT4gKHsgJyYnOiAnJmFtcDsnLCAnPCc6ICcmbHQ7JywgJz4nOiAnJmd0OycsICci' +
    'JzogJyZxdW90OycsICInIjogJyYjMzk7JyB9W2NdKSk7CmNvbnN0IHRha2EgPSBuID0+ICfgp7MnICsgdG9CbihOdW1iZXIobiB8' +
    'fCAwKS50b0xvY2FsZVN0cmluZygnZW4tSU4nKSk7CmNvbnN0IGFkbWluUGFzc3dvcmQgPSAoKSA9PiB7IHRyeSB7IHJldHVybiBz' +
    'ZXNzaW9uU3RvcmFnZS5nZXRJdGVtKCdwYi1hZG1pbicpIHx8ICcnOyB9IGNhdGNoIHsgcmV0dXJuICcnOyB9IH07Cgpjb25zdCBD' +
    'QVRfSUNPTlMgPSB7CiAgJ+CmuOCmrCc6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdp' +
    'ZHRoPSIxLjgiIGQ9Ik00IDVoN3Y3SDR6TTEzIDVoN3Y3aC03ek00IDE0aDd2N0g0ek0xMyAxNGg3djdoLTd6Ii8+JywKICAn4Kau' +
    '4KeL4Kas4Ka+4KaH4KayJzogJzxyZWN0IHg9IjciIHk9IjIuNSIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE5IiByeD0iMiIgZmlsbD0i' +
    'bm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44Ii8+PHBhdGggc3Ryb2tlPSJjdXJyZW50Q29sb3Ii' +
    'IHN0cm9rZS13aWR0aD0iMS44IiBkPSJNMTAuNSAxOC41aDMiLz4nLAogICfgpofgprLgp4fgppXgpp/gp43gprDgpqjgpr/gppXg' +
    'p43gprgnOiAnPHJlY3QgeD0iMyIgeT0iNSIgd2lkdGg9IjE4IiBoZWlnaHQ9IjEyIiByeD0iMS41IiBmaWxsPSJub25lIiBzdHJv' +
    'a2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiLz48cGF0aCBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdp' +
    'ZHRoPSIxLjgiIGQ9Ik05IDIxaDZNMTIgMTd2NCIvPicsCiAgJ+Cmq+CmvuCmsOCnjeCmqOCmv+CmmuCmvuCmsCc6ICc8cGF0aCBm' +
    'aWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiIGQ9Ik02IDExVjZhMyAzIDAgMCAxIDMt' +
    'M2g2YTMgMyAwIDAgMSAzIDN2NU00IDEzYTIgMiAwIDAgMSA0IDB2MWg4di0xYTIgMiAwIDAgMSA0IDB2M2EyIDIgMCAwIDEtMiAy' +
    'SDZhMiAyIDAgMCAxLTItMnYtM1pNNyAxOHYyLjVNMTcgMTh2Mi41Ii8+JywKICAn4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCmvOCm' +
    'vyc6ICc8Y2lyY2xlIGN4PSI1LjUiIGN5PSIxNyIgcj0iMy4yIiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ry' +
    'b2tlLXdpZHRoPSIxLjgiLz48Y2lyY2xlIGN4PSIxOC41IiBjeT0iMTciIHI9IjMuMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJy' +
    'ZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44Ii8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9r' +
    'ZS13aWR0aD0iMS44IiBkPSJNNS41IDE3IDkgOWg0bDIuNSA4TTkgOSA3LjUgNUg1TTEzIDlsMS44LTMuNUgxNyIvPicsCiAgJ+Cm' +
    'quCni+CmtuCmvuCmlSc6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgi' +
    'IGQ9Ik05IDQgNCA3bDIgMyAyLTF2MTFoOFY5bDIgMSAyLTMtNS0zYTMgMyAwIDAgMS02IDBaIi8+JywKICAn4Kas4KaHJzogJzxw' +
    'YXRoIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjEuOCIgZD0iTTUgM2gxM2ExIDEgMCAw' +
    'IDEgMSAxdjE2SDZhMiAyIDAgMCAxLTItMlY0YTEgMSAwIDAgMSAxLTFabTAgMTVhMiAyIDAgMCAxIDItMmgxMiIvPicsCiAgJ+Cm' +
    'heCmqOCnjeCmr+CmvuCmqOCnjeCmryc6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdp' +
    'ZHRoPSIxLjgiIGQ9Ik00IDguNSAxMiA0bDggNC41djdMMTIgMjBsLTgtNC41di03Wk00IDguNSAxMiAxM2w4LTQuNU0xMiAxM3Y3' +
    'Ii8+Jwp9Owpjb25zdCBjYXRJY29uID0gbmFtZSA9PiBgPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVl' +
    'Ij4ke0NBVF9JQ09OU1tuYW1lXSB8fCBDQVRfSUNPTlNbJ+CmheCmqOCnjeCmr+CmvuCmqOCnjeCmryddfTwvc3ZnPmA7Ci8qIOCm' +
    'leCnjeCmr+CmvuCmn+CmvuCml+CmsOCmv+CmsCDgpobgprjgprIg4Kab4Kas4Ka/OiDgpq7gp4vgpqzgpr7gpofgprLgp4fgprAg' +
    '4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8IOCmruCni+CmrOCmvuCmh+Cmsiwg4Kar4Ka+4Kaw4KeN4Kao4Ka/4Kaa4Ka+4Kaw4KeH' +
    '4KawIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCDgprjgp4vgpqvgpr7igKYgKi8KY29uc3QgQ0FUX1BIT1RPUyA9IHsKICAn4Ka4' +
    '4KasJzogJy9pbWcvY2F0LWFsbC5qcGcnLCAn4Kau4KeL4Kas4Ka+4KaH4KayJzogJy9pbWcvY2F0LW1vYmlsZS5qcGcnLAogICfg' +
    'pofgprLgp4fgppXgpp/gp43gprDgpqjgpr/gppXgp43gprgnOiAnL2ltZy9jYXQtZWxlY3Ryb25pY3MuanBnJywgJ+Cmq+CmvuCm' +
    'sOCnjeCmqOCmv+CmmuCmvuCmsCc6ICcvaW1nL2NhdC1mdXJuaXR1cmUuanBnJywKICAn4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCm' +
    'vOCmvyc6ICcvaW1nL2NhdC1iaWtlLmpwZycsICfgpqrgp4vgprbgpr7gppUnOiAnL2ltZy9jYXQtY2xvdGhlcy5qcGcnLAogICfg' +
    'pqzgpocnOiAnL2ltZy9jYXQtYm9va3MuanBnJywgJ+CmheCmqOCnjeCmr+CmvuCmqOCnjeCmryc6ICcvaW1nL2NhdC1vdGhlci5q' +
    'cGcnCn07CmNvbnN0IGhlYXJ0U3ZnID0gJzxzdmcgdmlld0JveD0iMCAwIDI0IDI0IiB3aWR0aD0iMjEiIGhlaWdodD0iMjEiIGFy' +
    'aWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBmaWxsPSJjdXJyZW50Q29sb3IiIGQ9Ik0xMiAyMC43QzYuNCAxNi45IDMgMTMuNiAzIDku' +
    'OSAzIDcuMiA1IDUgNy42IDVjMS43IDAgMy4zLjkgNC40IDIuNEMxMy4xIDUuOSAxNC43IDUgMTYuNCA1IDE5IDUgMjEgNy4yIDIx' +
    'IDkuOWMwIDMuNy0zLjQgNy05IDEwLjhaIi8+PC9zdmc+JzsKY29uc3Qgbm9QaG90b1N2ZyA9ICc8c3ZnIHZpZXdCb3g9IjAgMCAy' +
    'NCAyNCIgd2lkdGg9IjU0IiBoZWlnaHQ9IjU0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJj' +
    'dXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS41IiBkPSJNNCA4aDNsMi0yLjVoNkwxNyA4aDNhMSAxIDAgMCAxIDEgMXYxMGEx' +
    'IDEgMCAwIDEtMSAxSDRhMSAxIDAgMCAxLTEtMVY5YTEgMSAwIDAgMSAxLTFaIi8+PGNpcmNsZSBjeD0iMTIiIGN5PSIxNCIgcj0i' +
    'My40IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjUiLz48L3N2Zz4nOwoKbGV0IG1l' +
    'dGEgPSB7IGNhdGVnb3JpZXM6IFtdLCBjb25kaXRpb25zOiBbXSwgZGlzdHJpY3RzOiBbXSwgdHlwZXM6IHt9IH07CmNvbnN0IFRZ' +
    'UEVfTEFCRUxTID0geyBtYXJrZXQ6ICfgpq7gpr7gprDgp43gppXgp4fgpp8nLCBqb2I6ICfgpprgpr7gppXgprDgpr8nLCBkb2N0' +
    'b3I6ICfgpqHgpr7gppXgp43gpqTgpr7gprAnLCBidXNpbmVzczogJ+CmrOCnjeCmr+CmrOCmuOCmvi/gpqbgp4vgppXgpr7gpqgn' +
    'LCByZW50OiAn4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmvicsIGJsb29kOiAn4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+Jywg' +
    'bG9zdGZvdW5kOiAn4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCmvicgfTsKY29uc3QgdHlwZU9mID0gbCA9PiBU' +
    'WVBFX0xBQkVMU1tsICYmIGwudHlwZV0gPyBsLnR5cGUgOiAnbWFya2V0JzsKY29uc3QgU09MRF9MQUJFTFMgPSB7IG1hcmtldDog' +
    'J+CmrOCmv+CmleCnjeCmsOCmvyDgprngpq/gprzgp4cg4KaX4KeH4Kab4KeHJywgam9iOiAn4Kao4Ka/4Kav4Ka84KeL4KaXIOCm' +
    'ueCmr+CmvOCnhyDgppfgp4fgppvgp4cnLCBkb2N0b3I6ICfgpqzgpqjgp43gpqcg4KaG4Kab4KeHJywgYnVzaW5lc3M6ICfgpqzg' +
    'pqjgp43gpqcg4KaG4Kab4KeHJywgcmVudDogJ+CmreCmvuCmoeCmvOCmviDgprngpq/gprzgp4cg4KaX4KeH4Kab4KeHJywgYmxv' +
    'b2Q6ICfgpo/gppbgpqgg4Kaw4KaV4KeN4KakIOCmpuCmv+CmpOCnhyDgpqrgpr7gprDgpqzgp4fgpqgg4Kao4Ka+JywgbG9zdGZv' +
    'dW5kOiAn4Kaq4Ka+4KaT4Kav4Ka84Ka+IOCml+Cnh+Cmm+CnhyAvIOCmq+Cnh+CmsOCmpCDgpqbgp4fgppPgpq/gprzgpr4g4Ka5' +
    '4Kav4Ka84KeH4Kab4KeHJyB9OwpsZXQgbGlzdGluZ3MgPSBbXTsKbGV0IGNvbXByZXNzZWRQaG90b3MgPSBbXTsKbGV0IGFjdGl2' +
    'ZUNhdGVnb3J5ID0gJyc7CmxldCBhY3RpdmVUeXBlID0gJyc7CmxldCBwb3N0VHlwZSA9ICdtYXJrZXQnOwpsZXQgZmF2T25seSA9' +
    'IGZhbHNlOwpsZXQgZWRpdGluZyA9IG51bGw7IC8vIHtpZCwgY29kZX0KbGV0IG15QWRJZCA9ICcnOwpsZXQgbG9hZFNlcSA9IDA7' +
    'Cgpjb25zdCBmYXZzID0gKCkgPT4geyB0cnkgeyByZXR1cm4gSlNPTi5wYXJzZShsb2NhbFN0b3JhZ2UuZ2V0SXRlbSgncGItZmF2' +
    'cycpIHx8ICdbXScpOyB9IGNhdGNoIHsgcmV0dXJuIFtdOyB9IH07CmNvbnN0IGlzRmF2ID0gaWQgPT4gZmF2cygpLmluY2x1ZGVz' +
    'KGlkKTsKZnVuY3Rpb24gdG9nZ2xlRmF2KGlkKSB7CiAgY29uc3QgZiA9IGZhdnMoKTsKICBjb25zdCBpID0gZi5pbmRleE9mKGlk' +
    'KTsKICBpZiAoaSA+PSAwKSBmLnNwbGljZShpLCAxKTsgZWxzZSBmLnB1c2goaWQpOwogIGxvY2FsU3RvcmFnZS5zZXRJdGVtKCdw' +
    'Yi1mYXZzJywgSlNPTi5zdHJpbmdpZnkoZi5zbGljZSgwLCAyMDApKSk7CiAgdXBkYXRlRmF2Q291bnQoKTsKICByZXR1cm4gaSA8' +
    'IDA7Cn0KZnVuY3Rpb24gdXBkYXRlRmF2Q291bnQoKSB7CiAgY29uc3QgbiA9IGZhdnMoKS5sZW5ndGg7CiAgJCgnI2ZhdkNvdW50' +
    'JykuaGlkZGVuID0gbiA9PT0gMDsKICAkKCcjZmF2Q291bnQnKS50ZXh0Q29udGVudCA9IHRvQm4obik7Cn0KCmxldCB0b2FzdFRp' +
    'bWVyOwpmdW5jdGlvbiB0b2FzdChtc2cpIHsKICBjb25zdCB0ID0gJCgnI3RvYXN0Jyk7CiAgdC50ZXh0Q29udGVudCA9IG1zZzsK' +
    'ICB0LmhpZGRlbiA9IGZhbHNlOwogIGNsZWFyVGltZW91dCh0b2FzdFRpbWVyKTsKICB0b2FzdFRpbWVyID0gc2V0VGltZW91dCgo' +
    'KSA9PiB7IHQuaGlkZGVuID0gdHJ1ZTsgfSwgMzQwMCk7Cn0KCmFzeW5jIGZ1bmN0aW9uIGFwaShwYXRoLCBvcHRpb25zID0ge30p' +
    'IHsKICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChwYXRoLCB7IGhlYWRlcnM6IHsgJ0NvbnRlbnQtVHlwZSc6ICdhcHBsaWNhdGlv' +
    'bi9qc29uJywgLi4uKG9wdGlvbnMuaGVhZGVycyB8fCB7fSkgfSwgLi4ub3B0aW9ucyB9KTsKICBjb25zdCBkYXRhID0gYXdhaXQg' +
    'cmVzLmpzb24oKS5jYXRjaCgoKSA9PiAoe30pKTsKICBpZiAoIXJlcy5vaykgdGhyb3cgbmV3IEVycm9yKGRhdGEuZXJyb3IgfHwg' +
    'J+CmleCmv+Cmm+CngSDgpo/gppXgpp/gpr4g4Kat4KeB4KayIOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCDgpobgpqzgpr7gprAg4Kaa' +
    '4KeH4Ka34KeN4Kaf4Ka+IOCmleCmsOCngeCmqOClpCcpOwogIHJldHVybiBkYXRhOwp9CgpmdW5jdGlvbiB0aW1lQWdvKHRzKSB7' +
    'CiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIChEYXRlLm5vdygpIC0gTnVtYmVyKHRzIHx8IDApKSAvIDEwMDApOwogIGlmIChzIDwg' +
    'MzYwMCkgcmV0dXJuIHMgPCAxMjAgPyAn4KaP4KaH4Kau4Ka+4Kak4KeN4KawJyA6IHRvQm4oTWF0aC5mbG9vcihzIC8gNjApKSAr' +
    'ICcg4Kau4Ka/4Kao4Ka/4KafIOCmhuCml+Cnhyc7CiAgaWYgKHMgPCA4NjQwMCkgcmV0dXJuIHRvQm4oTWF0aC5mbG9vcihzIC8g' +
    'MzYwMCkpICsgJyDgppjgpqPgp43gpp/gpr4g4KaG4KaX4KeHJzsKICBpZiAocyA8IDg2NDAwICogMzApIHJldHVybiB0b0JuKE1h' +
    'dGguZmxvb3IocyAvIDg2NDAwKSkgKyAnIOCmpuCmv+CmqCDgpobgppfgp4cnOwogIHJldHVybiBuZXcgRGF0ZSh0cykudG9Mb2Nh' +
    'bGVEYXRlU3RyaW5nKCdibi1CRCcsIHsgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnbG9uZycsIHllYXI6ICdudW1lcmljJyB9KTsK' +
    'fQoKZnVuY3Rpb24gZmlsbFNlbGVjdChlbCwgaXRlbXMsIHBsYWNlaG9sZGVyKSB7CiAgZWwuaW5uZXJIVE1MID0gYDxvcHRpb24g' +
    'dmFsdWU9IiI+JHtlc2MocGxhY2Vob2xkZXIpfTwvb3B0aW9uPmAgKyBpdGVtcy5tYXAoaSA9PiBgPG9wdGlvbiB2YWx1ZT0iJHtl' +
    'c2MoaSl9Ij4ke2VzYyhpKX08L29wdGlvbj5gKS5qb2luKCcnKTsKfQoKZnVuY3Rpb24gcmVuZGVyQ2F0Q2hpcHMoKSB7CiAgY29u' +
    'c3QgdHlwZUNhdHMgPSAoYWN0aXZlVHlwZSA9PT0gJ2Jsb29kJyB8fCBhY3RpdmVUeXBlID09PSAnbG9zdGZvdW5kJykKICAgID8g' +
    'KChtZXRhLnR5cGVzICYmIG1ldGEudHlwZXNbYWN0aXZlVHlwZV0gJiYgbWV0YS50eXBlc1thY3RpdmVUeXBlXS5jYXRlZ29yaWVz' +
    'KSB8fCBbXSkgOiBudWxsOwogIGNvbnN0IGNhdHMgPSB0eXBlQ2F0cyA/IFsn4Ka44KasJywgLi4udHlwZUNhdHNdIDogWyfgprjg' +
    'pqwnLCAuLi5tZXRhLmNhdGVnb3JpZXNdOwogICQoJyNjYXRDaGlwcycpLmlubmVySFRNTCA9IGNhdHMubWFwKGMgPT4gewogICAg' +
    'Y29uc3QgdmFsID0gYyA9PT0gJ+CmuOCmrCcgPyAnJyA6IGM7CiAgICBjb25zdCBwaG90byA9IHR5cGVDYXRzID8gbnVsbCA6IENB' +
    'VF9QSE9UT1NbY107CiAgICBjb25zdCB2aXN1YWwgPSBwaG90bwogICAgICA/IGA8aW1nIGNsYXNzPSJjYXQtcGhvdG8iIHNyYz0i' +
    'JHtwaG90b30iIGFsdD0iIiB3aWR0aD0iMjU2IiBoZWlnaHQ9IjIwNSIgbG9hZGluZz0ibGF6eSIgZGVjb2Rpbmc9ImFzeW5jIj5g' +
    'CiAgICAgIDogY2F0SWNvbihjKTsKICAgIHJldHVybiBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJjYXQtY2hpcCIgZGF0' +
    'YS1jYXQ9IiR7ZXNjKHZhbCl9IiBhcmlhLXByZXNzZWQ9IiR7YWN0aXZlQ2F0ZWdvcnkgPT09IHZhbH0iIGFyaWEtbGFiZWw9IiR7' +
    'ZXNjKGMpfSDgppXgp43gpq/gpr7gpp/gpr7gppfgprDgpr8iPiR7dmlzdWFsfTxzcGFuIGNsYXNzPSJjYXQtbGFiZWwiPiR7ZXNj' +
    'KGMpfTwvc3Bhbj48L2J1dHRvbj5gOwogIH0pLmpvaW4oJycpOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5jYXQtY2hp' +
    'cCcpLmZvckVhY2goY2ggPT4gY2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICBhY3RpdmVDYXRlZ29yeSA9' +
    'IGNoLmRhdGFzZXQuY2F0OwogICAgcmVuZGVyQ2F0Q2hpcHMoKTsKICAgIGxvYWRMaXN0aW5ncygpOwogICAgJCgnI2FkcycpLnNj' +
    'cm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ3N0YXJ0JyB9KTsKICB9KSk7Cn0KCmNvbnN0IFBPUFVM' +
    'QVJfU0VBUkNIRVMgPSBbJ+CmruCni+CmrOCmvuCmh+CmsicsJ+CmuOCni+Cmq+CmvicsJ+CmrOCmvuCmh+CmlScsJ+Cmq+CnjeCm' +
    'sOCmv+CmnCcsJ+Cmn+Cmv+CmreCmvycsJ+CmluCmvuCmnycsJ+CmsuCnjeCmr+CmvuCmquCmn+CmqicsJ+CmmuCmvuCmleCmsOCm' +
    'vycsJ+CmoeCmvuCmleCnjeCmpOCmvuCmsCcsJ+CmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr4nLCfgpqbgp4vgppXgpr7gpqgn' +
    'LCfgprDgppXgp43gpqTgpqbgpr7gpqTgpr4nLCfgprngpr7gprDgpr7gpqjgp4snLCdtb2JpbGUnLCdiaWtlJywnam9iJywnZG9j' +
    'dG9yJywnYmxvb2QnXTsKZnVuY3Rpb24gZmlsbFNlYXJjaFN1Z2dlc3Rpb25zKCkgewogIGNvbnN0IGVsID0gJCgnI3NlYXJjaFN1' +
    'Z2dlc3Rpb25zJyk7CiAgaWYgKCFlbCkgcmV0dXJuOwogIGNvbnN0IHdvcmRzID0gWy4uLm5ldyBTZXQoWy4uLlBPUFVMQVJfU0VB' +
    'UkNIRVMsIC4uLm1ldGEuY2F0ZWdvcmllcywgLi4ubWV0YS5kaXN0cmljdHNdKV07CiAgZWwuaW5uZXJIVE1MID0gd29yZHMubWFw' +
    'KHcgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKHcpfSI+PC9vcHRpb24+YCkuam9pbignJyk7Cn0KCmFzeW5jIGZ1bmN0aW9uIGxv' +
    'YWRNZXRhKCkgewogIG1ldGEgPSBhd2FpdCBhcGkoJy9hcGkvbWV0YScpOwogIGlmICghbWV0YS50eXBlcyB8fCAhbWV0YS50eXBl' +
    'cy5tYXJrZXQpIHsKICAgIG1ldGEudHlwZXMgPSB7IG1hcmtldDogeyBsYWJlbDogJ+CmruCmvuCmsOCnjeCmleCnh+CmnycsIGNh' +
    'dGVnb3JpZXM6IG1ldGEuY2F0ZWdvcmllcyB9IH07CiAgfQogIGZpbGxTZWxlY3QoJCgnI2Rpc3RyaWN0RmlsdGVyJyksIG1ldGEu' +
    'ZGlzdHJpY3RzLCAn4Ka44KasIOCmnOCnh+CmsuCmvicpOwogIGZpbGxTZWxlY3QoJCgnI2NvbmRpdGlvbklucHV0JyksIG1ldGEu' +
    'Y29uZGl0aW9ucywgJ+CmrOCnh+Cmm+CnhyDgpqjgpr/gpqgnKTsKICBmaWxsU2VsZWN0KCQoJyNkaXN0cmljdElucHV0JyksIG1l' +
    'dGEuZGlzdHJpY3RzLCAn4Kas4KeH4Kab4KeHIOCmqOCmv+CmqCcpOwogIGZpbGxTZWFyY2hTdWdnZXN0aW9ucygpOwogIGZpbGxT' +
    'ZWxlY3QoJCgnI3FhVG9waWNGaWx0ZXInKSwgbWV0YS5xYVRvcGljcyB8fCBbXSwgJ+CmuOCmrCDgpqzgpr/gprfgpq/gprwnKTsK' +
    'ICBmaWxsU2VsZWN0KCQoJyNxYVRvcGljSW5wdXQnKSwgbWV0YS5xYVRvcGljcyB8fCBbXSwgJ+CmrOCnh+Cmm+CnhyDgpqjgpr/g' +
    'pqgnKTsKICBmaWxsU2VsZWN0KCQoJyNxYURpc3RyaWN0SW5wdXQnKSwgbWV0YS5kaXN0cmljdHMsICfgppzgp4fgprLgpr4g4Kas' +
    '4KeH4Kab4KeHIOCmqOCmv+CmqCAo4KaQ4Kaa4KeN4Kab4Ka/4KaVKScpOwogIHJlbmRlckNhdENoaXBzKCk7CiAgcmVuZGVyVHlw' +
    'ZUdyaWQoKTsKICBhcHBseVBvc3RUeXBlKHBvc3RUeXBlKTsKICBzeW5jVHlwZVVpKCk7Cn0KCmZ1bmN0aW9uIHNrZWxldG9uKCkg' +
    'ewogICQoJyNncmlkJykuaW5uZXJIVE1MID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogNiB9LCAoKSA9PgogICAgJzxkaXYgY2xhc3M9' +
    'InNrZWxldG9uIiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGRpdiBjbGFzcz0ic2staW1nIj48L2Rpdj48ZGl2IGNsYXNzPSJzay1saW5l' +
    'Ij48L2Rpdj48ZGl2IGNsYXNzPSJzay1saW5lIiBzdHlsZT0id2lkdGg6NTUlIj48L2Rpdj48L2Rpdj4nKS5qb2luKCcnKTsKfQoK' +
    'YXN5bmMgZnVuY3Rpb24gbG9hZExpc3RpbmdzKCkgewogIGNvbnN0IHNlcSA9ICsrbG9hZFNlcTsKICAkKCcjbG9hZEVycm9yJyku' +
    'aGlkZGVuID0gdHJ1ZTsKICBpZiAoIWxpc3RpbmdzLmxlbmd0aCkgc2tlbGV0b24oKTsKICBjb25zdCBwYXJhbXMgPSBuZXcgVVJM' +
    'U2VhcmNoUGFyYW1zKHsKICAgIHE6ICQoJyNxJykudmFsdWUudHJpbSgpLAogICAgdHlwZTogYWN0aXZlVHlwZSwKICAgIGNhdGVn' +
    'b3J5OiBhY3RpdmVDYXRlZ29yeSwKICAgIGRpc3RyaWN0OiAkKCcjZGlzdHJpY3RGaWx0ZXInKS52YWx1ZSwKICAgIHNvcnQ6ICQo' +
    'JyNzb3J0RmlsdGVyJykudmFsdWUsCiAgICBtaW46IHRvRW4oJCgnI3ByaWNlTWluJykudmFsdWUpLnJlcGxhY2UoL1teXGRdL2cs' +
    'ICcnKSwKICAgIG1heDogdG9FbigkKCcjcHJpY2VNYXgnKS52YWx1ZSkucmVwbGFjZSgvW15cZF0vZywgJycpCiAgfSk7CiAgdHJ5' +
    'IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvbGlzdGluZ3M/JyArIHBhcmFtcyk7CiAgICBpZiAoc2VxICE9PSBs' +
    'b2FkU2VxKSByZXR1cm47IC8vIOCmquCngeCmsOCmqOCniyDgpongpqTgp43gpqTgprAg4Kas4Ka+4KamCiAgICBsaXN0aW5ncyA9' +
    'IGRhdGEubGlzdGluZ3M7CiAgICByZW5kZXJHcmlkKGRhdGEudG90YWwpOwogIH0gY2F0Y2ggKGUpIHsKICAgIGlmIChzZXEgIT09' +
    'IGxvYWRTZXEpIHJldHVybjsKICAgICQoJyNncmlkJykuaW5uZXJIVE1MID0gJyc7CiAgICAkKCcjZW1wdHknKS5oaWRkZW4gPSB0' +
    'cnVlOwogICAgJCgnI2xvYWRFcnJvcicpLmhpZGRlbiA9IGZhbHNlOwogICAgJCgnI3Jlc3VsdEluZm8nKS50ZXh0Q29udGVudCA9' +
    'ICcnOwogIH0KfQoKZnVuY3Rpb24gcHJpY2VMaW5lKGwpIHsKICBjb25zdCB0ID0gdHlwZU9mKGwpOwogIGlmICh0ID09PSAnam9i' +
    'JykgewogICAgaWYgKGwucHJpY2UgJiYgbC5zYWxhcnlNYXggJiYgbC5zYWxhcnlNYXggPiBsLnByaWNlKSByZXR1cm4gYOCmrOCn' +
    'h+CmpOCmqCAke3Rha2EobC5wcmljZSl9IOKAkyAke3Rha2EobC5zYWxhcnlNYXgpfWA7CiAgICBpZiAobC5wcmljZSkgcmV0dXJu' +
    'IGDgpqzgp4fgpqTgpqggJHt0YWthKGwucHJpY2UpfWA7CiAgICBpZiAobC5zYWxhcnlNYXgpIHJldHVybiBg4Kas4KeH4Kak4Kao' +
    'ICR7dGFrYShsLnNhbGFyeU1heCl9IOCmquCmsOCnjeCmr+CmqOCnjeCmpGA7CiAgICByZXR1cm4gJ+CmrOCnh+CmpOCmqCDgpobg' +
    'prLgp4vgpprgpqjgpr4g4Ka44Ka+4Kaq4KeH4KaV4KeN4Ka34KeHJzsKICB9CiAgaWYgKHQgPT09ICdkb2N0b3InKSByZXR1cm4g' +
    'bC5wcmljZSA/IGDgpqvgpr8gJHt0YWthKGwucHJpY2UpfWAgOiAn4Kar4Ka/IOCmnOCmvuCmqOCmpOCnhyDgppXgprIg4KaV4Kaw' +
    '4KeB4KaoJzsKICBpZiAodCA9PT0gJ2J1c2luZXNzJykgcmV0dXJuIGVzYyhsLmNhdGVnb3J5IHx8ICfgpqbgp4vgppXgpr7gpqgv' +
    '4Kas4KeN4Kav4Kas4Ka44Ka+Jyk7CiAgaWYgKHQgPT09ICdyZW50JykgcmV0dXJuIGAke3Rha2EobC5wcmljZSl9PHNwYW4gY2xh' +
    'c3M9Im1ldGEiPi/gpq7gpr7gprg8L3NwYW4+YDsKICBpZiAodCA9PT0gJ2Jsb29kJykgcmV0dXJuIGDwn6m4ICR7ZXNjKGwuYmxv' +
    'b2RHcm91cCB8fCBsLmNhdGVnb3J5IHx8ICcnKX0g4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+YDsKICBpZiAodCA9PT0gJ2xvc3Rm' +
    'b3VuZCcpIHJldHVybiBsLmNhdGVnb3J5ID09PSAn4Kaq4KeH4Kav4Ka84KeH4Kab4Ka/JyA/ICfinIUg4Kaq4KeH4Kav4Ka84KeH' +
    '4Kab4Ka/JyA6ICfwn5SNIOCmueCmvuCmsOCmv+Cmr+CmvOCnh+Cmm+Cnhyc7CiAgcmV0dXJuIHRha2EobC5wcmljZSk7Cn0KZnVu' +
    'Y3Rpb24gY2FyZEh0bWwobCkgewogIGNvbnN0IHQgPSB0eXBlT2YobCk7CiAgY29uc3QgcGhvdG8gPSBsLnBob3RvcyAmJiBsLnBo' +
    'b3Rvc1swXQogICAgPyBgPGltZyBjbGFzcz0icGgiIHNyYz0iJHtlc2MobC5waG90b3NbMF0pfSIgYWx0PSIke2VzYyhsLnRpdGxl' +
    'KX0iIGxvYWRpbmc9ImxhenkiPmAKICAgIDogYDxkaXYgY2xhc3M9Im5vLXBob3RvIj4ke25vUGhvdG9Tdmd9PHNwYW4+JHtlc2Mo' +
    'VFlQRV9MQUJFTFNbdF0pfTwvc3Bhbj48L2Rpdj5gOwogIGNvbnN0IHByaWNlRHJvcHBlZCA9IHQgPT09ICdtYXJrZXQnICYmIGwu' +
    'cHJldmlvdXNQcmljZSAmJiBsLnByZXZpb3VzUHJpY2UgPiBsLnByaWNlICYmIGwuc3RhdHVzICE9PSAnc29sZCcgJiYgbC5zdGF0' +
    'dXMgIT09ICdleHBpcmVkJzsKICBjb25zdCBiYWRnZXMgPSBbCiAgICBsLnN0YXR1cyA9PT0gJ3NvbGQnID8gYDxzcGFuIGNsYXNz' +
    'PSJiYWRnZSBzb2xkIj4ke2VzYyhTT0xEX0xBQkVMU1t0XSl9PC9zcGFuPmAgOiAnJywKICAgIGwuc3RhdHVzID09PSAnZXhwaXJl' +
    'ZCcgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIGV4cGlyZWQiPuCmruCnh+Cmr+CmvOCmvuCmpiDgprbgp4fgprc8L3NwYW4+JyA6ICcn' +
    'LAogICAgbC5mZWF0dXJlZCAmJiBsLnN0YXR1cyA9PT0gJ2FjdGl2ZScgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIj7imIUg4Ka44KeH' +
    '4Kaw4Ka+IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqDwvc3Bhbj4nIDogJycsCiAgICBwcmljZURyb3BwZWQgPyAnPHNwYW4gY2xh' +
    'c3M9ImJhZGdlIGRyb3AiPuKGkyDgpqbgpr7gpq4g4KaV4Kau4KeH4Kab4KeHPC9zcGFuPicgOiAnJwogIF0uZmlsdGVyKEJvb2xl' +
    'YW4pLmpvaW4oJycpOwogIGNvbnN0IGJhZGdlID0gYmFkZ2VzID8gYDxzcGFuIGNsYXNzPSJiYWRnZXMiPiR7YmFkZ2VzfTwvc3Bh' +
    'bj5gIDogJyc7CiAgY29uc3QgY291bnQgPSAobC5waG90b0NvdW50IHx8IChsLnBob3RvcyB8fCBbXSkubGVuZ3RoKSA+IDEKICAg' +
    'ID8gYDxzcGFuIGNsYXNzPSJwaG90by1jb3VudCI+JHt0b0JuKGwucGhvdG9Db3VudCB8fCBsLnBob3Rvcy5sZW5ndGgpfeCmn+Cm' +
    'vyDgppvgpqzgpr88L3NwYW4+YCA6ICcnOwogIGNvbnN0IHN1YiA9IHQgPT09ICdtYXJrZXQnCiAgICA/IGA8c3BhbiBjbGFzcz0i' +
    'cGlsbCBwaWxsLWNvbmQiPiR7ZXNjKGwuY29uZGl0aW9uIHx8ICcnKX08L3NwYW4+ICR7ZXNjKGwuY2F0ZWdvcnkgfHwgJycpfWAK' +
    'ICAgIDogYDxzcGFuIGNsYXNzPSJ0eXBlLXBpbGwiPiR7ZXNjKFRZUEVfTEFCRUxTW3RdKX08L3NwYW4+ICR7ZXNjKGwuY2F0ZWdv' +
    'cnkgfHwgJycpfSR7bC5vcmcgPyAnIMK3ICcgKyBlc2MobC5vcmcpIDogJyd9JHt0ID09PSAnZG9jdG9yJyAmJiBsLnZpc2l0aW5n' +
    'VGltZSA/ICcgwrcg8J+VkCAnICsgZXNjKGwudmlzaXRpbmdUaW1lKSA6ICcnfSR7dCA9PT0gJ3JlbnQnICYmIGwucm9vbXMgPyAn' +
    'IMK3ICcgKyBlc2MobC5yb29tcykgOiAnJ30ke3QgPT09ICdibG9vZCcgJiYgbC5sYXN0RG9uYXRpb24gPyAnIMK3IOCmtuCnh+Cm' +
    'tyDgprDgppXgp43gpqQ6ICcgKyBlc2MobC5sYXN0RG9uYXRpb24pIDogJyd9JHt0ID09PSAnbG9zdGZvdW5kJyAmJiBsLmV2ZW50' +
    'RGF0ZSA/ICcgwrcg4Kak4Ka+4Kaw4Ka/4KaWOiAnICsgZXNjKGwuZXZlbnREYXRlKSA6ICcnfWA7CiAgcmV0dXJuIGA8YXJ0aWNs' +
    'ZSBjbGFzcz0iY2FyZCR7bC5zdGF0dXMgPT09ICdzb2xkJyB8fCBsLnN0YXR1cyA9PT0gJ2V4cGlyZWQnID8gJyBpcy1zb2xkJyA6' +
    'ICcnfSI+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImZhdi1oZWFydCIgZGF0YS1mYXY9IiR7ZXNjKGwuaWQpfSIg' +
    'YXJpYS1wcmVzc2VkPSIke2lzRmF2KGwuaWQpfSIgYXJpYS1sYWJlbD0i4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmpOCmvuCmsuCm' +
    'v+CmleCmvuCmr+CmvCDgprDgpr7gppbgp4HgpqgiPiR7aGVhcnRTdmd9PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRv' +
    'biIgY2xhc3M9ImNhcmQtbWFpbiIgZGF0YS1pZD0iJHtlc2MobC5pZCl9IiBhcmlhLWxhYmVsPSIke2VzYyhsLnRpdGxlKX0g4oCU' +
    'IOCmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgpqbgp4fgppbgp4HgpqgiPgogICAgICA8c3BhbiBjbGFzcz0iY2FyZC1waG90' +
    'byIgc3R5bGU9ImRpc3BsYXk6YmxvY2siPiR7YmFkZ2V9JHtwaG90b30ke2NvdW50fTwvc3Bhbj4KICAgICAgPHNwYW4gY2xhc3M9' +
    'ImNhcmQtYm9keSIgc3R5bGU9ImRpc3BsYXk6YmxvY2siPgogICAgICAgIDxoMz4ke2VzYyhsLnRpdGxlKX08L2gzPgogICAgICAg' +
    'IDxzcGFuIGNsYXNzPSJwcmljZSI+JHtwcmljZUxpbmUobCl9PC9zcGFuPiR7cHJpY2VEcm9wcGVkID8gYCA8cyBjbGFzcz0ib2xk' +
    'LXByaWNlIj4ke3Rha2EobC5wcmV2aW91c1ByaWNlKX08L3M+YCA6ICcnfQogICAgICAgICR7bC5uZWdvdGlhYmxlICYmICh0ID09' +
    'PSAnbWFya2V0JyB8fCB0ID09PSAncmVudCcpID8gJyA8c3BhbiBjbGFzcz0icGlsbCBwaWxsLW5lZyI+4KaG4Kay4KeL4Kaa4Kao' +
    '4Ka+IOCmuOCmvuCmquCnh+CmleCnjeCmt+Cnhzwvc3Bhbj4nIDogJyd9CiAgICAgICAgPHNwYW4gY2xhc3M9Im1ldGEiIHN0eWxl' +
    'PSJkaXNwbGF5OmJsb2NrIj7wn5ONICR7ZXNjKGwuYXJlYSl9LCAke2VzYyhsLmRpc3RyaWN0KX08L3NwYW4+CiAgICAgICAgPHNw' +
    'YW4gY2xhc3M9Im1ldGEiIHN0eWxlPSJkaXNwbGF5OmJsb2NrIj4ke3N1Yn0gwrcgJHt0aW1lQWdvKGwucmVuZXdlZEF0IHx8IGwu' +
    'Y3JlYXRlZEF0KX08L3NwYW4+CiAgICAgICAgJHt0ICE9PSAnbWFya2V0JyA/ICc8c3BhbiBjbGFzcz0iZGV0YWlsLWN0YSI+4Kas' +
    '4Ka/4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakIOCmpuCnh+CmluCngeCmqDwvc3Bhbj4nIDogJyd9CiAgICAgIDwvc3Bhbj4KICAgIDwv' +
    'YnV0dG9uPjwvYXJ0aWNsZT5gOwp9CgpmdW5jdGlvbiBiaW5kQ2FyZHMoc2NvcGUpIHsKICBzY29wZS5xdWVyeVNlbGVjdG9yQWxs' +
    'KCcuY2FyZC1tYWluJykuZm9yRWFjaChjID0+IGMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBvcGVuRGV0YWlsKGMu' +
    'ZGF0YXNldC5pZCkpKTsKICBzY29wZS5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1mYXZdJykuZm9yRWFjaChiID0+IGIuYWRkRXZl' +
    'bnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICBjb25zdCBhZGRlZCA9IHRvZ2dsZUZhdihiLmRhdGFzZXQuZmF2KTsKICAg' +
    'IGIuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoYWRkZWQpKTsKICAgIHRvYXN0KGFkZGVkID8gJ+CmquCmm+Cm' +
    'qOCnjeCmpuCnh+CmsCDgpqTgpr7gprLgpr/gppXgpr7gpq/gprwg4Kaw4Ka+4KaW4Ka+IOCmueCmr+CmvOCnh+Cmm+CnhyDinaQn' +
    'IDogJ+CmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqTgpr7gprLgpr/gppXgpr4g4Kal4KeH4KaV4KeHIOCmuOCmsOCmvuCmqOCniyDg' +
    'prngpq/gprzgp4fgppvgp4cnKTsKICAgIGlmIChmYXZPbmx5KSByZW5kZXJHcmlkKGxpc3RpbmdzLmxlbmd0aCk7CiAgfSkpOwp9' +
    'CgpmdW5jdGlvbiByZW5kZXJGZWF0dXJlZChmaWx0ZXJpbmcpIHsKICBjb25zdCBzZWN0aW9uID0gJCgnI2ZlYXR1cmVkU2VjdGlv' +
    'bicpOwogIGlmICghc2VjdGlvbikgcmV0dXJuOwogIGNvbnN0IGZlYXR1cmVkID0gZmlsdGVyaW5nID8gW10gOiBsaXN0aW5ncy5m' +
    'aWx0ZXIobCA9PiBsLmZlYXR1cmVkICYmIGwuc3RhdHVzID09PSAnYWN0aXZlJykuc2xpY2UoMCwgOCk7CiAgc2VjdGlvbi5oaWRk' +
    'ZW4gPSAhZmVhdHVyZWQubGVuZ3RoOwogIGlmIChmZWF0dXJlZC5sZW5ndGgpIHsKICAgICQoJyNmZWF0dXJlZFJvdycpLmlubmVy' +
    'SFRNTCA9IGZlYXR1cmVkLm1hcChjYXJkSHRtbCkuam9pbignJyk7CiAgICBiaW5kQ2FyZHMoJCgnI2ZlYXR1cmVkUm93JykpOwog' +
    'IH0gZWxzZSB7CiAgICAkKCcjZmVhdHVyZWRSb3cnKS5pbm5lckhUTUwgPSAnJzsKICB9Cn0KCmZ1bmN0aW9uIHJlbmRlckdyaWQo' +
    'dG90YWwpIHsKICBsZXQgc2hvd24gPSBsaXN0aW5nczsKICBpZiAoZmF2T25seSkgc2hvd24gPSBsaXN0aW5ncy5maWx0ZXIobCA9' +
    'PiBpc0ZhdihsLmlkKSk7CiAgJCgnI2dyaWQnKS5pbm5lckhUTUwgPSBzaG93bi5tYXAoY2FyZEh0bWwpLmpvaW4oJycpOwogIGJp' +
    'bmRDYXJkcygkKCcjZ3JpZCcpKTsKICBjb25zdCBmaWx0ZXJpbmcgPSAkKCcjcScpLnZhbHVlLnRyaW0oKSB8fCBhY3RpdmVDYXRl' +
    'Z29yeSB8fCBhY3RpdmVUeXBlIHx8ICQoJyNkaXN0cmljdEZpbHRlcicpLnZhbHVlIHx8CiAgICAkKCcjcHJpY2VNaW4nKS52YWx1' +
    'ZSB8fCAkKCcjcHJpY2VNYXgnKS52YWx1ZSB8fCBmYXZPbmx5OwogIHJlbmRlckZlYXR1cmVkKCEhZmlsdGVyaW5nKTsKICAkKCcj' +
    'YWRzVGl0bGUnKS50ZXh0Q29udGVudCA9IGZhdk9ubHkgPyAn4KaG4Kau4Ka+4KawIOCmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqrg' +
    'p4vgprjgp43gpp8nCiAgICA6IGFjdGl2ZUNhdGVnb3J5ID8gYWN0aXZlQ2F0ZWdvcnkgKyAnIOKAlCAnICsgKFRZUEVfTEFCRUxT' +
    'W2FjdGl2ZVR5cGVdIHx8ICfgpq7gpr7gprDgp43gppXgp4fgpp8nKQogICAgOiBhY3RpdmVUeXBlID8gVFlQRV9MQUJFTFNbYWN0' +
    'aXZlVHlwZV0gKyAnIOKAlCDgprjgpqwg4Kaq4KeL4Ka44KeN4KafJyA6ICfgprjgpqwg4Kay4Ka/4Ka44KeN4Kaf4Ka/4KaCJzsK' +
    'ICAkKCcjcmVzdWx0SW5mbycpLnRleHRDb250ZW50ID0gc2hvd24ubGVuZ3RoCiAgICA/IGAke3RvQm4oZmF2T25seSA/IHNob3du' +
    'Lmxlbmd0aCA6ICh0b3RhbCAhPSBudWxsID8gdG90YWwgOiBzaG93bi5sZW5ndGgpKX3gpp/gpr8g4Kaq4KeL4Ka44KeN4KafIOCm' +
    'quCmvuCmk+Cmr+CmvOCmviDgppfgp4fgppvgp4dgIDogJyc7CiAgY29uc3QgZW1wdHkgPSAkKCcjZW1wdHknKTsKICBlbXB0eS5o' +
    'aWRkZW4gPSBzaG93bi5sZW5ndGggPiAwOwogIGlmICghc2hvd24ubGVuZ3RoKSB7CiAgICAkKCcjZW1wdHlUaXRsZScpLnRleHRD' +
    'b250ZW50ID0gZmF2T25seSA/ICfgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+IOCmluCmvuCmsuCmvycK' +
    'ICAgICAgOiBmaWx0ZXJpbmcgPyAn4KaV4Ka/4Kab4KeBIOCmquCmvuCmk+Cmr+CmvOCmviDgpq/gpr7gpq/gprzgpqjgpr8nIDog' +
    'J+Cmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmhyc7CiAgICAkKCcjZW1wdHlUZXh0Jyku' +
    'dGV4dENvbnRlbnQgPSBmYXZPbmx5ID8gJ+CmrOCmv+CmnOCnjeCmnuCmvuCmquCmqOCnh+CmsCDgppPgpqrgprDgp4fgprAg4p2k' +
    'IOCmrOCni+CmpOCmvuCmruCnhyDgpprgpr7gpqog4Kam4Ka/4Kay4KeHIOCmj+CmluCmvuCmqOCnhyDgppzgpq7gpr4g4Ka54Kas' +
    '4KeH4KWkJwogICAgICA6IGFjdGl2ZVR5cGUgPT09ICdibG9vZCcgPyAn4KaP4KaW4Kao4KeLIOCmleCni+CmqOCniyDgprDgppXg' +
    'p43gpqTgpqbgpr7gpqTgpr4g4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCnh+CmqOCmqOCmv+ClpCDgpobgpqrgpqjgpr8g4Kaw4KaV' +
    '4KeN4KakIOCmpuCmv+CmpOCnhyDgpprgpr7gpofgprLgp4cg4Kaq4KeN4Kaw4Kal4KauIOCmquCni+CmuOCnjeCmn+Cmn+CmviDg' +
    'pobgpqrgpqjgpr/gpocg4KaV4Kaw4KeB4KaoIScKICAgICAgOiBhY3RpdmVUeXBlID09PSAnbG9zdGZvdW5kJyA/ICfgpo/gppbg' +
    'pqjgp4sg4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCmvuCmsCDgppXgp4vgpqjgp4sg4Kaq4KeL4Ka44KeN4Kaf' +
    'IOCmqOCnh+Cmh+ClpCDgppXgpr/gppvgp4Eg4Ka54Ka+4Kaw4Ka+4Kay4KeHIOCmrOCmviDgpqrgp4fgprLgp4cg4KaP4KaW4Ka+' +
    '4Kao4KeHIOCmnOCmvuCmqOCmvuCmqOClpCcKICAgICAgOiBmaWx0ZXJpbmcgPyAn4KaF4Kao4KeN4KavIOCmtuCmrOCnjeCmpiDg' +
    'pqbgpr/gpq/gprzgp4cg4KaW4KeB4KaB4Kac4KeB4KaoLCDgpqzgpr4g4Kab4Ka+4KaB4KaV4Kao4Ka/IOCmruCngeCmm+CnhyDg' +
    'pobgpqzgpr7gprAg4Kam4KeH4KaW4KeB4Kao4KWkJwogICAgICA6ICfgpqrgp43gprDgpqXgpq4g4Kaq4KeL4Ka44KeN4Kaf4Kaf' +
    '4Ka+IOCmhuCmquCmqOCmv+CmhyDgppXgprDgp4HgpqghIOCmruCmvuCmpOCnjeCmsCDgpo/gppUg4Kau4Ka/4Kao4Ka/4KafIOCm' +
    'suCmvuCml+CmrOCnh+ClpCc7CiAgfQogIHJlbmRlclR5cGVTZWN0aW9ucyghIWZpbHRlcmluZyk7Cn0KCmZ1bmN0aW9uIHJlbmRl' +
    'clR5cGVTZWN0aW9ucyhmaWx0ZXJpbmcpIHsKICBjb25zdCB3cmFwID0gJCgnI3R5cGVTZWN0aW9ucycpOwogIGlmICghd3JhcCkg' +
    'cmV0dXJuOwogIGlmIChmaWx0ZXJpbmcpIHsgd3JhcC5pbm5lckhUTUwgPSAnJzsgcmV0dXJuOyB9CiAgY29uc3Qgb3JkZXIgPSBb' +
    'J2Jsb29kJywgJ2xvc3Rmb3VuZCcsICdqb2InLCAnZG9jdG9yJywgJ2J1c2luZXNzJywgJ3JlbnQnLCAnbWFya2V0J107CiAgd3Jh' +
    'cC5pbm5lckhUTUwgPSBvcmRlci5tYXAodCA9PiB7CiAgICBjb25zdCBpdGVtcyA9IGxpc3RpbmdzLmZpbHRlcihsID0+IHR5cGVP' +
    'ZihsKSA9PT0gdCAmJiBsLnN0YXR1cyA9PT0gJ2FjdGl2ZScpLnNsaWNlKDAsIDQpOwogICAgY29uc3QgYm9keSA9IGl0ZW1zLmxl' +
    'bmd0aAogICAgICA/IGA8ZGl2IGNsYXNzPSJncmlkIj4ke2l0ZW1zLm1hcChjYXJkSHRtbCkuam9pbignJyl9PC9kaXY+YAogICAg' +
    'ICA6IGA8ZGl2IGNsYXNzPSJ0eXBlLWVtcHR5Ij48cD7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLICR7ZXNjKFRZUEVfTEFCRUxT' +
    'W3RdKX0g4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmh+ClpCDgpqrgp43gprDgpqXgpq7gpp/gpr4g4KaG4Kaq4Kao4Ka/4KaHIOCm' +
    'leCmsOCngeCmqCE8L3A+CiAgICAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4iIHR5cGU9ImJ1dHRvbiIgZGF0YS1v' +
    'cGVuLXBvc3QgZGF0YS1wb3N0LXR5cGU9IiR7dH0iPisgJHtlc2MoVFlQRV9MQUJFTFNbdF0pfSDgpqrgp4vgprjgp43gpp8g4KaV' +
    '4Kaw4KeB4KaoIOKAlCDgpqvgp43gprDgpr88L2J1dHRvbj48L2Rpdj5gOwogICAgcmV0dXJuIGA8c2VjdGlvbiBjbGFzcz0idHlw' +
    'ZS1zZWN0aW9uIiBhcmlhLWxhYmVsPSIke2VzYyhUWVBFX0xBQkVMU1t0XSl9Ij4KICAgICAgPGRpdiBjbGFzcz0iYWRzLWhlYWQi' +
    'PjxoMj4ke2VzYyhUWVBFX0xBQkVMU1t0XSl9JHtpdGVtcy5sZW5ndGggPyAnIDxzcGFuIGNsYXNzPSJ0eXBlLXBpbGwiPicgKyB0' +
    'b0JuKGl0ZW1zLmxlbmd0aCkgKyAn4Kaf4Ka/PC9zcGFuPicgOiAnJ308L2gyPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIg' +
    'Y2xhc3M9InNlZS1hbGwiIGRhdGEtc2VlLXR5cGU9IiR7dH0iPuCmuOCmrCDgpqbgp4fgppbgp4Hgpqgg4oaSPC9idXR0b24+PC9k' +
    'aXY+JHtib2R5fTwvc2VjdGlvbj5gOwogIH0pLmpvaW4oJycpOwogIGJpbmRDYXJkcyh3cmFwKTsKICB3cmFwLnF1ZXJ5U2VsZWN0' +
    'b3JBbGwoJ1tkYXRhLXNlZS10eXBlXScpLmZvckVhY2goYiA9PgogICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+' +
    'IHNldFR5cGUoYi5kYXRhc2V0LnNlZVR5cGUsIHRydWUpKSk7Cn0KCmZ1bmN0aW9uIHN5bmNUeXBlVWkoKSB7CiAgZG9jdW1lbnQu' +
    'cXVlcnlTZWxlY3RvckFsbCgnI3BvcHVsYXJUYWJzIGJ1dHRvbicpLmZvckVhY2goYiA9PgogICAgYi5zZXRBdHRyaWJ1dGUoJ2Fy' +
    'aWEtcHJlc3NlZCcsIFN0cmluZyhiLmRhdGFzZXQudHlwZSA9PT0gYWN0aXZlVHlwZSkpKTsKICBkb2N1bWVudC5xdWVyeVNlbGVj' +
    'dG9yQWxsKCcuc2VydmljZS10aWxlJykuZm9yRWFjaChiID0+IHsKICAgIGNvbnN0IGsgPSBiLmRhdGFzZXQuc2VydmljZTsKICAg' +
    'IGNvbnN0IG9uID0gayA9PT0gJ2FsbCcgPyAhYWN0aXZlVHlwZSAmJiAhYWN0aXZlQ2F0ZWdvcnkKICAgICAgOiBrID09PSAnY2Fy' +
    'JyA/IGFjdGl2ZVR5cGUgPT09ICdtYXJrZXQnICYmIGFjdGl2ZUNhdGVnb3J5ID09PSAn4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCm' +
    'vOCmvycKICAgICAgOiBrID09PSBhY3RpdmVUeXBlICYmICFhY3RpdmVDYXRlZ29yeTsKICAgIGIuc2V0QXR0cmlidXRlKCdhcmlh' +
    'LXByZXNzZWQnLCBTdHJpbmcoISFvbikpOwogIH0pOwogIGNvbnN0IGNhdFdyYXAgPSAkKCcjY2F0V3JhcCcpOwogIGlmIChjYXRX' +
    'cmFwKSBjYXRXcmFwLmhpZGRlbiA9ICEoYWN0aXZlVHlwZSA9PT0gJycgfHwgYWN0aXZlVHlwZSA9PT0gJ21hcmtldCcgfHwgYWN0' +
    'aXZlVHlwZSA9PT0gJ2Jsb29kJyB8fCBhY3RpdmVUeXBlID09PSAnbG9zdGZvdW5kJyk7Cn0KZnVuY3Rpb24gc2V0VHlwZSh0eXBl' +
    'LCBzY3JvbGwpIHsKICBhY3RpdmVUeXBlID0gVFlQRV9MQUJFTFNbdHlwZV0gPyB0eXBlIDogJyc7CiAgaWYgKCFbJ21hcmtldCcs' +
    'ICdibG9vZCcsICdsb3N0Zm91bmQnXS5pbmNsdWRlcyhhY3RpdmVUeXBlKSkgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsKICBmYXZPbmx5' +
    'ID0gZmFsc2U7CiAgJCgnI2ZhdkJ0bicpLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgJ2ZhbHNlJyk7CiAgcmVuZGVyQ2F0' +
    'Q2hpcHMoKTsKICBzeW5jVHlwZVVpKCk7CiAgbG9hZExpc3RpbmdzKCk7CiAgaWYgKHNjcm9sbCkgJCgnI2FkcycpLnNjcm9sbElu' +
    'dG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ3N0YXJ0JyB9KTsKfQoKLyogLS0tLS0tLS0tLSBtb2RhbCAtLS0t' +
    'LS0tLS0tICovCmxldCBsYXN0Rm9jdXMgPSBudWxsOwpmdW5jdGlvbiBvcGVuTW9kYWwoaWQpIHsKICBsYXN0Rm9jdXMgPSBkb2N1' +
    'bWVudC5hY3RpdmVFbGVtZW50OwogICQoaWQpLmhpZGRlbiA9IGZhbHNlOwogIGRvY3VtZW50LmJvZHkuc3R5bGUub3ZlcmZsb3cg' +
    'PSAnaGlkZGVuJzsKICBjb25zdCBjbG9zZSA9ICQoaWQpLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpOwogIGlmIChjbG9z' +
    'ZSkgY2xvc2UuZm9jdXMoKTsKfQpmdW5jdGlvbiBjbG9zZU1vZGFscygpIHsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcu' +
    'bW9kYWwnKS5mb3JFYWNoKG0gPT4geyBtLmhpZGRlbiA9IHRydWU7IH0pOwogIGRvY3VtZW50LmJvZHkuc3R5bGUub3ZlcmZsb3cg' +
    'PSAnJzsKICBpZiAobGFzdEZvY3VzICYmIGxhc3RGb2N1cy5mb2N1cykgbGFzdEZvY3VzLmZvY3VzKCk7CiAgaWYgKG5ldyBVUkxT' +
    'ZWFyY2hQYXJhbXMobG9jYXRpb24uc2VhcmNoKS5oYXMoJ2FkJykpIHsKICAgIGhpc3RvcnkucmVwbGFjZVN0YXRlKG51bGwsICcn' +
    'LCBsb2NhdGlvbi5wYXRobmFtZSk7CiAgfQp9CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNsb3NlXScpLmZvckVh' +
    'Y2goYiA9PiBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VNb2RhbHMpKTsKZG9jdW1lbnQucXVlcnlTZWxlY3RvckFs' +
    'bCgnLm1vZGFsJykuZm9yRWFjaChtID0+IG0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBlID0+IHsgaWYgKGUudGFyZ2V0ID09' +
    'PSBtKSBjbG9zZU1vZGFscygpOyB9KSk7CmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBlID0+IHsgaWYgKGUu' +
    'a2V5ID09PSAnRXNjYXBlJykgY2xvc2VNb2RhbHMoKTsgfSk7Cgphc3luYyBmdW5jdGlvbiBzaGFyZUFkKGwpIHsKICBjb25zdCB1' +
    'cmwgPSBsb2NhdGlvbi5vcmlnaW4gKyAnLz9hZD0nICsgZW5jb2RlVVJJQ29tcG9uZW50KGwuaWQpOwogIGNvbnN0IHRleHQgPSBg' +
    'JHtsLnRpdGxlfSAoJHtsLmFyZWF9LCAke2wuZGlzdHJpY3R9KSB8IEFwbmFyIFNoZWJhYDsKICBpZiAobmF2aWdhdG9yLnNoYXJl' +
    'KSB7CiAgICB0cnkgeyBhd2FpdCBuYXZpZ2F0b3Iuc2hhcmUoeyB0aXRsZTogJ0FwbmFyIFNoZWJhJywgdGV4dCwgdXJsIH0pOyBy' +
    'ZXR1cm47IH0gY2F0Y2ggeyAvKiDgpqzgpr7gpqTgpr/gprIg4Ka54Kay4KeHIOCmleCmquCmvyAqLyB9CiAgfQogIHRyeSB7CiAg' +
    'ICBhd2FpdCBuYXZpZ2F0b3IuY2xpcGJvYXJkLndyaXRlVGV4dCh0ZXh0ICsgJ1xuJyArIHVybCk7CiAgICB0b2FzdCgn4Kay4Ka/' +
    '4KaC4KaVIOCmleCmquCmvyDgprngpq/gprzgp4fgppvgp4fgpaQg4Kav4KeH4KaW4Ka+4Kao4KeHIOCmluCngeCmtuCmvyDgpqrg' +
    'p4fgprjgp43gpp8g4KaV4Kaw4KeHIOCmtuCnh+Cmr+CmvOCmvuCmsCDgppXgprDgp4HgpqjgpaQnKTsKICB9IGNhdGNoIHsKICAg' +
    'IHByb21wdCgn4KaP4KaHIOCmsuCmv+CmguCmleCmn+CmviDgppXgpqrgpr8g4KaV4Kaw4KeHIOCmtuCnh+Cmr+CmvOCmvuCmsCDg' +
    'ppXgprDgp4Hgpqg6JywgdXJsKTsKICB9Cn0KCi8qIC0tLS0tLS0tLS0gZGV0YWlsIC0tLS0tLS0tLS0gKi8KYXN5bmMgZnVuY3Rp' +
    'b24gb3BlbkRldGFpbChpZCkgewogIGxldCBsLCBzZWxsZXJBZHMgPSBbXTsKICB0cnkgewogICAgKHsgbGlzdGluZzogbCwgc2Vs' +
    'bGVyQWRzID0gW10gfSA9IGF3YWl0IGFwaSgnL2FwaS9saXN0aW5ncy8nICsgZW5jb2RlVVJJQ29tcG9uZW50KGlkKSkpOwogIH0g' +
    'Y2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlKTsgcmV0dXJuOyB9CiAgaGlzdG9yeS5yZXBsYWNlU3RhdGUobnVsbCwgJycsICcv' +
    'P2FkPScgKyBlbmNvZGVVUklDb21wb25lbnQobC5pZCkpOwogIGNvbnN0IG1vYmlsZSA9IFN0cmluZyhsLm1vYmlsZSB8fCAnJyk7' +
    'CiAgY29uc3QgaW50bCA9ICcrODgwJyArIG1vYmlsZS5zbGljZSgxKTsKICBjb25zdCB0ID0gdHlwZU9mKGwpOwogIGNvbnN0IHNv' +
    'bGQgPSBsLnN0YXR1cyA9PT0gJ3NvbGQnOwogIGNvbnN0IGV4cGlyZWQgPSBsLnN0YXR1cyA9PT0gJ2V4cGlyZWQnOwogIGNvbnN0' +
    'IHByaWNlRHJvcHBlZCA9IHQgPT09ICdtYXJrZXQnICYmIGwucHJldmlvdXNQcmljZSAmJiBsLnByZXZpb3VzUHJpY2UgPiBsLnBy' +
    'aWNlICYmICFzb2xkICYmICFleHBpcmVkOwogIGNvbnN0IHNlbGxlckxhYmVsID0geyBtYXJrZXQ6ICfgpqzgpr/gppXgp43gprDg' +
    'p4fgpqTgpr4nLCBqb2I6ICfgpqjgpr/gpq/gprzgp4vgppfgpqbgpr7gpqTgpr4nLCBkb2N0b3I6ICfgpqHgpr7gppXgp43gpqTg' +
    'pr7gprAnLCBidXNpbmVzczogJ+CmpuCni+CmleCmvuCmqOCmpuCmvuCmsCcsIHJlbnQ6ICfgpqzgpr7gpqHgprzgpr/gppPgpq/g' +
    'przgpr7gprLgpr4nLCBibG9vZDogJ+CmsOCmleCnjeCmpOCmpuCmvuCmpOCmvicsIGxvc3Rmb3VuZDogJ+Cmr+Cni+Cml+CmvuCm' +
    'r+Cni+CmlycgfVt0XTsKICBjb25zdCBzYWZldHlOb3RlID0gewogICAgbWFya2V0OiAn4pqg77iPIOCmnOCmv+CmqOCmv+CmuCDg' +
    'prngpr7gpqTgp4cg4Kam4KeH4KaW4KeHIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4cg4Kaf4Ka+4KaV4Ka+IOCmpuCmv+CmqOCl' +
    'pCDgpobgppfgp4cg4Kaf4Ka+4KaV4Ka+IOCmrOCmviBPVFAg4Kaq4Ka+4Kag4Ka+4Kas4KeH4KaoIOCmqOCmvuClpCcsCiAgICBq' +
    'b2I6ICfimqDvuI8g4Kaa4Ka+4KaV4Kaw4Ka/IOCmquCnh+CmpOCnhyDgpobgppfgp4cg4Kaf4Ka+4KaV4Ka+L+Cmq+CmvyDgpprg' +
    'pr7gpofgprLgp4cg4Kam4KeH4Kas4KeH4KaoIOCmqOCmvuClpCDgpqrgp43gprDgpqTgpr/gprfgp43gpqDgpr7gpqgg4Kav4Ka+' +
    '4Kaa4Ka+4KaHIOCmleCmsOCnhyDgpqTgpr7gprDgpqrgprAg4Kav4KeL4KaX4Ka+4Kav4KeL4KaXIOCmleCmsOCngeCmqOClpCcs' +
    'CiAgICBkb2N0b3I6ICfimqDvuI8g4Kaa4KeH4Kau4KeN4Kas4Ka+4Kaw4KeHIOCml+Cmv+Cmr+CmvOCnhyDgpqHgpr7gppXgp43g' +
    'pqTgpr7gprDgp4fgprAg4Kaq4Kaw4Ka/4Kaa4Kav4Ka8IOCmkyDgpq/gp4vgppfgp43gpq/gpqTgpr4g4Kav4Ka+4Kaa4Ka+4KaH' +
    'IOCmleCmsOCnhyDgpqjgpr/gpqjgpaQg4Kac4Kaw4KeB4Kaw4Ka/IOCmheCmrOCmuOCnjeCmpeCmvuCmr+CmvCDgprngpr7gprjg' +
    'pqrgpr7gpqTgpr7gprLgp4cg4Kav4Ka+4Kao4KWkJywKICAgIGJ1c2luZXNzOiAn4pqg77iPIOCmpuCni+CmleCmvuCmqOCnhyDg' +
    'ppfgpr/gpq/gprzgp4cg4Kac4Ka/4Kao4Ka/4Ka4L+CmuOCnh+CmrOCmviDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmn+Cm' +
    'vuCmleCmviDgpqbgpr/gpqjgpaQg4KaG4KaX4KeHIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWk' +
    'JywKICAgIHJlbnQ6ICfimqDvuI8g4Kas4Ka+4Ka44Ka+IOCmqOCmv+CmnOCnhyDgpqjgpr4g4Kam4KeH4KaW4KeHIOCmheCml+Cn' +
    'jeCmsOCmv+Cmri/gpqzgp4HgppXgpr/gpoIg4Kaf4Ka+4KaV4Ka+IOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQnLAog' +
    'ICAgYmxvb2Q6ICfimqDvuI8g4Kaw4KaV4KeN4Kak4KeH4KawIOCmnOCmqOCnjeCmryDgppXgppbgpqjgp4sg4KaF4KaX4KeN4Kaw' +
    '4Ka/4KauIOCmn+CmvuCmleCmviDgpqbgp4fgpqzgp4fgpqgg4Kao4Ka+4KWkIOCmueCmvuCmuOCmquCmvuCmpOCmvuCmsuCnhyDg' +
    'ppfgpr/gpq/gprzgp4cg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCngeCmqCwg4Kaw4KaV4KeN4KakIOCmpuCnh+Cmk+Cmr+CmvOCm' +
    'vuCmsCDgpobgppfgp4cg4KaX4KeN4Kaw4KeB4KaqIOCmruCmv+CmsuCmv+Cmr+CmvOCnhyDgpqjgpr/gpqjgpaQnLAogICAgbG9z' +
    'dGZvdW5kOiAn4pqg77iPIOCmnOCmv+CmqOCmv+CmuCDgpqvgp4fgprDgpqQg4Kam4KeH4KaT4Kav4Ka84Ka+4KawIOCmhuCml+Cn' +
    'hyDgpobgprjgprIg4Kau4Ka+4Kay4Ka/4KaVIOCmleCmv+CmqOCmviDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4Kao4KWkIOCm' +
    'quCngeCmsOCmuOCnjeCmleCmvuCmsOCnh+CmsCDgpqjgpr7gpq7gp4cg4KaF4KaX4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDg' +
    'pqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWkJwogIH1bdF07CiAgY29uc3QgcGhvdG9zID0gKGwucGhvdG9zIHx8IFtdKS5s' +
    'ZW5ndGgKICAgID8gYDxkaXYgY2xhc3M9ImRldGFpbC1waG90b3MiPjxpbWcgY2xhc3M9Im1haW4iIGlkPSJtYWluUGhvdG8iIHNy' +
    'Yz0iJHtlc2MobC5waG90b3NbMF0pfSIgYWx0PSIke2VzYyhsLnRpdGxlKX0iPgogICAgICAgJHtsLnBob3Rvcy5sZW5ndGggPiAx' +
    'ID8gYDxkaXYgY2xhc3M9InRodW1icyI+JHtsLnBob3Rvcy5tYXAoKHAsIGkpID0+CiAgICAgICAgIGA8YnV0dG9uIHR5cGU9ImJ1' +
    'dHRvbiIgY2xhc3M9InRodW1iLWJ0biIgZGF0YS1zcmM9IiR7ZXNjKHApfSIgYXJpYS1jdXJyZW50PSIke2kgPT09IDB9IiBhcmlh' +
    'LWxhYmVsPSIke3RvQm4oaSArIDEpfSDgpqjgpq7gp43gpqzgprAg4Kab4Kas4Ka/Ij48aW1nIHNyYz0iJHtlc2MocCl9IiBhbHQ9' +
    'IiI+PC9idXR0b24+YCkuam9pbignJyl9PC9kaXY+YCA6ICcnfTwvZGl2PmAKICAgIDogYDxkaXYgY2xhc3M9ImRldGFpbC1uby1w' +
    'aG90byI+JHtub1Bob3RvU3ZnfTwvZGl2PmA7CiAgY29uc3Qgd2hlbiA9IG5ldyBEYXRlKGwuY3JlYXRlZEF0KS50b0xvY2FsZURh' +
    'dGVTdHJpbmcoJ2JuLUJEJywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pOwogIGNv' +
    'bnN0IHNpbWlsYXIgPSBsaXN0aW5ncy5maWx0ZXIoeCA9PiB4LmlkICE9PSBsLmlkICYmIHR5cGVPZih4KSA9PT0gdCAmJiAodCAh' +
    'PT0gJ21hcmtldCcgfHwgeC5jYXRlZ29yeSA9PT0gbC5jYXRlZ29yeSkgJiYgeC5zdGF0dXMgPT09ICdhY3RpdmUnICYmCiAgICAh' +
    'KHNlbGxlckFkcyB8fCBbXSkuc29tZShzYSA9PiBzYS5pZCA9PT0geC5pZCkpLnNsaWNlKDAsIDQpOwoKICAkKCcjZGV0YWlsQm9k' +
    'eScpLmlubmVySFRNTCA9IGAKICAgICR7c29sZCA/IGA8cD48c3BhbiBjbGFzcz0iYmFkZ2Ugc29sZCIgc3R5bGU9InBvc2l0aW9u' +
    'OnN0YXRpYyI+JHtlc2MoU09MRF9MQUJFTFNbdF0pfTwvc3Bhbj48L3A+YCA6ICcnfQogICAgJHtleHBpcmVkID8gJzxwPjxzcGFu' +
    'IGNsYXNzPSJiYWRnZSBleHBpcmVkIiBzdHlsZT0icG9zaXRpb246c3RhdGljIj7gpq7gp4fgpq/gprzgpr7gpqYg4Ka24KeH4Ka3' +
    'PC9zcGFuPjwvcD4nIDogJyd9CiAgICAke2wuZmVhdHVyZWQgJiYgIXNvbGQgJiYgIWV4cGlyZWQgPyAnPHA+PHNwYW4gY2xhc3M9' +
    'ImJhZGdlIiBzdHlsZT0icG9zaXRpb246c3RhdGljIj7imIUg4Ka44KeH4Kaw4Ka+IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqDwv' +
    'c3Bhbj48L3A+JyA6ICcnfQogICAgJHtwcmljZURyb3BwZWQgPyAnPHA+PHNwYW4gY2xhc3M9ImJhZGdlIGRyb3AiIHN0eWxlPSJw' +
    'b3NpdGlvbjpzdGF0aWMiPuKGkyDgpqbgpr7gpq4g4KaV4Kau4KeH4Kab4KeHPC9zcGFuPjwvcD4nIDogJyd9CiAgICAke3Bob3Rv' +
    'c30KICAgIDxoMiBjbGFzcz0iZGV0YWlsLXRpdGxlIj4ke2VzYyhsLnRpdGxlKX08L2gyPgogICAgPGRpdiBjbGFzcz0iZGV0YWls' +
    'LXByaWNlIj4ke3ByaWNlTGluZShsKX0ke3ByaWNlRHJvcHBlZCA/IGAgPHMgY2xhc3M9Im9sZC1wcmljZSI+JHt0YWthKGwucHJl' +
    'dmlvdXNQcmljZSl9PC9zPmAgOiAnJ30ke2wubmVnb3RpYWJsZSAmJiAodCA9PT0gJ21hcmtldCcgfHwgdCA9PT0gJ3JlbnQnKSA/' +
    'ICcgPHNwYW4gY2xhc3M9InBpbGwgcGlsbC1uZWciPuCmpuCmvuCmriDgpobgprLgp4vgpprgpqjgpr4g4KaV4Kaw4Ka+IOCmr+Cm' +
    'vuCmrOCnhzwvc3Bhbj4nIDogJyd9PC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJtZXRhIj7wn5ONICR7ZXNjKGwuYXJlYSl9LCAke2Vz' +
    'YyhsLmRpc3RyaWN0KX0gwrcgJHt0aW1lQWdvKGwucmVuZXdlZEF0IHx8IGwuY3JlYXRlZEF0KX0ke2wudmlld3MgPyAnIMK3ICcg' +
    'KyB0b0JuKGwudmlld3MpICsgJyDgpqzgpr7gprAg4Kam4KeH4KaW4Ka+IOCmueCmr+CmvOCnh+Cmm+CnhycgOiAnJ308L2Rpdj4K' +
    'ICAgIDx0YWJsZSBjbGFzcz0iZGV0YWlsLXRhYmxlIj4KICAgICAgPHRyPjx0ZD7gprjgp4fgpqzgpr48L3RkPjx0ZD4ke2VzYyhU' +
    'WVBFX0xBQkVMU1t0XSl9PC90ZD48L3RyPgogICAgICA8dHI+PHRkPiR7dCA9PT0gJ2RvY3RvcicgPyAn4Kas4Ka/4Ka24KeH4Ka3' +
    '4Kac4KeN4KaeIOCmrOCmv+Cmt+Cmr+CmvCcgOiB0ID09PSAnam9iJyA/ICfgpprgpr7gppXgprDgpr/gprAg4Kan4Kaw4KaoJyA6' +
    'IHQgPT09ICdibG9vZCcgPyAn4Kaw4KaV4KeN4Kak4KeH4KawIOCml+CnjeCmsOCngeCmqicgOiB0ID09PSAnbG9zdGZvdW5kJyA/' +
    'ICfgpqfgprDgpqgnIDogJ+CmleCnjeCmr+CmvuCmn+CmvuCml+CmsOCmvyd9PC90ZD48dGQ+JHtlc2ModCA9PT0gJ2Jsb29kJyA/' +
    'IChsLmJsb29kR3JvdXAgfHwgbC5jYXRlZ29yeSkgOiBsLmNhdGVnb3J5KX08L3RkPjwvdHI+CiAgICAgICR7dCA9PT0gJ2Jsb29k' +
    'JyAmJiBsLmxhc3REb25hdGlvbiA/IGA8dHI+PHRkPuCmtuCnh+CmtyDgprDgppXgp43gpqQg4Kam4Ka/4Kav4Ka84KeH4Kab4KeH' +
    '4KaoPC90ZD48dGQ+JHtlc2MobC5sYXN0RG9uYXRpb24pfTwvdGQ+PC90cj5gIDogJyd9CiAgICAgICR7dCA9PT0gJ2xvc3Rmb3Vu' +
    'ZCcgJiYgbC5ldmVudERhdGUgPyBgPHRyPjx0ZD7gpqTgpr7gprDgpr/gppY8L3RkPjx0ZD4ke2VzYyhsLmV2ZW50RGF0ZSl9PC90' +
    'ZD48L3RyPmAgOiAnJ30KICAgICAgJHt0ID09PSAnbWFya2V0JyA/IGA8dHI+PHRkPuCmheCmrOCmuOCnjeCmpeCmvjwvdGQ+PHRk' +
    'PiR7ZXNjKGwuY29uZGl0aW9uKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAke2wub3JnID8gYDx0cj48dGQ+JHt0ID09PSAnZG9j' +
    'dG9yJyA/ICfgpprgp4fgpq7gp43gpqzgpr7gprAnIDogdCA9PT0gJ2pvYicgPyAn4Kaq4KeN4Kaw4Kak4Ka/4Ka34KeN4Kag4Ka+' +
    '4KaoJyA6ICfgpqjgpr7gpq4nfTwvdGQ+PHRkPiR7ZXNjKGwub3JnKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAke3QgPT09ICdk' +
    'b2N0b3InICYmIGwudmlzaXRpbmdUaW1lID8gYDx0cj48dGQ+4Kaw4KeL4KaX4KeAIOCmpuCnh+CmluCmvuCmsCDgprjgpq7gpq/g' +
    'prw8L3RkPjx0ZD4ke2VzYyhsLnZpc2l0aW5nVGltZSl9PC90ZD48L3RyPmAgOiAnJ30KICAgICAgJHt0ID09PSAncmVudCcgJiYg' +
    'bC5yb29tcyA/IGA8dHI+PHRkPuCmsOCngeCmri/gpqzgpr7gpqXgprDgp4Hgpq48L3RkPjx0ZD4ke2VzYyhsLnJvb21zKX08L3Rk' +
    'PjwvdHI+YCA6ICcnfQogICAgICA8dHI+PHRkPiR7dCA9PT0gJ2RvY3RvcicgPyAn4Kaa4KeH4Kau4KeN4Kas4Ka+4Kaw4KeH4Kaw' +
    'IOCmoOCmv+CmleCmvuCmqOCmvicgOiAn4Kag4Ka/4KaV4Ka+4Kao4Ka+J308L3RkPjx0ZD4ke2VzYyhsLmFyZWEpfSwgJHtlc2Mo' +
    'bC5kaXN0cmljdCl9PC90ZD48L3RyPgogICAgICA8dHI+PHRkPiR7c2VsbGVyTGFiZWx9PC90ZD48dGQ+JHtlc2MobC5zZWxsZXJO' +
    'YW1lKX08L3RkPjwvdHI+CiAgICAgIDx0cj48dGQ+4Kau4KeL4Kas4Ka+4KaH4KayPC90ZD48dGQ+PGEgaHJlZj0idGVsOiR7ZXNj' +
    'KGludGwpfSI+JHt0b0JuKG1vYmlsZSl9PC9hPjwvdGQ+PC90cj4KICAgICAgPHRyPjx0ZD7gpqrgp4vgprjgp43gpp/gp4fgprAg' +
    '4Kak4Ka+4Kaw4Ka/4KaWPC90ZD48dGQ+JHtlc2Mod2hlbil9PC90ZD48L3RyPgogICAgPC90YWJsZT4KICAgICR7bC5kZXNjcmlw' +
    'dGlvbiA/IGA8aDM+4Kas4Ka/4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakPC9oMz48cCBjbGFzcz0iZGVzYyI+JHtlc2MobC5kZXNjcmlw' +
    'dGlvbil9PC9wPmAgOiAnJ30KICAgICR7c29sZAogICAgICA/IGA8cCBjbGFzcz0ic29sZC1ub3RlIj7gpo/gpocg4Kaq4KeL4Ka4' +
    '4KeN4Kaf4Kaf4Ka/IOCmtuCnh+CmtyAoJHtlc2MoU09MRF9MQUJFTFNbdF0pfSngpaQg4Kao4Ka/4Kaa4KeHIOCmj+CmleCmhyDg' +
    'pqfgprDgpqjgp4fgprAg4KaF4Kao4KeN4KavIOCmquCni+CmuOCnjeCmnyDgpqbgp4fgppbgp4HgpqjgpaQ8L3A+YAogICAgICA6' +
    'IGV4cGlyZWQKICAgICAgPyAnPHAgY2xhc3M9InNvbGQtbm90ZSI+4KaP4KaHIOCmquCni+CmuOCnjeCmn+Cnh+CmsCDgp6ngp6Yg' +
    '4Kam4Ka/4Kao4KeH4KawIOCmruCnh+Cmr+CmvOCmvuCmpiDgprbgp4fgprfgpaQg4Kaq4KeL4Ka44KeN4Kaf4Kam4Ka+4Kak4Ka+' +
    'IOCmueCmsuCnhyDgpqjgpr/gpprgp4cg4KaX4KeL4Kaq4KaoIOCmleCni+CmoSDgpqbgpr/gpq/gprzgp4cg4oCc4KaG4Kas4Ka+' +
    '4KawIOCmmuCmvuCmsuCngSDgppXgprDgp4HgpqjigJ0g4Kaa4Ka+4Kaq4KeB4KaoIOKAlCDgpobgpqzgpr7gprAg4Kep4KemIOCm' +
    'puCmv+CmqCDgpprgpr7gprLgp4Eg4Ka54Kas4KeH4KWkPC9wPicKICAgICAgOiBgPGRpdiBjbGFzcz0iY29udGFjdC1yb3ciPgog' +
    'ICAgICAgICAgIDxhIGNsYXNzPSJidG4gYnRuLWdyZWVuIiBocmVmPSJ0ZWw6JHtlc2MoaW50bCl9Ij7wn5OeIOCmleCmsiDgppXg' +
    'prDgp4Hgpqg8L2E+CiAgICAgICAgICAgPGEgY2xhc3M9ImJ0biBidG4td2EiIHRhcmdldD0iX2JsYW5rIiByZWw9Im5vb3BlbmVy' +
    'IiBocmVmPSJodHRwczovL3dhLm1lLyR7ZXNjKGludGwuc2xpY2UoMSkpfT90ZXh0PSR7ZW5jb2RlVVJJQ29tcG9uZW50KCfgpobg' +
    'prjgprjgpr7gprLgpr7gpq7gp4Eg4KaG4Kay4Ka+4KaH4KaV4KeB4KauLCBBcG5hciBTaGViYS3gpqTgp4cg4KaG4Kaq4Kao4Ka+' +
    '4KawIOKAmCcgKyBsLnRpdGxlICsgJ+KAmSDgpqrgp4vgprjgp43gpp/gpp/gpr4g4Kam4KeH4KaW4Kay4Ka+4Kau4KWkIOCmj+Cm' +
    'n+CmviDgppXgpr8g4KaP4KaW4Kao4KeLIOCmhuCmm+Cnhz8nKX0iPvCfkqwg4Ka54KeL4Kav4Ka84Ka+4Kaf4Ka44KaF4KeN4Kav' +
    '4Ka+4KaqPC9hPgogICAgICAgICA8L2Rpdj4KICAgICAgICAgPHAgY2xhc3M9ImhpbnQiPiR7c2FmZXR5Tm90ZX08L3A+YH0KICAg' +
    'IDxkaXYgY2xhc3M9ImRldGFpbC10b29scyI+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0' +
    'dG9uIiBpZD0ic2hhcmVCdG4iPuKGlyDgprbgp4fgpq/gprzgpr7gprAg4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAgIDxidXR0' +
    'b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iZGV0YWlsRmF2QnRuIiBhcmlhLXByZXNzZWQ9IiR7' +
    'aXNGYXYobC5pZCl9Ij4ke2lzRmF2KGwuaWQpID8gJ+KdpCDgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+' +
    '4Kav4Ka8IOCmhuCmm+CnhycgOiAn4pmhIOCmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqTgpr7gprLgpr/gppXgpr7gpq/gprwg4Kaw' +
    '4Ka+4KaW4KeB4KaoJ308L2J1dHRvbj4KICAgIDwvZGl2PgogICAgPGRpdiBjbGFzcz0ic2VsbGVyLWFjdGlvbnMiPgogICAgICA8' +
    'c3BhbiBjbGFzcz0ibWV0YSI+4Kaq4KeL4Ka44KeN4Kaf4Kam4Ka+4Kak4Ka+IOCmueCmsuCnhzo8L3NwYW4+CiAgICAgIDxidXR0' +
    'b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iZWRpdEJ0biI+4Kaq4KeL4Ka44KeN4KafIOCmrOCm' +
    'puCmsuCmvuCmqDwvYnV0dG9uPgogICAgICAke3NvbGQgfHwgZXhwaXJlZAogICAgICAgID8gJzxidXR0b24gY2xhc3M9ImJ0biBi' +
    'dG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0icmVhY3RpdmF0ZUJ0biI+4KaG4Kas4Ka+4KawIOCmmuCmvuCmsuCngSDgppXg' +
    'prDgp4Hgpqg8L2J1dHRvbj4nCiAgICAgICAgOiAodCA9PT0gJ2RvY3RvcicgfHwgdCA9PT0gJ2J1c2luZXNzJykgPyAnJwogICAg' +
    'ICAgIDogYDxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0ic29sZEJ0biI+JHtlc2MoU09M' +
    'RF9MQUJFTFNbdF0pfSDgprLgpr/gppbgp4Hgpqg8L2J1dHRvbj5gfQogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLW91dGxp' +
    'bmUiIHR5cGU9ImJ1dHRvbiIgaWQ9ImRlbGV0ZUJ0biI+4Kaq4KeL4Ka44KeN4KafIOCmruCngeCmm+CngeCmqDwvYnV0dG9uPgog' +
    'ICAgICAke2FkbWluUGFzc3dvcmQoKSA/IGA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLXJlZCIgdHlwZT0iYnV0dG9uIiBpZD0iZmVh' +
    'dHVyZUJ0biI+JHtsLmZlYXR1cmVkID8gJ+CmuOCnh+CmsOCmviDgpqXgp4fgppXgp4cg4Ka44Kaw4Ka+4KaoJyA6ICfimIUg4Ka4' +
    '4KeH4Kaw4Ka+IOCmleCmsOCngeCmqCd9PC9idXR0b24+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tcmVkIiB0eXBlPSJi' +
    'dXR0b24iIGlkPSJoaWRlQnRuIj4ke2wuc3RhdHVzID09PSAnaGlkZGVuJyA/ICfgpobgpqzgpr7gprAg4Kam4KeH4KaW4Ka+4Kao' +
    'JyA6ICfgprLgp4HgppXgpr/gpq/gprzgp4cg4Kar4KeH4Kay4KeB4KaoJ308L2J1dHRvbj5gIDogJyd9CiAgICAgIDxidXR0b24g' +
    'Y2xhc3M9InJlcG9ydC1saW5rIiB0eXBlPSJidXR0b24iIGlkPSJyZXBvcnRCdG4iPuCmsOCmv+CmquCni+CmsOCnjeCmnyDgppXg' +
    'prDgp4Hgpqg8L2J1dHRvbj4KICAgIDwvZGl2PgogICAgJHsoc2VsbGVyQWRzIHx8IFtdKS5sZW5ndGggPyBgPGRpdiBjbGFzcz0i' +
    'c2ltaWxhciI+PGgzPuCmj+CmhyDgpqjgpq7gp43gpqzgprDgp4fgprAg4KaF4Kao4KeN4KavIOCmquCni+CmuOCnjeCmnzwvaDM+' +
    'PGRpdiBjbGFzcz0ic2ltaWxhci1ncmlkIiBpZD0ic2VsbGVyR3JpZCI+JHtzZWxsZXJBZHMubWFwKGNhcmRIdG1sKS5qb2luKCcn' +
    'KX08L2Rpdj48L2Rpdj5gIDogJyd9CiAgICAke3NpbWlsYXIubGVuZ3RoID8gYDxkaXYgY2xhc3M9InNpbWlsYXIiPjxoMz7gpo/g' +
    'ppXgpocg4Kan4Kaw4Kao4KeH4KawIOCmhuCmsOCmkyDgpqrgp4vgprjgp43gpp88L2gzPjxkaXYgY2xhc3M9InNpbWlsYXItZ3Jp' +
    'ZCIgaWQ9InNpbWlsYXJHcmlkIj4ke3NpbWlsYXIubWFwKGNhcmRIdG1sKS5qb2luKCcnKX08L2Rpdj48L2Rpdj5gIDogJyd9YDsK' +
    'ICBvcGVuTW9kYWwoJyNkZXRhaWxNb2RhbCcpOwogICQoJyNkZXRhaWxNb2RhbCcpLnNjcm9sbFRvcCA9IDA7CgogIGRvY3VtZW50' +
    'LnF1ZXJ5U2VsZWN0b3JBbGwoJy50aHVtYi1idG4nKS5mb3JFYWNoKHQgPT4gdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgp' +
    'ID0+IHsKICAgICQoJyNtYWluUGhvdG8nKS5zcmMgPSB0LmRhdGFzZXQuc3JjOwogICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFs' +
    'bCgnLnRodW1iLWJ0bicpLmZvckVhY2goeCA9PiB4LnNldEF0dHJpYnV0ZSgnYXJpYS1jdXJyZW50JywgU3RyaW5nKHggPT09IHQp' +
    'KSk7CiAgfSkpOwogIGNvbnN0IHNpbSA9ICQoJyNzaW1pbGFyR3JpZCcpOwogIGlmIChzaW0pIGJpbmRDYXJkcyhzaW0pOwogIGNv' +
    'bnN0IHNlbGxlckdyaWQgPSAkKCcjc2VsbGVyR3JpZCcpOwogIGlmIChzZWxsZXJHcmlkKSBiaW5kQ2FyZHMoc2VsbGVyR3JpZCk7' +
    'CgogICQoJyNzaGFyZUJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2hhcmVBZChsKSk7CiAgJCgnI2RldGFp' +
    'bEZhdkJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZSA9PiB7CiAgICBjb25zdCBhZGRlZCA9IHRvZ2dsZUZhdihsLmlk' +
    'KTsKICAgIGUuY3VycmVudFRhcmdldC5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhhZGRlZCkpOwogICAgZS5j' +
    'dXJyZW50VGFyZ2V0LnRleHRDb250ZW50ID0gYWRkZWQgPyAn4p2kIOCmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqTgpr7gprLgpr/g' +
    'ppXgpr7gpq/gprwg4KaG4Kab4KeHJyA6ICfimaEg4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmpOCmvuCmsuCmv+CmleCmvuCmr+Cm' +
    'vCDgprDgpr7gppbgp4HgpqgnOwogICAgdG9hc3QoYWRkZWQgPyAn4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmpOCmvuCmsuCmv+Cm' +
    'leCmvuCmr+CmvCDgprDgpr7gppbgpr4g4Ka54Kav4Ka84KeH4Kab4KeHIOKdpCcgOiAn4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCm' +
    'pOCmvuCmsuCmv+CmleCmviDgpqXgp4fgppXgp4cg4Ka44Kaw4Ka+4Kao4KeLIOCmueCmr+CmvOCnh+Cmm+CnhycpOwogIH0pOwoK' +
    'ICBjb25zdCBjb2RlID0gYWRtaW5QYXNzd29yZCgpID8gJycgOiB0b0VuKHByb21wdCgn4KaG4Kaq4Kao4Ka+4KawIOCml+Cni+Cm' +
    'quCmqCDgppXgp4vgpqHgpp/gpr8g4Kay4Ka/4KaW4KeB4KaoICjgpqrgp4vgprjgp43gpp8g4KaV4Kaw4Ka+4KawIOCmuOCmruCm' +
    'r+CmvCDgpqrgp4fgpq/gprzgp4fgppvgpr/gprLgp4fgpqgpOicpIHx8ICcnKS50cmltKCk7CiAgY29uc3Qgc2VsbGVyQWN0aW9u' +
    'ID0gYXN5bmMgKHBhdGgsIG1ldGhvZCwgYm9keSwgZG9uZU1zZykgPT4gewogICAgdHJ5IHsKICAgICAgYXdhaXQgYXBpKHBhdGgs' +
    'IHsgbWV0aG9kLCBib2R5OiBKU09OLnN0cmluZ2lmeShib2R5KSwgaGVhZGVyczogeyAneC1hZG1pbi1wYXNzd29yZCc6IGFkbWlu' +
    'UGFzc3dvcmQoKSB9IH0pOwogICAgICBjbG9zZU1vZGFscygpOwogICAgICBsb2FkTGlzdGluZ3MoKTsKICAgICAgdG9hc3QoZG9u' +
    'ZU1zZyk7CiAgICB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSk7IH0KICB9OwogIGNvbnN0IHNvbGRCdG4gPSAkKCcjc29s' +
    'ZEJ0bicpOwogIGlmIChzb2xkQnRuKSBzb2xkQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogICAgY29uc3Qg' +
    'Y29kZSA9IGFza0NvZGUoKTsKICAgIGlmICghYWRtaW5QYXNzd29yZCgpICYmICFjb2RlKSByZXR1cm47CiAgICBzZWxsZXJBY3Rp' +
    'b24oYC9hcGkvbGlzdGluZ3MvJHtsLmlkfS9zb2xkYCwgJ1BPU1QnLCB7IGNvZGUgfSwgJ+Cmp+CmqOCnjeCmr+CmrOCmvuCmpiEg' +
    '4Kaq4KeL4Ka44KeN4Kaf4KeHIOCmtuCnh+CmtyDgpqzgprLgp4cg4Kay4KeH4KaW4Ka+IOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCcp' +
    'OwogIH0pOwogIGNvbnN0IHJlYWN0QnRuID0gJCgnI3JlYWN0aXZhdGVCdG4nKTsKICBpZiAocmVhY3RCdG4pIHJlYWN0QnRuLmFk' +
    'ZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogICAgY29uc3QgY29kZSA9IGFza0NvZGUoKTsKICAgIGlmICghYWRtaW5Q' +
    'YXNzd29yZCgpICYmICFjb2RlKSByZXR1cm47CiAgICBzZWxsZXJBY3Rpb24oYC9hcGkvbGlzdGluZ3MvJHtsLmlkfS9yZWFjdGl2' +
    'YXRlYCwgJ1BPU1QnLCB7IGNvZGUgfSwgJ+CmquCni+CmuOCnjeCmnyDgpobgpqzgpr7gprAg4Kaa4Ka+4Kay4KeBIOCmleCmsOCm' +
    'viDgprngpq/gprzgp4fgppvgp4fgpaQnKTsKICB9KTsKICAkKCcjZGVsZXRlQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2sn' +
    'LCAoKSA9PiB7CiAgICBpZiAoIWNvbmZpcm0oJ+CmquCni+CmuOCnjeCmn+Cmn+CmvyDgprjgpqTgp43gpq/gpr/gpocg4Kau4KeB' +
    '4Kab4KeHIOCmq+Cnh+CmsuCmrOCnh+CmqD8nKSkgcmV0dXJuOwogICAgY29uc3QgY29kZSA9IGFza0NvZGUoKTsKICAgIGlmICgh' +
    'YWRtaW5QYXNzd29yZCgpICYmICFjb2RlKSByZXR1cm47CiAgICBzZWxsZXJBY3Rpb24oYC9hcGkvbGlzdGluZ3MvJHtsLmlkfWAs' +
    'ICdERUxFVEUnLCB7IGNvZGUgfSwgJ+CmquCni+CmuOCnjeCmnyDgpq7gp4Hgppvgp4cg4Kar4KeH4Kay4Ka+IOCmueCmr+CmvOCn' +
    'h+Cmm+Cnh+ClpCcpOwogIH0pOwogICQoJyNlZGl0QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICBj' +
    'b25zdCBjb2RlID0gYXNrQ29kZSgpOwogICAgaWYgKCFhZG1pblBhc3N3b3JkKCkgJiYgIWNvZGUpIHJldHVybjsKICAgIG9wZW5F' +
    'ZGl0KGwsIGNvZGUpOwogIH0pOwogIGNvbnN0IGZlYXR1cmVCdG4gPSAkKCcjZmVhdHVyZUJ0bicpOwogIGlmIChmZWF0dXJlQnRu' +
    'KSBmZWF0dXJlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4KICAgIHNlbGxlckFjdGlvbihgL2FwaS9saXN0aW5n' +
    'cy8ke2wuaWR9L2ZlYXR1cmVgLCAnUE9TVCcsIHsgZmVhdHVyZWQ6ICFsLmZlYXR1cmVkIH0sIGwuZmVhdHVyZWQgPyAn4Ka44KeH' +
    '4Kaw4Ka+IOCmpeCnh+CmleCnhyDgprjgprDgpr7gpqjgp4sg4Ka54Kav4Ka84KeH4Kab4KeH4KWkJyA6ICfgprjgp4fgprDgpr4g' +
    '4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmleCmsOCmviDgprngpq/gprzgp4fgppvgp4cg4piFJykpOwogIGNvbnN0IGhpZGVC' +
    'dG4gPSAkKCcjaGlkZUJ0bicpOwogIGlmIChoaWRlQnRuKSBoaWRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4K' +
    'ICAgIHNlbGxlckFjdGlvbihgL2FwaS9saXN0aW5ncy8ke2wuaWR9L2hpZGVgLCAnUE9TVCcsIHsgaGlkZGVuOiBsLnN0YXR1cyAh' +
    'PT0gJ2hpZGRlbicgfSwgbC5zdGF0dXMgPT09ICdoaWRkZW4nID8gJ+CmrOCmv+CmnOCnjeCmnuCmvuCmquCmqCDgpobgpqzgpr7g' +
    'prAg4Kam4KeH4KaW4Ka+4Kao4KeLIOCmueCmmuCnjeCmm+Cnh+ClpCcgOiAn4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmsuCn' +
    'geCmleCmv+Cmr+CmvOCnhyDgpqvgp4fgprLgpr4g4Ka54Kav4Ka84KeH4Kab4KeH4KWkJykpOwogICQoJyNyZXBvcnRCdG4nKS5h' +
    'ZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgIGNvbnN0IHJlYXNvbiA9IHByb21wdCgn4KaV4KeH4Kao' +
    'IOCmsOCmv+CmquCni+CmsOCnjeCmnyDgppXgprDgppvgp4fgpqg/ICjgpq3gp4Hgpq/gprzgpr4g4Kaq4KeL4Ka44KeN4KafLCDg' +
    'pq3gp4HgprIg4Kao4Kau4KeN4Kas4KawLCDgpoXgppfgp43gprDgpr/gpq4g4Kaf4Ka+4KaV4Ka+IOCmmuCnh+Cmr+CmvOCnh+Cm' +
    'm+CnhyDgpofgpqTgp43gpq/gpr7gpqbgpr8pJyk7CiAgICBpZiAocmVhc29uID09PSBudWxsKSByZXR1cm47CiAgICB0cnkgewog' +
    'ICAgICBjb25zdCByID0gYXdhaXQgYXBpKGAvYXBpL2xpc3RpbmdzLyR7bC5pZH0vcmVwb3J0YCwgeyBtZXRob2Q6ICdQT1NUJywg' +
    'Ym9keTogSlNPTi5zdHJpbmdpZnkoeyByZWFzb24gfSkgfSk7CiAgICAgIHRvYXN0KHIubWVzc2FnZSk7CiAgICB9IGNhdGNoIChl' +
    'KSB7IHRvYXN0KGUubWVzc2FnZSk7IH0KICB9KTsKfQoKLyogLS0tLS0tLS0tLSBwaG90b3MgLS0tLS0tLS0tLSAqLwovKiDgppvg' +
    'pqzgpr8g4KaG4Kaq4Kay4KeL4Kah4KeH4KawIOCmhuCml+Cnh+CmhyDgpqvgp4vgpqjgp4fgpocg4Kab4KeL4KafIOCmleCmsOCm' +
    'viDgprngpq/gprw6IOCmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiAxMjgwcHgsIEpQRUfgpaQKICAg4Kan4KeA4KawIOCmh+CmqOCn' +
    'jeCmn+CmvuCmsOCmqOCnh+Cmn+CnhyDgpqTgpr7gpqHgprzgpr7gpqTgpr7gpqHgprzgpr8g4KaJ4Kag4Kas4KeHLCBkYXRhYmFz' +
    'ZS3gppMg4Kab4KeL4KafIOCmpeCmvuCmleCmrOCnh+ClpCAqLwpjb25zdCBQSE9UT19NQVhfUFggPSAxMjgwOwpjb25zdCBQSE9U' +
    'T19UQVJHRVRfQ0hBUlMgPSA0MjAwMDA7IC8vIGRhdGEtVVJMIOCmheCmleCnjeCmt+CmsCDiiYgg4Kep4Ken4KerS0Ig4Kab4Kas' +
    '4Ka/CmZ1bmN0aW9uIHBob3RvU2NhbGUodywgaCwgbWF4UHggPSBQSE9UT19NQVhfUFgpIHsKICByZXR1cm4gTWF0aC5taW4oMSwg' +
    'bWF4UHggLyBNYXRoLm1heCh3IHx8IDEsIGggfHwgMSkpOwp9CmFzeW5jIGZ1bmN0aW9uIGxvYWRQaG90b0JpdG1hcChmaWxlKSB7' +
    'CiAgaWYgKHdpbmRvdy5jcmVhdGVJbWFnZUJpdG1hcCkgewogICAgdHJ5IHsgcmV0dXJuIGF3YWl0IGNyZWF0ZUltYWdlQml0bWFw' +
    'KGZpbGUsIHsgaW1hZ2VPcmllbnRhdGlvbjogJ2Zyb20taW1hZ2UnIH0pOyB9IGNhdGNoIHsgLyog4Kao4Ka/4Kaa4KeH4KawIOCm' +
    'quCmpSAqLyB9CiAgfQogIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7CiAgICBjb25zdCBpbWcgPSBu' +
    'ZXcgSW1hZ2UoKTsKICAgIGltZy5vbmxvYWQgPSAoKSA9PiByZXNvbHZlKGltZyk7CiAgICBpbWcub25lcnJvciA9IHJlamVjdDsK' +
    'ICAgIGltZy5zcmMgPSBVUkwuY3JlYXRlT2JqZWN0VVJMKGZpbGUpOwogIH0pOwp9CmFzeW5jIGZ1bmN0aW9uIGNvbXByZXNzUGhv' +
    'dG8oZmlsZSkgewogIGNvbnN0IHNyYyA9IGF3YWl0IGxvYWRQaG90b0JpdG1hcChmaWxlKTsKICBjb25zdCB3ID0gc3JjLndpZHRo' +
    'IHx8IHNyYy5uYXR1cmFsV2lkdGgsIGggPSBzcmMuaGVpZ2h0IHx8IHNyYy5uYXR1cmFsSGVpZ2h0OwogIGlmICghdyB8fCAhaCkg' +
    'dGhyb3cgbmV3IEVycm9yKCdiYWQtaW1hZ2UnKTsKICBjb25zdCBzY2FsZSA9IHBob3RvU2NhbGUodywgaCk7CiAgY29uc3QgY2Fu' +
    'dmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7CiAgY2FudmFzLndpZHRoID0gTWF0aC5tYXgoMSwgTWF0aC5y' +
    'b3VuZCh3ICogc2NhbGUpKTsKICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChoICogc2NhbGUpKTsKICBj' +
    'b25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTsKICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnOyAvLyDgprjgp43g' +
    'pqzgpprgp43gppsgUE5HLeCmsCDgpqrgp4fgppvgpqjgp4cg4Ka44Ka+4Kam4Ka+CiAgY3R4LmZpbGxSZWN0KDAsIDAsIGNhbnZh' +
    'cy53aWR0aCwgY2FudmFzLmhlaWdodCk7CiAgY3R4LmRyYXdJbWFnZShzcmMsIDAsIDAsIGNhbnZhcy53aWR0aCwgY2FudmFzLmhl' +
    'aWdodCk7CiAgaWYgKHNyYy5jbG9zZSkgc3JjLmNsb3NlKCk7CiAgaWYgKHNyYy5zcmMgJiYgU3RyaW5nKHNyYy5zcmMpLnN0YXJ0' +
    'c1dpdGgoJ2Jsb2I6JykpIFVSTC5yZXZva2VPYmplY3RVUkwoc3JjLnNyYyk7CiAgbGV0IG91dCA9IGNhbnZhcy50b0RhdGFVUkwo' +
    'J2ltYWdlL2pwZWcnLCAwLjgyKTsKICBmb3IgKGNvbnN0IHEgb2YgWzAuNzIsIDAuNjIsIDAuNTJdKSB7CiAgICBpZiAob3V0Lmxl' +
    'bmd0aCA8PSBQSE9UT19UQVJHRVRfQ0hBUlMpIGJyZWFrOwogICAgb3V0ID0gY2FudmFzLnRvRGF0YVVSTCgnaW1hZ2UvanBlZycs' +
    'IHEpOwogIH0KICByZXR1cm4gb3V0Owp9CmZ1bmN0aW9uIHJlbmRlclBob3RvUHJldmlldygpIHsKICAkKCcjcGhvdG9QcmV2aWV3' +
    'JykuaW5uZXJIVE1MID0gY29tcHJlc3NlZFBob3Rvcy5tYXAoKHAsIGkpID0+CiAgICBgPGZpZ3VyZT48aW1nIHNyYz0iJHtlc2Mo' +
    'cCl9IiBhbHQ9IiR7dG9CbihpICsgMSl9IOCmqOCmruCnjeCmrOCmsCDgppvgpqzgpr8iPjxidXR0b24gdHlwZT0iYnV0dG9uIiBj' +
    'bGFzcz0icGhvdG8tcmVtb3ZlIiBkYXRhLXJtPSIke2l9IiBhcmlhLWxhYmVsPSLgppvgpqzgpr8g4Ka44Kaw4Ka+4KaoIj7inJU8' +
    'L2J1dHRvbj48L2ZpZ3VyZT5gKS5qb2luKCcnKTsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1ybV0nKS5mb3JF' +
    'YWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgIGNvbXByZXNzZWRQaG90b3Muc3BsaWNlKE51' +
    'bWJlcihiLmRhdGFzZXQucm0pLCAxKTsKICAgIHJlbmRlclBob3RvUHJldmlldygpOwogIH0pKTsKfQokKCcjcGhvdG9zJykuYWRk' +
    'RXZlbnRMaXN0ZW5lcignY2hhbmdlJywgYXN5bmMgZSA9PiB7CiAgY29uc3QgZmlsZXMgPSBbLi4uZS50YXJnZXQuZmlsZXNdOwog' +
    'IGxldCBiYWQgPSAwOwogIGZvciAoY29uc3QgZiBvZiBmaWxlcykgewogICAgaWYgKGNvbXByZXNzZWRQaG90b3MubGVuZ3RoID49' +
    'IDQpIHsgdG9hc3QoJ+CmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgp6rgpp/gpr4g4Kab4Kas4Ka/IOCmpuCnh+Cmk+Cmr+CmvOCm' +
    'viDgpq/gpr7gpqzgp4fgpaQnKTsgYnJlYWs7IH0KICAgIHRyeSB7IGNvbXByZXNzZWRQaG90b3MucHVzaChhd2FpdCBjb21wcmVz' +
    'c1Bob3RvKGYpKTsgfSBjYXRjaCB7IGJhZCsrOyB9CiAgfQogIGlmIChiYWQpIHRvYXN0KCfgppXgpq/gprzgp4fgppXgpp/gpr4g' +
    '4Kab4Kas4Ka/IOCmqOCnh+Cmk+Cmr+CmvOCmviDgpq/gpr7gpq/gprzgpqjgpr/gpaQgSlBHIOCmrOCmviBQTkcg4Kab4Kas4Ka/' +
    'IOCmpuCmv+CmqOClpCcpOwogIGUudGFyZ2V0LnZhbHVlID0gJyc7CiAgcmVuZGVyUGhvdG9QcmV2aWV3KCk7Cn0pOwoKLyogLS0t' +
    'LS0tLS0tLSBwb3N0IC8gZWRpdCAtLS0tLS0tLS0tICovCmNvbnN0IFRZUEVfRk9STSA9IHsKICBtYXJrZXQ6IHsgdGl0bGU6ICfg' +
    'ppzgpr/gpqjgpr/gprjgp4fgprAg4Kao4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiBTYW1zdW5nIEdhbGF4eSBB' +
    'NTIg4Kau4KeL4Kas4Ka+4KaH4KayJywgY2F0OiAn4KaV4KeN4Kav4Ka+4Kaf4Ka+4KaX4Kaw4Ka/IConLAogICAgcHJpY2U6ICfg' +
    'pqbgpr7gpq4gKOCmn+CmvuCmleCmvikgKicsIHByaWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnp+CnruCnpuCnpuCnpicsIGFyZWE6' +
    'ICfgpo/gprLgpr7gppXgpr4gLyDgpqDgpr/gppXgpr7gpqjgpr4gKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4Kau4Ka/4Kaw' +
    '4Kaq4KeB4KawIOCnp+CnpicsCiAgICBzZWxsZXI6ICfgpobgpqrgpqjgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICcnLCBwaG90' +
    'bzogJ+CmnOCmv+CmqOCmv+CmuOCnh+CmsCDgppvgpqzgpr8gKOCmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgp6rgpp/gpr4pJyB9' +
    'LAogIGpvYjogeyB0aXRsZTogJ+CmmuCmvuCmleCmsOCmv+CmsCDgpqjgpr7gpq4gKicsIHRpdGxlUGg6ICfgpq/gp4fgpq7gpqg6' +
    'IOCmsOCnh+CmuOCnjeCmn+CngeCmsOCnh+CmqOCnjeCmn+CnhyDgppPgpq/gprzgp4fgpp/gpr7gprAnLCBjYXQ6ICfgpprgpr7g' +
    'ppXgprDgpr/gprAg4Kan4Kaw4KaoIConLAogICAgcHJpY2U6ICfgprjgprDgp43gpqzgpqjgpr/gpq7gp43gpqgg4Kas4KeH4Kak' +
    '4KaoICjgpp/gpr7gppXgpr4pJywgcHJpY2VQaDogJ+Cmr+Cnh+CmruCmqDog4Ken4Ker4Kem4Kem4KemJywgYXJlYTogJ+CmleCm' +
    'vuCmnOCnh+CmsCDgpo/gprLgpr7gppXgpr4gKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4KaJ4Kak4KeN4Kak4Kaw4Ka+LCDg' +
    'pqLgpr7gppXgpr4nLAogICAgc2VsbGVyOiAn4Kav4KeL4KaX4Ka+4Kav4KeL4KaX4KeH4KawIOCmrOCnjeCmr+CmleCnjeCmpOCm' +
    'v+CmsCDgpqjgpr7gpq4gKicsIG9yZzogJ+CmquCnjeCmsOCmpOCmv+Cmt+CnjeCmoOCmvuCmqOCnh+CmsCDgpqjgpr7gpq4nLCBw' +
    'aG90bzogJ+Cmm+CmrOCmvyAo4Kal4Ka+4KaV4Kay4KeHIOCmpuCmv+CmqCwg4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLg' +
    'pqzgp4cpJyB9LAogIGRvY3RvcjogeyB0aXRsZTogJ+CmoeCmvuCmleCnjeCmpOCmvuCmsOCnh+CmsCDgpqjgpr7gpq4gKicsIHRp' +
    'dGxlUGg6ICfgpq/gp4fgpq7gpqg6IOCmoeCmvi4g4Kau4KeLLiDgprDgpqvgpr/gppXgp4HgprIg4KaH4Ka44Kay4Ka+4KauJywg' +
    'Y2F0OiAn4Kas4Ka/4Ka24KeH4Ka34Kac4KeN4KaeIOCmrOCmv+Cmt+Cmr+CmvCAqJywKICAgIHByaWNlOiAn4Kat4Ka/4Kac4Ka/' +
    '4KafIOCmq+CmvyAo4Kaf4Ka+4KaV4Ka+KScsIHByaWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnq+CnpuCnpiAo4Kao4Ka+IOCmsuCm' +
    'v+CmluCmsuCnh+CmkyDgpprgprLgpqzgp4cpJywgYXJlYTogJ+CmmuCnh+CmruCnjeCmrOCmvuCmsOCnh+CmsCDgpqDgpr/gppXg' +
    'pr7gpqjgpr4gKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4Kaq4Kaq4KeB4Kay4Ka+4KawIOCmoeCmvuCmr+CmvOCmvuCml+Cm' +
    'qOCmuOCnjeCmn+Cmv+CmlSwg4Kan4Ka+4Kao4Kau4Kao4KeN4Kah4Ka/JywKICAgIHNlbGxlcjogJ+CmhuCmquCmqOCmvuCmsCDg' +
    'pqjgpr7gpq4gKicsIG9yZzogJ+CmmuCnh+CmruCnjeCmrOCmvuCmsC/gprngpr7gprjgpqrgpr7gpqTgpr7gprLgp4fgprAg4Kao' +
    '4Ka+4KauJywgcGhvdG86ICfgpqHgpr7gppXgp43gpqTgpr7gprDgp4fgprAg4Kab4Kas4Ka/ICjgpqXgpr7gppXgprLgp4cg4Kam' +
    '4Ka/4KaoKScgfSwKICBidXNpbmVzczogeyB0aXRsZTogJ+CmpuCni+CmleCmvuCmqC/gpqzgp43gpq/gpqzgprjgpr7gprAg4Kao' +
    '4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiDgprDgprngpr/gpq4g4Kau4KeL4Kas4Ka+4KaH4KayIOCmueCmvuCm' +
    'ieCmuCcsIGNhdDogJ+CmrOCnjeCmr+CmrOCmuOCmvuCmsCDgpqfgprDgpqggKicsCiAgICBwcmljZTogJycsIHByaWNlUGg6ICcn' +
    'LCBhcmVhOiAn4Kam4KeL4KaV4Ka+4Kao4KeH4KawIOCmoOCmv+CmleCmvuCmqOCmviAqJywgYXJlYVBoOiAn4Kav4KeH4Kau4Kao' +
    'OiDgpqjgpr/gpokg4Kau4Ka+4Kaw4KeN4KaV4KeH4KafLCDgpprgpp/gp43gpp/gppfgp43gprDgpr7gpq4nLAogICAgc2VsbGVy' +
    'OiAn4Kau4Ka+4Kay4Ka/4KaV4KeH4KawIOCmqOCmvuCmriAqJywgb3JnOiAnJywgcGhvdG86ICfgpqbgp4vgppXgpr7gpqjgp4fg' +
    'prAg4Kab4Kas4Ka/ICjgpqXgpr7gppXgprLgp4cg4Kam4Ka/4KaoKScgfSwKICByZW50OiB7IHRpdGxlOiAn4Kas4Ka+4Ka44Ka+' +
    '4KawIOCmtuCmv+CmsOCni+CmqOCmvuCmriAqJywgdGl0bGVQaDogJ+Cmr+Cnh+CmruCmqDog4Kau4Ka/4Kaw4Kaq4KeB4Kaw4KeH' +
    'IOCnqSDgprDgp4Hgpq7gp4fgprAg4Kar4KeN4Kay4KeN4Kav4Ka+4KafIOCmreCmvuCmoeCmvOCmvicsIGNhdDogJ+CmrOCmvuCm' +
    'uOCmvuCmsCDgpqfgprDgpqggKicsCiAgICBwcmljZTogJ+CmruCmvuCmuOCmv+CmlSDgpq3gpr7gpqHgprzgpr4gKOCmn+CmvuCm' +
    'leCmvikgKicsIHByaWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnp+CnqOCnpuCnpuCnpicsIGFyZWE6ICfgpo/gprLgpr7gppXgpr4g' +
    'LyDgpqDgpr/gppXgpr7gpqjgpr4gKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4Kau4Ka/4Kaw4Kaq4KeB4KawIOCnp+Cnpiwg' +
    '4Kai4Ka+4KaV4Ka+JywKICAgIHNlbGxlcjogJ+CmrOCmvuCmoeCmvOCmv+Cmk+Cmr+CmvOCmvuCmsuCmvuCmsCDgpqjgpr7gpq4g' +
    'KicsIG9yZzogJycsIHBob3RvOiAn4Kas4Ka+4Ka44Ka+4KawIOCmm+CmrOCmvyAo4Ka44Kaw4KeN4Kas4KeL4Kaa4KeN4KaaIOCn' +
    'quCmn+CmviknIH0sCiAgYmxvb2Q6IHsgdGl0bGU6ICfgprDgppXgp43gpqTgpqbgpr7gpqTgpr7gprAg4Kao4Ka+4KauIConLCB0' +
    'aXRsZVBoOiAn4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmricsIGNhdDogJ+CmsOCmleCnjeCmpOCnh+CmsCDgppfgp43gprDgp4Hg' +
    'pqogKicsCiAgICBwcmljZTogJycsIHByaWNlUGg6ICcnLCBhcmVhOiAn4KaP4Kay4Ka+4KaV4Ka+IConLCBhcmVhUGg6ICfgpq/g' +
    'p4fgpq7gpqg6IOCmruCmv+CmsOCmquCngeCmsCDgp6fgp6YsIOCmouCmvuCmleCmvicsCiAgICBzZWxsZXI6ICfgprDgppXgp43g' +
    'pqTgpqbgpr7gpqTgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICcnLCBwaG90bzogJ+Cmm+CmrOCmvyAo4Kao4Ka+IOCmpuCmv+Cm' +
    'suCnh+CmkyDgpprgprLgpqzgp4cpJyB9LAogIGxvc3Rmb3VuZDogeyB0aXRsZTogJ+CmleCngCDgprngpr7gprDgpr/gpq/gprzg' +
    'p4fgppvgp4cgLyDgpqrgp4fgpq/gprzgp4fgppvgp4fgpqggKicsIHRpdGxlUGg6ICfgpq/gp4fgpq7gpqg6IOCmleCmvuCmsuCn' +
    'iyDgpq7gpr7gpqjgpr/gpqzgp43gpq/gpr7gppcsIOCmnOCmvuCmpOCngOCmr+CmvCDgpqrgprDgpr/gpprgpq/gprzgpqrgpqTg' +
    'p43gprDgprjgprknLCBjYXQ6ICfgprngpr7gprDgpr/gpq/gprzgp4fgppvgp4cg4Kao4Ka+4KaV4Ka/IOCmquCnh+Cmr+CmvOCn' +
    'h+Cmm+Cnh+CmqCAqJywKICAgIHByaWNlOiAnJywgcHJpY2VQaDogJycsIGFyZWE6ICfgppXgp4vgpqXgpr7gpq/gprwg4Ka54Ka+' +
    '4Kaw4Ka/4Kav4Ka84KeH4Kab4KeHIC8g4Kaq4KeH4Kav4Ka84KeH4Kab4KeH4KaoIConLCBhcmVhUGg6ICfgpq/gp4fgpq7gpqg6' +
    'IOCmruCmv+CmsOCmquCngeCmsCDgp6fgp6Yg4Kas4Ka+4Ka44Ka44KeN4Kaf4KeN4Kav4Ka+4Kao4KeN4KahJywKICAgIHNlbGxl' +
    'cjogJ+CmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4gKicsIG9yZzogJycsIHBob3RvOiAn4Kac4Ka/4Kao4Ka/4Ka44KeH4KawIOCm' +
    'm+CmrOCmvyAo4Kal4Ka+4KaV4Kay4KeHIOCmpuCmv+CmqCknIH0KfTsKZnVuY3Rpb24gcmVuZGVyVHlwZUdyaWQoKSB7CiAgY29u' +
    'c3QgZ3JpZCA9ICQoJyN0eXBlR3JpZCcpOwogIGlmICghZ3JpZCkgcmV0dXJuOwogIGdyaWQuaW5uZXJIVE1MID0gT2JqZWN0Lmtl' +
    'eXMoVFlQRV9MQUJFTFMpLm1hcCh0ID0+CiAgICBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtcG9zdC10eXBlLWJ0bj0iJHt0' +
    'fSIgYXJpYS1wcmVzc2VkPSIke3Bvc3RUeXBlID09PSB0fSIgJHtlZGl0aW5nID8gJ2Rpc2FibGVkJyA6ICcnfT4ke2VzYyhUWVBF' +
    'X0xBQkVMU1t0XSl9PC9idXR0b24+YCkuam9pbignJyk7CiAgZ3JpZC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1wb3N0LXR5cGUt' +
    'YnRuXScpLmZvckVhY2goYiA9PgogICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFwcGx5UG9zdFR5cGUoYi5k' +
    'YXRhc2V0LnBvc3RUeXBlQnRuKSkpOwp9CmZ1bmN0aW9uIGFwcGx5UG9zdFR5cGUodHlwZSkgewogIHBvc3RUeXBlID0gVFlQRV9M' +
    'QUJFTFNbdHlwZV0gPyB0eXBlIDogJ21hcmtldCc7CiAgY29uc3QgY2ZnID0gVFlQRV9GT1JNW3Bvc3RUeXBlXTsKICBjb25zdCBm' +
    'ID0gJCgnI3Bvc3RGb3JtJyk7CiAgJCgnI3RpdGxlTGFiZWwnKS50ZXh0Q29udGVudCA9IGNmZy50aXRsZTsKICBmLmVsZW1lbnRz' +
    'Lm5hbWVkSXRlbSgndGl0bGUnKS5wbGFjZWhvbGRlciA9IGNmZy50aXRsZVBoOwogICQoJyNjYXRlZ29yeUxhYmVsJykudGV4dENv' +
    'bnRlbnQgPSBjZmcuY2F0OwogIGNvbnN0IGNhdHMgPSAobWV0YS50eXBlcyAmJiBtZXRhLnR5cGVzW3Bvc3RUeXBlXSAmJiBtZXRh' +
    'LnR5cGVzW3Bvc3RUeXBlXS5jYXRlZ29yaWVzKSB8fCBtZXRhLmNhdGVnb3JpZXM7CiAgY29uc3QgcHJldkNhdCA9IGYuZWxlbWVu' +
    'dHMubmFtZWRJdGVtKCdjYXRlZ29yeScpLnZhbHVlOwogIGZpbGxTZWxlY3QoJCgnI2NhdGVnb3J5SW5wdXQnKSwgY2F0cywgJ+Cm' +
    'rOCnh+Cmm+CnhyDgpqjgpr/gpqgnKTsKICBpZiAoY2F0cy5pbmNsdWRlcyhwcmV2Q2F0KSkgZi5lbGVtZW50cy5uYW1lZEl0ZW0o' +
    'J2NhdGVnb3J5JykudmFsdWUgPSBwcmV2Q2F0OwogICQoJyNjb25kaXRpb25GaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAn' +
    'bWFya2V0JzsKICAkKCcjb3JnRmllbGQnKS5oaWRkZW4gPSAhY2ZnLm9yZzsKICBpZiAoY2ZnLm9yZykgJCgnI29yZ0xhYmVsJyku' +
    'dGV4dENvbnRlbnQgPSBjZmcub3JnOwogICQoJyN2aXNpdGluZ0ZpZWxkJykuaGlkZGVuID0gcG9zdFR5cGUgIT09ICdkb2N0b3In' +
    'OwogICQoJyNyb29tc0ZpZWxkJykuaGlkZGVuID0gcG9zdFR5cGUgIT09ICdyZW50JzsKICAkKCcjbGFzdERvbmF0aW9uRmllbGQn' +
    'KS5oaWRkZW4gPSBwb3N0VHlwZSAhPT0gJ2Jsb29kJzsKICAkKCcjZXZlbnREYXRlRmllbGQnKS5oaWRkZW4gPSBwb3N0VHlwZSAh' +
    'PT0gJ2xvc3Rmb3VuZCc7CiAgJCgnI3RpdGxlRmllbGQnKS5oaWRkZW4gPSBwb3N0VHlwZSA9PT0gJ2Jsb29kJzsKICAkKCcjcHJp' +
    'Y2VGaWVsZCcpLmhpZGRlbiA9IFsnYnVzaW5lc3MnLCAnYmxvb2QnLCAnbG9zdGZvdW5kJ10uaW5jbHVkZXMocG9zdFR5cGUpOwog' +
    'ICQoJyNwcmljZUxhYmVsJykudGV4dENvbnRlbnQgPSBjZmcucHJpY2U7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ3ByaWNlJyku' +
    'cGxhY2Vob2xkZXIgPSBjZmcucHJpY2VQaDsKICAkKCcjc2FsYXJ5TWF4RmllbGQnKS5oaWRkZW4gPSBwb3N0VHlwZSAhPT0gJ2pv' +
    'Yic7CiAgJCgnI25lZ290aWFibGVGaWVsZCcpLmhpZGRlbiA9ICEocG9zdFR5cGUgPT09ICdtYXJrZXQnIHx8IHBvc3RUeXBlID09' +
    'PSAncmVudCcpOwogICQoJyNuZWdvdGlhYmxlTGFiZWwnKS50ZXh0Q29udGVudCA9IHBvc3RUeXBlID09PSAncmVudCcgPyAn4Kat' +
    '4Ka+4Kah4Ka84Ka+IOCmhuCmsuCni+CmmuCmqOCmviDgppXgprDgpr4g4Kav4Ka+4Kas4KeHJyA6ICfgpqbgpr7gpq4g4KaG4Kay' +
    '4KeL4Kaa4Kao4Ka+IOCmleCmsOCmviDgpq/gpr7gpqzgp4cnOwogICQoJyNhcmVhTGFiZWwnKS50ZXh0Q29udGVudCA9IGNmZy5h' +
    'cmVhOwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCdhcmVhJykucGxhY2Vob2xkZXIgPSBjZmcuYXJlYVBoOwogICQoJyNzZWxsZXJM' +
    'YWJlbCcpLnRleHRDb250ZW50ID0gY2ZnLnNlbGxlcjsKICAkKCcjcGhvdG9MYWJlbCcpLnRleHRDb250ZW50ID0gY2ZnLnBob3Rv' +
    'OwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCdkZXNjcmlwdGlvbicpLnBsYWNlaG9sZGVyID0gcG9zdFR5cGUgPT09ICdibG9vZCcK' +
    'ICAgID8gJ+CmleCmluCmqCDgprDgppXgp43gpqQg4Kam4Ka/4Kak4KeHIOCmquCmvuCmsOCmrOCnh+CmqCDgprLgpr/gppbgp4Hg' +
    'pqgg4oCUIOCmr+Cnh+CmruCmqDog4Kav4KeH4KaV4KeL4Kao4KeLIOCmuOCmruCmr+CmvCDgppXgprIg4KaV4Kaw4KeB4KaoLCDg' +
    'pqLgpr7gppXgpr7gprAg4Kat4KeH4Kak4Kaw4KeHIOCmr+Cnh+CmpOCnhyDgpqrgpr7gprDgpqzgpaQnCiAgICA6IHBvc3RUeXBl' +
    'ID09PSAnbG9zdGZvdW5kJwogICAgPyAn4Kas4Ka/4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakIOCmsuCmv+CmluCngeCmqCDigJQg4Kaw' +
    '4KaCLCDgpprgpr/gprngp43gpqgsIOCmreCnh+CmpOCmsOCnhyDgppXgp4Ag4Kab4Ka/4Kay4KWkIOCmpOCmrOCnhyDgprjgpqwg' +
    '4Kak4Kal4KeN4KavIOCmpuCnh+CmrOCnh+CmqCDgpqjgpr4sIOCmr+CmvuCmmuCmvuCmh+Cmr+CmvOCnh+CmsCDgppzgpqjgp43g' +
    'pq8g4KaV4Ka/4Kab4KeBIOCmsOCnh+CmluCnhyDgpqbgpr/gpqjgpaQnCiAgICA6ICfgpqzgpr/gprjgp43gpqTgpr7gprDgpr/g' +
    'pqQg4Kay4Ka/4KaW4KeB4KaoIOKAlCDgpq7gpr7gpqjgp4Hgprcg4Kav4KakIOCmnOCmvuCmqOCmrOCnhywg4Kak4KakIOCmhuCm' +
    'l+CnjeCmsOCmueCngCDgprngpqzgp4fgpaQnOwogIHJlbmRlclR5cGVHcmlkKCk7Cn0KZnVuY3Rpb24gb3BlblBvc3QodHlwZSkg' +
    'ewogIGVkaXRpbmcgPSBudWxsOwogICQoJyNwb3N0Rm9ybScpLnJlc2V0KCk7CiAgY29tcHJlc3NlZFBob3RvcyA9IFtdOwogIHJl' +
    'bmRlclBob3RvUHJldmlldygpOwogIGFwcGx5UG9zdFR5cGUoVFlQRV9MQUJFTFNbdHlwZV0gPyB0eXBlIDogKFRZUEVfTEFCRUxT' +
    'W2FjdGl2ZVR5cGVdID8gYWN0aXZlVHlwZSA6ICdtYXJrZXQnKSk7CiAgJCgnI3Bvc3RUaXRsZScpLnRleHRDb250ZW50ID0gJ+Cm' +
    'quCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqgg4oCUICcgKyBUWVBFX0xBQkVMU1twb3N0VHlwZV07CiAgJCgnI3Bvc3RTdWInKS50' +
    'ZXh0Q29udGVudCA9IGN1cnJlbnRVc2VyCiAgICA/ICfgprjgpq7gp43gpqrgp4LgprDgp43gpqMg4Kar4KeN4Kaw4Ka/4KWkIOCm' +
    'huCmquCmqOCmvyDgprLgppfgpofgpqgg4KaV4Kaw4Ka+IOCmhuCmm+Cnh+CmqCwg4Kaq4KeL4Ka44KeN4Kaf4Kaf4Ka+IOKAnOCm' +
    'huCmruCmvuCmsCDgpqrgp4vgprjgp43gpp/igJ0t4KaPIOCmpeCmvuCmleCmrOCnh+ClpCcKICAgIDogJ+CmuOCmruCnjeCmquCn' +
    'guCmsOCnjeCmoyDgpqvgp43gprDgpr/gpaQg4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ4Kao4KeN4KafIOCmsuCmvuCml+CmrOCnhyDg' +
    'pqjgpr7gpaQnOwogIGlmIChjdXJyZW50VXNlcikgewogICAgY29uc3QgZiA9ICQoJyNwb3N0Rm9ybScpOwogICAgaWYgKGN1cnJl' +
    'bnRVc2VyLm5hbWUpIGYuZWxlbWVudHMubmFtZWRJdGVtKCdzZWxsZXJOYW1lJykudmFsdWUgPSBjdXJyZW50VXNlci5uYW1lOwog' +
    'ICAgaWYgKGN1cnJlbnRVc2VyLnBob25lKSBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnbW9iaWxlJykudmFsdWUgPSBjdXJyZW50VXNl' +
    'ci5waG9uZTsKICB9CiAgJCgnI3Bvc3RTdWJtaXQnKS50ZXh0Q29udGVudCA9ICfgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4Kao' +
    'JzsKICAkKCcjcG9zdEZvcm0nKS5oaWRkZW4gPSBmYWxzZTsKICAkKCcjcG9zdFN1Y2Nlc3MnKS5oaWRkZW4gPSB0cnVlOwogICQo' +
    'JyNwb3N0RXJyb3InKS5oaWRkZW4gPSB0cnVlOwogIG9wZW5Nb2RhbCgnI3Bvc3RNb2RhbCcpOwp9CmZ1bmN0aW9uIG9wZW5FZGl0' +
    'KGwsIGNvZGUpIHsKICBlZGl0aW5nID0geyBpZDogbC5pZCwgY29kZSB9OwogIGNvbnN0IGYgPSAkKCcjcG9zdEZvcm0nKTsKICBm' +
    'LnJlc2V0KCk7CiAgYXBwbHlQb3N0VHlwZSh0eXBlT2YobCkpOwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCd0aXRsZScpLnZhbHVl' +
    'ID0gbC50aXRsZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnb3JnJykudmFsdWUgPSBsLm9yZyB8fCAnJzsKICBmLmVs' +
    'ZW1lbnRzLm5hbWVkSXRlbSgndmlzaXRpbmdUaW1lJykudmFsdWUgPSBsLnZpc2l0aW5nVGltZSB8fCAnJzsKICBmLmVsZW1lbnRz' +
    'Lm5hbWVkSXRlbSgncm9vbXMnKS52YWx1ZSA9IGwucm9vbXMgfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2xhc3REb25h' +
    'dGlvbicpLnZhbHVlID0gbC5sYXN0RG9uYXRpb24gfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2V2ZW50RGF0ZScpLnZh' +
    'bHVlID0gbC5ldmVudERhdGUgfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ3NhbGFyeU1heCcpLnZhbHVlID0gbC5zYWxh' +
    'cnlNYXggfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2NhdGVnb3J5JykudmFsdWUgPSBsLmNhdGVnb3J5IHx8ICcnOwog' +
    'IGYuZWxlbWVudHMubmFtZWRJdGVtKCdjb25kaXRpb24nKS52YWx1ZSA9IGwuY29uZGl0aW9uIHx8ICcnOwogIGYuZWxlbWVudHMu' +
    'bmFtZWRJdGVtKCdwcmljZScpLnZhbHVlID0gbC5wcmljZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnbmVnb3RpYWJs' +
    'ZScpLmNoZWNrZWQgPSAhIWwubmVnb3RpYWJsZTsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnZGVzY3JpcHRpb24nKS52YWx1ZSA9' +
    'IGwuZGVzY3JpcHRpb24gfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2Rpc3RyaWN0JykudmFsdWUgPSBsLmRpc3RyaWN0' +
    'IHx8ICcnOwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCdhcmVhJykudmFsdWUgPSBsLmFyZWEgfHwgJyc7CiAgZi5lbGVtZW50cy5u' +
    'YW1lZEl0ZW0oJ3NlbGxlck5hbWUnKS52YWx1ZSA9IGwuc2VsbGVyTmFtZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgn' +
    'bW9iaWxlJykudmFsdWUgPSBsLm1vYmlsZSB8fCAnJzsKICBjb21wcmVzc2VkUGhvdG9zID0gWy4uLihsLnBob3RvcyB8fCBbXSld' +
    'OwogIHJlbmRlclBob3RvUHJldmlldygpOwogICQoJyNwb3N0VGl0bGUnKS50ZXh0Q29udGVudCA9ICfgpqrgp4vgprjgp43gpp8g' +
    '4Kas4Kam4Kay4Ka+4KaoIOKAlCAnICsgVFlQRV9MQUJFTFNbcG9zdFR5cGVdOwogICQoJyNwb3N0U3ViJykudGV4dENvbnRlbnQg' +
    'PSAn4Kas4Kam4Kay4KeHIOKAnOCmuOCnh+CmrSDgppXgprDgp4HgpqjigJ0g4Kaa4Ka+4Kaq4KeB4Kao4KWkIOCml+Cni+CmquCm' +
    'qCDgppXgp4vgpqEg4KaP4KaV4KaHIOCmpeCmvuCmleCmrOCnh+ClpCc7CiAgJCgnI3Bvc3RTdWJtaXQnKS50ZXh0Q29udGVudCA9' +
    'ICfgprjgp4fgpq0g4KaV4Kaw4KeB4KaoJzsKICAkKCcjcG9zdEZvcm0nKS5oaWRkZW4gPSBmYWxzZTsKICAkKCcjcG9zdFN1Y2Nl' +
    'c3MnKS5oaWRkZW4gPSB0cnVlOwogICQoJyNwb3N0RXJyb3InKS5oaWRkZW4gPSB0cnVlOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0' +
    'b3JBbGwoJy5tb2RhbCcpLmZvckVhY2gobSA9PiB7IG0uaGlkZGVuID0gdHJ1ZTsgfSk7CiAgb3Blbk1vZGFsKCcjcG9zdE1vZGFs' +
    'Jyk7Cn0KJCgnI3Bvc3RCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5Qb3N0KCkpOwpkb2N1bWVudC5h' +
    'ZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGUgPT4gewogIGNvbnN0IGIgPSBlLnRhcmdldC5jbG9zZXN0KCdbZGF0YS1vcGVuLXBv' +
    'c3RdJyk7CiAgaWYgKGIpIG9wZW5Qb3N0KGIuZGF0YXNldC5wb3N0VHlwZSB8fCAnJyk7Cn0pOwoKJCgnI3Bvc3RGb3JtJykuYWRk' +
    'RXZlbnRMaXN0ZW5lcignc3VibWl0JywgYXN5bmMgZSA9PiB7CiAgZS5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0IGYgPSBuZXcg' +
    'Rm9ybURhdGEoZS50YXJnZXQpOwogIGNvbnN0IGVyckJveCA9ICQoJyNwb3N0RXJyb3InKTsKICBlcnJCb3guaGlkZGVuID0gdHJ1' +
    'ZTsKICBjb25zdCBwYXlsb2FkID0gewogICAgdHlwZTogcG9zdFR5cGUsCiAgICB0aXRsZTogU3RyaW5nKGYuZ2V0KCd0aXRsZScp' +
    'IHx8ICcnKS50cmltKCksCiAgICBvcmc6IFN0cmluZyhmLmdldCgnb3JnJykgfHwgJycpLnRyaW0oKSwKICAgIHZpc2l0aW5nVGlt' +
    'ZTogU3RyaW5nKGYuZ2V0KCd2aXNpdGluZ1RpbWUnKSB8fCAnJykudHJpbSgpLAogICAgcm9vbXM6IFN0cmluZyhmLmdldCgncm9v' +
    'bXMnKSB8fCAnJykudHJpbSgpLAogICAgYmxvb2RHcm91cDogcG9zdFR5cGUgPT09ICdibG9vZCcgPyBTdHJpbmcoZi5nZXQoJ2Nh' +
    'dGVnb3J5JykgfHwgJycpIDogJycsCiAgICBsYXN0RG9uYXRpb246IFN0cmluZyhmLmdldCgnbGFzdERvbmF0aW9uJykgfHwgJycp' +
    'LAogICAgZXZlbnREYXRlOiBTdHJpbmcoZi5nZXQoJ2V2ZW50RGF0ZScpIHx8ICcnKSwKICAgIHNhbGFyeU1heDogdG9FbihmLmdl' +
    'dCgnc2FsYXJ5TWF4JykpLnJlcGxhY2UoL1teXGRdL2csICcnKSwKICAgIGNhdGVnb3J5OiBmLmdldCgnY2F0ZWdvcnknKSwgY29u' +
    'ZGl0aW9uOiBmLmdldCgnY29uZGl0aW9uJyksCiAgICBwcmljZTogdG9FbihmLmdldCgncHJpY2UnKSkucmVwbGFjZSgvW15cZF0v' +
    'ZywgJycpLAogICAgbmVnb3RpYWJsZTogISFmLmdldCgnbmVnb3RpYWJsZScpLAogICAgZGVzY3JpcHRpb246IGYuZ2V0KCdkZXNj' +
    'cmlwdGlvbicpLCBkaXN0cmljdDogZi5nZXQoJ2Rpc3RyaWN0JyksCiAgICBhcmVhOiBTdHJpbmcoZi5nZXQoJ2FyZWEnKSB8fCAn' +
    'JykudHJpbSgpLAogICAgc2VsbGVyTmFtZTogU3RyaW5nKGYuZ2V0KCdzZWxsZXJOYW1lJykgfHwgJycpLnRyaW0oKSwKICAgIG1v' +
    'YmlsZTogdG9FbihmLmdldCgnbW9iaWxlJykpLnJlcGxhY2UoL1tcc1wtKCldL2csICcnKSwKICAgIHdlYnNpdGU6IGYuZ2V0KCd3' +
    'ZWJzaXRlJyksIHBob3RvczogY29tcHJlc3NlZFBob3RvcwogIH07CiAgaWYgKHBvc3RUeXBlID09PSAnYmxvb2QnICYmICFwYXls' +
    'b2FkLnRpdGxlICYmIHBheWxvYWQuc2VsbGVyTmFtZSkKICAgIHBheWxvYWQudGl0bGUgPSBwYXlsb2FkLnNlbGxlck5hbWUgKyAn' +
    'ICgnICsgKHBheWxvYWQuYmxvb2RHcm91cCB8fCAnJykgKyAnIOCmsOCmleCnjeCmpOCmpuCmvuCmpOCmviknOwogIGNvbnN0IGZh' +
    'aWwgPSBtc2cgPT4geyBlcnJCb3gudGV4dENvbnRlbnQgPSBtc2c7IGVyckJveC5oaWRkZW4gPSBmYWxzZTsgZXJyQm94LnNjcm9s' +
    'bEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ2NlbnRlcicgfSk7IH07CiAgaWYgKCFwYXlsb2FkLnRpdGxl' +
    'KSByZXR1cm4gZmFpbChUWVBFX0ZPUk1bcG9zdFR5cGVdLnRpdGxlLnJlcGxhY2UoJyAqJywgJycpICsgJyDgprLgpr/gppbgp4Hg' +
    'pqjgpaQnKTsKICBpZiAoIXBheWxvYWQuY2F0ZWdvcnkpIHJldHVybiBmYWlsKCfgppXgp43gpq/gpr7gpp/gpr7gppfgprDgpr8g' +
    '4Kas4KeH4Kab4KeHIOCmqOCmv+CmqOClpCcpOwogIGlmICgocG9zdFR5cGUgPT09ICdtYXJrZXQnIHx8IHBvc3RUeXBlID09PSAn' +
    'cmVudCcpICYmICghcGF5bG9hZC5wcmljZSB8fCBOdW1iZXIocGF5bG9hZC5wcmljZSkgPCAxKSkKICAgIHJldHVybiBmYWlsKHBv' +
    'c3RUeXBlID09PSAncmVudCcgPyAn4Ka44Kag4Ka/4KaVIOCmruCmvuCmuOCmv+CmlSDgpq3gpr7gpqHgprzgpr4g4Kay4Ka/4KaW' +
    '4KeB4Kao4KWkJyA6ICfgprjgpqDgpr/gppUg4Kam4Ka+4KauIOCmsuCmv+CmluCngeCmqOClpCcpOwogIGlmIChwb3N0VHlwZSA9' +
    'PT0gJ2pvYicgJiYgcGF5bG9hZC5wcmljZSAmJiBwYXlsb2FkLnNhbGFyeU1heCAmJiBOdW1iZXIocGF5bG9hZC5zYWxhcnlNYXgp' +
    'IDwgTnVtYmVyKHBheWxvYWQucHJpY2UpKQogICAgcmV0dXJuIGZhaWwoJ+CmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgpqzgp4fg' +
    'pqTgpqgg4Ka44Kaw4KeN4Kas4Kao4Ka/4Kau4KeN4KaoIOCmrOCnh+CmpOCmqOCnh+CmsCDgpprgp4fgpq/gprzgp4cg4KaV4Kau' +
    'IOCmueCmpOCnhyDgpqrgpr7gprDgp4cg4Kao4Ka+4KWkJyk7CiAgaWYgKHBvc3RUeXBlID09PSAnbWFya2V0JyAmJiAhcGF5bG9h' +
    'ZC5jb25kaXRpb24pIHJldHVybiBmYWlsKCfgppzgpr/gpqjgpr/gprjgp4fgprAg4KaF4Kas4Ka44KeN4Kal4Ka+IOCmrOCnh+Cm' +
    'm+CnhyDgpqjgpr/gpqjgpaQnKTsKICBpZiAoIXBheWxvYWQuZGlzdHJpY3QpIHJldHVybiBmYWlsKCfgppzgp4fgprLgpr4g4Kas' +
    '4KeH4Kab4KeHIOCmqOCmv+CmqOClpCcpOwogIGlmICghcGF5bG9hZC5hcmVhKSByZXR1cm4gZmFpbCgn4KaP4Kay4Ka+4KaV4Ka+' +
    'L+CmoOCmv+CmleCmvuCmqOCmviDgprLgpr/gppbgp4HgpqjgpaQnKTsKICBpZiAoIXBheWxvYWQuc2VsbGVyTmFtZSkgcmV0dXJu' +
    'IGZhaWwoJ+CmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4g4Kay4Ka/4KaW4KeB4Kao4KWkJyk7CiAgY29uc3QgbW9iID0gcGF5bG9h' +
    'ZC5tb2JpbGUuc3RhcnRzV2l0aCgnKzg4MCcpID8gJzAnICsgcGF5bG9hZC5tb2JpbGUuc2xpY2UoNCkKICAgIDogcGF5bG9hZC5t' +
    'b2JpbGUuc3RhcnRzV2l0aCgnODgwJykgPyAnMCcgKyBwYXlsb2FkLm1vYmlsZS5zbGljZSgzKSA6IHBheWxvYWQubW9iaWxlOwog' +
    'IGlmICghL14wMVszLTldXGR7OH0kLy50ZXN0KG1vYikpIHJldHVybiBmYWlsKCfgprjgpqDgpr/gppUg4Kas4Ka+4KaC4Kay4Ka+' +
    '4Kam4KeH4Ka24Ka/IOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprAg4Kay4Ka/4KaW4KeB4KaoICjgpq/gp4fgpq7g' +
    'pqggMDE3MTIzNDU2Nzgp4KWkJyk7CgogIGNvbnN0IGJ0biA9ICQoJyNwb3N0U3VibWl0Jyk7CiAgYnRuLmRpc2FibGVkID0gdHJ1' +
    'ZTsKICBidG4udGV4dENvbnRlbnQgPSBlZGl0aW5nID8gJ+CmuOCnh+CmrSDgprngpprgp43gppvgp4figKYnIDogJ+CmquCni+Cm' +
    'uOCnjeCmnyDgprngpprgp43gppvgp4figKYnOwogIHRyeSB7CiAgICBpZiAoZWRpdGluZykgewogICAgICBhd2FpdCBhcGkoJy9h' +
    'cGkvbGlzdGluZ3MvJyArIGVkaXRpbmcuaWQsIHsKICAgICAgICBtZXRob2Q6ICdQQVRDSCcsCiAgICAgICAgYm9keTogSlNPTi5z' +
    'dHJpbmdpZnkoeyAuLi5wYXlsb2FkLCBjb2RlOiBlZGl0aW5nLmNvZGUgfSksCiAgICAgICAgaGVhZGVyczogeyAneC1hZG1pbi1w' +
    'YXNzd29yZCc6IGFkbWluUGFzc3dvcmQoKSB9CiAgICAgIH0pOwogICAgICBjb25zdCBpZCA9IGVkaXRpbmcuaWQ7CiAgICAgIGVk' +
    'aXRpbmcgPSBudWxsOwogICAgICBjbG9zZU1vZGFscygpOwogICAgICBsb2FkTGlzdGluZ3MoKTsKICAgICAgdG9hc3QoJ+CmquCn' +
    'i+CmuOCnjeCmnyDgpqzgpqbgprLgpr7gpqjgp4sg4Ka54Kav4Ka84KeH4Kab4KeHIOKckycpOwogICAgICBvcGVuRGV0YWlsKGlk' +
    'KTsKICAgIH0gZWxzZSB7CiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvbGlzdGluZ3MnLCB7IG1ldGhvZDogJ1BP' +
    'U1QnLCBib2R5OiBKU09OLnN0cmluZ2lmeShwYXlsb2FkKSB9KTsKICAgICAgbXlBZElkID0gZGF0YS5saXN0aW5nLmlkOwogICAg' +
    'ICAkKCcjc2VjcmV0Q29kZScpLnRleHRDb250ZW50ID0gdG9CbihkYXRhLnNlY3JldENvZGUpOwogICAgICAkKCcjcG9zdEZvcm0n' +
    'KS5oaWRkZW4gPSB0cnVlOwogICAgICAkKCcjcG9zdFN1Y2Nlc3MnKS5oaWRkZW4gPSBmYWxzZTsKICAgICAgZS50YXJnZXQucmVz' +
    'ZXQoKTsKICAgICAgY29tcHJlc3NlZFBob3RvcyA9IFtdOwogICAgICByZW5kZXJQaG90b1ByZXZpZXcoKTsKICAgICAgbG9hZExp' +
    'c3RpbmdzKCk7CiAgICB9CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBmYWlsKGVyci5tZXNzYWdlKTsKICB9IGZpbmFsbHkgewogICAg' +
    'YnRuLmRpc2FibGVkID0gZmFsc2U7CiAgICBidG4udGV4dENvbnRlbnQgPSBlZGl0aW5nID8gJ+CmuOCnh+CmrSDgppXgprDgp4Hg' +
    'pqgnIDogJ+CmquCni+CmuOCnjeCmnyDgppXgprDgp4HgpqgnOwogIH0KfSk7CiQoJyNjb3B5Q29kZUJ0bicpLmFkZEV2ZW50TGlz' +
    'dGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogIGNvbnN0IGNvZGUgPSB0b0VuKCQoJyNzZWNyZXRDb2RlJykudGV4dENvbnRl' +
    'bnQpOwogIHRyeSB7IGF3YWl0IG5hdmlnYXRvci5jbGlwYm9hcmQud3JpdGVUZXh0KGNvZGUpOyB0b2FzdCgn4KaX4KeL4Kaq4Kao' +
    'IOCmleCni+CmoSDgppXgpqrgpr8g4Ka54Kav4Ka84KeH4Kab4KeH4KWkIOCmqOCmv+CmsOCmvuCmquCmpiDgppzgpr7gpq/gprzg' +
    'ppfgpr7gpq/gprwg4Kaw4Ka+4KaW4KeB4Kao4KWkJyk7IH0KICBjYXRjaCB7IHByb21wdCgn4KaV4KeL4Kah4Kaf4Ka+IOCmleCm' +
    'quCmvyDgppXgprDgp4cg4Kaw4Ka+4KaW4KeB4KaoOicsIGNvZGUpOyB9Cn0pOwokKCcjdmlld015QWRCdG4nKS5hZGRFdmVudExp' +
    'c3RlbmVyKCdjbGljaycsICgpID0+IHsgY2xvc2VNb2RhbHMoKTsgaWYgKG15QWRJZCkgb3BlbkRldGFpbChteUFkSWQpOyB9KTsK' +
    'JCgnI3NoYXJlTXlBZEJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGNvbnN0IGwgPSBsaXN0aW5ncy5m' +
    'aW5kKHggPT4geC5pZCA9PT0gbXlBZElkKSB8fCB7IGlkOiBteUFkSWQsIHRpdGxlOiAn4KaG4Kau4Ka+4KawIOCmquCni+CmuOCn' +
    'jeCmnycsIHByaWNlOiAwLCBhcmVhOiAnJywgZGlzdHJpY3Q6ICcnIH07CiAgc2hhcmVBZChsKTsKfSk7CgovKiAtLS0tLS0tLS0t' +
    'IGZpbHRlcnMgLyBzZWFyY2ggLS0tLS0tLS0tLSAqLwpsZXQgc2VhcmNoVGltZXI7CmNvbnN0IHF1ZXVlTG9hZCA9ICgpID0+IHsg' +
    'Y2xlYXJUaW1lb3V0KHNlYXJjaFRpbWVyKTsgc2VhcmNoVGltZXIgPSBzZXRUaW1lb3V0KGxvYWRMaXN0aW5ncywgMzIwKTsgfTsK' +
    'JCgnI3EnKS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHF1ZXVlTG9hZCk7ClsncHJpY2VNaW4nLCAncHJpY2VNYXgnXS5mb3JF' +
    'YWNoKGlkID0+ICQoJyMnICsgaWQpLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgcXVldWVMb2FkKSk7ClsnZGlzdHJpY3RGaWx0' +
    'ZXInLCAnc29ydEZpbHRlciddLmZvckVhY2goaWQgPT4gJCgnIycgKyBpZCkuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgbG9h' +
    'ZExpc3RpbmdzKSk7CiQoJyNoZXJvU2VhcmNoJykuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgZSA9PiB7CiAgZS5wcmV2ZW50' +
    'RGVmYXVsdCgpOwogIGxvYWRMaXN0aW5ncygpOwogICQoJyNhZHMnKS5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3Ro' +
    'JyB9KTsKfSk7CiQoJyNjbGVhckZpbHRlcnMnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAkKCcjcScpLnZh' +
    'bHVlID0gJyc7ICQoJyNkaXN0cmljdEZpbHRlcicpLnZhbHVlID0gJyc7ICQoJyNzb3J0RmlsdGVyJykudmFsdWUgPSAnbmV3JzsK' +
    'ICAkKCcjcHJpY2VNaW4nKS52YWx1ZSA9ICcnOyAkKCcjcHJpY2VNYXgnKS52YWx1ZSA9ICcnOwogIGFjdGl2ZUNhdGVnb3J5ID0g' +
    'Jyc7IGFjdGl2ZVR5cGUgPSAnJzsgZmF2T25seSA9IGZhbHNlOwogICQoJyNmYXZCdG4nKS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJl' +
    'c3NlZCcsICdmYWxzZScpOwogIHJlbmRlckNhdENoaXBzKCk7CiAgc3luY1R5cGVVaSgpOwogIGxvYWRMaXN0aW5ncygpOwp9KTsK' +
    'JCgnI2ZhdkJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGZhdk9ubHkgPSAhZmF2T25seTsKICAkKCcj' +
    'ZmF2QnRuJykuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoZmF2T25seSkpOwogIHJlbmRlckdyaWQobGlzdGlu' +
    'Z3MubGVuZ3RoKTsKICBpZiAoZmF2T25seSkgJCgnI2FkcycpLnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnIH0p' +
    'Owp9KTsKJCgnI3JldHJ5QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgdHJ5IHsgaWYgKCFt' +
    'ZXRhLmNhdGVnb3JpZXMubGVuZ3RoKSBhd2FpdCBsb2FkTWV0YSgpOyB9IGNhdGNoIHsgLyogbG9hZExpc3RpbmdzIOCmj+CmsOCm' +
    'sCDgpqbgp4fgppbgpr7gpqzgp4cgKi8gfQogIGxvYWRMaXN0aW5ncygpOwp9KTsKCi8qIC0tLS0tLS0tLS0g4Ka44KeH4Kas4Ka+' +
    'IOCmn+CmvuCmh+CmsiAvIOCmnOCmqOCmquCnjeCmsOCmv+Cmr+CmvCDgpp/gp43gpq/gpr7gpqwgLyDgpqjgpr/gpprgp4fgprAg' +
    '4Kau4KeH4Kao4KeBIC0tLS0tLS0tLS0gKi8KZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLnNlcnZpY2UtdGlsZScpLmZvckVh' +
    'Y2goYiA9PiBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGNvbnN0IGsgPSBiLmRhdGFzZXQuc2VydmljZTsK' +
    'ICBpZiAoayA9PT0gJ3FhJykgeyAkKCcjcWFTZWN0aW9uJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcgfSk7' +
    'IHJldHVybjsgfQogIGlmIChrID09PSAnZW1lcmdlbmN5JykgeyAkKCcjZW1lcmdlbmN5U2VjdGlvbicpLnNjcm9sbEludG9WaWV3' +
    'KHsgYmVoYXZpb3I6ICdzbW9vdGgnIH0pOyByZXR1cm47IH0KICBpZiAoayA9PT0gJ2FsbCcpIHsgYWN0aXZlQ2F0ZWdvcnkgPSAn' +
    'Jzsgc2V0VHlwZSgnJywgdHJ1ZSk7IHJldHVybjsgfQogIGlmIChrID09PSAnY2FyJykgewogICAgYWN0aXZlVHlwZSA9ICdtYXJr' +
    'ZXQnOyBhY3RpdmVDYXRlZ29yeSA9ICfgpqzgpr7gpofgppUv4KaX4Ka+4Kah4Ka84Ka/JzsKICAgIGZhdk9ubHkgPSBmYWxzZTsg' +
    'cmVuZGVyQ2F0Q2hpcHMoKTsgc3luY1R5cGVVaSgpOyBsb2FkTGlzdGluZ3MoKTsKICAgICQoJyNhZHMnKS5zY3JvbGxJbnRvVmll' +
    'dyh7IGJlaGF2aW9yOiAnc21vb3RoJyB9KTsKICAgIHJldHVybjsKICB9CiAgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsKICBzZXRUeXBl' +
    'KGssIHRydWUpOwp9KSk7CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNwb3B1bGFyVGFicyBidXR0b24nKS5mb3JFYWNoKGIg' +
    'PT4KICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4geyBhY3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBlKGIuZGF0' +
    'YXNldC50eXBlLCB0cnVlKTsgfSkpOwpjb25zdCBuZWFyYnlCdG4gPSAkKCcjbmVhcmJ5QnRuJyk7CmlmIChuZWFyYnlCdG4pIG5l' +
    'YXJieUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuZmlsdGVy' +
    'cycpLnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ2NlbnRlcicgfSk7CiAgc2V0VGltZW91dCgo' +
    'KSA9PiAkKCcjZGlzdHJpY3RGaWx0ZXInKS5mb2N1cygpLCA0NTApOwp9KTsKZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmJv' +
    'dHRvbS1uYXYgW2RhdGEtbmF2XScpLmZvckVhY2goYiA9PiBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGNv' +
    'bnN0IGsgPSBiLmRhdGFzZXQubmF2OwogIGlmIChrID09PSAnaG9tZScpIHsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgc2V0VHlwZSgn' +
    'JywgZmFsc2UpOyB3aW5kb3cuc2Nyb2xsVG8oeyB0b3A6IDAsIGJlaGF2aW9yOiAnc21vb3RoJyB9KTsgfQogIGVsc2UgaWYgKGsg' +
    'PT09ICdsaXN0aW5ncycpICQoJyNhZHMnKS5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJyB9KTsKICBlbHNlIGlm' +
    'IChrID09PSAnZmF2JykgJCgnI2ZhdkJ0bicpLmNsaWNrKCk7CiAgZWxzZSBpZiAoayA9PT0gJ21vcmUnKSBvcGVuTW9kYWwoJyNt' +
    'b3JlTW9kYWwnKTsKfSkpOwoKCi8qIC0tLS0tLS0tLS0g4KaG4Kaw4KeLIOCmruCnh+CmqOCngSAtLS0tLS0tLS0tICovCmNvbnN0' +
    'IG1vcmVHbyA9IChmbikgPT4gKCkgPT4geyBjbG9zZU1vZGFscygpOyBmbigpOyB9OwokKCcjbW9yZUVtZXJnZW5jeScpLmFkZEV2' +
    'ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+CiAgJCgnI2VtZXJnZW5jeVNlY3Rpb24nKS5zY3JvbGxJbnRvVmlldyh7' +
    'IGJlaGF2aW9yOiAnc21vb3RoJyB9KSkpOwokKCcjbW9yZUJsb29kJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBtb3JlR28o' +
    'KCkgPT4geyBhY3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBlKCdibG9vZCcsIHRydWUpOyB9KSk7CiQoJyNtb3JlTG9zdCcpLmFk' +
    'ZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+IHsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgc2V0VHlwZSgnbG9zdGZv' +
    'dW5kJywgdHJ1ZSk7IH0pKTsKJCgnI21vcmVRYScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+CiAgJCgn' +
    'I3FhU2VjdGlvbicpLnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnIH0pKSk7CiQoJyNtb3JlQWNjb3VudCcpLmFk' +
    'ZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+IG9wZW5BdXRoKCkpKTsKCi8qIC0tLS0tLS0tLS0g4Kaq4KeN4Kaw' +
    '4Ka24KeN4Kao4KeL4Kak4KeN4Kak4KawIC0tLS0tLS0tLS0gKi8KbGV0IHF1ZXN0aW9ucyA9IFtdOwpsZXQgcWFMaW1pdCA9IDEw' +
    'OwpsZXQgbXlRdWVzdGlvbklkID0gJyc7CmZ1bmN0aW9uIHFhQ2FyZEh0bWwocSkgewogIHJldHVybiBgPGJ1dHRvbiB0eXBlPSJi' +
    'dXR0b24iIGNsYXNzPSJxYS1jYXJkIiBkYXRhLXFhPSIke2VzYyhxLmlkKX0iPgogICAgPHNwYW4gY2xhc3M9InFhLWNhcmQtdG9w' +
    'Ij48c3BhbiBjbGFzcz0idHlwZS1waWxsIj4ke2VzYyhxLnRvcGljKX08L3NwYW4+CiAgICAke3EuaGFzVGVhbUFuc3dlciA/ICc8' +
    'c3BhbiBjbGFzcz0icWEtdGVhbS1iYWRnZSI+4pyTIOCmn+Cmv+CmruCnh+CmsCDgpongpqTgp43gpqTgprAg4KaG4Kab4KeHPC9z' +
    'cGFuPicgOiAnJ30KICAgICR7cS5zdGF0dXMgPT09ICdoaWRkZW4nID8gJzxzcGFuIGNsYXNzPSJiYWRnZSBzb2xkIj7gprLgp4Hg' +
    'ppXgpr7gpqjgp4s8L3NwYW4+JyA6ICcnfTwvc3Bhbj4KICAgIDxzdHJvbmc+JHtlc2MocS50aXRsZSl9PC9zdHJvbmc+CiAgICA8' +
    'c3BhbiBjbGFzcz0ibWV0YSI+JHtlc2MocS5hc2tlck5hbWUpfSR7cS5kaXN0cmljdCA/ICcgwrcg8J+TjSAnICsgZXNjKHEuZGlz' +
    'dHJpY3QpIDogJyd9IMK3ICR7dGltZUFnbyhxLmNyZWF0ZWRBdCl9IMK3IPCfkqwgJHt0b0JuKHEuYW5zd2VyQ291bnQpfeCmn+Cm' +
    'vyDgpongpqTgp43gpqTgprA8L3NwYW4+CiAgPC9idXR0b24+YDsKfQphc3luYyBmdW5jdGlvbiBsb2FkUXVlc3Rpb25zKCkgewog' +
    'IGNvbnN0IHBhcmFtcyA9IG5ldyBVUkxTZWFyY2hQYXJhbXMoewogICAgcTogJCgnI3FhUScpLnZhbHVlLnRyaW0oKSwgdG9waWM6' +
    'ICQoJyNxYVRvcGljRmlsdGVyJykudmFsdWUsIGxpbWl0OiBTdHJpbmcocWFMaW1pdCkKICB9KTsKICB0cnkgewogICAgY29uc3Qg' +
    'ZGF0YSA9IGF3YWl0IGFwaSgnL2FwaS9xdWVzdGlvbnM/JyArIHBhcmFtcywgewogICAgICBoZWFkZXJzOiB7ICd4LWFkbWluLXBh' +
    'c3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgIH0pOwogICAgcXVlc3Rpb25zID0gZGF0YS5xdWVzdGlvbnM7CiAgICAkKCcj' +
    'cWFMaXN0JykuaW5uZXJIVE1MID0gcXVlc3Rpb25zLm1hcChxYUNhcmRIdG1sKS5qb2luKCcnKTsKICAgICQoJyNxYUVtcHR5Jyku' +
    'aGlkZGVuID0gcXVlc3Rpb25zLmxlbmd0aCA+IDA7CiAgICAkKCcjcWFNb3JlQnRuJykuaGlkZGVuID0gZGF0YS50b3RhbCA8PSBx' +
    'dWVzdGlvbnMubGVuZ3RoOwogICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcWFdJykuZm9yRWFjaChiID0+CiAg' +
    'ICAgIGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBvcGVuUXVlc3Rpb24oYi5kYXRhc2V0LnFhKSkpOwogIH0gY2F0' +
    'Y2ggewogICAgJCgnI3FhTGlzdCcpLmlubmVySFRNTCA9ICcnOwogICAgJCgnI3FhRW1wdHknKS5oaWRkZW4gPSBmYWxzZTsKICB9' +
    'Cn0KZnVuY3Rpb24gb3BlbkFzaygpIHsKICBpZiAoY3VycmVudFVzZXIgJiYgY3VycmVudFVzZXIubmFtZSkgewogICAgY29uc3Qg' +
    'ZWwgPSAkKCcjYXNrRm9ybScpLmVsZW1lbnRzLm5hbWVkSXRlbSgnYXNrZXJOYW1lJyk7CiAgICBpZiAoZWwgJiYgIWVsLnZhbHVl' +
    'KSBlbC52YWx1ZSA9IGN1cnJlbnRVc2VyLm5hbWU7CiAgfQogICQoJyNhc2tGb3JtJykuaGlkZGVuID0gZmFsc2U7CiAgJCgnI2Fz' +
    'a1N1Y2Nlc3MnKS5oaWRkZW4gPSB0cnVlOwogICQoJyNhc2tFcnJvcicpLmhpZGRlbiA9IHRydWU7CiAgb3Blbk1vZGFsKCcjYXNr' +
    'TW9kYWwnKTsKfQokKCcjYXNrQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvcGVuQXNrKTsKJCgnI2Fza0J0bkVtcHR5' +
    'JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvcGVuQXNrKTsKJCgnI3FhTW9yZUJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2Ns' +
    'aWNrJywgKCkgPT4geyBxYUxpbWl0ICs9IDIwOyBsb2FkUXVlc3Rpb25zKCk7IH0pOwpsZXQgcWFTZWFyY2hUaW1lcjsKJCgnI3Fh' +
    'UScpLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4gewogIGNsZWFyVGltZW91dChxYVNlYXJjaFRpbWVyKTsKICBxYVNl' +
    'YXJjaFRpbWVyID0gc2V0VGltZW91dChsb2FkUXVlc3Rpb25zLCAzMjApOwp9KTsKJCgnI3FhVG9waWNGaWx0ZXInKS5hZGRFdmVu' +
    'dExpc3RlbmVyKCdjaGFuZ2UnLCBsb2FkUXVlc3Rpb25zKTsKJCgnI3FhU2VhcmNoJykuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0' +
    'JywgZSA9PiB7IGUucHJldmVudERlZmF1bHQoKTsgbG9hZFF1ZXN0aW9ucygpOyB9KTsKCiQoJyNhc2tGb3JtJykuYWRkRXZlbnRM' +
    'aXN0ZW5lcignc3VibWl0JywgYXN5bmMgZSA9PiB7CiAgZS5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0IGYgPSBuZXcgRm9ybURh' +
    'dGEoZS50YXJnZXQpOwogIGNvbnN0IGVyckJveCA9ICQoJyNhc2tFcnJvcicpOwogIGVyckJveC5oaWRkZW4gPSB0cnVlOwogIGNv' +
    'bnN0IHBheWxvYWQgPSB7CiAgICB0aXRsZTogU3RyaW5nKGYuZ2V0KCd0aXRsZScpIHx8ICcnKS50cmltKCksCiAgICBkZXRhaWxz' +
    'OiBTdHJpbmcoZi5nZXQoJ2RldGFpbHMnKSB8fCAnJykudHJpbSgpLAogICAgdG9waWM6IGYuZ2V0KCd0b3BpYycpLCBkaXN0cmlj' +
    'dDogZi5nZXQoJ2Rpc3RyaWN0JykgfHwgJycsCiAgICBhc2tlck5hbWU6IFN0cmluZyhmLmdldCgnYXNrZXJOYW1lJykgfHwgJycp' +
    'LnRyaW0oKSwKICAgIHdlYnNpdGU6IGYuZ2V0KCd3ZWJzaXRlJykKICB9OwogIGNvbnN0IGZhaWwgPSBtc2cgPT4geyBlcnJCb3gu' +
    'dGV4dENvbnRlbnQgPSBtc2c7IGVyckJveC5oaWRkZW4gPSBmYWxzZTsgfTsKICBpZiAocGF5bG9hZC50aXRsZS5sZW5ndGggPCA4' +
    'KSByZXR1cm4gZmFpbCgn4Kaq4KeN4Kaw4Ka24KeN4Kao4Kaf4Ka+IOCmj+CmleCmn+CngSDgpqzgpr/gprjgp43gpqTgpr7gprDg' +
    'pr/gpqQg4Kay4Ka/4KaW4KeB4KaoICjgppXgpq7gpqrgppXgp43gprfgp4cg4KeuIOCmheCmleCnjeCmt+CmsCngpaQnKTsKICBp' +
    'ZiAoIXBheWxvYWQudG9waWMpIHJldHVybiBmYWlsKCfgpqrgp43gprDgprbgp43gpqjgp4fgprAg4Kas4Ka/4Ka34Kav4Ka8IOCm' +
    'rOCnh+Cmm+CnhyDgpqjgpr/gpqjgpaQnKTsKICBjb25zdCBidG4gPSAkKCcjYXNrU3VibWl0Jyk7CiAgYnRuLmRpc2FibGVkID0g' +
    'dHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ+CmquCmvuCmoOCmvuCmqOCniyDgprngpprgp43gppvgp4figKYnOwogIHRyeSB7CiAg' +
    'ICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucycsIHsgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3Ry' +
    'aW5naWZ5KHBheWxvYWQpIH0pOwogICAgbXlRdWVzdGlvbklkID0gZGF0YS5xdWVzdGlvbi5pZDsKICAgICQoJyNxYVNlY3JldENv' +
    'ZGUnKS50ZXh0Q29udGVudCA9IHRvQm4oZGF0YS5zZWNyZXRDb2RlKTsKICAgICQoJyNhc2tGb3JtJykuaGlkZGVuID0gdHJ1ZTsK' +
    'ICAgICQoJyNhc2tTdWNjZXNzJykuaGlkZGVuID0gZmFsc2U7CiAgICBlLnRhcmdldC5yZXNldCgpOwogICAgbG9hZFF1ZXN0aW9u' +
    'cygpOwogIH0gY2F0Y2ggKGVycikgeyBmYWlsKGVyci5tZXNzYWdlKTsgfQogIGZpbmFsbHkgeyBidG4uZGlzYWJsZWQgPSBmYWxz' +
    'ZTsgYnRuLnRleHRDb250ZW50ID0gJ+CmquCnjeCmsOCmtuCnjeCmqCDgpqrgpr7gpqDgpr7gpqgnOyB9Cn0pOwokKCcjY29weVFh' +
    'Q29kZUJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogIGNvbnN0IGNvZGUgPSB0b0VuKCQoJyNx' +
    'YVNlY3JldENvZGUnKS50ZXh0Q29udGVudCk7CiAgdHJ5IHsgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQoY29k' +
    'ZSk7IHRvYXN0KCfgppfgp4vgpqrgpqgg4KaV4KeL4KahIOCmleCmquCmvyDgprngpq/gprzgp4fgppvgp4fgpaQg4Kao4Ka/4Kaw' +
    '4Ka+4Kaq4KamIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCDgprDgpr7gppbgp4HgpqjgpaQnKTsgfQogIGNhdGNoIHsgcHJvbXB0' +
    'KCfgppXgp4vgpqHgpp/gpr4g4KaV4Kaq4Ka/IOCmleCmsOCnhyDgprDgpr7gppbgp4Hgpqg6JywgY29kZSk7IH0KfSk7CiQoJyN2' +
    'aWV3TXlRdWVzdGlvbkJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGNsb3NlTW9kYWxzKCk7CiAgaWYg' +
    'KG15UXVlc3Rpb25JZCkgb3BlblF1ZXN0aW9uKG15UXVlc3Rpb25JZCk7Cn0pOwoKYXN5bmMgZnVuY3Rpb24gb3BlblF1ZXN0aW9u' +
    'KGlkKSB7CiAgJCgnI3F1ZXN0aW9uQm9keScpLmlubmVySFRNTCA9ICc8cCBjbGFzcz0iaGludCI+4Kay4KeL4KahIOCmueCmmuCn' +
    'jeCmm+Cnh+KApjwvcD4nOwogIG9wZW5Nb2RhbCgnI3F1ZXN0aW9uTW9kYWwnKTsKICB0cnkgewogICAgY29uc3QgZGF0YSA9IGF3' +
    'YWl0IGFwaSgnL2FwaS9xdWVzdGlvbnMvJyArIGVuY29kZVVSSUNvbXBvbmVudChpZCksIHsKICAgICAgaGVhZGVyczogeyAneC1h' +
    'ZG1pbi1wYXNzd29yZCc6IGFkbWluUGFzc3dvcmQoKSB9CiAgICB9KTsKICAgIHJlbmRlclF1ZXN0aW9uKGRhdGEucXVlc3Rpb24p' +
    'OwogIH0gY2F0Y2ggKGUpIHsKICAgICQoJyNxdWVzdGlvbkJvZHknKS5pbm5lckhUTUwgPSBgPGgyPuCmquCnjeCmsOCmtuCnjeCm' +
    'qOCmn+CmvyDgpqrgpr7gppPgpq/gprzgpr4g4Kav4Ka+4Kav4Ka84Kao4Ka/PC9oMj48cD4ke2VzYyhlLm1lc3NhZ2UpfTwvcD5g' +
    'OwogIH0KfQpmdW5jdGlvbiByZW5kZXJRdWVzdGlvbihxKSB7CiAgY29uc3QgYWRtaW4gPSAhIWFkbWluUGFzc3dvcmQoKTsKICBj' +
    'b25zdCBhbnN3ZXJzID0gcS5hbnN3ZXJzLmxlbmd0aCA/IHEuYW5zd2Vycy5tYXAoYSA9PiBgCiAgICA8YXJ0aWNsZSBjbGFzcz0i' +
    'cWEtYW5zd2VyICR7YS5pc1RlYW0gPyAncWEtYW5zd2VyLXRlYW0nIDogJyd9Ij4KICAgICAgPGRpdiBjbGFzcz0icWEtYW5zd2Vy' +
    'LWhlYWQiPgogICAgICAgIDxzdHJvbmc+JHthLmlzVGVhbSA/ICfinJMgJyA6ICcnfSR7ZXNjKGEubmFtZSl9PC9zdHJvbmc+CiAg' +
    'ICAgICAgJHthLmlzVGVhbSA/ICc8c3BhbiBjbGFzcz0icWEtdGVhbS1iYWRnZSI+QXBuYXIgU2hlYmEg4Kaf4Ka/4KauPC9zcGFu' +
    'PicgOiAnJ30KICAgICAgICAke2Euc3RhdHVzID09PSAnaGlkZGVuJyA/ICc8c3BhbiBjbGFzcz0iYmFkZ2Ugc29sZCI+4Kay4KeB' +
    '4KaV4Ka+4Kao4KeLPC9zcGFuPicgOiAnJ30KICAgICAgICA8c3BhbiBjbGFzcz0ibWV0YSI+JHt0aW1lQWdvKGEuY3JlYXRlZEF0' +
    'KX08L3NwYW4+CiAgICAgIDwvZGl2PgogICAgICA8cCBjbGFzcz0iZGVzYyI+JHtlc2MoYS50ZXh0KX08L3A+CiAgICAgIDxkaXYg' +
    'Y2xhc3M9InFhLWFjdGlvbnMiPgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1naG9zdC1kYXJr' +
    'IiBkYXRhLXJlcG9ydC1hbnN3ZXI9IiR7ZXNjKGEuaWQpfSI+4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmleCmsOCngeCmqDwvYnV0' +
    'dG9uPgogICAgICAgICR7YWRtaW4gPyBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIGRhdGEt' +
    'aGlkZS1hbnN3ZXI9IiR7ZXNjKGEuaWQpfSIgZGF0YS1oaWRkZW49IiR7YS5zdGF0dXMgPT09ICdoaWRkZW4nfSI+JHthLnN0YXR1' +
    'cyA9PT0gJ2hpZGRlbicgPyAn4KaG4Kas4Ka+4KawIOCmpuCnh+CmluCmvuCmqCcgOiAn4KaJ4Kak4KeN4Kak4KawIOCmsuCngeCm' +
    'leCmvuCmqCd9PC9idXR0b24+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLXJlZCIgZGF0YS1k' +
    'ZWxldGUtYW5zd2VyPSIke2VzYyhhLmlkKX0iPuCmieCmpOCnjeCmpOCmsCDgpq7gp4Hgppvgp4Hgpqg8L2J1dHRvbj5gIDogJyd9' +
    'CiAgICAgIDwvZGl2PgogICAgPC9hcnRpY2xlPmApLmpvaW4oJycpCiAgICA6ICc8cCBjbGFzcz0iaGludCI+4KaP4KaW4Kao4KeL' +
    'IOCmleCnh+CmiSDgpongpqTgp43gpqTgprAg4Kam4KeH4Kav4Ka84Kao4Ka/4KWkIOCmquCnjeCmsOCmpeCmriDgpongpqTgp43g' +
    'pqTgprDgpp/gpr4g4KaG4Kaq4Kao4Ka/4KaHIOCmpuCmv+CmqCE8L3A+JzsKICAkKCcjcXVlc3Rpb25Cb2R5JykuaW5uZXJIVE1M' +
    'ID0gYAogICAgPHNwYW4gY2xhc3M9InR5cGUtcGlsbCI+JHtlc2MocS50b3BpYyl9PC9zcGFuPgogICAgJHtxLnN0YXR1cyA9PT0g' +
    'J2hpZGRlbicgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIHNvbGQiPuCmsuCngeCmleCmvuCmqOCnizwvc3Bhbj4nIDogJyd9CiAgICA8' +
    'aDIgY2xhc3M9ImRldGFpbC10aXRsZSI+JHtlc2MocS50aXRsZSl9PC9oMj4KICAgIDxkaXYgY2xhc3M9Im1ldGEiPiR7ZXNjKHEu' +
    'YXNrZXJOYW1lKX0ke3EuZGlzdHJpY3QgPyAnIMK3IPCfk40gJyArIGVzYyhxLmRpc3RyaWN0KSA6ICcnfSDCtyAke3RpbWVBZ28o' +
    'cS5jcmVhdGVkQXQpfSDCtyAke3RvQm4ocS52aWV3cyB8fCAwKX0g4Kas4Ka+4KawIOCmpuCnh+CmluCmviDgprngpq/gprzgp4fg' +
    'ppvgp4c8L2Rpdj4KICAgICR7cS5kZXRhaWxzID8gYDxwIGNsYXNzPSJkZXNjIj4ke2VzYyhxLmRldGFpbHMpfTwvcD5gIDogJyd9' +
    'CiAgICA8ZGl2IGNsYXNzPSJxYS1hY3Rpb25zIj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLW91' +
    'dGxpbmUiIGlkPSJzaGFyZVF1ZXN0aW9uQnRuIj7gprbgp4fgpq/gprzgpr7gprAg4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAg' +
    'IDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1naG9zdC1kYXJrIiBpZD0icmVwb3J0UXVlc3Rpb25CdG4iPuCm' +
    'sOCmv+CmquCni+CmsOCnjeCmnyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNz' +
    'PSJidG4gYnRuLWdob3N0LWRhcmsiIGlkPSJkZWxldGVRdWVzdGlvbkJ0biI+4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmruCngeCmm+Cn' +
    'geCmqDwvYnV0dG9uPgogICAgICAke2FkbWluID8gYDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1yZWQiIGlk' +
    'PSJoaWRlUXVlc3Rpb25CdG4iPiR7cS5zdGF0dXMgPT09ICdoaWRkZW4nID8gJ+CmhuCmrOCmvuCmsCDgpqbgp4fgppbgpr7gpqgn' +
    'IDogJ+CmquCnjeCmsOCmtuCnjeCmqCDgprLgp4HgppXgpr7gpqgnfTwvYnV0dG9uPmAgOiAnJ30KICAgIDwvZGl2PgogICAgPGgz' +
    'PuCmieCmpOCnjeCmpOCmsCAoJHt0b0JuKHEuYW5zd2Vycy5maWx0ZXIoYSA9PiBhLnN0YXR1cyAhPT0gJ2hpZGRlbicpLmxlbmd0' +
    'aCl94Kaf4Ka/KTwvaDM+CiAgICA8ZGl2IGNsYXNzPSJxYS1hbnN3ZXJzIj4ke2Fuc3dlcnN9PC9kaXY+CiAgICA8Zm9ybSBpZD0i' +
    'YW5zd2VyRm9ybSIgY2xhc3M9InFhLWFuc3dlci1mb3JtIj4KICAgICAgPGgzPiR7YWRtaW4gPyAn4Kaf4Ka/4Kau4KeH4KawIOCm' +
    'ieCmpOCnjeCmpOCmsCDgprLgpr/gppbgp4HgpqgnIDogJ+CmhuCmquCmqOCmvuCmsCDgpongpqTgp43gpqTgprAg4Kay4Ka/4KaW' +
    '4KeB4KaoJ308L2gzPgogICAgICAke2FkbWluID8gJzxwIGNsYXNzPSJoaW50Ij7gpoXgp43gpq/gpr7gpqHgpq7gpr/gpqgg4Kau' +
    '4KeL4Kah4KeHIOCmieCmpOCnjeCmpOCmsCDigJxBcG5hciBTaGViYSDgpp/gpr/gpq7igJ0g4Kao4Ka+4Kau4KeHIOCmr+CmvuCm' +
    'rOCnh+ClpDwvcD4nCiAgICAgICAgOiAnPGxhYmVsPuCmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4gLyDgpqHgpr7gppXgpqjgpr7g' +
    'pq4gKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKTxpbnB1dCBuYW1lPSJuYW1lIiBtYXhsZW5ndGg9IjYwIiBw' +
    'bGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgprDgprngpr/gpq4iIGF1dG9jb21wbGV0ZT0ib2ZmIj48L2xhYmVsPid9CiAgICAg' +
    'IDxsYWJlbD7gpongpqTgp43gpqTgprAgKgogICAgICAgIDx0ZXh0YXJlYSBuYW1lPSJ0ZXh0IiByb3dzPSI0IiBtYXhsZW5ndGg9' +
    'IjMwMDAiIHJlcXVpcmVkIHBsYWNlaG9sZGVyPSLgprjgprngppwg4KaV4Kaw4KeHIOCmrOCngeCmneCmv+Cmr+CmvOCnhyDgprLg' +
    'pr/gppbgp4HgpqjgpaQiPjwvdGV4dGFyZWE+CiAgICAgIDwvbGFiZWw+CiAgICAgIDxpbnB1dCBuYW1lPSJ3ZWJzaXRlIiB0eXBl' +
    'PSJ0ZXh0IiB0YWJpbmRleD0iLTEiIGF1dG9jb21wbGV0ZT0ib2ZmIiBjbGFzcz0iaG9uZXlwb3QiIGFyaWEtaGlkZGVuPSJ0cnVl' +
    'Ij4KICAgICAgPHAgaWQ9ImFuc3dlckVycm9yIiBjbGFzcz0iZXJyb3IiIHJvbGU9ImFsZXJ0IiBoaWRkZW4+PC9wPgogICAgICA8' +
    'YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdyZWVuIGJ0bi1iaWciIHR5cGU9InN1Ym1pdCI+4KaJ4Kak4KeN4Kak4KawIOCmquCmvuCm' +
    'oOCmvuCmqDwvYnV0dG9uPgogICAgPC9mb3JtPmA7CiAgJCgnI2Fuc3dlckZvcm0nKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQn' +
    'LCBhc3luYyBlID0+IHsKICAgIGUucHJldmVudERlZmF1bHQoKTsKICAgIGNvbnN0IGYgPSBuZXcgRm9ybURhdGEoZS50YXJnZXQp' +
    'OwogICAgY29uc3QgZXJyQm94ID0gJCgnI2Fuc3dlckVycm9yJyk7CiAgICB0cnkgewogICAgICBjb25zdCBkYXRhID0gYXdhaXQg' +
    'YXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgcS5pZCArICcvYW5zd2VycycsIHsKICAgICAgICBtZXRob2Q6ICdQT1NUJywKICAgICAg' +
    'ICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IG5hbWU6IGYuZ2V0KCduYW1lJykgfHwgJycsIHRleHQ6IGYuZ2V0KCd0ZXh0JyksIHdl' +
    'YnNpdGU6IGYuZ2V0KCd3ZWJzaXRlJykgfSksCiAgICAgICAgaGVhZGVyczogeyAneC1hZG1pbi1wYXNzd29yZCc6IGFkbWluUGFz' +
    'c3dvcmQoKSB9CiAgICAgIH0pOwogICAgICByZW5kZXJRdWVzdGlvbihkYXRhLnF1ZXN0aW9uKTsKICAgICAgbG9hZFF1ZXN0aW9u' +
    'cygpOwogICAgICB0b2FzdCgn4KaJ4Kak4KeN4Kak4KawIOCmquCmvuCmoOCmvuCmqOCniyDgprngpq/gprzgp4fgppvgp4cg4pyT' +
    'Jyk7CiAgICB9IGNhdGNoIChlcnIpIHsgZXJyQm94LnRleHRDb250ZW50ID0gZXJyLm1lc3NhZ2U7IGVyckJveC5oaWRkZW4gPSBm' +
    'YWxzZTsgfQogIH0pOwogICQoJyNzaGFyZVF1ZXN0aW9uQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9' +
    'PiB7CiAgICBjb25zdCB1cmwgPSBsb2NhdGlvbi5vcmlnaW4gKyAnLz9xYT0nICsgcS5pZDsKICAgIGNvbnN0IHRleHQgPSBxLnRp' +
    'dGxlICsgJyDigJQgQXBuYXIgU2hlYmEg4Kaq4KeN4Kaw4Ka24KeN4Kao4KeL4Kak4KeN4Kak4KawXG4nICsgdXJsOwogICAgaWYg' +
    'KG5hdmlnYXRvci5zaGFyZSkgeyB0cnkgeyBhd2FpdCBuYXZpZ2F0b3Iuc2hhcmUoeyB0aXRsZTogcS50aXRsZSwgdGV4dCwgdXJs' +
    'IH0pOyByZXR1cm47IH0gY2F0Y2gge30gfQogICAgdHJ5IHsgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQodGV4' +
    'dCk7IHRvYXN0KCfgprLgpr/gpoLgppUg4KaV4Kaq4Ka/IOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCcpOyB9CiAgICBjYXRjaCB7IHBy' +
    'b21wdCgn4Kay4Ka/4KaC4KaV4Kaf4Ka+IOCmleCmquCmvyDgppXgprDgp4Hgpqg6JywgdXJsKTsgfQogIH0pOwogICQoJyNyZXBv' +
    'cnRRdWVzdGlvbkJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogICAgY29uc3QgcmVhc29uID0g' +
    'cHJvbXB0KCfgppXgp4fgpqgg4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmleCmsOCmm+Cnh+CmqD8gKOCmreCngeCmr+CmvOCmvi/g' +
    'ppbgpr7gprDgpr7gpqog4KaV4Kal4Ka+L+CmheCmqOCnjeCmryDgppXgpr7gprDgpqMpJyk7CiAgICBpZiAocmVhc29uID09PSBu' +
    'dWxsKSByZXR1cm47CiAgICB0cnkgewogICAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgcS5p' +
    'ZCArICcvcmVwb3J0JywgewogICAgICAgIG1ldGhvZDogJ1BPU1QnLCBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHJlYXNvbiB9KQog' +
    'ICAgICB9KTsKICAgICAgdG9hc3QoZGF0YS5tZXNzYWdlIHx8ICfgpqfgpqjgp43gpq/gpqzgpr7gpqbgpaQnKTsKICAgIH0gY2F0' +
    'Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlKTsgfQogIH0pOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXJlcG9y' +
    'dC1hbnN3ZXJdJykuZm9yRWFjaChiID0+CiAgICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogICAg' +
    'ICBjb25zdCByZWFzb24gPSBwcm9tcHQoJ+CmleCnh+CmqCDgprDgpr/gpqrgp4vgprDgp43gpp8g4KaV4Kaw4Kab4KeH4KaoPyAo' +
    '4Kat4KeB4KayIOCmpOCmpeCnjeCmry/gppbgpr7gprDgpr7gpqog4KaV4Kal4Ka+L+CmheCmqOCnjeCmryDgppXgpr7gprDgpqMp' +
    'Jyk7CiAgICAgIGlmIChyZWFzb24gPT09IG51bGwpIHJldHVybjsKICAgICAgdHJ5IHsKICAgICAgICBjb25zdCBkYXRhID0gYXdh' +
    'aXQgYXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgcS5pZCArICcvYW5zd2Vycy8nICsgYi5kYXRhc2V0LnJlcG9ydEFuc3dlciArICcv' +
    'cmVwb3J0JywgewogICAgICAgICAgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgcmVhc29uIH0pCiAgICAg' +
    'ICAgfSk7CiAgICAgICAgdG9hc3QoZGF0YS5tZXNzYWdlIHx8ICfgpqfgpqjgp43gpq/gpqzgpr7gpqbgpaQnKTsKICAgICAgfSBj' +
    'YXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyB9CiAgICB9KSk7CiAgJCgnI2RlbGV0ZVF1ZXN0aW9uQnRuJykuYWRkRXZlbnRM' +
    'aXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgICBpZiAoIWNvbmZpcm0oJ+CmquCnjeCmsOCmtuCnjeCmqOCmn+CmviDg' +
    'prjgpqTgp43gpq/gpr/gpocg4Kau4KeB4Kab4KeHIOCmq+Cnh+CmsuCmrOCnh+CmqD8nKSkgcmV0dXJuOwogICAgY29uc3QgY29k' +
    'ZSA9IGFkbWluID8gJycgOiB0b0VuKHByb21wdCgn4KaG4Kaq4Kao4Ka+4KawIOCml+Cni+CmquCmqCDgppXgp4vgpqHgpp/gpr8g' +
    '4Kay4Ka/4KaW4KeB4KaoICjgpqrgp43gprDgprbgp43gpqgg4KaV4Kaw4Ka+4KawIOCmuOCmruCmr+CmvCDgpqrgp4fgpq/gprzg' +
    'p4fgppvgpr/gprLgp4fgpqgpOicpIHx8ICcnKS50cmltKCk7CiAgICBpZiAoIWFkbWluICYmICFjb2RlKSByZXR1cm47CiAgICB0' +
    'cnkgewogICAgICBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBxLmlkLCB7CiAgICAgICAgbWV0aG9kOiAnREVMRVRFJywg' +
    'Ym9keTogSlNPTi5zdHJpbmdpZnkoeyBjb2RlIH0pLAogICAgICAgIGhlYWRlcnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1p' +
    'blBhc3N3b3JkKCkgfQogICAgICB9KTsKICAgICAgY2xvc2VNb2RhbHMoKTsgbG9hZFF1ZXN0aW9ucygpOyB0b2FzdCgn4Kaq4KeN' +
    '4Kaw4Ka24KeN4KaoIOCmruCni+Cmm+CmviDgprngpq/gprzgp4fgppvgp4fgpaQnKTsKICAgIH0gY2F0Y2ggKGUpIHsgdG9hc3Qo' +
    'ZS5tZXNzYWdlKTsgfQogIH0pOwogIGNvbnN0IGhpZGVCdG4gPSAkKCcjaGlkZVF1ZXN0aW9uQnRuJyk7CiAgaWYgKGhpZGVCdG4p' +
    'IGhpZGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgICB0cnkgewogICAgICBjb25zdCBkYXRh' +
    'ID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgcS5pZCArICcvaGlkZScsIHsKICAgICAgICBtZXRob2Q6ICdQT1NUJywg' +
    'Ym9keTogSlNPTi5zdHJpbmdpZnkoeyBoaWRkZW46IHEuc3RhdHVzICE9PSAnaGlkZGVuJyB9KSwKICAgICAgICBoZWFkZXJzOiB7' +
    'ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgICAgfSk7CiAgICAgIHJlbmRlclF1ZXN0aW9uKGRhdGEu' +
    'cXVlc3Rpb24pOyBsb2FkUXVlc3Rpb25zKCk7CiAgICAgIHRvYXN0KGRhdGEucXVlc3Rpb24uc3RhdHVzID09PSAnaGlkZGVuJyA/' +
    'ICfgpqrgp43gprDgprbgp43gpqgg4Kay4KeB4KaV4Ka+4Kao4KeLIOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCcgOiAn4Kaq4KeN4Kaw' +
    '4Ka24KeN4KaoIOCmhuCmrOCmvuCmsCDgpqbgp4fgppbgpr7gpqjgp4sg4Ka54Kaa4KeN4Kab4KeH4KWkJyk7CiAgICB9IGNhdGNo' +
    'IChlKSB7IHRvYXN0KGUubWVzc2FnZSk7IH0KICB9KTsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1oaWRlLWFu' +
    'c3dlcl0nKS5mb3JFYWNoKGIgPT4KICAgIGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgICAgIHRy' +
    'eSB7CiAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGFwaSgnL2FwaS9xdWVzdGlvbnMvJyArIHEuaWQgKyAnL2Fuc3dlcnMvJyAr' +
    'IGIuZGF0YXNldC5oaWRlQW5zd2VyICsgJy9oaWRlJywgewogICAgICAgICAgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3Ry' +
    'aW5naWZ5KHsgaGlkZGVuOiBiLmRhdGFzZXQuaGlkZGVuICE9PSAndHJ1ZScgfSksCiAgICAgICAgICBoZWFkZXJzOiB7ICd4LWFk' +
    'bWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgICAgICB9KTsKICAgICAgICByZW5kZXJRdWVzdGlvbihkYXRhLnF1' +
    'ZXN0aW9uKTsgbG9hZFF1ZXN0aW9ucygpOwogICAgICB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSk7IH0KICAgIH0pKTsK' +
    'ICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1kZWxldGUtYW5zd2VyXScpLmZvckVhY2goYiA9PgogICAgYi5hZGRF' +
    'dmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgICAgaWYgKCFjb25maXJtKCfgpongpqTgp43gpqTgprDgpp/g' +
    'pr4g4Ka44Kak4KeN4Kav4Ka/4KaHIOCmruCngeCmm+CnhyDgpqvgp4fgprLgpqzgp4fgpqg/JykpIHJldHVybjsKICAgICAgdHJ5' +
    'IHsKICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgcS5pZCArICcvYW5zd2Vycy8nICsg' +
    'Yi5kYXRhc2V0LmRlbGV0ZUFuc3dlciwgewogICAgICAgICAgbWV0aG9kOiAnREVMRVRFJywgaGVhZGVyczogeyAneC1hZG1pbi1w' +
    'YXNzd29yZCc6IGFkbWluUGFzc3dvcmQoKSB9CiAgICAgICAgfSk7CiAgICAgICAgcmVuZGVyUXVlc3Rpb24oZGF0YS5xdWVzdGlv' +
    'bik7IGxvYWRRdWVzdGlvbnMoKTsgdG9hc3QoJ+CmieCmpOCnjeCmpOCmsCDgpq7gp4vgppvgpr4g4Ka54Kav4Ka84KeH4Kab4KeH' +
    '4KWkJyk7CiAgICAgIH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlKTsgfQogICAgfSkpOwp9CgovKiAtLS0tLS0tLS0tIGFk' +
    'bWluOiA/YWRtaW4g4Kam4Ka/4Kav4Ka84KeHIOCmouCngeCmleCngeCmqCwg4Kaq4Ka+4Ka44KaT4Kav4Ka84Ka+4Kaw4KeN4Kah' +
    'IOCmr+CmvuCmmuCmvuCmhyDgprngpq/gprwgLS0tLS0tLS0tLSAqLwphc3luYyBmdW5jdGlvbiBpbml0QWRtaW4oKSB7CiAgY29u' +
    'c3QgcGFyYW1zID0gbmV3IFVSTFNlYXJjaFBhcmFtcyhsb2NhdGlvbi5zZWFyY2gpOwogIGlmIChwYXJhbXMuaGFzKCdhZG1pbicp' +
    'KSB7CiAgICBoaXN0b3J5LnJlcGxhY2VTdGF0ZShudWxsLCAnJywgbG9jYXRpb24ucGF0aG5hbWUpOwogICAgaWYgKCFhZG1pblBh' +
    'c3N3b3JkKCkpIHsKICAgICAgY29uc3QgcHcgPSBwcm9tcHQoJ+CmheCnjeCmr+CmvuCmoeCmruCmv+CmqCDgpqrgpr7gprjgppPg' +
    'pq/gprzgpr7gprDgp43gpqEg4Kay4Ka/4KaW4KeB4KaoOicpOwogICAgICBpZiAocHcpIHNlc3Npb25TdG9yYWdlLnNldEl0ZW0o' +
    'J3BiLWFkbWluJywgcHcpOwogICAgfQogIH0KICBpZiAoIWFkbWluUGFzc3dvcmQoKSkgcmV0dXJuOwogIHRyeSB7CiAgICBjb25z' +
    'dCByID0gYXdhaXQgYXBpKCcvYXBpL2FkbWluL2NoZWNrJywgeyBoZWFkZXJzOiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5Q' +
    'YXNzd29yZCgpIH0gfSk7CiAgICBpZiAoIXIub2spIHRocm93IG5ldyBFcnJvcignYmFkJyk7CiAgICBjb25zdCBiYXIgPSBkb2N1' +
    'bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTsKICAgIGJhci5jbGFzc05hbWUgPSAnYWRtaW4tYmFyJzsKICAgIGJhci5pbm5lckhU' +
    'TUwgPSAn4KaF4KeN4Kav4Ka+4Kah4Kau4Ka/4KaoIOCmruCni+CmoSDgpprgpr7gprLgp4Eg4KaG4Kab4KeHIOKAlCDgpqrgp4vg' +
    'prjgp43gpp/gp4cg4Kai4KeB4KaV4KeHIOCmuOCnh+CmsOCmvi/gprLgp4HgppXgpr7gpqjgp4sv4Kau4KeL4Kab4Ka+IOCmr+Cm' +
    'vuCmrOCnh+ClpCcgKwogICAgICAnPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIGlkPSJhZG1p' +
    'blJlcG9ydHNCdG4iPuCmsOCmv+CmquCni+CmsOCnjeCmnyDgpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj4nICsKICAgICAgJzxidXR0' +
    'b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIiBpZD0iYWRtaW5Mb2dvdXRCdG4iPuCmrOCnh+CmsCDgprng' +
    'p4vgpqg8L2J1dHRvbj4nOwogICAgZG9jdW1lbnQuYm9keS5wcmVwZW5kKGJhcik7CiAgICAkKCcjYWRtaW5Mb2dvdXRCdG4nKS5h' +
    'ZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgICAgc2Vzc2lvblN0b3JhZ2UucmVtb3ZlSXRlbSgncGItYWRtaW4n' +
    'KTsKICAgICAgbG9jYXRpb24ucmVsb2FkKCk7CiAgICB9KTsKICAgICQoJyNhZG1pblJlcG9ydHNCdG4nKS5hZGRFdmVudExpc3Rl' +
    'bmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgICAgdHJ5IHsKICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBp' +
    'L2FkbWluL3JlcG9ydHMnLCB7IGhlYWRlcnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1pblBhc3N3b3JkKCkgfSB9KTsKICAg' +
    'ICAgICBjb25zdCBsaW5lcyA9IGRhdGEucmVwb3J0cy5tYXAociA9PgogICAgICAgICAgYOKAoiDgpqrgp4vgprjgp43gpp86ICR7' +
    'ci50aXRsZX0gKCR7ci5kaXN0cmljdH0pIOKAlCAke3IuY291bnR94Kaf4Ka/IOCmsOCmv+CmquCni+CmsOCnjeCmn1xuICDgprbg' +
    'p4fgprcg4KaV4Ka+4Kaw4KajOiAke3IubGFzdFJlYXNvbiB8fCAn4oCUJ31gKQogICAgICAgICAgLmNvbmNhdCgoZGF0YS5xdWVz' +
    'dGlvblJlcG9ydHMgfHwgW10pLm1hcChyID0+CiAgICAgICAgICAgIGDigKIgJHtyLmtpbmQgPT09ICdhbnN3ZXInID8gJ+CmieCm' +
    'pOCnjeCmpOCmsCcgOiAn4Kaq4KeN4Kaw4Ka24KeN4KaoJ306ICR7ci50aXRsZX0g4oCUICR7ci5jb3VudH3gpp/gpr8g4Kaw4Ka/' +
    '4Kaq4KeL4Kaw4KeN4KafXG4gIOCmtuCnh+CmtyDgppXgpr7gprDgpqM6ICR7ci5sYXN0UmVhc29uIHx8ICfigJQnfWApKTsKICAg' +
    'ICAgICBpZiAoIWxpbmVzLmxlbmd0aCkgeyB0b2FzdCgn4KaV4KeL4Kao4KeLIOCmsOCmv+CmquCni+CmsOCnjeCmnyDgpqjgp4fg' +
    'pofgpaQnKTsgcmV0dXJuOyB9CiAgICAgICAgYWxlcnQobGluZXMuam9pbignXG4nKSk7CiAgICAgIH0gY2F0Y2ggKGUpIHsgdG9h' +
    'c3QoZS5tZXNzYWdlKTsgfQogICAgfSk7CiAgfSBjYXRjaCB7CiAgICBzZXNzaW9uU3RvcmFnZS5yZW1vdmVJdGVtKCdwYi1hZG1p' +
    'bicpOwogICAgdG9hc3QoJ+CmheCnjeCmr+CmvuCmoeCmruCmv+CmqCDgpqrgpr7gprjgppPgpq/gprzgpr7gprDgp43gpqEg4Kag' +
    '4Ka/4KaVIOCmqOCnh+Cmh+ClpCcpOwogIH0KfQoKCi8qIC0tLS0tLS0tLS0gbG9naW46IOCmruCni+CmrOCmvuCmh+CmsiDgpqjg' +
    'pq7gp43gpqzgprAgKyBHb29nbGUgKHY3KSAtLS0tLS0tLS0tICovCmxldCBjdXJyZW50VXNlciA9IG51bGw7CmxldCBnb29nbGVD' +
    'bGllbnRJZCA9IG51bGw7CmxldCBnb29nbGVTY3JpcHRMb2FkaW5nID0gZmFsc2U7CgpmdW5jdGlvbiB1cGRhdGVBdXRoVWkoKSB7' +
    'CiAgY29uc3QgYnRuID0gJCgnI2F1dGhCdG4nKTsKICBidG4udGV4dENvbnRlbnQgPSBjdXJyZW50VXNlciA/ICgn8J+RpCAnICsg' +
    'KGN1cnJlbnRVc2VyLm5hbWUgfHwgJ+CmhuCmruCmvuCmsCDgpoXgp43gpq/gpr7gppXgpr7gpongpqjgp43gpp8nKSkgOiAn4Kay' +
    '4KaX4KaH4KaoJzsKICBidG4udGl0bGUgPSBjdXJyZW50VXNlciA/ICfgpobgpq7gpr7gprAg4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ' +
    '4Kao4KeN4KafJyA6ICfgprLgppfgpofgpqgg4KaV4Kaw4KeB4KaoJzsKfQphc3luYyBmdW5jdGlvbiBsb2FkQXV0aCgpIHsKICB0' +
    'cnkgewogICAgY29uc3QgZGF0YSA9IGF3YWl0IGFwaSgnL2FwaS9hdXRoL21lJyk7CiAgICBjdXJyZW50VXNlciA9IGRhdGEudXNl' +
    'ciB8fCBudWxsOwogICAgZ29vZ2xlQ2xpZW50SWQgPSBkYXRhLmdvb2dsZUNsaWVudElkIHx8IG51bGw7CiAgfSBjYXRjaCB7IGN1' +
    'cnJlbnRVc2VyID0gbnVsbDsgfQogIHVwZGF0ZUF1dGhVaSgpOwp9CmZ1bmN0aW9uIHNob3dBdXRoRm9ybSh3aGljaCkgewogIGNv' +
    'bnN0IHJlZ2lzdGVyID0gd2hpY2ggPT09ICdyZWdpc3Rlcic7CiAgJCgnI2xvZ2luRm9ybScpLmhpZGRlbiA9IHJlZ2lzdGVyOwog' +
    'ICQoJyNyZWdpc3RlckZvcm0nKS5oaWRkZW4gPSAhcmVnaXN0ZXI7CiAgJCgnI3RvUmVnaXN0ZXJSb3cnKS5oaWRkZW4gPSByZWdp' +
    'c3RlcjsKICAkKCcjdG9Mb2dpblJvdycpLmhpZGRlbiA9ICFyZWdpc3RlcjsKICAkKCcjYXV0aFRpdGxlJykudGV4dENvbnRlbnQg' +
    'PSByZWdpc3RlciA/ICfgpqjgpqTgp4Hgpqgg4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ4Kao4KeN4KafIOCmluCngeCmsuCngeCmqCcg' +
    'OiAn4Kay4KaX4KaH4KaoIOCmleCmsOCngeCmqCc7CiAgJCgnI2xvZ2luRXJyb3InKS5oaWRkZW4gPSB0cnVlOwogICQoJyNyZWdp' +
    'c3RlckVycm9yJykuaGlkZGVuID0gdHJ1ZTsKfQpmdW5jdGlvbiBvcGVuQXV0aCgpIHsKICAkKCcjYXV0aEd1ZXN0JykuaGlkZGVu' +
    'ID0gISFjdXJyZW50VXNlcjsKICAkKCcjYXV0aEFjY291bnQnKS5oaWRkZW4gPSAhY3VycmVudFVzZXI7CiAgaWYgKGN1cnJlbnRV' +
    'c2VyKSB7CiAgICBjb25zdCBiaXRzID0gW2N1cnJlbnRVc2VyLm5hbWUsIGN1cnJlbnRVc2VyLnBob25lLCBjdXJyZW50VXNlci5l' +
    'bWFpbF0uZmlsdGVyKEJvb2xlYW4pOwogICAgJCgnI2FjY291bnRJbmZvJykudGV4dENvbnRlbnQgPSBiaXRzLmpvaW4oJyDCtyAn' +
    'KTsKICAgIGxvYWRNeVBvc3RzKCk7CiAgfSBlbHNlIHsKICAgIHNob3dBdXRoRm9ybSgnbG9naW4nKTsKICAgIHNldHVwR29vZ2xl' +
    'QnV0dG9uKCk7CiAgfQogIG9wZW5Nb2RhbCgnI2F1dGhNb2RhbCcpOwp9CiQoJyNhdXRoQnRuJykuYWRkRXZlbnRMaXN0ZW5lcign' +
    'Y2xpY2snLCBvcGVuQXV0aCk7CiQoJyNzaG93UmVnaXN0ZXJCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNo' +
    'b3dBdXRoRm9ybSgncmVnaXN0ZXInKSk7CiQoJyNzaG93TG9naW5CdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+' +
    'IHNob3dBdXRoRm9ybSgnbG9naW4nKSk7CgpmdW5jdGlvbiBhdXRoRmFpbChpZCwgbXNnKSB7CiAgY29uc3QgYm94ID0gJChpZCk7' +
    'CiAgYm94LnRleHRDb250ZW50ID0gbXNnOwogIGJveC5oaWRkZW4gPSBmYWxzZTsKfQphc3luYyBmdW5jdGlvbiBhZnRlckxvZ2lu' +
    'KHVzZXIpIHsKICBjdXJyZW50VXNlciA9IHVzZXI7CiAgdXBkYXRlQXV0aFVpKCk7CiAgdG9hc3QoJ+CmuOCnjeCmrOCmvuCml+Cm' +
    'pOCmriwgJyArICh1c2VyLm5hbWUgfHwgJycpICsgJyDinJMnKTsKICBvcGVuQXV0aCgpOwp9CiQoJyNsb2dpbkZvcm0nKS5hZGRF' +
    'dmVudExpc3RlbmVyKCdzdWJtaXQnLCBhc3luYyBlID0+IHsKICBlLnByZXZlbnREZWZhdWx0KCk7CiAgY29uc3QgZiA9IG5ldyBG' +
    'b3JtRGF0YShlLnRhcmdldCk7CiAgY29uc3QgYnRuID0gJCgnI2xvZ2luU3VibWl0Jyk7CiAgYnRuLmRpc2FibGVkID0gdHJ1ZTsg' +
    'YnRuLnRleHRDb250ZW50ID0gJ+CmsuCml+Cmh+CmqCDgprngpprgp43gppvgp4figKYnOwogIHRyeSB7CiAgICBjb25zdCBkYXRh' +
    'ID0gYXdhaXQgYXBpKCcvYXBpL2F1dGgvbG9naW4nLCB7CiAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICBib2R5OiBKU09OLnN0' +
    'cmluZ2lmeSh7IHBob25lOiB0b0VuKGYuZ2V0KCdwaG9uZScpKSwgcGFzc3dvcmQ6IFN0cmluZyhmLmdldCgncGFzc3dvcmQnKSB8' +
    'fCAnJykgfSkKICAgIH0pOwogICAgZS50YXJnZXQucmVzZXQoKTsKICAgIGF3YWl0IGFmdGVyTG9naW4oZGF0YS51c2VyKTsKICB9' +
    'IGNhdGNoIChlcnIpIHsgYXV0aEZhaWwoJyNsb2dpbkVycm9yJywgZXJyLm1lc3NhZ2UpOyB9CiAgZmluYWxseSB7IGJ0bi5kaXNh' +
    'YmxlZCA9IGZhbHNlOyBidG4udGV4dENvbnRlbnQgPSAn4Kay4KaX4KaH4KaoIOCmleCmsOCngeCmqCc7IH0KfSk7CiQoJyNyZWdp' +
    'c3RlckZvcm0nKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCBhc3luYyBlID0+IHsKICBlLnByZXZlbnREZWZhdWx0KCk7CiAg' +
    'Y29uc3QgZiA9IG5ldyBGb3JtRGF0YShlLnRhcmdldCk7CiAgY29uc3QgYnRuID0gJCgnI3JlZ2lzdGVyU3VibWl0Jyk7CiAgYnRu' +
    'LmRpc2FibGVkID0gdHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ+CmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgppbgp4vg' +
    'prLgpr4g4Ka54Kaa4KeN4Kab4KeH4oCmJzsKICB0cnkgewogICAgY29uc3QgZGF0YSA9IGF3YWl0IGFwaSgnL2FwaS9hdXRoL3Jl' +
    'Z2lzdGVyJywgewogICAgICBtZXRob2Q6ICdQT1NUJywKICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoewogICAgICAgIG5hbWU6' +
    'IFN0cmluZyhmLmdldCgnbmFtZScpIHx8ICcnKS50cmltKCksCiAgICAgICAgcGhvbmU6IHRvRW4oZi5nZXQoJ3Bob25lJykpLAog' +
    'ICAgICAgIHBhc3N3b3JkOiBTdHJpbmcoZi5nZXQoJ3Bhc3N3b3JkJykgfHwgJycpCiAgICAgIH0pCiAgICB9KTsKICAgIGUudGFy' +
    'Z2V0LnJlc2V0KCk7CiAgICBhd2FpdCBhZnRlckxvZ2luKGRhdGEudXNlcik7CiAgfSBjYXRjaCAoZXJyKSB7IGF1dGhGYWlsKCcj' +
    'cmVnaXN0ZXJFcnJvcicsIGVyci5tZXNzYWdlKTsgfQogIGZpbmFsbHkgeyBidG4uZGlzYWJsZWQgPSBmYWxzZTsgYnRuLnRleHRD' +
    'b250ZW50ID0gJ+CmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgppbgp4HgprLgp4HgpqgnOyB9Cn0pOwokKCcjbG9nb3V0' +
    'QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgdHJ5IHsgYXdhaXQgYXBpKCcvYXBpL2F1dGgv' +
    'bG9nb3V0JywgeyBtZXRob2Q6ICdQT1NUJywgYm9keTogJ3t9JyB9KTsgfSBjYXRjaCB7IC8qIOCmpOCmrOCngSDgpqzgp4fgprAg' +
    '4Ka54KeL4KaoICovIH0KICBjdXJyZW50VXNlciA9IG51bGw7CiAgdXBkYXRlQXV0aFVpKCk7CiAgY2xvc2VNb2RhbHMoKTsKICB0' +
    'b2FzdCgn4Kay4KaX4KaG4KaJ4KafIOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCDgpobgpqzgpr7gprAg4KaG4Ka44Kas4KeH4KaoIOKc' +
    'kycpOwp9KTsKCi8qIEdvb2dsZSBJZGVudGl0eSBTZXJ2aWNlczogQ2xpZW50IElEIOCmqOCmviDgpqXgpr7gppXgprLgp4cg4Kas' +
    '4KeL4Kak4Ka+4Kau4KaHIOCmpuCnh+CmluCmvuCmqOCniyDgprngpq/gprwg4Kao4Ka+4KWkICovCmZ1bmN0aW9uIHNldHVwR29v' +
    'Z2xlQnV0dG9uKCkgewogIGNvbnN0IHdyYXAgPSAkKCcjZ29vZ2xlV3JhcCcpOwogIGNvbnN0IG5vdGUgPSAkKCcjZ29vZ2xlTm90' +
    'ZScpOwogIGlmICghZ29vZ2xlQ2xpZW50SWQpIHsgd3JhcC5oaWRkZW4gPSB0cnVlOyBub3RlLmhpZGRlbiA9IGZhbHNlOyByZXR1' +
    'cm47IH0KICBub3RlLmhpZGRlbiA9IHRydWU7CiAgd3JhcC5oaWRkZW4gPSBmYWxzZTsKICBjb25zdCByZW5kZXIgPSAoKSA9PiB7' +
    'CiAgICBpZiAoIXdpbmRvdy5nb29nbGUgfHwgIWdvb2dsZS5hY2NvdW50cyB8fCAhZ29vZ2xlLmFjY291bnRzLmlkKSByZXR1cm47' +
    'CiAgICBnb29nbGUuYWNjb3VudHMuaWQuaW5pdGlhbGl6ZSh7CiAgICAgIGNsaWVudF9pZDogZ29vZ2xlQ2xpZW50SWQsCiAgICAg' +
    'IGNhbGxiYWNrOiBhc3luYyByZXNwb25zZSA9PiB7CiAgICAgICAgdHJ5IHsKICAgICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBh' +
    'cGkoJy9hcGkvYXV0aC9nb29nbGUnLCB7CiAgICAgICAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICAgICAgICBib2R5OiBKU09O' +
    'LnN0cmluZ2lmeSh7IGNyZWRlbnRpYWw6IHJlc3BvbnNlLmNyZWRlbnRpYWwgfSkKICAgICAgICAgIH0pOwogICAgICAgICAgYXdh' +
    'aXQgYWZ0ZXJMb2dpbihkYXRhLnVzZXIpOwogICAgICAgIH0gY2F0Y2ggKGVycikgeyBhdXRoRmFpbCgnI2xvZ2luRXJyb3InLCBl' +
    'cnIubWVzc2FnZSk7IH0KICAgICAgfQogICAgfSk7CiAgICAkKCcjZ29vZ2xlQnRuJykuaW5uZXJIVE1MID0gJyc7CiAgICBnb29n' +
    'bGUuYWNjb3VudHMuaWQucmVuZGVyQnV0dG9uKCQoJyNnb29nbGVCdG4nKSwgewogICAgICB0eXBlOiAnc3RhbmRhcmQnLCB0aGVt' +
    'ZTogJ291dGxpbmUnLCBzaXplOiAnbGFyZ2UnLAogICAgICB0ZXh0OiAnY29udGludWVfd2l0aCcsIHNoYXBlOiAncGlsbCcsIGxv' +
    'Y2FsZTogJ2JuJywgd2lkdGg6IDMyMAogICAgfSk7CiAgfTsKICBpZiAod2luZG93Lmdvb2dsZSAmJiBnb29nbGUuYWNjb3VudHMp' +
    'IHsgcmVuZGVyKCk7IHJldHVybjsgfQogIGlmIChnb29nbGVTY3JpcHRMb2FkaW5nKSByZXR1cm47CiAgZ29vZ2xlU2NyaXB0TG9h' +
    'ZGluZyA9IHRydWU7CiAgY29uc3Qgc2NyaXB0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc2NyaXB0Jyk7CiAgc2NyaXB0LnNy' +
    'YyA9ICdodHRwczovL2FjY291bnRzLmdvb2dsZS5jb20vZ3NpL2NsaWVudCc7CiAgc2NyaXB0LmFzeW5jID0gdHJ1ZTsKICBzY3Jp' +
    'cHQub25sb2FkID0gcmVuZGVyOwogIHNjcmlwdC5vbmVycm9yID0gKCkgPT4geyB3cmFwLmhpZGRlbiA9IHRydWU7IG5vdGUuaGlk' +
    'ZGVuID0gZmFsc2U7IH07CiAgZG9jdW1lbnQuaGVhZC5hcHBlbmRDaGlsZChzY3JpcHQpOwp9Cgpjb25zdCBNWV9TVEFUVVMgPSB7' +
    'IGFjdGl2ZTogJ+CmmuCmvuCmsuCngSDgpobgppvgp4cnLCBzb2xkOiAn4Ka24KeH4Ka3L+CmrOCmv+CmleCnjeCmsOCmvyDgprng' +
    'pq/gprzgp4cg4KaX4KeH4Kab4KeHJywgaGlkZGVuOiAn4Kay4KeB4KaV4Ka+4Kao4KeLJywgZXhwaXJlZDogJ+CmruCnh+Cmr+Cm' +
    'vOCmvuCmpiDgprbgp4fgprcnIH07CmFzeW5jIGZ1bmN0aW9uIGxvYWRNeVBvc3RzKCkgewogIGNvbnN0IHBvc3RzRWwgPSAkKCcj' +
    'bXlQb3N0cycpOwogIGNvbnN0IHFhRWwgPSAkKCcjbXlRdWVzdGlvbnMnKTsKICBwb3N0c0VsLmlubmVySFRNTCA9ICc8cCBjbGFz' +
    'cz0ibXktZW1wdHkiPuCmsuCni+CmoSDgprngpprgp43gppvgp4figKY8L3A+JzsKICBxYUVsLmlubmVySFRNTCA9ICcnOwogIHRy' +
    'eSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL2F1dGgvbXktcG9zdHMnKTsKICAgIHBvc3RzRWwuaW5uZXJIVE1M' +
    'ID0gZGF0YS5saXN0aW5ncy5sZW5ndGggPyBkYXRhLmxpc3RpbmdzLm1hcChsID0+IGAKICAgICAgPGRpdiBjbGFzcz0ibXktcm93' +
    'Ij4KICAgICAgICA8ZGl2IGNsYXNzPSJteS1yb3ctbWFpbiI+CiAgICAgICAgICA8c3Ryb25nPiR7ZXNjKGwudGl0bGUpfTwvc3Ry' +
    'b25nPgogICAgICAgICAgPHNwYW4gY2xhc3M9Im1ldGEiPiR7ZXNjKFRZUEVfTEFCRUxTW3R5cGVPZihsKV0pfSDCtyAke2VzYyhN' +
    'WV9TVEFUVVNbbC5zdGF0dXNdIHx8IGwuc3RhdHVzKX0gwrcgJHt0aW1lQWdvKGwuY3JlYXRlZEF0KX08L3NwYW4+CiAgICAgICAg' +
    'PC9kaXY+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIGRhdGEtbXktdmlldz0i' +
    'JHtlc2MobC5pZCl9Ij7gpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9' +
    'ImJ0biBidG4tcmVkIiBkYXRhLW15LWRlbGV0ZT0iJHtlc2MobC5pZCl9Ij7gpq7gp4Hgppvgp4Hgpqg8L2J1dHRvbj4KICAgICAg' +
    'PC9kaXY+YCkuam9pbignJykKICAgICAgOiAnPHAgY2xhc3M9Im15LWVtcHR5Ij7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLIOCm' +
    'quCni+CmuOCnjeCmnyDgpqjgp4fgpofgpaQg4oCcKyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4Kao4oCdIOCmmuCnh+CmquCn' +
    'hyDgpqrgp43gprDgpqXgpq4g4Kaq4KeL4Ka44KeN4KafIOCmpuCmv+CmqOClpDwvcD4nOwogICAgcWFFbC5pbm5lckhUTUwgPSBk' +
    'YXRhLnF1ZXN0aW9ucy5sZW5ndGggPyBkYXRhLnF1ZXN0aW9ucy5tYXAocSA9PiBgCiAgICAgIDxkaXYgY2xhc3M9Im15LXJvdyI+' +
    'CiAgICAgICAgPGRpdiBjbGFzcz0ibXktcm93LW1haW4iPgogICAgICAgICAgPHN0cm9uZz4ke2VzYyhxLnRpdGxlKX08L3N0cm9u' +
    'Zz4KICAgICAgICAgIDxzcGFuIGNsYXNzPSJtZXRhIj4ke2VzYyhxLnRvcGljKX0gwrcg8J+SrCAke3RvQm4ocS5hbnN3ZXJDb3Vu' +
    'dCl94Kaf4Ka/IOCmieCmpOCnjeCmpOCmsCDCtyAke3RpbWVBZ28ocS5jcmVhdGVkQXQpfTwvc3Bhbj4KICAgICAgICA8L2Rpdj4K' +
    'ICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgZGF0YS1teS1xdmlldz0iJHtlc2Mo' +
    'cS5pZCl9Ij7gpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBi' +
    'dG4tcmVkIiBkYXRhLW15LXFkZWxldGU9IiR7ZXNjKHEuaWQpfSI+4Kau4KeB4Kab4KeB4KaoPC9idXR0b24+CiAgICAgIDwvZGl2' +
    'PmApLmpvaW4oJycpCiAgICAgIDogJzxwIGNsYXNzPSJteS1lbXB0eSI+4KaP4KaW4Kao4KeLIOCmleCni+CmqOCniyDgpqrgp43g' +
    'prDgprbgp43gpqgg4KaV4Kaw4KeH4Kao4Kao4Ka/4KWkPC9wPic7CiAgICBwb3N0c0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRh' +
    'LW15LXZpZXddJykuZm9yRWFjaChiID0+IGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICAgIGRvY3VtZW50' +
    'LnF1ZXJ5U2VsZWN0b3JBbGwoJy5tb2RhbCcpLmZvckVhY2gobSA9PiB7IG0uaGlkZGVuID0gdHJ1ZTsgfSk7CiAgICAgIG9wZW5E' +
    'ZXRhaWwoYi5kYXRhc2V0Lm15Vmlldyk7CiAgICB9KSk7CiAgICBwb3N0c0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLW15LWRl' +
    'bGV0ZV0nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgICAgaWYgKCFj' +
    'b25maXJtKCfgpo/gpocg4Kaq4KeL4Ka44KeN4Kaf4Kaf4Ka+IOCmruCngeCmm+CnhyDgpqvgp4fgprLgpqzgp4fgpqg/IOCmruCn' +
    'geCmm+CmsuCnhyDgpobgprAg4Kar4KeH4Kaw4KakIOCmhuCmuOCmrOCnhyDgpqjgpr7gpaQnKSkgcmV0dXJuOwogICAgICB0cnkg' +
    'ewogICAgICAgIGF3YWl0IGFwaSgnL2FwaS9saXN0aW5ncy8nICsgYi5kYXRhc2V0Lm15RGVsZXRlLCB7IG1ldGhvZDogJ0RFTEVU' +
    'RScsIGJvZHk6ICd7fScgfSk7CiAgICAgICAgdG9hc3QoJ+CmquCni+CmuOCnjeCmnyDgpq7gp4vgppvgpr4g4Ka54Kav4Ka84KeH' +
    '4Kab4KeH4KWkJyk7CiAgICAgICAgbG9hZE15UG9zdHMoKTsgbG9hZExpc3RpbmdzKCk7CiAgICAgIH0gY2F0Y2ggKGVycikgeyB0' +
    'b2FzdChlcnIubWVzc2FnZSk7IH0KICAgIH0pKTsKICAgIHFhRWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbXktcXZpZXddJyku' +
    'Zm9yRWFjaChiID0+IGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0' +
    'b3JBbGwoJy5tb2RhbCcpLmZvckVhY2gobSA9PiB7IG0uaGlkZGVuID0gdHJ1ZTsgfSk7CiAgICAgIG9wZW5RdWVzdGlvbihiLmRh' +
    'dGFzZXQubXlRdmlldyk7CiAgICB9KSk7CiAgICBxYUVsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLW15LXFkZWxldGVdJykuZm9y' +
    'RWFjaChiID0+IGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgICAgIGlmICghY29uZmlybSgn4KaP' +
    '4KaHIOCmquCnjeCmsOCmtuCnjeCmqOCmn+CmviDgpq7gp4Hgppvgp4cg4Kar4KeH4Kay4Kas4KeH4KaoPyDgpq7gp4HgppvgprLg' +
    'p4cg4KaG4KawIOCmq+Cnh+CmsOCmpCDgpobgprjgpqzgp4cg4Kao4Ka+4KWkJykpIHJldHVybjsKICAgICAgdHJ5IHsKICAgICAg' +
    'ICBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBiLmRhdGFzZXQubXlRZGVsZXRlLCB7IG1ldGhvZDogJ0RFTEVURScsIGJv' +
    'ZHk6ICd7fScgfSk7CiAgICAgICAgdG9hc3QoJ+CmquCnjeCmsOCmtuCnjeCmqCDgpq7gp4vgppvgpr4g4Ka54Kav4Ka84KeH4Kab' +
    '4KeH4KWkJyk7CiAgICAgICAgbG9hZE15UG9zdHMoKTsgbG9hZFF1ZXN0aW9ucygpOwogICAgICB9IGNhdGNoIChlcnIpIHsgdG9h' +
    'c3QoZXJyLm1lc3NhZ2UpOyB9CiAgICB9KSk7CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBwb3N0c0VsLmlubmVySFRNTCA9ICc8cCBj' +
    'bGFzcz0ibXktZW1wdHkiPicgKyBlc2MoZXJyLm1lc3NhZ2UpICsgJzwvcD4nOwogIH0KfQoKLyogLS0tLS0tLS0tLSBQV0E6IOCm' +
    'ueCni+CmriDgprjgp43gppXgp43gprDgpr/gpqjgp4cg4KaF4KeN4Kav4Ka+4Kaq4KeH4KawIOCmruCmpOCniyDgpobgpofgppXg' +
    'pqggLS0tLS0tLS0tLSAqLwppZiAoJ3NlcnZpY2VXb3JrZXInIGluIG5hdmlnYXRvcikgewogIHdpbmRvdy5hZGRFdmVudExpc3Rl' +
    'bmVyKCdsb2FkJywgKCkgPT4gewogICAgbmF2aWdhdG9yLnNlcnZpY2VXb3JrZXIucmVnaXN0ZXIoJy9zdy5qcycpLmNhdGNoKCgp' +
    'ID0+IHsgLyog4Kao4Ka+IOCmueCmsuCnh+CmkyDgprjgpr7gpofgpp8g4Kaa4Kay4Kas4KeHICovIH0pOwogIH0pOwp9CgovKiAt' +
    'LS0tLS0tLS0tIHN0YXJ0IC0tLS0tLS0tLS0gKi8KdXBkYXRlRmF2Q291bnQoKTsKbG9hZEF1dGgoKTsKc2tlbGV0b24oKTsKKGFz' +
    'eW5jICgpID0+IHsKICBjb25zdCBwYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKGxvY2F0aW9uLnNlYXJjaCk7CiAgaWYgKHBh' +
    'cmFtcy5nZXQoJ3EnKSkgJCgnI3EnKS52YWx1ZSA9IHBhcmFtcy5nZXQoJ3EnKTsKICBmb3IgKGxldCBhdHRlbXB0ID0gMDsgYXR0' +
    'ZW1wdCA8IDM7IGF0dGVtcHQrKykgewogICAgdHJ5IHsKICAgICAgYXdhaXQgbG9hZE1ldGEoKTsKICAgICAgYXdhaXQgbG9hZExp' +
    'c3RpbmdzKCk7CiAgICAgIGlmIChwYXJhbXMuZ2V0KCdhZCcpKSBvcGVuRGV0YWlsKHBhcmFtcy5nZXQoJ2FkJykpOwogICAgICBs' +
    'b2FkUXVlc3Rpb25zKCk7CiAgICAgIGlmIChwYXJhbXMuZ2V0KCdxYScpKSBvcGVuUXVlc3Rpb24ocGFyYW1zLmdldCgncWEnKSk7' +
    'CiAgICAgIGJyZWFrOwogICAgfSBjYXRjaCAoZSkgewogICAgICBpZiAoYXR0ZW1wdCA9PT0gMikgewogICAgICAgICQoJyNncmlk' +
    'JykuaW5uZXJIVE1MID0gJyc7CiAgICAgICAgJCgnI2VtcHR5JykuaGlkZGVuID0gdHJ1ZTsKICAgICAgICAkKCcjbG9hZEVycm9y' +
    'JykuaGlkZGVuID0gZmFsc2U7CiAgICAgIH0gZWxzZSB7CiAgICAgICAgYXdhaXQgbmV3IFByb21pc2UociA9PiBzZXRUaW1lb3V0' +
    'KHIsIDE2MDApKTsgLy8g4Ka44Ka+4Kaw4KeN4Kat4Ka+4KawIOCmmOCngeCmriDgpqXgp4fgppXgp4cg4KaJ4Kag4Kay4KeHIOCm' +
    'huCmrOCmvuCmsCDgpprgp4fgprfgp43gpp/gpr4KICAgICAgfQogICAgfQogIH0KICBpbml0QWRtaW4oKTsKfSkoKTsK', 'base64') },
  '/img/logo.png': { type: 'image/png', body: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAMAAADDpiTIAAADAFBMVEVHcEw2hXcXcW0LaGkKd3MEV4gWcm0WTlYATnEnjGcBZVwB' +
    'aFYAZlUEYmc7jngzk3gbZI0GVoQUaFwFVYMAZ1IwknY2lXoxknf///8Aak40kHcAa04AaU00j3YzjnUBY14DXWoBbE8CaE0AZ1Q0' +
    'kXg0kng0kHYCYGYEWXUAZlYFWnMFVYExjHMBZFwCYmEFV30FW3EEXG0yjXQAZ1MAaFIBZFoEXGwEWHcBZ00CYWPpN0MEWXcFVn4F' +
    'V3oFW3IFXHAFWHsuiHAAaFEBZlcBZVkwinIBZVoDXmgAaU8EW24BZVgAZlACX2kuiXEDak4CYmACYWQCZUwGbFEEXWwdfGIaeV8A' +
    'ak0IbVLmMUAFWnUAaFAAaVACXmLrOkQhfmUPcVcth28CXmYDW14AYVACWUMCY0rpNkIBT00BbVAWd1wGa1ACVUEDW2TnM0Eqhm0J' +
    'alApgmoCUFMDXWYohGsDSkcBTUkFaU4BYVcyi3MEWF8CXkgCXlY0kXcWdFsAY1UNcFUEV24BZlgDYUn+/v4Rc1k0k3grhW0DXEUA' +
    'Y1Avi3ICXl4CUD0DUkDoNUIBUUoAXlAEW1kAVkcjgGcJb1MEWGYFWHkBTE8lgWgAWkrlMD8OWUYCVFIlgmkBVUwDV3P9/f0ofmgB' +
    'WFADWFgETVwCVlUEVGkEVV8NXUgCR1ABYFwDUVkNaVAKaE8AXE9wsp8LZU4ne2VNmIQMblQCTkEDSlYCVVr8/PzlN0IEUl8MY0wN' +
    'YUsCU1Ypbl4DYEkDUGNCkn1Qn4lPiaIBREtLkodNjpXY5ONorJohd2AMZ2zu8vIhaokNVkRKhKMdbnoPYXoVbljgOENIh5kASjdj' +
    'lpXePEYmeGNGipBmp5Yxj3UccnABUoD5N0Nfo5BEe4BHjIjiSVPnU10PXYTmJjXgQkwAQDc5eJwtgW9AnYOpxsD3+PiNs6z2L0A/' +
    'in3D19O9OkLvMkEWWktxRUXrXWZDenM3mX6ZQUQwkXZAR0Q9VUn73d/4wsb1pqzyi5Pvc3wDhnoIkGCCvWxyAAABAHRSTlMA/g1b' +
    'Av4kAQMDsYzbP/6S/pX+2+7iSb7/////////////////////////////////////////////////////////////////////////' +
    '////////////////////////////////////////////////////////////////////////////////////////////////////' +
    '////////////////////////////////////////////////////////////////////////////////////////////////////' +
    '////////////////////////////////////DDfmIQAAal1JREFUeNrtnQl8VcW9+MMiYX+K2IaSFo1/nwr4tLIUU+1rqlCBEl+Q' +
    'TWWTVQjIlgCSJoEEAU0ImwIBIYAgYqAEIiAIgtxCRHwvvEAeBSm1FBGQRRQEtf18/rOeMzNn5uzn5t7I74alQW3r9/tbZuYsMTHB' +
    'RGztevVq49/WrPOTn9T6t3/76U/vuOOOX3z7lwDiYRKtUbzCR7du3ZKSBsJ4EcUEHG+QmA+iP4geJHrCGEEiMzNz+vTpA1Bkg1iw' +
    'YMFmGL1BdO/efeTIkckgevXqFS+JhA4JqoiXfxfF+qZNGzasX79BrVqN6tTE/wbhv8vYmCgK8D+Yogfg72j87dWrX8DYE6bYpH3o' +
    'bwyxG/20ezf8oUdjPR5+eDKKjh07JqGACs0gMVaLRThWMDHfLPpbxXwg4YgR06dnL3ghHprQoBbRoC5NqAiPWAw/FrD/6R3fXoXU' +
    'T5w4un//n/b/KSyxX//ar/1Cvrg4uv8o/gI/oThxFPwPhT+JsQd+7Tms2aWJFVxAFzvOWNSj54jpLyQ0hRagClCvbmxU0Afw7/g5' +
    'ZI/Is3D2BxkI5X6dqEnIKKPPHvSDMtYiRH4mHxDwp93w593w42/g+kRESFrUA1iwvmH9WnVQIYhcBzD9miDzf3YVsafY9+8H/373' +
    'fPHF1atXX776sknc4y7+H4mf/exn8MfPfs7FL7T5QKvpHdFcgIr6i6Cgk5kAVPL5oIL3L1lRUlLSv6QH/JT17FnWs6xsRBmaBzLx' +
    'TIBiQDYdDMhwwAWaEpwG+PvAz+CfmzmiZ/9FMzo23k1E2N14YP8R0xdMbNigUc2IdaA2oX8HC3//0RN7vrj68j1w9Pv222//COJn' +
    'CJQY/47i5+7iFyT4WbA1HQkJccQcY4ezIAH/BgavNWdmEuxJ50BMfYA+C2briLvjGImiuRbJzWTRC0V8fC95gL8P/VVwgIQzYfPe' +
    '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', 'base64') },
  '/img/hero.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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' +
    'Dx/U1+jPlD18wAAAKlIsKACwFlQBZQEAWUAAWChKAAECgBRZYEKEWUSgAURSAoACUAWUlAEoUAAoWUUAigtlFgySigsGSVVli2Ul' +
    'UpBVCimRKoylFlKUFhZkrPDMqWWrEtlXHn385yc27kW4TXpm0Y107/P65tryxz2xWFspc8cpcuvl6sb9Lt4OvzenZ28Hbz6T5z6H' +
    '5vtx8/Ts1evx4RNZ9D2fH9nnNezXOG923m6OfT2fe4/pvL7PKz9jZ1x4uPvZdcfLfFfrX5/05/Dat+n0+LD0fO9Dlvdp69PG3Zhg' +
    'uv0NPoZnxg+jzAAAAAAWUAAWVFgqUJUAAoACgEqUAABAFlFlAQACighYKlpKAAIoAokAFJUKlUCgqUoAKItirljSiFlAGeNKC2UW' +
    'WVRFlq2JcrhkWylsGVxpSiyiktKXKUsSM2InNu5zi5OrlusNeeu3CMbrLq4+2axlmdwFspc8cprLq5erOu3p4+jh36O7zOzG8vnP' +
    'b8Dry5NO3V6fLiWz0fU83s5Vly3z9Ovt87q8/f7r3fG9Pz+vsz5dno49GWjLri/E/Z/Kaz+a6N2n2fPujO5s9Di7eet2zzdmXd9D' +
    '4/lnkD2cwACwWAAACgWVIUAWChAAKCUAKEWUAACwACiFgoSpaAAAWAqQltBAUIFQlFgqBYKFqEyuNWoKRMrhF2XX7uenjsZrnset' +
    '5edxqyucqqWyihQMsRlccglKlLZTJBcsbFSmVxLlcSZ3Cy5saZZYZFlkWSmrm6eZePl6eS6mGWFuvHLG6nZxd03jJM6qDK40zywy' +
    'lz6uTpzvr38+7l139fJvxvDwvc8Lry5NW3V38y45V6HRyb+bDHHDF6N/D0c+n6l0/M9PzfqfR7PnnTH0uz53Z25e/wDPzyuvP4HV' +
    'sy9XzuR2aC7eXMzz0duNb9Hdx89eQs9vJKAAALFIAUAAAoRYKlQACpQBZQEWUACgQUllFlgLAhSlgAAAqUABAUICyygSKlqWCojK' +
    'Yy3OYIyyx789OHX6G2a8m9enWe3HVnnpdc9GTd5XZDyt3bp3zySsLjDO6S7roxOpz7y2EoAMsteZUhnddTLLWNl1ZRnddXLPXU2X' +
    'XV2tQ25c6N7SLo3aJeHl6ua7wwz124YZ4Xc7OPra1yYS7brsbGFNmc2Z3OjRszrr3cVxvdhxtc/Z8jo5WtOrPDrwiK7+vk9HnNW3' +
    'b6XDpy+t09Hl68Xn+1oT5fm+g8H18Wjbp64mu6946spq49c5hmvLnty1nRvmo+g8voz4a+dHv4gAAVAspALKAALKiUCgIABQAAUI' +
    'sFAAFLCUAoSgJZQlEoAUAIAQUAAAAi1jQkKxS1jFymMXb3ed6HD1dnXwdfn9W3ZPTxvyb6XDvn4no9Hgez52V1t8djRgdjlyXfzs' +
    'je0789vM0+vob27t2hzzuNvKpimcw1V03jxO3Vycs133zNy9046z1ZcmSdOvWNzX9FNeBOjis2Mcmbh0/RY9Hys+l5E87r1ehceL' +
    'zeppnTz9fv8ATOnymGzX0xOrl6W9CwJDK4U2ZacpdufPZeqc+Uu7T088u9jimvG4bxcQ9D1vI9zlOjr5Nfk36TzdWdevrw57MvJ7' +
    'fM9HLbo2Y9M82vbp6Z293ndvHrqyz241o29HNJzM3SZ9PP0Y34Q9nAAABYKgAWUAABKBQBAAKAAChBQAAECllAKQUFhKgqUAWCoK' +
    'hLBagqCoLELEUiGKNIi1iWyIy9TyvU4+jp6uP0PN6+3fo6Mbx8b2vmO3Hn1a93s+fimV44a9xrW6MTTsyzR9D4X0GdeNrxx1jO7e' +
    'mb4p0ZzXBj6O2PD0/Tam/nMfewz18B9Frm/B38+zr5va9z476bl035+l7md/Mbvqsl8P1N2Wenxvx365+Td/Fiz59cef6H5v2eX0' +
    'Pf8AR+d9Xy+30dvNvmtm/m6Zc/mPqvgenD5/Dbh7Pm4bted3qlixYKyJalmTIxuRdurXjHTrwhcZNZKO72fF9DjNnn93Zz15js9F' +
    'rHqed5rr8z0/L9XHZGvplrzw1nP0OTdx7b+/z9vPW6+Dr6c/e8bLLWsezn2Z15I9XAAAABZSFIsKACwFEAoQAoAAKASgABAosFgo' +
    'FlgEgtpUiwoFgAIigIKgqBEURUFmNipSwEqw6ufOXs7fI18u/wBj1/C9XPp9f8J2cnXn0Y79fbzZ48/WzrmeLnm14r04a8Uvo+Nu' +
    'nfPflxGzHZ6mevpbtPT8/wCvu9nxPRr2+Hbp7efyPP7+Lh6eTPHVrHyeHscnu+RwezzbD6D2vB7PN6vpfW+b9quxhurD86/SvE1z' +
    '/L+fp5u/h5vX8n0+ft9b0PK7/L7e7r4N2enX3ce3Ou/8/wDvfyzv5OjHz8vT8/o0beyzyJ7nlXeu7I1MscJd+fJF7MuLJPRvnWXs' +
    'nNmm/TbLqnTi1py6Zlr29N562el57nv2fpfG9+a+P8H3ePOcPF7HbOjX26955Mfa5o8zLp09OWnKXXOY1Lvz17ufTv0d3m8t+UPb' +
    '5wAACiWBYAFgqUAUQChABQACpQEqCpQAAVICiiWLCgKgqUWEqCoAgAABBURRARYJUyVitJXTNcz6W46eDz/RxfF6O7RWGnl6LnXv' +
    '0W89d38tnVr1bWdckTK6jWvHZhOvV3ednnfv+N6Xks/T69GjyfQ7tvkdtnV5/tb+3H4ri++0Y6fHd/0PPnfk+J9J8338bdzt8fQ7' +
    'PDqfWfUfm3s4fpPXw9vL2XFnL+YfO/qH5Z6PFq9nxfez6O70OPf5fZ27fPzm/Q7fFzzrf+efbfFejza4ejwY9HP0Wd7L3OO/m9/u' +
    'PP8AS8OfRM6+a2fSZanj7+7zrns6Pncd8/osPm8F+lnzGuPq58jgfY4/HdTX1mXD1+b03R06Tg158fbz7dnP13j0THVz74aej3tc' +
    'vkcfSz3jxb6OrpODPu8vfkz3cuy6w9TyumX1OTfp5dvKHr8gACgSkAAAUSgBUqAKIABSFAsFSoAAsoACAUAhUFFAAWBYFgERUoAQ' +
    'AQi2CpYRYpYMp9HnpqvP5mbls07tYujo5zX63kRrraPYm/Kuua5dE1iTZrs26ccjFnrmsO3j+izvHxd2i46NWOyun7H4v3fF9T0e' +
    'r5Djzf0fX+YbfR5vrvK8bms9fm4tm+Xo6tnm569zhlx3OKnf0ef2Tl9b2+X5nP1/oWfy3PeH2H5h9Iufj/X58tY04dmMcOHas5Nu' +
    'zWvpeNs6Zv569nP15a+jm32er73he95e8a8vJ9fbqzzmiSNXg+15/fz+Rl9b9H6fB+abv0XI/Odv3SPhPH/U/jdvmO3Jd+5vw2eD' +
    '6GXPt55dPH26OvLXuwz1wdOjLPH0tWjx9cPseHzcczi+g8310vzXu7c9ODR6nlu2vk7N/br52/1erL4ke75pc415bbloW7mLo6ud' +
    '82d/LWpk03To38L5mPr6a85nh2gVUJUpUoCAALBSFBYFSosoAAACWABUoFBAhUFgLBQIAAigECWKiqmSX1Nvb85jpns07N88NmVl' +
    'y5Orz1Wytu3RZn0/F+g8HPbPLB04ZCbdnn7pZpSs/Z8vsxvja2s7M+batz2+lx9XkZ6+ffPvebZe/DDQb+jT1zW3w/Z8Zgl6+YDp' +
    '7ePuvm7t3B1+X6EnmY+j5vpXzVnZp0S3fnzVOm8tN2fNbNjXTddMky5OvJ02ev5np+X6GWerDx/Y6c+XfLlrxGjj6vN7+b6f6T4j' +
    '6Hfk9Xn8/ll9rX4PNrP0fzejfrPxvTo6O997dz3wfRzxuEuHNu0dOdLry4TVu3y4+ndlrnow287Ps+fh63K6vdfFTX0vmcG536Nm' +
    'je9HV08m7D5F26/d8rnnXgafQv0HG/McvTydJu9LzfY5zVt9DDz68nR3eX6Ju3ed6Bbhlz08zu5u+dLZO2cFUABQgAACwVKALBQl' +
    'AAAACALKEoQLAsAAAAAKgIqwCULKT0fM+kx15fLzlzNfTkGrrl18Hp8VurdhsuNa4HteL6/mY7c9k3xymMay368pvly36a9TRr05' +
    'u3Rnvq46fdzrzvY8zq4ery+LLD0+KZ4ehWHFu0x6XTp9Dze7R4vu+R04aWeHTzMsbZ19nn9V83L7/wA59D5fr+PML6vl5WS5yY5C' +
    'skmeOxmMjMm6GFzyi45+fN+x2atvk+pnnpvl+p0ObE6GtLz+T7HF6PM69PR38W1qxrblya16uea5rhy6NeevbZ1YujR6u6T5zV9X' +
    '52ufk8vr8WuHm+m6L279nP0YeL2Z+vOXlfVa/pZr4Py88uc8jZ7G7evIy6OV36t/J0Tfz91Y+r5fTMscrt5sjDG6Nuru8rfmfV8n' +
    'Pp8t79/l+n0vyW3tx6YuG/0ed8TT9bx18s6NHrzL3elxvz73ec8m7dXeSxVQUIAAsFQUFImUCoLAoAAAAAQFAJQlAAIsEFAUQBYM' +
    'ff8An/oOfo8SS75M9eZu6uTbnfdz5ced77513z68uXWfQeP7Hzmekws1zbtFX0uXdjnp7fzH1/hnndePVZ5934psz1ci9vdwez5/' +
    'Z4XJ9X6F5/Fe3785dfnu717jp8363l+7N+bPZyk8TL2MTw9X0hPmX1G/WPhPV+g8p1+XV9D4NuvGzdnzDrvETqmjMz1bsk53RtOP' +
    'ZvyZw5fR4j6DLzOTy/V9p8/rx6ffw8FrPva/Ew1n2MfGx1n1tXmzee/Hm6GWHXvmvLnvdedfK7frMMzxPQx5Zz9rt+Psz9rh8r6W' +
    'b6up6WN+TxfTYL81s91vPmenr63T0vT8nv2/M+n0t/C/H9X1Pz++XJjeXfXu6fK2NcGe/Dp4JrxwtyTfc6tfTgi3UvRNeWbz9vLd' +
    'Ts6vH7uTpvPliez6vxu5rq8H0ufrn1Hh9OHo7dPbx1t+W+m8ntnyR7MrKCFSgIAsFBUCwVBUoKkoSygAAgAAAsFQWAISigUIgqUY' +
    '/S/Me/z7+Nd2jfLPZqwL0Xkjp0bNa7NVGOzX9AbPmPR83PSTJvngua69mPdHpfP+p58urr41vVp7NMujHLDU7tezVx9fR2+cxv3e' +
    'n5mY19rt+Ixzr0vpfjfUzv6vX8d6ub71+f1Z19Dp8rPOu7n4+LWPZ4vC9Hrz8fLoe74mu9C89N2JrC5Z56YXfnjrzutnfHejXOmv' +
    'DZqb5+P6Li1nyPb5/ZnX5O/Vadc/nuz6j0OPo+P3/XY8uvze/wBqZ153dvwxvJqwzd94tVerj4/PvGHLw7fX8zt6PMwX2eTk2zU5' +
    'fWp42fpc1mX2vwv22b7O/wA7Rjp9Fr+f3S4err8K3qcHRw77/M3dWeXNs4tSden08t9vznRPQ93yPNjT0vb7HzvbynpcGzZyz5/Z' +
    'jh0t5evVbhr6crdnp+Fu5tbb7Vz4WXr8ObybsdWmjHdp9GN3Z5szfZz8TfyaFnpgAFQVBUoogAAAAFCVAAsFgAAJYoAFQWWAAAFg' +
    'EoBN+jCb9/x/b83OuTONc9mnKGWMizLHsMva6fkufXXjnnvnqu4vLnusvNl04TW/DHZN+deuXPP2atTXfo4807turi59+viyy6cW' +
    'eEmujXpjXoe34fu+T28mzg8nfL6Xk8CdePrcnHevLq6uD0M5y7I8/sxy5OPfL2sfn8dT38fCyr1tXBsud+WranX2eZ25vo79XpZ1' +
    'o8X6HzJru6sPT5dOTf3cescPj/Y6bPzTp+u8O6w9H5jLHX6jDzPY49tW3fzY3u6PkNHs8X1nn/Oed24fQ7PmFnucuvsx0576OjLT' +
    's58Nc910ZOvXv4csa9D7H4X67nr6Hr+Zxzr3+bk7LOLR9FlL8vh3beHo8bP2cE8bX7Ou8ru1dF6fnWzi5fb8bt8/LHpplq7LMNer' +
    'XW9R6Wvk3ckbeWt2/wA3bXft5/S4Y58ezkxPW8Hds6b8nD1c+2fHmy9GotZZ+lv818Ke1w7nGO8IKBYLYSoKAAACkSoUUiwWCwAK' +
    'hKhagsBYABZcWyrqbrLou7KOedVmuR2ZrxfSeLzzfq+Z6vtJ8nfq9udfHvrdS+d3eNx2N2zLO+fLYzrXj0l58toxtsuGy2zlvUze' +
    'eb8a1YdOBpm3e15+Po6rz4Z6Wuzz53yzD1vN9Ph7PG5erX6PHzOqaxyTr2Vwexp6OXo1dDHG/P1+73dfN8ts+r7z4zo+u6o+L6vo' +
    '+6PC6+uy8uXVlLo3bds15vZd8a7twl1bCzo4+nnl2NnFWv4L9I/OF5pNfSdnseC59PrvO8Ltxvnw9zZvHzvL63L6PP472/oN8vi/' +
    'q/Z4s76/C6erx+7wuP65nXxU+s5umPB/Rvk/Xj6/l8bZy116tdmsJs151nt5Yu7ZzbLNueGwluy5/JtXRy/S+Q2XVbPS87symv1O' +
    'flnU6NJxb9mjpd+N6MTznTzdJl63kZ417PTw/SeXPgeV9D4nbfds5OdNE2aPRjbqvQbOryMud9jHk28bq4vX8rtnEd4QZIKlASoL' +
    'KAJQSiMrLhc8l1N9jndOcvG7IvJezKXhd9l4cuuLz3osvPd6a0Xcl1tkWKlxx2jVllTBmXC2mNoxw3Dgw9bbqeVn6+cvkX18c3i3' +
    'bcc7xw2apcc8cU3NVXYxGUQz36/Zk869dOXX0rHF0eVZu9bzdrXRdkZ5tmeSedzfQ4az8934dXL18Ov7idPN8VfsofM+n27F4vnP' +
    'suea3/G/efEzX1m7pxmNd69dMdY1bMidTnHRpz3ry7OnnRp7t54+zs2nn9E3i4YK7PKM+n+Sfe/BOmnR28W23DfJdLPXrGWzRT2f' +
    'U+Sz5dfpcPH9TO/V36dvHtPP9JL81t97Hpz59+jRjfW5u0159eccnTlujRluppYc2p0YcnNvHs7PldGp9byeBmfN49HR6fk+fPcZ' +
    '15HRs87V+h5/S3+bPzuvv17zx8/fw9a6/L3b36mnV2cccePq7z57635Tf01dvn53O/o5e7m87T6PPtNTts8x38fSYbtWVvby5Zc7' +
    'zOi9HM60vJevNeF6Fl8/LuS8WXVY5st5dN3JdbalwtikS5MaVjDNjTKQZXFLSiZDBsGq7IYMhFEoVlZdbYXC0S2yspF2MdkXLGlx' +
    'qySyWWQY7UuiboamxWq5DCZQtxln0G35v2MzXv26bJ4X0Hzer63Xzame7Xr7k0b9HfXVl5+6PIzmfP0+1NuPTz59Pm8qfR6OHvzp' +
    'w9PYaPkPpvmm/p+y7I58Wm4u/p4zr3eP6Y2wunrx2Lo17dLPN6nh+waOvk7F83VlWerR16GuPfOpPI+F+8+Ebvmel5m535cPuy+X' +
    'd2lcdW+Wc+W3C5iSzP0fKS/Seh8Zt5dfs74Hqcu3cw1Y127PI8+z6jn+aaz7+vx5Z6PDp16nVhx4XPp4eZjZ26uXbrN1dGFZdujP' +
    'l85z5abdXD1+f6d/SfQfCdfO+t5Pn3WdmrZv6a59Hq9menz/AKe7fjs1amfPyb71b5+fO3FrR1Z4Z30+b04zOnoWa9Dm06ufDBt7' +
    '+vp8zP07OnmPSxXgvXknDj6UPNvoyuDPtRwz0MThdsOJ2SzjdWCc7fK1NtNLdTTdyNLcrS3YpruUFxS5XGG1hTK41ZMomMzGLOmt' +
    'si4MqYzZY1TbiuNtGzDbKsq0xlqjGbRpZpdOO+Wc86qcbqhzXpHO6ac+PTE2e783bPY5PT9COXi9G2eRp9zkuN3Nr9KsdXdZfntm' +
    '/kx6Pa3XLXGYb+lPGx9Bc4ZTXNZcPubVz7PJ6Jd9w2Wefh3RObPTimPds5F9J5u1erXtyXg7+XWz0bPP3HJ2at6Tk9HXNc/Vz5V4' +
    '/wAT9Z8pOmnk6+Xrzy+y+P8A0mNng/TacPgef9K8tr4R6nm6THKGrV04bzi22NGyw9PZ5rn168/Nlz24cmeplhssac9u9dOe3DG2' +
    'voxl05pZnlpGnZo5uvz/AEcebfhMebPp6tuenOb6t/Hu59Ovfzbc9LzdOqXVLhccmXP1d/Fj1a9OMTf5t3j2+bk5pvp16cd8voDt' +
    '83u83H1cpjyno/P65+zv+f8AdnXNvxz30tnFZ2ZeJ1az6d4ezG6yxzcMNkrU25WabvxjTN8s5sejVZqw343Oib5Zom/GzVdmJjLL' +
    'FgqQySkylIoxZw1ttNN3DVc0uGO6nO3QxtzXXltsYXPJcMrlLqm+Lrx2Yi4jJhibWuxlFMJupzOqHPltwJcVZZY05/c87Sz9bq8T' +
    '6y55Ms9Ro5d8udfq+VyXOlcc9/p75vruep6HJUw25JyYehos49m3OTqw8X0pq9WjWvfjybjZx9uk0bt2uzlz0dZhlop7HJyda8G3' +
    '1uBNXf5+ww7PD7Dbr4u9Pl/nfY8V116dmvrjP9G/Pf1bDm25ZZY3o5zi0+rwWfI+J+kebXxE93xbqxZbsw3TWtu1xFGFWxhu3Lo6' +
    'ZyZvXl5vLqe3y+Zs1nfomO+eqzPeNmvbqkZ4ZOlzxyzvbt07OfTdu1bcdenbz7c9GjbqRNuF55b+HdrhduvdJ4no5cGuOzm2b7y8' +
    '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' +
    '4888Ldd59tgA499x1DAA9cs5599kMcQAAQwAEE46u+C0sY8k84gc9oA+2y7iFOJ3HfkNV6AGZouNbBW/12BrzWOSFpV85ARgBBFV' +
    's8885d9d5BUBFxDDOb/91t88M499999AA955wdsyOWEYgQcd9NcpNe/+4y+ekSOFB489bsSItRf1sQFv/wBCF+lg/Qffac5AczgR' +
    'avPLWYfXfYHDfc4xm/z/AP08IQgBDnnGNz33n33GEo76Z/ERST8f6PYPb456/qKe/wDIyey6wno5uShdQNZelxTlhOiVd4w0sUo3' +
    'BFAM88hdN99ZUvXzDWe//wA+/wD+q44ILbr3zyx332kOLpvfug0PoYboOdeN+L574YvF0Ees7/YR0bmmNHjQ1cagn5gcw+iQEwFx' +
    'j1AaT7y69FX330lCfMMN/wD3/wD69sghvovkjOONLPfdQQS+5222GbB2Jrqs83svEJcBKo89xAtj5yz6/YWuA01U5LivFJmuDeNA' +
    'QQeXvLPNPvKYXaffSEvxxz/+1tt47ilspntnKNCgMPKVWbY+r22CE51n38z1onl5idUCx0RbGGn8+wz1VRTVRJSdf5CsUsKWewQQ' +
    'QV/v+vvvvuQTfffYQBu31v8A9oIKpb64JaOo9DjzQwElzSyzb9unjvJa+f4xHo5J5/Hk1/H0WGnuvPV2mwEBgXkfA2wHvYLlqzME' +
    'EEnyjj775f5/11n0ABJ7/wDD/wD+6gjsgsjvnp5lELILNfbHCr6y4SbuOPo9u58+6/hUx7d44cea1/7/AEHn2/WEP9x5mAwUSR21' +
    'gHcEEF4iVnX7777f2l/00BJ/MYpb/wDeO6+iW3jbSIqAwQg8hxNnrX699dVwuh3XnzewQs7bLDJcM1j6a9tVdNLzDLblB0H3kdh6' +
    'P95TBBBlWo07n++pV9d9hAAOvHDTG/8A96ggx+97yggminnMAAXcG718hEZbS43t89450QXZ54t1WfNp9ydddRbz177zx01gCj4C' +
    'Kjh27QwQQW7nQ/r+Sfe/bQAivuwzw1v9uigg/wDK+56upYL76wCDX2jorrJ19/tv/Yb+9ev1i3f+80F4yDo38vnm/doO/G0XTAxF' +
    '9ZwXxaUEEFe5HK7zfy1333EQLqq99MN7voIMt/8A/wA+723uvvsu8BfOKNqivM165630zruvq1eN6Tz3QcxnjelrjEMroa7QZCVC' +
    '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' +
    'd4aN9ovug27gRYWD4mC6ZmDWZ//Z', 'base64') },
  '/manifest.webmanifest': { type: 'application/manifest+json; charset=utf-8', body: Buffer.from(
    'eyJiYWNrZ3JvdW5kX2NvbG9yIjogIiMwMDZhNGUiLCAiZGVzY3JpcHRpb24iOiAi4Kau4Ka+4Kaw4KeN4KaV4KeH4KafLCDgpprg' +
    'pr7gppXgprDgpr8sIOCmoeCmvuCmleCnjeCmpOCmvuCmsCwg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+LCDgprngpr7gprDgpr7g' +
    'pqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+LCDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN4Kas4KawLCDgpqzgp43gpq/gpqzgprjg' +
    'pr4g4KaG4KawIOCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr4g4oCUIOCnrOCnqiDgppzgp4fgprLgpr4g4Kal4KeH4KaV4KeH' +
    'IOCmq+CnjeCmsOCmv+CmpOCnhyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoIOCmkyDgppbgp4HgpoHgppzgp4HgpqjgpaQi' +
    'LCAiZGlyIjogImx0ciIsICJkaXNwbGF5IjogInN0YW5kYWxvbmUiLCAiaWNvbnMiOiBbeyJwdXJwb3NlIjogImFueSIsICJzaXpl' +
    'cyI6ICIyNTZ4MjU2IiwgInNyYyI6ICIvaW1nL2xvZ28ucG5nP3Y9OSIsICJ0eXBlIjogImltYWdlL3BuZyJ9LCB7InB1cnBvc2Ui' +
    'OiAibWFza2FibGUiLCAic2l6ZXMiOiAiMjU2eDI1NiIsICJzcmMiOiAiL2ltZy9sb2dvLnBuZz92PTkiLCAidHlwZSI6ICJpbWFn' +
    'ZS9wbmcifV0sICJsYW5nIjogImJuIiwgIm5hbWUiOiAiQXBuYXIgU2hlYmEg4oCUIOCmrOCmvuCmguCmsuCmvuCmpuCnh+CmtuCn' +
    'h+CmsCDgprjgpqwg4Ka44KeH4Kas4Ka+IOCmj+CmlSDgppzgpr7gpq/gprzgppfgpr7gpq/gprwiLCAib3JpZW50YXRpb24iOiAi' +
    'cG9ydHJhaXQiLCAic2NvcGUiOiAiLyIsICJzaG9ydF9uYW1lIjogIkFwbmFyIFNoZWJhIiwgInN0YXJ0X3VybCI6ICIvIiwgInRo' +
    'ZW1lX2NvbG9yIjogIiMwMDZhNGUifQ==', 'base64') },
  '/sw.js': { type: 'text/javascript; charset=utf-8', body: Buffer.from(
    'J3VzZSBzdHJpY3QnOwovKiBBcG5hciBTaGViYSBzZXJ2aWNlIHdvcmtlciAodjUpCiAgIC0g4Kaq4Ka+4Kak4Ka+IChIVE1MKTog' +
    '4KaG4KaX4KeHIOCmqOCnh+Cmn+Cmk+Cmr+CmvOCmvuCmsOCnjeCmlSwg4Kao4Ka+IOCmquCnh+CmsuCnhyDgppzgpq7gpr4g4KaV' +
    '4Kaq4Ka/IOKAlCDgpqjgpqTgp4Hgpqgg4Ka44KaC4Ka44KeN4KaV4Kaw4KajIOCmhuCmn+CmleCnhyDgpqXgpr7gppXgp4cg4Kao' +
    '4Ka+4KWkCiAgIC0gL2FwcC5qcz92PTEwLCAvc3R5bGUuY3NzP3Y9MTA6IOCmuOCmguCmuOCnjeCmleCmsOCmo+CmuOCmuSDgpqjg' +
    'pr7gpq4sIOCmpOCmvuCmhyBjYWNoZS1maXJzdCDgpqjgpr/gprDgpr7gpqrgpqbgpaQKICAgLSAvYXBpLzog4KaV4KaW4Kao4KeL' +
    'IGNhY2hlIOCmqOCmr+CmvCwg4Ka44Kas4Ka44Kau4Kav4Ka8IOCmuOCmsOCmvuCmuOCmsOCmvyDgprjgpr7gprDgp43gpq3gpr7g' +
    'prAg4Kal4KeH4KaV4KeH4KWkICovCmNvbnN0IENBQ0hFID0gJ2FwbmFyc2hlYmEtdjknOwpjb25zdCBDT1JFID0gWycvJywgJy9h' +
    'cHAuanM/dj0xMCcsICcvc3R5bGUuY3NzP3Y9MTAnLCAnL21hbmlmZXN0LndlYm1hbmlmZXN0JywgJy9pbWcvbG9nby5wbmc/dj0x' +
    'MCcsICcvaW1nL2hlcm8uanBnJywKICAnL2ltZy9jYXQtYWxsLmpwZycsICcvaW1nL2NhdC1tb2JpbGUuanBnJywgJy9pbWcvY2F0' +
    'LWVsZWN0cm9uaWNzLmpwZycsICcvaW1nL2NhdC1mdXJuaXR1cmUuanBnJywKICAnL2ltZy9jYXQtYmlrZS5qcGcnLCAnL2ltZy9j' +
    'YXQtY2xvdGhlcy5qcGcnLCAnL2ltZy9jYXQtYm9va3MuanBnJywgJy9pbWcvY2F0LW90aGVyLmpwZyddOwoKc2VsZi5hZGRFdmVu' +
    'dExpc3RlbmVyKCdpbnN0YWxsJywgZXZlbnQgPT4gewogIGV2ZW50LndhaXRVbnRpbCgKICAgIGNhY2hlcy5vcGVuKENBQ0hFKQog' +
    'ICAgICAudGhlbihjYWNoZSA9PiBjYWNoZS5hZGRBbGwoQ09SRSkpCiAgICAgIC50aGVuKCgpID0+IHNlbGYuc2tpcFdhaXRpbmco' +
    'KSkKICAgICAgLmNhdGNoKCgpID0+IHNlbGYuc2tpcFdhaXRpbmcoKSkKICApOwp9KTsKCnNlbGYuYWRkRXZlbnRMaXN0ZW5lcign' +
    'YWN0aXZhdGUnLCBldmVudCA9PiB7CiAgZXZlbnQud2FpdFVudGlsKAogICAgY2FjaGVzLmtleXMoKQogICAgICAudGhlbihrZXlz' +
    'ID0+IFByb21pc2UuYWxsKGtleXMuZmlsdGVyKGsgPT4gayAhPT0gQ0FDSEUpLm1hcChrID0+IGNhY2hlcy5kZWxldGUoaykpKSkK' +
    'ICAgICAgLnRoZW4oKCkgPT4gc2VsZi5jbGllbnRzLmNsYWltKCkpCiAgKTsKfSk7CgpzZWxmLmFkZEV2ZW50TGlzdGVuZXIoJ2Zl' +
    'dGNoJywgZXZlbnQgPT4gewogIGNvbnN0IHJlcSA9IGV2ZW50LnJlcXVlc3Q7CiAgaWYgKHJlcS5tZXRob2QgIT09ICdHRVQnKSBy' +
    'ZXR1cm47CiAgY29uc3QgdXJsID0gbmV3IFVSTChyZXEudXJsKTsKICBpZiAodXJsLm9yaWdpbiAhPT0gc2VsZi5sb2NhdGlvbi5v' +
    'cmlnaW4pIHJldHVybjsKICBpZiAodXJsLnBhdGhuYW1lLnN0YXJ0c1dpdGgoJy9hcGkvJykpIHJldHVybjsgLy8g4Kaq4KeL4Ka4' +
    '4KeN4Kaf4KeH4KawIOCmpOCmpeCnjeCmryDgprjgpqzgprjgpq7gpq/gprwg4Kaf4Ka+4Kaf4KaV4Ka+CgogIGlmIChyZXEubW9k' +
    'ZSA9PT0gJ25hdmlnYXRlJykgewogICAgZXZlbnQucmVzcG9uZFdpdGgoCiAgICAgIGZldGNoKHJlcSkKICAgICAgICAudGhlbihy' +
    'ZXMgPT4gewogICAgICAgICAgY29uc3QgY29weSA9IHJlcy5jbG9uZSgpOwogICAgICAgICAgY2FjaGVzLm9wZW4oQ0FDSEUpLnRo' +
    'ZW4oY2FjaGUgPT4gY2FjaGUucHV0KCcvJywgY29weSkpLmNhdGNoKCgpID0+IHt9KTsKICAgICAgICAgIHJldHVybiByZXM7CiAg' +
    'ICAgICAgfSkKICAgICAgICAuY2F0Y2goKCkgPT4gY2FjaGVzLm1hdGNoKCcvJykpCiAgICApOwogICAgcmV0dXJuOwogIH0KCiAg' +
    'Ly8g4Ka44KaC4Ka44KeN4KaV4Kaw4KajLeCmpuCnh+Cmk+Cmr+CmvOCmviDgpqvgpr7gpofgprIg4KaTIOCmm+CmrOCmvzogY2Fj' +
    'aGUg4Kal4KeH4KaV4KeHIOCmpuCnjeCmsOCngeCmpCwg4Kaq4KeH4Kab4Kao4KeHIOCmqOCmpOCngeCmqOCmn+CmviDgpo/gpqjg' +
    'p4cg4Kaw4Ka+4KaW4Ka+4KWkCiAgZXZlbnQucmVzcG9uZFdpdGgoCiAgICBjYWNoZXMubWF0Y2gocmVxKS50aGVuKGNhY2hlZCA9' +
    'PiB7CiAgICAgIGNvbnN0IG5ldHdvcmsgPSBmZXRjaChyZXEpLnRoZW4ocmVzID0+IHsKICAgICAgICBpZiAocmVzICYmIHJlcy5v' +
    'aykgewogICAgICAgICAgY29uc3QgY29weSA9IHJlcy5jbG9uZSgpOwogICAgICAgICAgY2FjaGVzLm9wZW4oQ0FDSEUpLnRoZW4o' +
    'Y2FjaGUgPT4gY2FjaGUucHV0KHJlcSwgY29weSkpLmNhdGNoKCgpID0+IHt9KTsKICAgICAgICB9CiAgICAgICAgcmV0dXJuIHJl' +
    'czsKICAgICAgfSkuY2F0Y2goKCkgPT4gY2FjaGVkKTsKICAgICAgcmV0dXJuIGNhY2hlZCB8fCBuZXR3b3JrOwogICAgfSkKICAp' +
    'Owp9KTsK', 'base64') },
  '/img/cat-all.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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' +
    'hbaAAqralTdFpzBp/QJ//9k=', 'base64') },
  '/img/cat-mobile.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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', 'base64') },
  '/img/cat-electronics.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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', 'base64') },
  '/img/cat-furniture.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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', 'base64') },
  '/img/cat-bike.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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', 'base64') },
  '/img/cat-clothes.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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' +
    'RlJ//9k=', 'base64') },
  '/img/cat-books.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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' +
    'NYWalopT3DgZeYbyVuYlF61P/9k=', 'base64') },
  '/img/cat-other.jpg': { type: 'image/jpeg', body: Buffer.from(
    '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', 'base64') }
};
// __EMBEDDED_END__
EMBEDDED_ASSETS['/'] = EMBEDDED_ASSETS['/index.html'];
EMBEDDED_ASSETS['/favicon.ico'] = EMBEDDED_ASSETS['/img/logo.png'];
for (const asset of Object.values(EMBEDDED_ASSETS)) {
  asset.etag = '"' + crypto.createHash('sha1').update(asset.body).digest('hex').slice(0, 20) + '"';
  if (/text|javascript/.test(asset.type)) asset.gz = zlib.gzipSync(asset.body, { level: 9 });
}

function serveStatic(req, res, urlPath) {
  const asset = EMBEDDED_ASSETS[urlPath];
  if (!asset) {
    const body = Buffer.from(`<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>পাওয়া যায়নি — Apnar Sheba</title></head>
<body style="font-family:sans-serif;text-align:center;padding:60px 20px;color:#1c2b24">
<h1>এই পাতাটা পাওয়া যায়নি</h1><p>লিংকটা হয়তো ভুল, বা বিজ্ঞাপনটা মুছে ফেলা হয়েছে।</p>
<p><a href="/" style="color:#006a4e;font-weight:bold">Apnar Sheba-র হোমপেজে যান</a></p></body></html>`, 'utf8');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': body.length, ...SECURITY_HEADERS });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  const isPage = ['/', '/index.html', '/app.js', '/style.css', '/sw.js', '/manifest.webmanifest'].includes(urlPath);
  const headers = {
    'Content-Type': asset.type,
    'ETag': asset.etag,
    'Cache-Control': isPage ? 'no-cache' : 'public, max-age=604800',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://*.googleusercontent.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; script-src 'self' https://accounts.google.com; connect-src 'self' https://accounts.google.com; frame-src https://accounts.google.com; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    ...SECURITY_HEADERS
  };
  if (req.headers['if-none-match'] === asset.etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  let body = asset.body;
  if (asset.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    body = asset.gz;
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  }
  headers['Content-Length'] = body.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}

function serveText(req, res, type, text, cacheSeconds) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(200, {
    'Content-Type': type, 'Content-Length': body.length,
    'Cache-Control': 'public, max-age=' + cacheSeconds, ...SECURITY_HEADERS
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function serveSitemap(req, res) {
  if (!storageReady) { // DB down: still serve a valid sitemap with homepage
    return serveText(req, res, 'application/xml; charset=utf-8',
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n</urlset>\n`, 300);
  }
  const all = (await listSummaries()).filter(l => !['hidden', 'expired'].includes(effectiveStatus(l))).slice(0, 1000);
  const questions = (await listQuestions()).filter(q => q.status !== 'hidden').slice(0, 500);
  const urls = [`<url><loc>${SITE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`]
    .concat(all.map(l => {
      const lastmod = new Date(renewedAtOf(l)).toISOString().slice(0, 10);
      return `<url><loc>${SITE_URL}/?ad=${encodeURIComponent(l.id)}</loc><lastmod>${lastmod}</lastmod></url>`;
    }))
    .concat(questions.map(q => {
      const lastmod = new Date(q.lastAnswerAt || q.createdAt).toISOString().slice(0, 10);
      return `<url><loc>${SITE_URL}/?qa=${encodeURIComponent(q.id)}</loc><lastmod>${lastmod}</lastmod></url>`;
    }));
  serveText(req, res, 'application/xml; charset=utf-8',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, 3600);
}

// ---------- API ----------
async function handleApi(req, res, url) {
  const ip = clientIp(req);
  const parts = url.pathname.split('/').filter(Boolean); // ['api','listings',...]
  const admin = isAdmin(req);

  if (req.method === 'GET' && url.pathname === '/api/meta') {
    return sendJson(req, res, 200, { categories: CATEGORIES, conditions: CONDITIONS, districts: DISTRICTS,
      qaTopics: QA_TOPICS,
      types: Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, { label: v.label, categories: v.categories }])),
      googleLogin: !!GOOGLE_CLIENT_ID });
  }

  // Google বোতামের জন্য Client ID (public তথ্য); env না থাকলে null,
  // frontend তখন Google বোতাম দেখাবে না, বাকি সব চলবে।
  if (req.method === 'GET' && url.pathname === '/api/auth/config') {
    return sendJson(req, res, 200, { googleClientId: GOOGLE_CLIENT_ID || null });
  }

  if (!storageReady) {
    return sendJson(req, res, 503, { error: 'সার্ভার চালু হচ্ছে, একটু পরে আবার চেষ্টা করুন।' });
  }

  // ---------- login API ----------
  if (parts[0] === 'api' && parts[1] === 'auth') {
    const action = parts[2] || '';
    if (req.method === 'GET' && action === 'me' && parts.length === 3) {
      const user = await currentUser(req);
      return sendJson(req, res, 200, { user: publicUser(user), googleClientId: GOOGLE_CLIENT_ID || null });
    }
    if (req.method === 'GET' && action === 'my-posts' && parts.length === 3) {
      const user = await currentUser(req);
      if (!user) return sendJson(req, res, 401, { error: 'আগে লগইন করুন।' });
      const listings = (await myListings(user.id)).map(l => {
        const { codeHash, reports, userId, ...safe } = l; // গোপন কোড কখনো বাইরে নয়
        return {
          ...summaryView({ ...safe, photos: (l.photos || []).slice(0, 1), photoCount: (l.photos || []).length }),
          sellerName: l.sellerName || '', mobile: l.mobile || ''
        };
      });
      const questions = (await myQuestions(user.id)).map(q => questionSummary(q, false));
      return sendJson(req, res, 200, { listings, questions });
    }
    if (req.method !== 'POST' || parts.length !== 3) {
      return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });
    }
    // CSRF: অন্য সাইট থেকে cookie-সহ POST এলে Origin মিলবে না।
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try { originHost = new URL(origin).host; } catch { originHost = ''; }
      if (originHost !== req.headers.host) {
        return sendJson(req, res, 403, { error: 'ভুল হয়েছে। আবার চেষ্টা করুন।' });
      }
    }
    const b = await readBody(req, 64 * 1024).catch(() => null);
    if (!b) return sendJson(req, res, 400, { error: 'তথ্য ঠিকমতো আসেনি। আবার চেষ্টা করুন।' });

    if (action === 'logout') {
      await deleteSession(parseCookies(req)[SESSION_COOKIE]);
      clearSessionCookie(req, res);
      return sendJson(req, res, 200, { ok: true });
    }

    if (action === 'register') {
      if (rateLimited(ip + ':register', 10, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেক অ্যাকাউন্ট খোলার চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
      }
      const name = cleanText(b.name, 60);
      const phone = normalizeMobile(b.phone || '');
      const password = String(b.password || '');
      if (name.length < 2) return sendJson(req, res, 400, { error: 'আপনার নাম লিখুন।' });
      if (!isValidBdMobile(phone)) {
        return sendJson(req, res, 400, { error: 'সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন 01712345678)।' });
      }
      if (password.length < 6) return sendJson(req, res, 400, { error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।' });
      if (password.length > 72) return sendJson(req, res, 400, { error: 'পাসওয়ার্ড অনেক বড়। ছোট পাসওয়ার্ড দিন।' });
      if (await findUser('phone', phone)) {
        return sendJson(req, res, 409, { error: 'এই মোবাইল নম্বরে আগেই অ্যাকাউন্ট আছে। লগইন করুন।' });
      }
      const user = { id: crypto.randomBytes(9).toString('hex'), name, phone, email: '',
        googleSub: '', passHash: await hashPassword(password), createdAt: Date.now() };
      try { await createUser(user); }
      catch (err) {
        if (err.code === 'duplicate') {
          return sendJson(req, res, 409, { error: 'এই মোবাইল নম্বরে আগেই অ্যাকাউন্ট আছে। লগইন করুন।' });
        }
        throw err;
      }
      setSessionCookie(req, res, await createSession(user.id));
      return sendJson(req, res, 201, { user: publicUser(user) });
    }

    if (action === 'login') {
      const phone = normalizeMobile(b.phone || '');
      const password = String(b.password || '');
      const authKey = 'login:' + ip + ':' + phone;
      if (authBlocked(authKey)) {
        return sendJson(req, res, 429, { error: 'অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
      }
      if (rateLimited(ip + ':login', 30, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেকবার লগইনের চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
      }
      const user = isValidBdMobile(phone) ? await findUser('phone', phone) : null;
      // অ্যাকাউন্ট না থাকলেও একই সময় নেওয়া হয়, যাতে বোঝা না যায় নম্বর আছে কি না।
      const ok = user && user.passHash
        ? await verifyPassword(password, user.passHash)
        : await verifyPassword(password, 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
      if (!user || !ok) {
        authFailed(authKey);
        return sendJson(req, res, 401, { error: 'মোবাইল নম্বর বা পাসওয়ার্ড ঠিক নেই।' });
      }
      authSucceeded(authKey);
      setSessionCookie(req, res, await createSession(user.id));
      return sendJson(req, res, 200, { user: publicUser(user) });
    }

    if (action === 'google') {
      if (!GOOGLE_CLIENT_ID) {
        return sendJson(req, res, 503, { error: 'Google লগইন এখনো চালু হয়নি। মোবাইল নম্বর দিয়ে লগইন করুন।' });
      }
      if (rateLimited(ip + ':google-login', 30, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেকবার লগইনের চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
      }
      let payload = null;
      try { payload = await verifyGoogleIdToken(b.credential); } catch { payload = null; }
      if (!payload) {
        return sendJson(req, res, 401, { error: 'Google লগইন যাচাই করা যায়নি। আবার চেষ্টা করুন।' });
      }
      const email = cleanText(payload.email, 160).toLowerCase();
      let user = await findUser('googleSub', payload.sub);
      if (!user && email) {
        const byEmail = await findUser('email', email);
        if (byEmail) { // একই verified email হলে পুরনো অ্যাকাউন্টের সঙ্গে যোগ
          byEmail.googleSub = payload.sub;
          if (!byEmail.name) byEmail.name = cleanText(payload.name, 60);
          user = await updateUser(byEmail);
        }
      }
      if (!user) {
        user = { id: crypto.randomBytes(9).toString('hex'),
          name: cleanText(payload.name, 60) || 'Apnar Sheba ব্যবহারকারী',
          phone: '', email, googleSub: payload.sub, passHash: '', createdAt: Date.now() };
        try { await createUser(user); }
        catch (err) {
          if (err.code !== 'duplicate') throw err;
          user = await findUser('googleSub', payload.sub) || await findUser('email', email);
          if (!user) return sendJson(req, res, 500, { error: 'সার্ভারে সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।' });
        }
      }
      setSessionCookie(req, res, await createSession(user.id));
      return sendJson(req, res, 200, { user: publicUser(user) });
    }

    return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/check') {
    if (authBlocked(ip + ':admin')) return sendJson(req, res, 429, { error: 'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।' });
    if (!admin) { authFailed(ip + ':admin'); return sendJson(req, res, 403, { ok: false, error: 'অ্যাডমিন পাসওয়ার্ড ঠিক নেই।' }); }
    authSucceeded(ip + ':admin');
    return sendJson(req, res, 200, { ok: true });
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/reports') {
    if (!admin) return sendJson(req, res, 403, { error: 'অ্যাডমিন পাসওয়ার্ড ঠিক নেই।' });
    return sendJson(req, res, 200, { reports: await listReports(), questionReports: await listQuestionReports() });
  }


  // ---------- প্রশ্নোত্তর API ----------
  if (parts[0] === 'api' && parts[1] === 'questions') {
    if (req.method === 'GET' && parts.length === 2) {
      let all = await listQuestions();
      if (!admin) all = all.filter(q => q.status !== 'hidden');
      const q = cleanText(url.searchParams.get('q') || '', 100);
      const topic = url.searchParams.get('topic') || '';
      const district = url.searchParams.get('district') || '';
      if (QA_TOPICS.includes(topic)) all = all.filter(x => x.topic === topic);
      if (district) all = all.filter(x => x.district === district);
      if (q) all = all.filter(x => questionMatches(x, q));
      all.sort((a, b) => (b.lastAnswerAt || b.createdAt) - (a.lastAnswerAt || a.createdAt));
      const total = all.length;
      const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50));
      return sendJson(req, res, 200, { questions: all.slice(0, limit).map(x => questionSummary(x, admin)), total });
    }
    if (req.method === 'POST' && parts.length === 2) {
      if (rateLimited(ip + ':qa-ask', 10, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেক প্রশ্ন করা হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
      }
      const b = await readBody(req, 64 * 1024).catch(() => null);
      if (!b) return sendJson(req, res, 400, { error: 'তথ্য ঠিকমতো আসেনি। আবার চেষ্টা করুন।' });
      if (b.website) return sendJson(req, res, 400, { error: 'ভুল হয়েছে। আবার চেষ্টা করুন।' }); // honeypot
      const title = cleanText(b.title, 140);
      const details = cleanText(b.details, 2000, true);
      const topic = QA_TOPICS.includes(b.topic) ? b.topic : '';
      const district = DISTRICTS.includes(b.district) ? b.district : '';
      const asker = await currentUser(req);
      const askerName = cleanText(b.askerName, 60) || (asker ? asker.name : '');
      if (title.length < 8) return sendJson(req, res, 400, { error: 'প্রশ্নটা একটু বিস্তারিত লিখুন (কমপক্ষে ৮ অক্ষর)।' });
      if (!topic) return sendJson(req, res, 400, { error: 'প্রশ্নের বিষয় বেছে নিন।' });
      const recent = (await listQuestions()).some(x =>
        x.title.toLowerCase() === title.toLowerCase() && x.createdAt > Date.now() - 10 * 60 * 1000 && x.status !== 'hidden');
      if (recent) return sendJson(req, res, 409, { error: 'একই প্রশ্ন একটু আগেই করা হয়েছে। একটু অপেক্ষা করুন।' });
      const secretCode = String(crypto.randomInt(10000000, 100000000));
      const question = {
        id: crypto.randomBytes(6).toString('hex'),
        title, details, topic, district, askerName,
        userId: asker ? asker.id : null,
        status: 'active', answers: [], reports: [], views: 0,
        createdAt: Date.now(), lastAnswerAt: null,
        codeHash: hashCode(secretCode)
      };
      await insertQuestion(question);
      return sendJson(req, res, 201, { question: questionView(question, false), secretCode });
    }
    const qid = parts[2] || '';
    if (req.method === 'GET' && parts.length === 3) {
      const q = await getQuestion(qid);
      if (!q || (q.status === 'hidden' && !admin)) {
        return sendJson(req, res, 404, { error: 'প্রশ্নটি পাওয়া যায়নি।' });
      }
      mutateQuestion(qid, x => { x.views = (x.views || 0) + 1; }).catch(() => {});
      return sendJson(req, res, 200, { question: questionView({ ...q, views: (q.views || 0) + 1 }, admin) });
    }
    const b = await readBody(req, 64 * 1024).catch(() => ({}));
    const existingQ = await getQuestion(qid);
    if (!existingQ) return sendJson(req, res, 404, { error: 'প্রশ্নটি পাওয়া যায়নি।' });
    const action = parts[3] || '';
    // উত্তর দেওয়া (অ্যাডমিন হলে “Apnar Sheba টিম” নামে)
    if (req.method === 'POST' && action === 'answers' && parts.length === 4) {
      if (existingQ.status === 'hidden' && !admin) {
        return sendJson(req, res, 404, { error: 'প্রশ্নটি পাওয়া যায়নি।' });
      }
      if (!admin && rateLimited(ip + ':qa-answer', 20, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেক উত্তর দেওয়া হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
      }
      if (b.website) return sendJson(req, res, 400, { error: 'ভুল হয়েছে। আবার চেষ্টা করুন।' }); // honeypot
      const text = cleanText(b.text, 3000, true);
      if (text.length < 2) return sendJson(req, res, 400, { error: 'উত্তরটা লিখুন।' });
      const answerer = admin ? null : await currentUser(req);
      const answer = {
        id: crypto.randomBytes(6).toString('hex'),
        userId: answerer ? answerer.id : null,
        name: admin ? 'Apnar Sheba টিম' : (cleanText(b.name, 60) || (answerer && answerer.name) || 'নাম ছাড়া'),
        text, isTeam: !!admin, status: 'active', reports: [], createdAt: Date.now()
      };
      const updated = await mutateQuestion(qid, x => {
        x.answers = [...(x.answers || []), answer].slice(-200);
        x.lastAnswerAt = Date.now();
      });
      if (!updated) return sendJson(req, res, 404, { error: 'প্রশ্নটি পাওয়া যায়নি।' });
      return sendJson(req, res, 201, { question: questionView(updated, admin) });
    }
    // রিপোর্ট: প্রশ্ন বা উত্তর
    if (req.method === 'POST' && action === 'report' && parts.length === 4) {
      if (rateLimited(ip + ':qa-report', 20, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'একটু পরে আবার চেষ্টা করুন।' });
      }
      await mutateQuestion(qid, x => {
        x.reports = [...(x.reports || []), { reason: cleanText(b.reason, 300), at: Date.now() }].slice(-50);
      });
      return sendJson(req, res, 200, { ok: true, message: 'ধন্যবাদ। আমরা প্রশ্নটি যাচাই করব।' });
    }
    if (req.method === 'POST' && action === 'answers' && parts.length === 6 && parts[5] === 'report') {
      if (rateLimited(ip + ':qa-report', 20, 60 * 60 * 1000)) {
        return sendJson(req, res, 429, { error: 'একটু পরে আবার চেষ্টা করুন।' });
      }
      let found = false;
      await mutateQuestion(qid, x => {
        const a = (x.answers || []).find(y => y.id === parts[4]);
        if (!a) return false;
        found = true;
        a.reports = [...(a.reports || []), { reason: cleanText(b.reason, 300), at: Date.now() }].slice(-50);
      });
      if (!found) return sendJson(req, res, 404, { error: 'উত্তরটি পাওয়া যায়নি।' });
      return sendJson(req, res, 200, { ok: true, message: 'ধন্যবাদ। আমরা উত্তরটি যাচাই করব।' });
    }
    // অ্যাডমিন: প্রশ্ন/উত্তর লুকানো বা মোছা
    const adminOnly = (req.method === 'POST' && action === 'hide' && parts.length === 4) ||
      (req.method === 'POST' && action === 'answers' && parts.length === 6 && parts[5] === 'hide') ||
      (req.method === 'DELETE' && action === 'answers' && parts.length === 5);
    if (adminOnly) {
      if (!admin) {
        if (authBlocked(ip + ':admin')) return sendJson(req, res, 429, { error: 'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।' });
        authFailed(ip + ':admin');
        return sendJson(req, res, 403, { error: 'অ্যাডমিন পাসওয়ার্ড ঠিক নেই।' });
      }
      let found = true;
      const updated = await mutateQuestion(qid, x => {
        if (action === 'hide') { x.status = b.hidden === false ? 'active' : 'hidden'; return; }
        const a = (x.answers || []).find(y => y.id === parts[4]);
        if (!a) { found = false; return false; }
        if (req.method === 'DELETE') x.answers = x.answers.filter(y => y.id !== parts[4]);
        else a.status = b.hidden === false ? 'active' : 'hidden';
      });
      if (!updated || !found) return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });
      return sendJson(req, res, 200, { question: questionView(updated, admin) });
    }
    // প্রশ্ন মোছা: প্রশ্নকারীর গোপন কোড বা অ্যাডমিন
    if (req.method === 'DELETE' && parts.length === 3) {
      const qOwner = await currentUser(req);
      const isQOwner = !!(qOwner && existingQ.userId && existingQ.userId === qOwner.id);
      if (!admin && !isQOwner) {
        const authKey = ip + ':qa:' + qid;
        if (authBlocked(authKey)) {
          return sendJson(req, res, 429, { error: 'অনেকবার ভুল কোড দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
        }
        const code = toEnglishDigits(b.code || '').trim();
        if (!code || !safeEqual(hashCode(code), existingQ.codeHash || '')) {
          authFailed(authKey);
          return sendJson(req, res, 403, { error: 'গোপন কোড ঠিক নেই।' });
        }
        authSucceeded(authKey);
      }
      await removeQuestion(qid);
      return sendJson(req, res, 200, { ok: true });
    }
    return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });
  }

  if (parts[0] !== 'api' || parts[1] !== 'listings') {
    return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });
  }

  if (req.method === 'GET' && parts.length === 2) {
    let all = await listSummaries();
    // মেয়াদ শেষ (৩০ দিনের বেশি পুরনো) বিজ্ঞাপন তালিকায় দেখানো হয় না;
    // বিক্রেতা গোপন কোড দিয়ে আবার চালু করলে ফিরে আসবে। Admin সব দেখে।
    if (!admin) all = all.filter(l => effectiveStatus(l) !== 'hidden' && effectiveStatus(l) !== 'expired');
    const q = cleanText(url.searchParams.get('q') || '', 100).toLowerCase();
    const category = url.searchParams.get('category') || '';
    const type = url.searchParams.get('type') || '';
    const district = url.searchParams.get('district') || '';
    const condition = url.searchParams.get('condition') || '';
    const sort = url.searchParams.get('sort') || 'new';
    const min = Number(toEnglishDigits(url.searchParams.get('min') || '')) || 0;
    const max = Number(toEnglishDigits(url.searchParams.get('max') || '')) || 0;
    if (TYPES[type]) all = all.filter(l => typeOf(l) === type);
    if (category) all = all.filter(l => l.category === category);
    if (district) all = all.filter(l => l.district === district);
    if (condition) all = all.filter(l => l.condition === condition);
    if (min > 0) all = all.filter(l => l.price >= min);
    if (max > 0) all = all.filter(l => l.price <= max);
    if (url.searchParams.get('featured') === '1') {
      all = all.filter(l => l.featured && effectiveStatus(l) === 'active');
    }
    if (q) all = all.filter(l => matchesSearch(l, q));
    all.sort((a, b) => {
      if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
      const aSold = a.status === 'sold' ? 1 : 0, bSold = b.status === 'sold' ? 1 : 0;
      if (aSold !== bSold) return aSold - bSold;
      if (sort === 'price-low') return a.price - b.price;
      if (sort === 'price-high') return b.price - a.price;
      return renewedAtOf(b) - renewedAtOf(a);
    });
    const total = all.length;
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 200));
    const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    return sendJson(req, res, 200, { listings: all.slice(offset, offset + limit).map(summaryView), total });
  }

  if (req.method === 'GET' && parts.length === 3) {
    const l = await getListing(parts[2]);
    if (!l || (l.status === 'hidden' && !admin)) {
      return sendJson(req, res, 404, { error: 'বিজ্ঞাপনটি পাওয়া যায়নি।' });
    }
    mutateListing(l.id, x => { x.views = (x.views || 0) + 1; }).catch(() => {});
    // এই বিক্রেতার অন্য চালু বিজ্ঞাপন (একই মোবাইল নম্বর; নম্বর তালিকায় যায় না)।
    let sellerAds = [];
    try {
      sellerAds = (await listSummaries())
        .filter(x => x.id !== l.id && x.mobile && x.mobile === l.mobile && effectiveStatus(x) === 'active')
        .sort((a, b) => renewedAtOf(b) - renewedAtOf(a))
        .slice(0, 8).map(summaryView);
    } catch { sellerAds = []; }
    return sendJson(req, res, 200, {
      listing: publicView({ ...l, views: (l.views || 0) + 1 }), sellerAds
    });
  }

  if (req.method === 'POST' && parts.length === 2) {
    if (rateLimited(ip + ':post', 10, 60 * 60 * 1000)) {
      return sendJson(req, res, 429, { error: 'এক ঘণ্টায় অনেক বিজ্ঞাপন দেওয়া হয়েছে। একটু পরে আবার চেষ্টা করুন।' });
    }
    const b = await readBody(req).catch(e => {
      sendJson(req, res, e.message === 'too-large' ? 413 : 400,
        { error: e.message === 'too-large' ? 'ছবি অনেক বড়। ছোট ছবি দিন।' : 'তথ্য ঠিকমতো আসেনি। আবার চেষ্টা করুন।' });
      return null;
    });
    if (!b) return;
    if (b.website) return sendJson(req, res, 400, { error: 'ভুল হয়েছে। আবার চেষ্টা করুন।' }); // honeypot
    const poster = await currentUser(req);
    if (poster) {
      if (!cleanText(b.sellerName, 60)) b.sellerName = poster.name;
      if (!normalizeMobile(b.mobile || '') && poster.phone) b.mobile = poster.phone;
    }
    const { fields, error } = validateListing(b);
    if (error) return sendJson(req, res, 400, { error });
    if (await findRecentDuplicate(fields.mobile, fields.title, Date.now() - 10 * 60 * 1000)) {
      return sendJson(req, res, 409, { error: 'একই বিজ্ঞাপন একটু আগেই দেওয়া হয়েছে। একটু অপেক্ষা করুন।' });
    }
    const secretCode = String(crypto.randomInt(10000000, 100000000)); // 8-digit code, shown once
    const listing = {
      id: crypto.randomBytes(6).toString('hex'),
      userId: poster ? poster.id : null,
      ...fields,
      status: 'active', featured: false, reports: [], views: 0,
      previousPrice: null,
      createdAt: Date.now(), renewedAt: Date.now(), updatedAt: Date.now(),
      codeHash: hashCode(secretCode)
    };
    await insertListing(listing);
    return sendJson(req, res, 201, { listing: publicView(listing), secretCode });
  }

  // Seller/admin actions on one listing.
  const id = parts[2];
  const action = parts[3] || '';
  const isSellerAction =
    (req.method === 'PATCH' && parts.length === 3) ||
    (req.method === 'DELETE' && parts.length === 3) ||
    (req.method === 'POST' && ['sold', 'reactivate', 'report', 'feature', 'hide'].includes(action));
  if (!isSellerAction) return sendJson(req, res, 404, { error: 'পাওয়া যায়নি।' });

  const b = await readBody(req).catch(() => ({}));
  const existing = await getListing(id);
  if (!existing) return sendJson(req, res, 404, { error: 'বিজ্ঞাপনটি পাওয়া যায়নি।' });

  if (action === 'report') {
    if (rateLimited(ip + ':report', 20, 60 * 60 * 1000)) {
      return sendJson(req, res, 429, { error: 'একটু পরে আবার চেষ্টা করুন।' });
    }
    await mutateListing(id, l => {
      l.reports = [...(l.reports || []), { reason: cleanText(b.reason, 300), at: Date.now() }].slice(-50);
    });
    return sendJson(req, res, 200, { ok: true, message: 'ধন্যবাদ। আমরা বিজ্ঞাপনটি যাচাই করব।' });
  }

  if (action === 'feature' || action === 'hide') {
    if (!admin) {
      if (authBlocked(ip + ':admin')) return sendJson(req, res, 429, { error: 'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।' });
      authFailed(ip + ':admin');
      return sendJson(req, res, 403, { error: 'অ্যাডমিন পাসওয়ার্ড ঠিক নেই।' });
    }
    const updated = await mutateListing(id, l => {
      if (action === 'feature') l.featured = b.featured !== false;
      else {
        l.status = b.hidden === false ? 'active' : 'hidden';
        if (l.status === 'active') l.renewedAt = Date.now();
      }
      l.updatedAt = Date.now();
    });
    if (!updated) return sendJson(req, res, 404, { error: 'বিজ্ঞাপনটি পাওয়া যায়নি।' });
    return sendJson(req, res, 200, { listing: publicView(updated) });
  }

  // sold / reactivate / edit / delete need the secret code (or admin,
  // or the logged-in owner of the post).
  const owner = await currentUser(req);
  const isOwner = !!(owner && existing.userId && existing.userId === owner.id);
  const authKey = ip + ':' + id;
  if (!admin && !isOwner) {
    if (authBlocked(authKey)) {
      return sendJson(req, res, 429, { error: 'অনেকবার ভুল কোড দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
    }
    const code = toEnglishDigits(b.code || '').trim();
    if (!code || !safeEqual(hashCode(code), existing.codeHash || '')) {
      authFailed(authKey);
      return sendJson(req, res, 403, { error: 'গোপন কোড ঠিক নেই।' });
    }
    authSucceeded(authKey);
  }

  if (req.method === 'DELETE') {
    await removeListing(id);
    return sendJson(req, res, 200, { ok: true });
  }

  if (req.method === 'PATCH') {
    const { fields, error } = validateListing(b, typeOf(existing));
    if (error) return sendJson(req, res, 400, { error });
    const updated = await mutateListing(id, l => {
      const wasExpired = isExpired(l);
      if (fields.price > 0 && fields.price < l.price) {
        l.previousPrice = l.price; // “দাম কমেছে” ব্যাজের জন্য আগের দাম
        l.priceDroppedAt = Date.now();
      } else if (fields.price !== l.price) {
        l.previousPrice = null;
      }
      Object.assign(l, fields, { updatedAt: Date.now(), renewedAt: Date.now() });
      // বিক্রি-হয়ে-যাওয়া বা মেয়াদ-শেষ বিজ্ঞাপন বদলালেই আবার চালু হয়।
      if (l.status === 'sold' || wasExpired) l.status = 'active';
    });
    if (!updated) return sendJson(req, res, 404, { error: 'বিজ্ঞাপনটি পাওয়া যায়নি।' });
    return sendJson(req, res, 200, { listing: publicView(updated) });
  }

  // sold / reactivate
  const updated = await mutateListing(id, l => {
    l.status = action === 'sold' ? 'sold' : 'active';
    if (action === 'reactivate') l.renewedAt = Date.now(); // আবার ৩০ দিনের মেয়াদ
    l.updatedAt = Date.now();
  });
  if (!updated) return sendJson(req, res, 404, { error: 'বিজ্ঞাপনটি পাওয়া যায়নি।' });
  return sendJson(req, res, 200, { listing: publicView(updated) });
}

// ---------- গোপনীয়তা নীতি ও ব্যবহারের শর্ত ----------
function legalPage(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Apnar Sheba</title>
<meta name="description" content="Apnar Sheba (আপনার সেবা) — ${title}">
<link rel="icon" type="image/png" href="/img/logo.png?v=10">
<link rel="stylesheet" href="/style.css?v=10">
</head>
<body>
<header class="topbar">
  <a class="brand" href="/" aria-label="Apnar Sheba — হোম">
    <img src="/img/logo.png?v=10" alt="Apnar Sheba লোগো" width="44" height="44">
    <span class="brand-text">Apnar Sheba<small>বাংলাদেশের সব সেবা এক জায়গায়</small></span>
  </a>
</header>
<main style="max-width:760px;margin:0 auto;padding:24px 18px 40px;line-height:1.75">
<h1>${title}</h1>
${bodyHtml}
<p style="margin-top:28px"><a href="/">← Apnar Sheba হোমপেজে ফিরে যান</a></p>
</main>
<footer>
  <img src="/img/logo.png?v=10" alt="" width="54" height="54" class="footer-logo">
  <p class="footer-name">Apnar Sheba</p>
  <p>বাংলাদেশের সব সেবা এক জায়গায়।</p>
  <p class="small"><a href="/privacy" style="color:#fff">গোপনীয়তা নীতি</a> · <a href="/terms" style="color:#fff">ব্যবহারের শর্ত</a></p>
</footer>
</body>
</html>`;
}

const PRIVACY_HTML = legalPage('গোপনীয়তা নীতি', `
<p>Apnar Sheba (আপনার সেবা) ব্যবহার করলে আপনার কোন তথ্য আমরা রাখি আর কেন রাখি, তা এখানে সহজ ভাষায় বলা হলো।</p>
<h2>কী তথ্য নেওয়া হয়</h2>
<ul>
<li><strong>পোস্টের তথ্য:</strong> পোস্ট করার সময় আপনি যা দেন — আপনার নাম, মোবাইল নম্বর, জেলা ও এলাকা, পোস্টের বিবরণ আর ছবি (যদি দেন)।</li>
<li><strong>অ্যাকাউন্টের তথ্য:</strong> মোবাইল নম্বর দিয়ে অ্যাকাউন্ট খুললে আপনার নাম, মোবাইল নম্বর আর পাসওয়ার্ড (গোপনভাবে সংরক্ষিত) রাখা হয়।</li>
<li><strong>Google দিয়ে লগইন করলে:</strong> Google থেকে আপনার নাম ও ইমেইল ঠিকানা নেওয়া হয়, যাতে আপনার অ্যাকাউন্ট চেনা যায়। আপনার Google পাসওয়ার্ড আমরা দেখি না, পাইও না।</li>
<li><strong>প্রশ্নোত্তর:</strong> প্রশ্ন বা উত্তর দিলে সেই লেখা আর আপনার দেওয়া নাম রাখা হয়।</li>
</ul>
<h2>কেন নেওয়া হয়</h2>
<p>এই তথ্য শুধু সেবা চালানোর জন্য ব্যবহার হয় — আপনার পোস্ট দেখানো, আগ্রহী মানুষ যাতে আপনার সাথে যোগাযোগ করতে পারে, আর আপনার নিজের পোস্ট আপনি যাতে দেখতে ও মুছতে পারেন।</p>
<h2>মোবাইল নম্বর সবার কাছে দেখা যায়</h2>
<p>পোস্টে দেওয়া মোবাইল নম্বর ওই পোস্টে সবার কাছে দেখা যায়, যাতে আগ্রহী মানুষ সরাসরি কল বা হোয়াটসঅ্যাপ করতে পারে। পোস্ট করার আগে এটা মনে রাখুন — যে নম্বর সবার কাছে দেখাতে চান না, তা পোস্টে দেবেন না।</p>
<h2>তথ্য বিক্রি হয় না</h2>
<p>আপনার তথ্য কারো কাছে বিক্রি করা হয় না। বিজ্ঞাপনের জন্য অন্য কোম্পানিকে দেওয়াও হয় না।</p>
<h2>পোস্ট মোছা</h2>
<p>পোস্ট করার সময় পাওয়া গোপন কোড দিয়ে যেকোনো সময় নিজের পোস্ট মুছে ফেলতে পারবেন। লগইন করে পোস্ট করলে “আমার পোস্ট” থেকে সরাসরি মুছতে পারবেন। ভুয়া বা প্রতারণামূলক মনে হলে admin পোস্ট মুছে দিতে পারে।</p>
<h2>যোগাযোগ</h2>
<p>গোপনীয়তা নিয়ে কোনো প্রশ্ন থাকলে আমাদের Facebook Page-এ মেসেজ করুন: <a href="https://www.facebook.com/profile.php?id=61597942912342" target="_blank" rel="noopener">Apnar Sheba Facebook Page</a></p>
`);

const TERMS_HTML = legalPage('ব্যবহারের শর্ত', `
<p>Apnar Sheba (আপনার সেবা) ব্যবহার করলে নিচের শর্তগুলো মেনে চলতে হবে।</p>
<h2>ফ্রি পোস্ট</h2>
<p>এখানে পোস্ট করা সম্পূর্ণ ফ্রি। অ্যাকাউন্ট ছাড়াও পোস্ট করা যায়। প্রতিটা পোস্ট সাধারণত ৩০ দিন থাকে, তারপর গোপন কোড দিয়ে আবার চালু করা যায়।</p>
<h2>ভুয়া পোস্ট নিষেধ</h2>
<ul>
<li>ভুয়া, মিথ্যা বা প্রতারণামূলক পোস্ট দেওয়া যাবে না।</li>
<li>অন্যের নাম, ছবি বা মোবাইল নম্বর ব্যবহার করে পোস্ট দেওয়া যাবে না।</li>
<li>আইনবিরোধী জিনিস বা সেবার পোস্ট দেওয়া যাবে না।</li>
<li>চাকরি বা সেবা দেওয়ার নামে কারো কাছে অগ্রিম টাকা চাওয়া যাবে না।</li>
</ul>
<p>এসব নিয়ম ভাঙলে admin কোনো জানানো ছাড়াই পোস্ট মুছে দিতে পারে।</p>
<h2>অগ্রিম টাকা দেবেন না</h2>
<p>জিনিস হাতে না পেয়ে বা সেবা না পেয়ে কাউকে অগ্রিম টাকা পাঠাবেন না। জনসমাগমের জায়গায়, দিনের বেলায় দেখা করুন, জিনিস যাচাই করে তারপর টাকা দিন। কেউ OTP বা পিন নম্বর চাইলে দেবেন না। লেনদেন ও যোগাযোগের দায়িত্ব দুই পক্ষের নিজের।</p>
<h2>সেবা যেমন আছে তেমন</h2>
<p>Apnar Sheba একটি ফ্রি সেবা। এটি যেমন আছে তেমনই দেওয়া হয় — সব সময় চালু থাকবে বা সব পোস্ট সঠিক হবে, এমন নিশ্চয়তা দেওয়া যায় না। পোস্টের তথ্য পোস্টদাতার নিজের দেওয়া; সিদ্ধান্ত নেওয়ার আগে নিজে যাচাই করুন।</p>
<h2>যোগাযোগ</h2>
<p>কোনো সমস্যা বা অভিযোগ থাকলে আমাদের Facebook Page-এ মেসেজ করুন: <a href="https://www.facebook.com/profile.php?id=61597942912342" target="_blank" rel="noopener">Apnar Sheba Facebook Page</a></p>
`);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') {
      return sendJson(req, res, 200, { ok: true, service: 'apnarsheba', db: storageReady ? 'ready' : 'connecting', time: new Date().toISOString() });
    }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (url.pathname === '/robots.txt') {
        return serveText(req, res, 'text/plain; charset=utf-8',
          `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE_URL}/sitemap.xml\n`, 86400);
      }
      if (url.pathname === '/sitemap.xml') return await serveSitemap(req, res);
      if (url.pathname === '/privacy') return serveText(req, res, 'text/html; charset=utf-8', PRIVACY_HTML, 3600);
      if (url.pathname === '/terms') return serveText(req, res, 'text/html; charset=utf-8', TERMS_HTML, 3600);
      let pathname;
      try { pathname = decodeURIComponent(url.pathname); }
      catch { pathname = url.pathname; }
      return serveStatic(req, res, pathname);
    }
    res.writeHead(405, SECURITY_HEADERS);
    res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) sendJson(req, res, 500, { error: 'সার্ভারে সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।' });
  }
});
server.headersTimeout = 30000;
server.requestTimeout = 60000;

// Listen FIRST so Render always sees a live port (no 502), then connect
// to Postgres in the background with retries.
server.listen(PORT, () => console.log(`Apnar Sheba চলছে: http://localhost:${PORT}`));
initStorage().catch(err => console.error('Storage init error:', err.message));
process.on('unhandledRejection', err => console.error('Unhandled rejection:', err && err.message));
process.on('uncaughtException', err => console.error('Uncaught exception:', err && err.message));

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
});
