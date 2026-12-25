// Apnar Sheba (আপনার সেবা) — বাংলাদেশের সেবা ও কেনাবেচার প্ল্যাটফর্ম
// v19 (2026-12-26): 3D colourful category icons (preview v2 style) —
// glossy gradient SVG illustrations on pastel tint blobs for all
// market/service tiles. Assets ?v=21. Functionality unchanged.
// v18 (2026-12-26): UI redesign — deep forest green #14532D / sage /
// amber CTA, Hind Siliguri + Plus Jakarta Sans, minimal navbar, hero
// search + district selector, seller banner below fold (dismissible),
// collapsible mobile filters, softer cards. Assets ?v=20.
// Form fix (v17) + Analytics/tags/functionality unchanged.
// v17 (2026-12-25): post form fix — [hidden]{display:none!important} so
// only fields for the selected type show (form label display:block was
// overriding hidden). Assets ?v=19. Analytics/tags kept.
// v16 (2026-12-21): পছন্দের তালিকা (দাম-কমা খবরসহ, লগইনে সিঙ্ক) +
// মিস্ত্রি ও সেবা, টিউশন ও শিক্ষক, গাড়ি ভাড়া, কৃষি বাজার। Assets ?v=18.
// v15 (2026-12-20): homepage দুই বিভাগে — মার্কেট বিভাগ (কেনাবেচা,
// পাইকারি বাজার, গাড়ি, ব্যবসা/দোকান) ও সেবা বিভাগ (চাকরি, ডাক্তার,
// বাসা ভাড়া, রক্তদাতা, হারানো-পাওয়া, জরুরি নম্বর, প্রশ্নোত্তর);
// bottom nav ও আরো মেনুও বিভাগ অনুযায়ী। Assets ?v=18.
// v14 (2026-12-20): পাইকারি IndiaMART-ধাঁচ হাব — ক্রেতার চাহিদা (RFQ),
// পেমেন্ট শর্ত (ক্যাশ অন ডেলিভারি/অগ্রিম/বাকি), নিরাপদ লেনদেন নির্দেশনা;
// ওয়েবসাইটে টাকা লেনদেন হয় না। Assets ?v=16.
// v13 (2026-12-20): পাইকারি IndiaMART-ধাঁচ — বিক্রেতার দোকান ভিউ,
// পাইকারি বিক্রেতা তালিকা, ক্যাটাগরিতে মালের সংখ্যা, “দাম জানতে চাই”
// (WhatsApp)। নতুন DB কলাম নেই; দোকান চেনা হয় আগের org+মোবাইল দিয়ে,
// তালিকায় মোবাইল যায় না (অস্পষ্ট key যায়)। Assets ?v=16.
// v12 (2026-12-20): পাইকারি বাজার (wholesale) — পাইকারি দাম, কমপক্ষে
// পরিমাণ, ডেলিভারি তথ্য, admin-এর “যাচাই করা বিক্রেতা” ব্যাজ। ?v=16.
// v11 (2026-12-20): লোকেশন/আশেপাশে — post-এ optional অবস্থান (lat/lng,
// ৩ দশমিক পর্যন্ত গোল করা), card-এ দূরত্ব, আশেপাশে mode-এ দূরত্ব অনুযায়ী
// সাজানো। User-এর অবস্থান server-এ আসে না, শুধু browser-এ থাকে। ?v=13.
// v10 (2026-12-20): Login/Register/Logout/My Posts UI English; Google note
// শুধু Client ID না থাকলেই দেখায় (config যাচাই করে)। Assets ?v=11.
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
const SITE_URL = 'https://apnarsheba.com';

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
  lostfound:{ label: 'হারানো-পাওয়া', categories: ['হারিয়েছে', 'পেয়েছি'] },
  wholesale:{ label: 'পাইকারি বাজার', categories: ['কাপড়', 'জুতা', 'কসমেটিকস', 'ইলেকট্রনিকস', 'মুদি মাল', 'অন্যান্য'] },
  requirement:{ label: 'ক্রেতার চাহিদা', categories: ['কাপড়', 'জুতা', 'কসমেটিকস', 'ইলেকট্রনিকস', 'মুদি মাল', 'অন্যান্য'] },
  mistri:   { label: 'মিস্ত্রি ও সেবা', categories: ['ইলেকট্রিশিয়ান', 'প্লাম্বার', 'এসি/ফ্রিজ মেকানিক', 'রাজমিস্ত্রি', 'কাঠমিস্ত্রি', 'রংমিস্ত্রি', 'টাইলস মিস্ত্রি', 'অন্যান্য'] },
  tuition:  { label: 'টিউশন ও শিক্ষক', categories: ['গণিত', 'ইংরেজি', 'বাংলা', 'বিজ্ঞান', 'হিসাববিজ্ঞান', 'আরবি/ধর্ম', 'কম্পিউটার', 'সব বিষয়', 'অন্যান্য'] },
  carrent:  { label: 'গাড়ি ভাড়া', categories: ['প্রাইভেটকার', 'মাইক্রোবাস', 'পিকআপ', 'ট্রাক', 'অ্যাম্বুলেন্স', 'বাস', 'অন্যান্য'] },
  agri:     { label: 'কৃষি বাজার', categories: ['ধান', 'সবজি', 'ফল', 'মাছ', 'গরু/ছাগল', 'হাঁস-মুরগি', 'ডিম', 'অন্যান্য'] }
};
const PAYMENT_TERMS = ['ক্যাশ অন ডেলিভারি আছে', 'অগ্রিম পেমেন্ট', 'বাকি/চুক্তি অনুযায়ী'];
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

const QA_TOPICS = ['মার্কেট/কেনাবেচা','পাইকারি বাজার','চাকরি','ডাক্তার/স্বাস্থ্য','গাড়ি','গাড়ি ভাড়া','ব্যবসা/দোকান','বাসা ভাড়া','মিস্ত্রি ও সেবা','টিউশন ও শিক্ষক','কৃষি বাজার','সাধারণ','অন্যান্য'];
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
  ['হারানো','হারিয়েছে','lost','পেয়েছি','found','হারানো-পাওয়া'],
  ['পাইকারি','wholesale','হোলসেল','পাইকার'],
  ['চাহিদা','requirement','লাগবে','ক্রেতা'],
  ['কাপড়','কাপড়','cloth','পোশাক','গার্মেন্টস'],
  ['কসমেটিকস','cosmetics','প্রসাধনী'],
  ['মুদি','grocery','মুদি মাল'],
  ['মিস্ত্রি','mistri','ইলেকট্রিশিয়ান','electrician','প্লাম্বার','plumber','মেকানিক','mechanic','রাজমিস্ত্রি'],
  ['টিউশন','tuition','শিক্ষক','teacher','পড়ানো','গৃহশিক্ষক'],
  ['গাড়ি ভাড়া','car rent','rent a car','মাইক্রো','মাইক্রোবাস','পিকআপ','অ্যাম্বুলেন্স'],
  ['কৃষি','agri','ফসল','কৃষক','ধান','সবজি','ফল']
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
  const hay = normalizeSearch([l.title, l.description, l.area, l.district, l.category, l.condition, l.org, l.specialty, l.bloodGroup, l.deliveryInfo, l.extra, TYPES[typeOf(l)].label].join(' '));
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
      (data->>'minQty')::bigint AS "minQty", data->>'deliveryInfo' AS "deliveryInfo",
      (data->>'wantQty')::bigint AS "wantQty", data->>'paymentTerms' AS "paymentTerms", data->>'extra' AS extra,
      (data->>'verifiedSeller')::boolean AS "verifiedSeller",
      (data->>'lat')::float8 AS lat, (data->>'lng')::float8 AS lng,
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
      minQty: row.minQty == null ? null : Number(row.minQty), deliveryInfo: row.deliveryInfo || '',
      wantQty: row.wantQty == null ? null : Number(row.wantQty), paymentTerms: row.paymentTerms || '', extra: row.extra || '',
      verifiedSeller: !!row.verifiedSeller,
      lat: row.lat == null ? null : Number(row.lat), lng: row.lng == null ? null : Number(row.lng),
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
    minQty: l.minQty == null ? null : Number(l.minQty), deliveryInfo: l.deliveryInfo || '',
    wantQty: l.wantQty == null ? null : Number(l.wantQty), paymentTerms: l.paymentTerms || '', extra: l.extra || '',
    verifiedSeller: !!l.verifiedSeller,
    lat: typeof l.lat === 'number' ? l.lat : null, lng: typeof l.lng === 'number' ? l.lng : null,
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
    minQty: l.minQty == null ? null : Number(l.minQty), deliveryInfo: l.deliveryInfo || '',
    wantQty: l.wantQty == null ? null : Number(l.wantQty), paymentTerms: l.paymentTerms || '', extra: l.extra || '',
    verifiedSeller: !!l.verifiedSeller,
    lat: typeof l.lat === 'number' ? l.lat : null, lng: typeof l.lng === 'number' ? l.lng : null,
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


// ---------- পাইকারি দোকান (IndiaMART-ধাঁচ) ----------
// দোকান = একই মোবাইল + একই দোকান/গোডাউনের নাম (org) দিয়ে দেওয়া
// চালু পাইকারি পোস্টগুলো। তালিকায় মোবাইল কখনো যায় না — শুধু এই
// অস্পষ্ট key যায়; মোবাইল শুধু দোকান ভিউতে (পোস্টের বিস্তারিতেও
// যেমন সবার জন্য দেখানো হয়)।
function wholesaleShopKey(l) {
  const mobile = String((l && l.mobile) || '').trim();
  const org = String((l && l.org) || '').trim().toLowerCase();
  if (!mobile || !org) return '';
  return crypto.createHash('sha256').update(mobile + '|' + org).digest('hex').slice(0, 24);
}
function wholesaleShops(all) {
  const map = new Map();
  for (const l of all) {
    if (typeOf(l) !== 'wholesale' || effectiveStatus(l) !== 'active') continue;
    const key = wholesaleShopKey(l);
    if (!key) continue;
    let shop = map.get(key);
    if (!shop) {
      shop = { key, org: l.org || '', district: l.district || '', area: l.area || '',
        mobile: l.mobile || '', verifiedSeller: false, itemCount: 0,
        categories: [], listings: [], latestAt: 0 };
      map.set(key, shop);
    }
    shop.itemCount += 1;
    shop.listings.push(l);
    if (l.verifiedSeller) shop.verifiedSeller = true;
    if (l.category && !shop.categories.includes(l.category)) shop.categories.push(l.category);
    if (renewedAtOf(l) >= shop.latestAt) {
      shop.latestAt = renewedAtOf(l);
      shop.org = l.org || shop.org; shop.district = l.district || shop.district;
      shop.area = l.area || shop.area;
    }
  }
  for (const shop of map.values())
    shop.listings.sort((a, b) => renewedAtOf(b) - renewedAtOf(a));
  return [...map.values()].sort((a, b) =>
    (b.verifiedSeller - a.verifiedSeller) || (b.itemCount - a.itemCount) || (b.latestAt - a.latestAt));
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
// পছন্দের তালিকা: {id, price (পছন্দের সময়ের দাম), at} — দাম কমলে খবরের জন্য।
function cleanFavorites(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set(); const out = [];
  for (const f of list) {
    const id = cleanText(f && f.id, 40);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const price = Math.round(Number(f.price)) || 0;
    out.push({ id, price: price > 0 && price <= 100000000 ? price : 0,
      at: Number(f.at) > 0 ? Number(f.at) : Date.now() });
    if (out.length >= 200) break;
  }
  return out;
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
// Optional অবস্থান: শুধু দূরত্ব দেখানোর জন্য। ৩ দশমিক পর্যন্ত গোল করা
// (≈১০০ মিটার) যাতে সঠিক বাড়ির ঠিকানা বোঝা না যায়। ভুল/খালি হলে null,
// post তবু হবে।
function cleanCoord(v, min, max) {
  const n = Number(v);
  if (v == null || v === '' || !Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 1000) / 1000;
}
function validateListing(b, fixedType) {
  const type = TYPES[fixedType] ? fixedType : (TYPES[b.type] ? b.type : 'market');
  const cats = TYPES[type].categories;
  const fields = {
    type,
    title: cleanText(b.title, 90),
    category: cats.includes(b.category) ? b.category : '',
    price: (type === 'blood' || type === 'lostfound' || type === 'requirement') ? 0 : (Math.round(Number(toEnglishDigits(b.price))) || 0),
    salaryMax: type === 'job' ? (Math.round(Number(toEnglishDigits(b.salaryMax))) || 0) : null,
    org: cleanText(b.org, 90),
    visitingTime: type === 'doctor' ? cleanText(b.visitingTime, 90) : '',
    rooms: type === 'rent' ? cleanText(b.rooms, 30) : '',
    bloodGroup: type === 'blood' ? (BLOOD_GROUPS.includes(b.bloodGroup) ? b.bloodGroup : (BLOOD_GROUPS.includes(b.category) ? b.category : '')) : '',
    lastDonation: type === 'blood' ? cleanText(b.lastDonation, 10) : '',
    eventDate: type === 'lostfound' ? cleanText(b.eventDate, 10) : '',
    minQty: type === 'wholesale' ? (Math.round(Number(toEnglishDigits(b.minQty))) || 0) : null,
    deliveryInfo: type === 'wholesale' ? cleanText(b.deliveryInfo, 200) : '',
    wantQty: type === 'requirement' ? (Math.round(Number(toEnglishDigits(b.wantQty))) || 0) : null,
    paymentTerms: (type === 'wholesale' || type === 'requirement') && PAYMENT_TERMS.includes(b.paymentTerms) ? b.paymentTerms : '',
    extra: ['mistri', 'tuition', 'carrent', 'agri'].includes(type) ? cleanText(b.extra, 160) : '',
    negotiable: !!b.negotiable,
    condition: type === 'market' ? (CONDITIONS.includes(b.condition) ? b.condition : '') : '',
    description: cleanText(b.description, 2000, true),
    district: DISTRICTS.includes(b.district) ? b.district : '',
    area: cleanText(b.area, 160),
    lat: cleanCoord(b.lat, -90, 90),
    lng: cleanCoord(b.lng, -180, 180),
    sellerName: cleanText(b.sellerName, 60),
    mobile: normalizeMobile(b.mobile || ''),
    photos: Array.isArray(b.photos) ? b.photos.slice(0, 4) : []
  };
  if (fields.lat == null || fields.lng == null) { fields.lat = null; fields.lng = null; }
  const titleErr = { market: 'জিনিসের নাম ঠিক করে লিখুন।', job: 'চাকরির নাম ঠিক করে লিখুন।',
    doctor: 'ডাক্তারের নাম ঠিক করে লিখুন।', business: 'দোকান/ব্যবসার নাম ঠিক করে লিখুন।',
    rent: 'বাসার শিরোনাম ঠিক করে লিখুন।', blood: 'রক্তদাতার নাম ঠিক করে লিখুন।',
    lostfound: 'কী হারিয়েছে/পেয়েছেন, ঠিক করে লিখুন।',
    wholesale: 'মালের নাম ঠিক করে লিখুন।', requirement: 'কী মাল লাগবে, ঠিক করে লিখুন।',
    mistri: 'আপনার নাম/কাজের শিরোনাম ঠিক করে লিখুন।', tuition: 'শিক্ষকের নাম/শিরোনাম ঠিক করে লিখুন।',
    carrent: 'গাড়ির নাম ঠিক করে লিখুন।', agri: 'ফসলের নাম ঠিক করে লিখুন।' }[type];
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
  if (type === 'wholesale') {
    if (!fields.org) return { error: 'দোকান/গোডাউনের নাম লিখুন।' };
    if (!Number.isFinite(fields.minQty) || fields.minQty < 1 || fields.minQty > 1000000)
      return { error: 'কমপক্ষে কত পিস নিতে হবে, ঠিক করে লিখুন।' };
  }
  if (type === 'requirement') {
    if (!Number.isFinite(fields.wantQty) || fields.wantQty < 1 || fields.wantQty > 10000000)
      return { error: 'কত পিস/পরিমাণ মাল লাগবে, ঠিক করে লিখুন।' };
  }
  if (!fields.category) return { error: type === 'doctor' ? 'ডাক্তার কোন বিষয়ের, বেছে নিন।' : 'ক্যাটাগরি বেছে নিন।' };
  if (type === 'market' || type === 'rent' || type === 'wholesale' || type === 'carrent' || type === 'agri') {
    if (!Number.isFinite(fields.price) || fields.price < 1 || fields.price > 100000000)
      return { error: type === 'rent' ? 'সঠিক মাসিক ভাড়া লিখুন।' : type === 'wholesale' ? 'সঠিক পাইকারি দাম লিখুন।' : type === 'carrent' ? 'সঠিক ভাড়া লিখুন।' : type === 'agri' ? 'সঠিক দাম লিখুন।' : 'সঠিক দাম লিখুন।' };
  } else if (fields.price < 0 || fields.price > 100000000) {
    return { error: 'সঠিক টাকার পরিমাণ লিখুন।' };
  }
  if (type === 'job' && fields.salaryMax && fields.price && fields.salaryMax < fields.price)
    return { error: 'সর্বোচ্চ বেতন সর্বনিম্ন বেতনের চেয়ে কম হতে পারে না।' };
  if (type === 'market' && !fields.condition) return { error: 'জিনিসের অবস্থা বেছে নিন।' };
  if (!fields.district) return { error: 'জেলা বেছে নিন।' };
  if (!fields.area && type !== 'requirement') return { error: type === 'doctor' ? 'চেম্বারের ঠিকানা লিখুন।' : 'এলাকা/ঠিকানা লিখুন।' };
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
    'PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImJuIj4KPGhlYWQ+CjxzY3JpcHQgYXN5bmMgc3JjPSJodHRwczovL3d3dy5nb29n' +
    'bGV0YWdtYW5hZ2VyLmNvbS9ndG0uanM/aWQ9R1RNLVRHMzI5MkZEIj48L3NjcmlwdD4KPHNjcmlwdD4KICB3aW5kb3cuZGF0YUxh' +
    'eWVyID0gd2luZG93LmRhdGFMYXllciB8fCBbXTsKICBmdW5jdGlvbiBndGFnKCl7ZGF0YUxheWVyLnB1c2goYXJndW1lbnRzKTt9' +
    'CiAgZ3RhZygnanMnLCBuZXcgRGF0ZSgpKTsKPC9zY3JpcHQ+CjxtZXRhIGNoYXJzZXQ9IlVURi04Ij4KPG1ldGEgbmFtZT0idmll' +
    'd3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xIj4KPHRpdGxlPkFwbmFyIFNoZWJhIOKA' +
    'lCDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Ka44KasIOCmuOCnh+CmrOCmviDgpo/gppUg4Kac4Ka+4Kav4Ka84KaX' +
    '4Ka+4Kav4Ka8PC90aXRsZT4KPG1ldGEgbmFtZT0iZGVzY3JpcHRpb24iIGNvbnRlbnQ9IkFwbmFyIFNoZWJhICjgpobgpqrgpqjg' +
    'pr7gprAg4Ka44KeH4Kas4Ka+KTog4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCnh+CmrOCmviDgpqrgp43gprLg' +
    'p43gpq/gpr7gpp/gpqvgprDgp43gpq7gpaQg4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+LCDgpqrgpr7gpofgppXgpr7gprDgpr8g' +
    '4Kas4Ka+4Kac4Ka+4KawLCDgppfgpr7gpqHgprzgpr8g4Kat4Ka+4Kah4Ka84Ka+LCDgppXgp4Pgprfgpr8g4Kas4Ka+4Kac4Ka+' +
    '4KawLCDgpprgpr7gppXgprDgpr8sIOCmoeCmvuCmleCnjeCmpOCmvuCmsCwg4Kau4Ka/4Ka44KeN4Kak4KeN4Kaw4Ka/LCDgpp/g' +
    'pr/gpongprbgpqgsIOCmsOCmleCnjeCmpOCmpuCmvuCmpOCmviwg4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cmr+CmvOCm' +
    'viwg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCwg4Kam4KeL4KaV4Ka+4KaoIOCmhuCmsCDgpqzgpr7gprjgpr4g4Kat' +
    '4Ka+4Kah4Ka84Ka+IOKAlCDgp6zgp6og4Kac4KeH4Kay4Ka+IOCmpeCnh+CmleCnhyDgpqvgp43gprDgpr/gpqTgp4cg4Kaq4KeL' +
    '4Ka44KeN4KafIOCmleCmsOCngeCmqCDgppMg4KaW4KeB4KaB4Kac4KeB4Kao4KWkIj4KPG1ldGEgbmFtZT0ia2V5d29yZHMiIGNv' +
    'bnRlbnQ9IkFwbmFyIFNoZWJhLCDgpobgpqrgpqjgpr7gprAg4Ka44KeH4Kas4Ka+LCBhcG5hcnNoZWJhLCDgpprgpr7gppXgprDg' +
    'pr8sIOCmoeCmvuCmleCnjeCmpOCmvuCmsCwg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+LCBibG9vZCBkb25vciwg4Ka54Ka+4Kaw' +
    '4Ka+4Kao4KeLIOCmquCmvuCmk+Cmr+CmvOCmviwg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCwg4Kas4Ka+4Ka44Ka+' +
    'IOCmreCmvuCmoeCmvOCmviwg4Kam4KeL4KaV4Ka+4KaoLCDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprYsIOCmleCnh+CmqOCmvuCm' +
    'rOCnh+CmmuCmviI+CjxtZXRhIG5hbWU9InJvYm90cyIgY29udGVudD0iaW5kZXgsIGZvbGxvdyI+CjxtZXRhIG5hbWU9Imdvb2ds' +
    'ZS1zaXRlLXZlcmlmaWNhdGlvbiIgY29udGVudD0id1ZnRlBHUXBoV1Q4UU9uRzI1UmJJNGhvdlNmYjg5eGVhVHY5b0dPc2tIdyIg' +
    'Lz4KPG1ldGEgbmFtZT0iZ29vZ2xlLXNpdGUtdmVyaWZpY2F0aW9uIiBjb250ZW50PSJ1RzY2T0Q4WV9OX3l3UnJQVlpjRkF3T1dv' +
    'U2ZqTVlNRUl4TlhONDFyRkVrIiAvPgo8bGluayByZWw9ImNhbm9uaWNhbCIgaHJlZj0iaHR0cHM6Ly9wdXJhdG9uYmF6YXJiZC5v' +
    'bnJlbmRlci5jb20vIj4KPG1ldGEgbmFtZT0idGhlbWUtY29sb3IiIGNvbnRlbnQ9IiMxNDUzMkQiPgo8bWV0YSBwcm9wZXJ0eT0i' +
    'b2c6dHlwZSIgY29udGVudD0id2Vic2l0ZSI+CjxtZXRhIHByb3BlcnR5PSJvZzpzaXRlX25hbWUiIGNvbnRlbnQ9IkFwbmFyIFNo' +
    'ZWJhIj4KPG1ldGEgcHJvcGVydHk9Im9nOmxvY2FsZSIgY29udGVudD0iYm5fQkQiPgo8bWV0YSBwcm9wZXJ0eT0ib2c6dGl0bGUi' +
    'IGNvbnRlbnQ9IkFwbmFyIFNoZWJhIOKAlCDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Ka44KasIOCmuOCnh+CmrOCm' +
    'viDgpo/gppUg4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8Ij4KPG1ldGEgcHJvcGVydHk9Im9nOmRlc2NyaXB0aW9uIiBjb250ZW50' +
    'PSLgppXgp4fgpqjgpr7gpqzgp4fgpprgpr4sIOCmquCmvuCmh+CmleCmvuCmsOCmvyDgpqzgpr7gppzgpr7gprAsIOCmmuCmvuCm' +
    'leCmsOCmvywg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqTgpqbgpr7gpqTgpr4sIOCmueCmvuCmsOCmvuCmqOCn' +
    'iy3gpqrgpr7gppPgpq/gprzgpr4sIOCmnOCmsOCngeCmsOCmvyDgpqjgpq7gp43gpqzgprAsIOCmpuCni+CmleCmvuCmqCDgpobg' +
    'prAg4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmviDigJQg4Kes4KeqIOCmnOCnh+CmsuCmviDgpqXgp4fgppXgp4cg4Kar4KeN' +
    '4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqgg4KaTIOCmluCngeCmgeCmnOCngeCmqOClpCI+CjxtZXRh' +
    'IHByb3BlcnR5PSJvZzp1cmwiIGNvbnRlbnQ9Imh0dHBzOi8vcHVyYXRvbmJhemFyYmQub25yZW5kZXIuY29tLyI+CjxtZXRhIHBy' +
    'b3BlcnR5PSJvZzppbWFnZSIgY29udGVudD0iaHR0cHM6Ly9wdXJhdG9uYmF6YXJiZC5vbnJlbmRlci5jb20vaW1nL2hlcm8uanBn' +
    'Ij4KPG1ldGEgcHJvcGVydHk9Im9nOmltYWdlOmFsdCIgY29udGVudD0iQXBuYXIgU2hlYmEg4oCUIOCmrOCmvuCmguCmsuCmvuCm' +
    'puCnh+CmtuCnh+CmsCDgprjgp4fgpqzgpr4g4Kaq4KeN4Kay4KeN4Kav4Ka+4Kaf4Kar4Kaw4KeN4KauIj4KPG1ldGEgbmFtZT0i' +
    'dHdpdHRlcjpjYXJkIiBjb250ZW50PSJzdW1tYXJ5X2xhcmdlX2ltYWdlIj4KPG1ldGEgbmFtZT0idHdpdHRlcjp0aXRsZSIgY29u' +
    'dGVudD0iQXBuYXIgU2hlYmEg4oCUIOCmuOCmrCDgprjgp4fgpqzgpr4g4KaP4KaVIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCI+' +
    'CjxtZXRhIG5hbWU9InR3aXR0ZXI6ZGVzY3JpcHRpb24iIGNvbnRlbnQ9IuCmleCnh+CmqOCmvuCmrOCnh+CmmuCmviwg4Kaa4Ka+' +
    '4KaV4Kaw4Ka/LCDgpqHgpr7gppXgp43gpqTgpr7gprAsIOCmsOCmleCnjeCmpOCmpuCmvuCmpOCmviwg4Ka54Ka+4Kaw4Ka+4Kao' +
    '4KeLLeCmquCmvuCmk+Cmr+CmvOCmviwg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCwg4Kam4KeL4KaV4Ka+4KaoLCDg' +
    'pqzgpr7gprjgpr4g4Kat4Ka+4Kah4Ka84Ka+IOKAlCDgpqvgp43gprDgpr/gpqTgp4cg4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCn' +
    'geCmqCDgppMg4KaW4KeB4KaB4Kac4KeB4Kao4KWkIj4KPG1ldGEgbmFtZT0idHdpdHRlcjppbWFnZSIgY29udGVudD0iaHR0cHM6' +
    'Ly9wdXJhdG9uYmF6YXJiZC5vbnJlbmRlci5jb20vaW1nL2hlcm8uanBnIj4KPGxpbmsgcmVsPSJpY29uIiB0eXBlPSJpbWFnZS9w' +
    'bmciIGhyZWY9Ii9pbWcvbG9nby5wbmc/dj0xOCI+CjxsaW5rIHJlbD0ibWFuaWZlc3QiIGhyZWY9Ii9tYW5pZmVzdC53ZWJtYW5p' +
    'ZmVzdCI+CjxtZXRhIG5hbWU9Im1vYmlsZS13ZWItYXBwLWNhcGFibGUiIGNvbnRlbnQ9InllcyI+CjxtZXRhIG5hbWU9ImFwcGxl' +
    'LW1vYmlsZS13ZWItYXBwLWNhcGFibGUiIGNvbnRlbnQ9InllcyI+CjxtZXRhIG5hbWU9ImFwcGxlLW1vYmlsZS13ZWItYXBwLXN0' +
    'YXR1cy1iYXItc3R5bGUiIGNvbnRlbnQ9ImRlZmF1bHQiPgo8bWV0YSBuYW1lPSJhcHBsZS1tb2JpbGUtd2ViLWFwcC10aXRsZSIg' +
    'Y29udGVudD0iQXBuYXIgU2hlYmEiPgo8bGluayByZWw9ImFwcGxlLXRvdWNoLWljb24iIGhyZWY9Ii9pbWcvbG9nby5wbmc/dj0x' +
    'OCI+CjxsaW5rIHJlbD0icHJlbG9hZCIgYXM9ImltYWdlIiBocmVmPSIvaW1nL2hlcm8uanBnIj4KPGxpbmsgcmVsPSJwcmVjb25u' +
    'ZWN0IiBocmVmPSJodHRwczovL2ZvbnRzLmdvb2dsZWFwaXMuY29tIj4KPGxpbmsgcmVsPSJwcmVjb25uZWN0IiBocmVmPSJodHRw' +
    'czovL2ZvbnRzLmdzdGF0aWMuY29tIiBjcm9zc29yaWdpbj4KPGxpbmsgcmVsPSJzdHlsZXNoZWV0IiBocmVmPSJodHRwczovL2Zv' +
    'bnRzLmdvb2dsZWFwaXMuY29tL2NzczI/ZmFtaWx5PUhpbmQrU2lsaWd1cmk6d2dodEA1MDA7NjAwOzcwMCZmYW1pbHk9UGx1cytK' +
    'YWthcnRhK1NhbnM6d2dodEA2MDA7NzAwOzgwMCZkaXNwbGF5PXN3YXAiPgo8bGluayByZWw9InN0eWxlc2hlZXQiIGhyZWY9Ii9z' +
    'dHlsZS5jc3M/dj0yMSI+CjxzY3JpcHQgdHlwZT0iYXBwbGljYXRpb24vbGQranNvbiI+CnsiQGNvbnRleHQiOiJodHRwczovL3Nj' +
    'aGVtYS5vcmciLCJAdHlwZSI6IldlYlNpdGUiLCJuYW1lIjoiQXBuYXIgU2hlYmEiLCJhbHRlcm5hdGVOYW1lIjoi4KaG4Kaq4Kao' +
    '4Ka+4KawIOCmuOCnh+CmrOCmviIsInVybCI6Imh0dHBzOi8vcHVyYXRvbmJhemFyYmQub25yZW5kZXIuY29tLyIsImluTGFuZ3Vh' +
    'Z2UiOiJibi1CRCIsImRlc2NyaXB0aW9uIjoi4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCnh+CmrOCmviDgpqrg' +
    'p43gprLgp43gpq/gpr7gpp/gpqvgprDgp43gpq46IOCmruCmvuCmsOCnjeCmleCnh+Cmnywg4Kaa4Ka+4KaV4Kaw4Ka/LCDgpqHg' +
    'pr7gppXgp43gpqTgpr7gprAsIOCmsOCmleCnjeCmpOCmpuCmvuCmpOCmviwg4Ka54Ka+4Kaw4Ka+4Kao4KeLLeCmquCmvuCmk+Cm' +
    'r+CmvOCmviwg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCwg4Kas4KeN4Kav4Kas4Ka44Ka+LCDgpqzgpr7gprjgpr4g' +
    '4Kat4Ka+4Kah4Ka84Ka+4KWkIiwicG90ZW50aWFsQWN0aW9uIjp7IkB0eXBlIjoiU2VhcmNoQWN0aW9uIiwidGFyZ2V0IjoiaHR0' +
    'cHM6Ly9wdXJhdG9uYmF6YXJiZC5vbnJlbmRlci5jb20vP3E9e3NlYXJjaF90ZXJtX3N0cmluZ30iLCJxdWVyeS1pbnB1dCI6InJl' +
    'cXVpcmVkIG5hbWU9c2VhcmNoX3Rlcm1fc3RyaW5nIn19Cjwvc2NyaXB0Pgo8L2hlYWQ+Cjxib2R5Pgo8YSBjbGFzcz0ic2tpcC1s' +
    'aW5rIiBocmVmPSIjYWRzIj7gprLgpr/gprjgp43gpp/gpr/gpoLgpq/gprzgp4cg4Kav4Ka+4KaoPC9hPgoKPGhlYWRlciBjbGFz' +
    'cz0idG9wYmFyIj4KICA8YSBjbGFzcz0iYnJhbmQiIGhyZWY9Ii8iIGFyaWEtbGFiZWw9IkFwbmFyIFNoZWJhIOKAlCDgprngp4vg' +
    'pq4iPgogICAgPGltZyBzcmM9Ii9pbWcvbG9nby5wbmc/dj0xOCIgYWx0PSJBcG5hciBTaGViYSDgprLgp4vgppfgp4siIHdpZHRo' +
    'PSI0NCIgaGVpZ2h0PSI0NCI+CiAgICA8c3BhbiBjbGFzcz0iYnJhbmQtdGV4dCI+QXBuYXIgU2hlYmE8c21hbGw+4Kas4Ka+4KaC' +
    '4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCmrCDgprjgp4fgpqzgpr4g4KaP4KaVIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvDwv' +
    'c21hbGw+PC9zcGFuPgogIDwvYT4KICA8ZGl2IGNsYXNzPSJ0b3BiYXItYWN0aW9ucyI+CiAgICA8YnV0dG9uIGlkPSJmYXZCdG4i' +
    'IGNsYXNzPSJidG4gYnRuLWdob3N0IiB0eXBlPSJidXR0b24iIGFyaWEtcHJlc3NlZD0iZmFsc2UiPgogICAgICA8c3ZnIHZpZXdC' +
    'b3g9IjAgMCAyNCAyNCIgd2lkdGg9IjE5IiBoZWlnaHQ9IjE5IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBhdGggZmlsbD0iY3VycmVu' +
    'dENvbG9yIiBkPSJNMTIgMjFzLTcuNS00LjYtMTAtOS4zQy40IDguNiAyLjMgNSA1LjcgNWMyIDAgMy40IDEuMSA0LjMgMi40aDRj' +
    'LjktMS4zIDIuMy0yLjQgNC4zLTIuNCAzLjQgMCA1LjMgMy42IDMuNyA2LjdDMTkuNSAxNi40IDEyIDIxIDEyIDIxWiIgdHJhbnNm' +
    'b3JtPSJzY2FsZSguOTIpIHRyYW5zbGF0ZSgxLDApIi8+PC9zdmc+CiAgICAgIDxzcGFuIGNsYXNzPSJmYXYtbGFiZWwiPuCmquCm' +
    'm+CmqOCnjeCmpuCnh+CmsDwvc3Bhbj48c3BhbiBpZD0iZmF2Q291bnQiIGNsYXNzPSJmYXYtY291bnQiIGhpZGRlbj7gp6Y8L3Nw' +
    'YW4+PHNwYW4gaWQ9ImZhdkRyb3AiIGNsYXNzPSJmYXYtZHJvcCIgaGlkZGVuPjwvc3Bhbj4KICAgIDwvYnV0dG9uPgogICAgPGJ1' +
    'dHRvbiBpZD0iYXV0aEJ0biIgY2xhc3M9ImJ0biBidG4tZ2hvc3QiIHR5cGU9ImJ1dHRvbiI+TG9naW48L2J1dHRvbj4KICAgIDxi' +
    'dXR0b24gaWQ9InBvc3RCdG4iIGNsYXNzPSJidG4gYnRuLXJlZCIgdHlwZT0iYnV0dG9uIj4rIOCmquCni+CmuOCnjeCmnyDgppXg' +
    'prDgp4Hgpqg8L2J1dHRvbj4KICA8L2Rpdj4KPC9oZWFkZXI+CgoKPHNlY3Rpb24gY2xhc3M9Imhlcm8iPgogIDxpbWcgY2xhc3M9' +
    'Imhlcm8tY292ZXIiIHNyYz0iL2ltZy9oZXJvLmpwZyIgYWx0PSLgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Ka44KeH' +
    '4Kas4Ka+IOCmkyDgppXgp4fgpqjgpr7gpqzgp4fgpprgpr4iIGZldGNocHJpb3JpdHk9ImhpZ2giPgogIDxkaXYgY2xhc3M9Imhl' +
    'cm8tdGV4dCI+CiAgICA8aDE+4Kas4Ka+4KaC4Kay4Ka+4Kam4KeH4Ka24KeH4KawIOCmuOCmrCDgprjgp4fgpqzgpr4sPGJyPuCm' +
    'j+CmlSDgppzgpr7gpq/gprzgppfgpr7gpq/gprw8L2gxPgogICAgPHA+PHN0cm9uZz7gpq7gpr7gprDgp43gppXgp4fgpp8g4Kas' +
    '4Ka/4Kat4Ka+4KaX4KeHPC9zdHJvbmc+IOCmleCnh+CmqOCmvuCmrOCnh+CmmuCmviwg4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCm' +
    'rOCmvuCmnOCmvuCmsCwg4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCmoeCmvOCmviDgppMg4KaV4KeD4Ka34Ka/IOCmrOCmvuCmnOCm' +
    'vuCmsCwgPHN0cm9uZz7gprjgp4fgpqzgpr4g4Kas4Ka/4Kat4Ka+4KaX4KeHPC9zdHJvbmc+IOCmmuCmvuCmleCmsOCmvywg4Kah' +
    '4Ka+4KaV4KeN4Kak4Ka+4KawLCDgpq7gpr/gprjgp43gpqTgp43gprDgpr8sIOCmn+Cmv+CmieCmtuCmqCwg4Kas4Ka+4Ka44Ka+' +
    'IOCmreCmvuCmoeCmvOCmviDgppMg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+IOKAlCA8c3Ryb25nPuCmuOCmruCnjeCmquCnguCm' +
    'sOCnjeCmoyDgpqvgp43gprDgpr/gpqTgp4c8L3N0cm9uZz4g4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqCwg4Kes4KeqIOCm' +
    'nOCnh+CmsuCmviDgpqXgp4fgppXgp4cg4KaW4KeB4KaB4Kac4KeB4Kao4KWkPC9wPgogICAgPGZvcm0gaWQ9Imhlcm9TZWFyY2gi' +
    'IGNsYXNzPSJoZXJvLXNlYXJjaCIgcm9sZT0ic2VhcmNoIj4KICAgICAgPGxhYmVsIGNsYXNzPSJzci1vbmx5IiBmb3I9InEiPuCm' +
    'leCngCDgppbgp4HgpoHgppzgppvgp4fgpqg/PC9sYWJlbD4KICAgICAgPGlucHV0IGlkPSJxIiB0eXBlPSJzZWFyY2giIHBsYWNl' +
    'aG9sZGVyPSLgppXgp4Ag4KaW4KeB4KaB4Kac4Kab4KeH4KaoPyDgpq7gp4vgpqzgpr7gpofgprIsIOCmmuCmvuCmleCmsOCmvywg' +
    '4Kah4Ka+4KaV4KeN4Kak4Ka+4KawLCDgprDgppXgp43gpqQsIOCmrOCmvuCmuOCmvuKApiIgYXV0b2NvbXBsZXRlPSJvZmYiIGVu' +
    'dGVya2V5aGludD0ic2VhcmNoIiBsaXN0PSJzZWFyY2hTdWdnZXN0aW9ucyI+CiAgICAgIDxkYXRhbGlzdCBpZD0ic2VhcmNoU3Vn' +
    'Z2VzdGlvbnMiPjwvZGF0YWxpc3Q+CiAgICAgIDxsYWJlbCBjbGFzcz0ic3Itb25seSIgZm9yPSJoZXJvRGlzdHJpY3QiPuCmnOCn' +
    'h+CmsuCmviDgpqzgpr7gppvgp4Hgpqg8L2xhYmVsPgogICAgICA8c2VsZWN0IGlkPSJoZXJvRGlzdHJpY3QiIGNsYXNzPSJoZXJv' +
    'LWRpc3RyaWN0IiBhcmlhLWxhYmVsPSLgppzgp4fgprLgpr4g4Kas4Ka+4Kab4KeB4KaoIj48b3B0aW9uIHZhbHVlPSIiPuCmuOCm' +
    'rCDgppzgp4fgprLgpr48L29wdGlvbj48L3NlbGVjdD4KICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1yZWQiIHR5cGU9InN1' +
    'Ym1pdCI+4KaW4KeB4KaB4Kac4KeB4KaoPC9idXR0b24+CiAgICA8L2Zvcm0+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xh' +
    'c3M9Im5lYXJieS1oZXJvIiBpZD0ibmVhcmJ5SGVyb0J0biIgYXJpYS1wcmVzc2VkPSJmYWxzZSI+8J+TjSDgpobgprbgp4fgpqrg' +
    'pr7gprbgp4fgprAg4Ka44KeH4Kas4Ka+IOCmluCngeCmgeCmnOCngeCmqDwvYnV0dG9uPgogICAgPGRpdiBjbGFzcz0iaGVyby10' +
    'cnVzdCIgYXJpYS1sYWJlbD0i4Ka44KeB4Kas4Ka/4Kan4Ka+Ij4KICAgICAgPHNwYW4+4pyTIOCmquCni+CmuOCnjeCmnyDgpqvg' +
    'p43gprDgpr88L3NwYW4+PHNwYW4+4pyTIOCnrOCnqiDgppzgp4fgprLgpr48L3NwYW4+PHNwYW4+4pyTIOCmuOCmsOCmvuCmuOCm' +
    'sOCmvyDgppXgprIv4Ka54KeL4Kav4Ka84Ka+4Kaf4Ka44KaF4KeN4Kav4Ka+4KaqPC9zcGFuPgogICAgPC9kaXY+CiAgPC9kaXY+' +
    'Cjwvc2VjdGlvbj4KCjxzZWN0aW9uIGNsYXNzPSJzZXJ2aWNlcyIgYXJpYS1sYWJlbGxlZGJ5PSJzZXJ2aWNlc1RpdGxlIj4KICA8' +
    'aDIgaWQ9InNlcnZpY2VzVGl0bGUiPuCmpuCngeCmhyDgpqzgpr/gpq3gpr7gppfgp4cg4Ka44Kas4KaV4Ka/4Kab4KeBPC9oMj4K' +
    'ICA8cCBjbGFzcz0iZGl2aXNpb24taW50cm8iPuCmleCnh+CmqOCmvuCmrOCnh+CmmuCmvuCmsCDgppzgpqjgp43gpq8gPHN0cm9u' +
    'Zz7gpq7gpr7gprDgp43gppXgp4fgpp8g4Kas4Ka/4Kat4Ka+4KaXPC9zdHJvbmc+LCDgpobgprAg4Kam4Kaw4KaV4Ka+4Kaw4Ka/' +
    'IOCmleCmvuCmnOCnh+CmsCDgppzgpqjgp43gpq8gPHN0cm9uZz7gprjgp4fgpqzgpr4g4Kas4Ka/4Kat4Ka+4KaXPC9zdHJvbmc+' +
    'IOKAlCDgpq/gp4fgppbgpr7gpqjgp4cg4Kam4Kaw4KaV4Ka+4KawLCDgprjgp4fgppbgpr7gpqjgp4cg4Kaf4KeN4Kav4Ka+4Kaq' +
    'IOCmleCmsOCngeCmqOClpDwvcD4KICA8ZGl2IGNsYXNzPSJkaXZpc2lvbi1ncmlkIj4KICAgIDxkaXYgY2xhc3M9ImRpdmlzaW9u' +
    'IGRpdmlzaW9uLW1hcmtldCIgaWQ9Im1hcmtldERpdmlzaW9uIj4KICAgICAgPGRpdiBjbGFzcz0iZGl2aXNpb24taGVhZCI+CiAg' +
    'ICAgICAgPHNwYW4gY2xhc3M9ImRpdmlzaW9uLWljb24iIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn5uSPC9zcGFuPgogICAgICAgIDxk' +
    'aXY+PGgzPuCmruCmvuCmsOCnjeCmleCnh+CmnyDgpqzgpr/gpq3gpr7gppc8L2gzPjxwPuCmleCnh+CmqOCmvuCmrOCnh+CmmuCm' +
    'viDCtyDgpqrgpr7gpofgppXgpr7gprDgpr8gwrcg4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCmoeCmvOCmviDCtyDgppXgp4Pgprfg' +
    'pr8gwrcg4Kam4KeL4KaV4Ka+4KaoPC9wPjwvZGl2PgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0ic2VydmljZS1ncmlk' +
    'IGRpdmlzaW9uLXRpbGVzIj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZp' +
    'Y2U9Im1hcmtldCI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIwIDAgNjQgNjQiIGFyaWEtaGlkZGVu' +
    'PSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1NyIgcng9IjE5IiByeT0iMy41IiBmaWxsPSIjMGYyYTFlIiBvcGFjaXR5PSIu' +
    'MTQiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImltIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0' +
    'PSIwIiBzdG9wLWNvbG9yPSIjZmRiYTc0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZWE1ODBjIi8+PC9saW5lYXJH' +
    'cmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTIyIDI0di00YTEwIDEwIDAgMCAxIDIwIDB2NCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIj' +
    'N2MyZDEyIiBzdHJva2Utd2lkdGg9IjQiLz48cGF0aCBkPSJNMTMgMjJoMzRsNCAzNEgxN3oiIGZpbGw9InVybCgjaW0pIi8+PHBh' +
    'dGggZD0iTTQ3IDIybDctNi0xIDQwaC0yeiIgZmlsbD0iI2MyNDEwYyIvPjxwYXRoIGQ9Ik0xMyAyMmw3LTZoMjdsLTcgNnoiIGZp' +
    'bGw9IiNmZGUwNDciLz48ZWxsaXBzZSBjeD0iMjUiIGN5PSIzMyIgcng9IjkiIHJ5PSIzLjUiIGZpbGw9IiNmZmYiIG9wYWNpdHk9' +
    'Ii40Ii8+PGNpcmNsZSBjeD0iMjUiIGN5PSIzOCIgcj0iMi42IiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iNDAiIGN5PSIzOCIg' +
    'cj0iMi42IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTI1IDQ0cTcuNSA2IDE1IDAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRo' +
    'PSIzIiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNOCA4bDEuOCA0LjJMMTQgMTRsLTQuMiAx' +
    'LjhMOCAyMGwtMS44LTQuMkwyIDE0bDQuMi0xLjh6IiBmaWxsPSIjZmJiZjI0Ii8+PHBhdGggZD0iTTU1IDRsMS40IDMuNEw2MCA5' +
    'bC0zLjYgMS42TDU1IDE0bC0xLjQtMy40TDUwIDlsMy42LTEuNnoiIGZpbGw9IiNmOTczMTYiLz48L3N2Zz48L3NwYW4+PHNwYW4g' +
    'Y2xhc3M9InNlcnZpY2UtbGFiZWwiPuCmleCnh+CmqOCmvuCmrOCnh+CmmuCmvjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1z' +
    'dWIiPuCmruCmvuCmsOCnjeCmleCnh+Cmnzwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0i' +
    'c2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9Indob2xlc2FsZSI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3' +
    'Qm94PSIwIDAgNjQgNjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1NyIgcng9IjE5IiByeT0iMy41' +
    'IiBmaWxsPSIjMGYyYTFlIiBvcGFjaXR5PSIuMTQiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Iml3IiB4MT0iMCIgeTE9IjAi' +
    'IHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmRlMDQ3Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9w' +
    'LWNvbG9yPSIjZDlhNDQxIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PGcgc3Ryb2tlPSIjOTI2MDBmIiBzdHJva2Utd2lkdGg9' +
    'IjEuNCI+PHBhdGggZD0iTTQgMzRsMTMtNyAxMyA3LTEzIDd6IiBmaWxsPSIjZmRlMDQ3Ii8+PHBhdGggZD0iTTQgMzRsMTMgN3Yx' +
    'NUw0IDQ5eiIgZmlsbD0idXJsKCNpdykiLz48cGF0aCBkPSJNMzAgMzRsLTEzIDd2MTVsMTMtN3oiIGZpbGw9IiNiNDc4MjgiLz48' +
    'cGF0aCBkPSJNMzQgMzRsMTMtNyAxMyA3LTEzIDd6IiBmaWxsPSIjZmVmMDhhIi8+PHBhdGggZD0iTTM0IDM0bDEzIDd2MTVsLTEz' +
    'LTd6IiBmaWxsPSIjZjVjNTVhIi8+PHBhdGggZD0iTTYwIDM0bC0xMyA3djE1bDEzLTd6IiBmaWxsPSIjY2E4YTA0Ii8+PHBhdGgg' +
    'ZD0iTTE5IDE1bDEzLTcgMTMgNy0xMyA3eiIgZmlsbD0iI2ZkZTA0NyIvPjxwYXRoIGQ9Ik0xOSAxNWwxMyA3djE1bC0xMy03eiIg' +
    'ZmlsbD0idXJsKCNpdykiLz48cGF0aCBkPSJNNDUgMTVsLTEzIDd2MTVsMTMtN3oiIGZpbGw9IiNkOTc3MDYiLz48L2c+PHBhdGgg' +
    'ZD0iTTMyIDh2MjlNMTcgMjd2MjlNNDcgMjd2MjkiIHN0cm9rZT0iIzkyNjAwZiIgc3Ryb2tlLXdpZHRoPSIyLjQiLz48cGF0aCBk' +
    'PSJNNTUgM2wxLjQgMy40TDYwIDhsLTMuNiAxLjZMNTUgMTNsLTEuNC0zLjRMNTAgOGwzLjYtMS42eiIgZmlsbD0iI2ZiYmYyNCIv' +
    'Pjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmvuCmnOCm' +
    'vuCmsDwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmueCni+CmsuCmuOCnh+CmsiDgpq7gpr7gprI8L3NwYW4+PC9i' +
    'dXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJjYXIiPjxz' +
    'cGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDY0IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlw' +
    'c2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIgcnk9IjMuNSIgZmlsbD0iIzBmMmExZSIgb3BhY2l0eT0iLjE0Ii8+PGRlZnM+PGxp' +
    'bmVhckdyYWRpZW50IGlkPSJpYyIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xv' +
    'cj0iIzkzYzVmZCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzNiODJmNiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZz' +
    'PjxwYXRoIGQ9Ik03IDM5bDQtMTFhNCA0IDAgMCAxIDQtM2g0bDUtOWE0IDQgMCAwIDEgMy41LTJoMTFBNCA0IDAgMCAxIDQyIDE2' +
    'bDYgOWg0YTQgNCAwIDAgMSA0IDNsMiAxMXoiIGZpbGw9InVybCgjaWMpIi8+PHBhdGggZD0iTTIwIDI1bDQtN2g2djd6TTMzIDI1' +
    'di03aDVsNCA3eiIgZmlsbD0iI2RiZWFmZSIvPjxlbGxpcHNlIGN4PSIyMSIgY3k9IjIxIiByeD0iNyIgcnk9IjIuNCIgZmlsbD0i' +
    'I2ZmZiIgb3BhY2l0eT0iLjQ1Ii8+PHJlY3QgeD0iNiIgeT0iMzciIHdpZHRoPSI1MiIgaGVpZ2h0PSI5IiByeD0iNC41IiBmaWxs' +
    'PSIjMjU2M2ViIi8+PGNpcmNsZSBjeD0iMTciIGN5PSI0NyIgcj0iNyIgZmlsbD0iIzFmMjkzNyIvPjxjaXJjbGUgY3g9IjQ3IiBj' +
    'eT0iNDciIHI9IjciIGZpbGw9IiMxZjI5MzciLz48Y2lyY2xlIGN4PSIxNyIgY3k9IjQ3IiByPSIzLjIiIGZpbGw9IiNlMmU4ZjAi' +
    'Lz48Y2lyY2xlIGN4PSI0NyIgY3k9IjQ3IiByPSIzLjIiIGZpbGw9IiNlMmU4ZjAiLz48Y2lyY2xlIGN4PSI1MyIgY3k9IjM0IiBy' +
    'PSIyLjYiIGZpbGw9IiNmZWYwOGEiLz48Y2lyY2xlIGN4PSIxMSIgY3k9IjM0IiByPSIyLjIiIGZpbGw9IiNmZWNhY2EiLz48L3N2' +
    'Zz48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2UtbGFiZWwiPuCml+CmvuCmoeCmvOCmvzwvc3Bhbj48c3BhbiBjbGFzcz0ic2Vy' +
    'dmljZS1zdWIiPuCmrOCmvuCmh+CmlS/gppfgpr7gpqHgprzgpr88L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1' +
    'dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJidXNpbmVzcyI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNv' +
    'biI+PHN2ZyB2aWV3Qm94PSIwIDAgNjQgNjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1NyIgcng9' +
    'IjE5IiByeT0iMy41IiBmaWxsPSIjMGYyYTFlIiBvcGFjaXR5PSIuMTQiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImliIiB4' +
    'MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNWVlYWQ0Ii8+PHN0b3Agb2Zm' +
    'c2V0PSIxIiBzdG9wLWNvbG9yPSIjMGQ5NDg4Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3QgeD0iMTIiIHk9IjMwIiB3' +
    'aWR0aD0iNDAiIGhlaWdodD0iMjYiIHJ4PSIzIiBmaWxsPSIjZmZmYmViIi8+PHBhdGggZD0iTTggMTVoNDhsMyAxM2E2IDYgMCAw' +
    'IDEtMTIgMCA2IDYgMCAwIDEtMTIgMCA2IDYgMCAwIDEtMTIgMCA2IDYgMCAwIDEtMTIgMCA2IDYgMCAwIDEtMy0xM3oiIGZpbGw9' +
    'InVybCgjaWIpIi8+PHBhdGggZD0iTTIwIDE1bC0yIDEzTTMyIDE1djEzTTQ0IDE1bDIgMTMiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tl' +
    'LXdpZHRoPSI1IiBvcGFjaXR5PSIuODUiLz48cmVjdCB4PSIyNSIgeT0iNDAiIHdpZHRoPSIxNCIgaGVpZ2h0PSIxNiIgcng9IjIi' +
    'IGZpbGw9IiM5MjQwMGUiLz48Y2lyY2xlIGN4PSIzNiIgY3k9IjQ4IiByPSIxLjgiIGZpbGw9IiNmYmJmMjQiLz48cmVjdCB4PSIx' +
    'NSIgeT0iMzciIHdpZHRoPSI4IiBoZWlnaHQ9IjEwIiBmaWxsPSIjYmFlNmZkIi8+PHJlY3QgeD0iNDEiIHk9IjM3IiB3aWR0aD0i' +
    'OCIgaGVpZ2h0PSIxMCIgZmlsbD0iI2JhZTZmZCIvPjxyZWN0IHg9IjE5IiB5PSIyIiB3aWR0aD0iMjYiIGhlaWdodD0iMTEiIHJ4' +
    'PSI0IiBmaWxsPSIjZGMyNjI2Ii8+PHRleHQgeD0iMzIiIHk9IjEwLjUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0i' +
    'OCIgZm9udC13ZWlnaHQ9IjcwMCIgZmlsbD0iI2ZmZiI+4Kam4KeL4KaV4Ka+4KaoPC90ZXh0Pjwvc3ZnPjwvc3Bhbj48c3BhbiBj' +
    'bGFzcz0ic2VydmljZS1sYWJlbCI+4Kas4KeN4Kav4Kas4Ka44Ka+L+CmpuCni+CmleCmvuCmqDwvc3Bhbj48c3BhbiBjbGFzcz0i' +
    'c2VydmljZS1zdWIiPuCmpOCmvuCmsuCmv+CmleCmvjwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBj' +
    'bGFzcz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9ImNhcnJlbnQiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcg' +
    'dmlld0JveD0iMCAwIDY0IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlwc2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIgcnk9' +
    'IjMuNSIgZmlsbD0iIzBmMmExZSIgb3BhY2l0eT0iLjE0Ii8+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpciIgeDE9IjAiIHkx' +
    'PSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzdkZDNmYyIvPjxzdG9wIG9mZnNldD0iMSIg' +
    'c3RvcC1jb2xvcj0iIzBlYTVlOSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik03IDM5bDQtMTFhNCA0IDAgMCAx' +
    'IDQtM2g0bDUtOWE0IDQgMCAwIDEgMy41LTJoMTFBNCA0IDAgMCAxIDQyIDE2bDYgOWg0YTQgNCAwIDAgMSA0IDNsMiAxMXoiIGZp' +
    'bGw9InVybCgjaXIpIi8+PHBhdGggZD0iTTIwIDI1bDQtN2g2djd6TTMzIDI1di03aDVsNCA3eiIgZmlsbD0iI2RiZWFmZSIvPjxl' +
    'bGxpcHNlIGN4PSIyMSIgY3k9IjIxIiByeD0iNyIgcnk9IjIuNCIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iLjQ1Ii8+PHJlY3QgeD0i' +
    'NiIgeT0iMzciIHdpZHRoPSI1MiIgaGVpZ2h0PSI5IiByeD0iNC41IiBmaWxsPSIjMDI4NGM3Ii8+PGNpcmNsZSBjeD0iMTciIGN5' +
    'PSI0NyIgcj0iNyIgZmlsbD0iIzFmMjkzNyIvPjxjaXJjbGUgY3g9IjQ3IiBjeT0iNDciIHI9IjciIGZpbGw9IiMxZjI5MzciLz48' +
    'Y2lyY2xlIGN4PSIxNyIgY3k9IjQ3IiByPSIzLjIiIGZpbGw9IiNlMmU4ZjAiLz48Y2lyY2xlIGN4PSI0NyIgY3k9IjQ3IiByPSIz' +
    'LjIiIGZpbGw9IiNlMmU4ZjAiLz48Y2lyY2xlIGN4PSI1MyIgY3k9IjM0IiByPSIyLjYiIGZpbGw9IiNmZWYwOGEiLz48Y2lyY2xl' +
    'IGN4PSIxMSIgY3k9IjM0IiByPSIyLjIiIGZpbGw9IiNmZWNhY2EiLz48Y2lyY2xlIGN4PSI1MSIgY3k9IjEzIiByPSIxMCIgZmls' +
    'bD0iI2Y1OWUwYiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNSIvPjx0ZXh0IHg9IjUxIiB5PSIxOSIgdGV4dC1hbmNo' +
    'b3I9Im1pZGRsZSIgZm9udC1zaXplPSIxNSIgZm9udC13ZWlnaHQ9IjgwMCIgZmlsbD0iI2ZmZiI+KzwvdGV4dD48Y2lyY2xlIGN4' +
    'PSIxMSIgY3k9IjExIiByPSI2IiBmaWxsPSJub25lIiBzdHJva2U9IiNkOTc3MDYiIHN0cm9rZS13aWR0aD0iMy41Ii8+PHBhdGgg' +
    'ZD0iTTE1IDE1bDkgOU0yMCAyMGw1LTQiIHN0cm9rZT0iI2Q5NzcwNiIgc3Ryb2tlLXdpZHRoPSIzLjUiIHN0cm9rZS1saW5lY2Fw' +
    'PSJyb3VuZCIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCm' +
    'oeCmvOCmvjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmoeCnjeCmsOCmvuCmh+CmreCmvuCmsOCmuOCmuTwvc3Bh' +
    'bj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9ImFn' +
    'cmkiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDY0IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+' +
    'PGVsbGlwc2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIgcnk9IjMuNSIgZmlsbD0iIzBmMmExZSIgb3BhY2l0eT0iLjE0Ii8+PGRl' +
    'ZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3Rv' +
    'cC1jb2xvcj0iIzg2ZWZhYyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzIyYzU1ZSIvPjwvbGluZWFyR3JhZGllbnQ+' +
    'PC9kZWZzPjxjaXJjbGUgY3g9IjUwIiBjeT0iMTMiIHI9IjkiIGZpbGw9IiNmYmJmMjQiLz48ZWxsaXBzZSBjeD0iNDYiIGN5PSI5' +
    'IiByeD0iNCIgcnk9IjIiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii42Ii8+PHBhdGggZD0iTTUgNTZsMTAtMTZoMzRsMTAgMTZ6IiBm' +
    'aWxsPSIjYTE2MjA3Ii8+PHBhdGggZD0iTTE1IDQwaDM0bDQgNkgxMXoiIGZpbGw9IiNjYThhMDQiLz48ZyBzdHJva2U9IiMxNmEz' +
    'NGEiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTYgNDRWMjJNMjYgNDRWMThNMzYg' +
    'NDRWMjJNNDYgNDRWMTgiLz48L2c+PGcgZmlsbD0idXJsKCNpYSkiPjxlbGxpcHNlIGN4PSIxMSIgY3k9IjI0IiByeD0iNyIgcnk9' +
    'IjQiIHRyYW5zZm9ybT0icm90YXRlKC0yNSAxMSAyNCkiLz48ZWxsaXBzZSBjeD0iMjEiIGN5PSIyNCIgcng9IjciIHJ5PSI0IiB0' +
    'cmFuc2Zvcm09InJvdGF0ZSgyNSAyMSAyNCkiLz48ZWxsaXBzZSBjeD0iMjEiIGN5PSIxOCIgcng9IjciIHJ5PSI0IiB0cmFuc2Zv' +
    'cm09InJvdGF0ZSgtMjUgMjEgMTgpIi8+PGVsbGlwc2UgY3g9IjMxIiBjeT0iMTgiIHJ4PSI3IiByeT0iNCIgdHJhbnNmb3JtPSJy' +
    'b3RhdGUoMjUgMzEgMTgpIi8+PGVsbGlwc2UgY3g9IjMxIiBjeT0iMjQiIHJ4PSI3IiByeT0iNCIgdHJhbnNmb3JtPSJyb3RhdGUo' +
    'LTI1IDMxIDI0KSIvPjxlbGxpcHNlIGN4PSI0MSIgY3k9IjI0IiByeD0iNyIgcnk9IjQiIHRyYW5zZm9ybT0icm90YXRlKDI1IDQx' +
    'IDI0KSIvPjxlbGxpcHNlIGN4PSI0MSIgY3k9IjE4IiByeD0iNyIgcnk9IjQiIHRyYW5zZm9ybT0icm90YXRlKC0yNSA0MSAxOCki' +
    'Lz48ZWxsaXBzZSBjeD0iNTEiIGN5PSIxOCIgcng9IjciIHJ5PSI0IiB0cmFuc2Zvcm09InJvdGF0ZSgyNSA1MSAxOCkiLz48L2c+' +
    'PC9zdmc+PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWxhYmVsIj7gppXgp4Pgprfgpr8g4Kas4Ka+4Kac4Ka+4KawPC9zcGFu' +
    'PjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1YiI+4Kar4Ka44KayIOCmleCmv+CmqOCngeCmqDwvc3Bhbj48L2J1dHRvbj4KICAgICAg' +
    'PC9kaXY+CiAgICA8L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImRpdmlzaW9uIGRpdmlzaW9uLXNlcnZpY2UiIGlkPSJzZXJ2aWNlRGl2' +
    'aXNpb24iPgogICAgICA8ZGl2IGNsYXNzPSJkaXZpc2lvbi1oZWFkIj4KICAgICAgICA8c3BhbiBjbGFzcz0iZGl2aXNpb24taWNv' +
    'biIgYXJpYS1oaWRkZW49InRydWUiPvCfpJ08L3NwYW4+CiAgICAgICAgPGRpdj48aDM+4Ka44KeH4Kas4Ka+IOCmrOCmv+CmreCm' +
    'vuCmlzwvaDM+PHA+4Kaa4Ka+4KaV4Kaw4Ka/IMK3IOCmoeCmvuCmleCnjeCmpOCmvuCmsCDCtyDgpq7gpr/gprjgp43gpqTgp43g' +
    'prDgpr8gwrcg4Kaf4Ka/4KaJ4Ka24KaoIMK3IOCmrOCmvuCmuOCmviDCtyDgprDgppXgp43gpqQ8L3A+PC9kaXY+CiAgICAgIDwv' +
    'ZGl2PgogICAgICA8ZGl2IGNsYXNzPSJzZXJ2aWNlLWdyaWQgZGl2aXNpb24tdGlsZXMiPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0' +
    'b24iIGNsYXNzPSJzZXJ2aWNlLXRpbGUiIGRhdGEtc2VydmljZT0iam9iIj48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3Zn' +
    'IHZpZXdCb3g9IjAgMCA2NCA2NCIgYXJpYS1oaWRkZW49InRydWUiPjxlbGxpcHNlIGN4PSIzMiIgY3k9IjU3IiByeD0iMTkiIHJ5' +
    'PSIzLjUiIGZpbGw9IiMwZjJhMWUiIG9wYWNpdHk9Ii4xNCIvPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaWoiIHgxPSIwIiB5' +
    'MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNhNWI0ZmMiLz48c3RvcCBvZmZzZXQ9IjEi' +
    'IHN0b3AtY29sb3I9IiM0MzM4Y2EiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cGF0aCBkPSJNMTggMjJ2LTRhOCA4IDAgMCAx' +
    'IDgtOGg0YTggOCAwIDAgMSA4IDh2NCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzEyZTgxIiBzdHJva2Utd2lkdGg9IjQuNSIvPjxy' +
    'ZWN0IHg9IjYiIHk9IjIwIiB3aWR0aD0iNDIiIGhlaWdodD0iMzQiIHJ4PSI3IiBmaWxsPSJ1cmwoI2lqKSIvPjxyZWN0IHg9IjYi' +
    'IHk9IjIwIiB3aWR0aD0iNDIiIGhlaWdodD0iMTMiIHJ4PSI3IiBmaWxsPSIjYzdkMmZlIiBvcGFjaXR5PSIuNjUiLz48ZWxsaXBz' +
    'ZSBjeD0iMTkiIGN5PSIyNyIgcng9IjkiIHJ5PSIzIiBmaWxsPSIjZmZmIiBvcGFjaXR5PSIuNDUiLz48cmVjdCB4PSI2IiB5PSIz' +
    'NCIgd2lkdGg9IjQyIiBoZWlnaHQ9IjQiIGZpbGw9IiMzMTJlODEiLz48cmVjdCB4PSIyMSIgeT0iMzEiIHdpZHRoPSIxMiIgaGVp' +
    'Z2h0PSI5IiByeD0iMi41IiBmaWxsPSIjZmJiZjI0Ii8+PGNpcmNsZSBjeD0iNDUiIGN5PSIyNyIgcj0iMTQiIGZpbGw9IiNlZmY2' +
    'ZmYiIHN0cm9rZT0iIzFlMjkzYiIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHBhdGggZD0iTTU1IDM3bDcgMTAiIHN0cm9rZT0iI2RjMjYy' +
    'NiIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48dGV4dCB4PSI0NSIgeT0iMzEiIHRleHQtYW5jaG9y' +
    'PSJtaWRkbGUiIGZvbnQtc2l6ZT0iOSIgZm9udC13ZWlnaHQ9IjgwMCIgZmlsbD0iIzFlMjkzYiI+Sk9CPC90ZXh0PjxlbGxpcHNl' +
    'IGN4PSIzOSIgY3k9IjIwIiByeD0iNSIgcnk9IjIuNCIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iLjgiLz48L3N2Zz48L3NwYW4+PHNw' +
    'YW4gY2xhc3M9InNlcnZpY2UtbGFiZWwiPuCmmuCmvuCmleCmsOCmvzwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCm' +
    'qOCmv+Cmr+CmvOCni+Cmlzwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ic2VydmljZS10' +
    'aWxlIiBkYXRhLXNlcnZpY2U9ImRvY3RvciI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIwIDAgNjQg' +
    'NjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1NyIgcng9IjE5IiByeT0iMy41IiBmaWxsPSIjMGYy' +
    'YTFlIiBvcGFjaXR5PSIuMTQiLz48cGF0aCBkPSJNMTQgNTZjMS0xMyA2LTIwIDEyLTIybDYgOSA2LTljNiAyIDExIDkgMTIgMjJ6' +
    'IiBmaWxsPSIjZGJlYWZlIi8+PHBhdGggZD0iTTI2IDM0bDYgOSA2LTktMiAyMmgtOHoiIGZpbGw9IiMyNTYzZWIiLz48Y2lyY2xl' +
    'IGN4PSIzMiIgY3k9IjIxIiByPSIxMSIgZmlsbD0iI2Y2YzQ4ZiIvPjxwYXRoIGQ9Ik0yMSAyMGExMSAxMSAwIDAgMSAyMiAwdi0z' +
    'YTExIDkgMCAwIDAtMjIgMHoiIGZpbGw9IiMyYjIxMWMiLz48Y2lyY2xlIGN4PSIyOCIgY3k9IjIyIiByPSIxLjQiIGZpbGw9IiMx' +
    'NzIxMWIiLz48Y2lyY2xlIGN4PSIzNiIgY3k9IjIyIiByPSIxLjQiIGZpbGw9IiMxNzIxMWIiLz48cGF0aCBkPSJNMjggMjdxNCAz' +
    'IDggMCIgc3Ryb2tlPSIjYTU1YTM3IiBzdHJva2Utd2lkdGg9IjEuOCIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5k' +
    'Ii8+PGNpcmNsZSBjeD0iMjUiIGN5PSIyNiIgcj0iMi40IiBmaWxsPSIjZjlhOGE4IiBvcGFjaXR5PSIuNjUiLz48Y2lyY2xlIGN4' +
    'PSIzOSIgY3k9IjI2IiByPSIyLjQiIGZpbGw9IiNmOWE4YTgiIG9wYWNpdHk9Ii42NSIvPjxwYXRoIGQ9Ik0yMCAzOGExMiAxMiAw' +
    'IDAgMCAyNCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiMxZjI5MzciIHN0cm9rZS13aWR0aD0iMyIvPjxjaXJjbGUgY3g9IjQ1IiBj' +
    'eT0iNDciIHI9IjUuNSIgZmlsbD0iI2RjMjYyNiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiLz48Y2lyY2xlIGN4PSI1' +
    'MSIgY3k9IjEzIiByPSIxMCIgZmlsbD0iI2VmNDQ0NCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNSIvPjxwYXRoIGQ9' +
    'Ik00OSA3aDR2NGg0djRoLTR2NGgtNHYtNGgtNHYtNGg0eiIgZmlsbD0iI2ZmZiIvPjxlbGxpcHNlIGN4PSI0NyIgY3k9IjgiIHJ4' +
    'PSI0IiByeT0iMiIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iLjUiLz48L3N2Zz48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2UtbGFi' +
    'ZWwiPuCmrOCmv+CmtuCnh+Cmt+CmnOCnjeCmniDgpqHgpr7gppXgp43gpqTgpr7gprA8L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZp' +
    'Y2Utc3ViIj7gpqDgpr/gppXgpr7gpqjgpr7gprjgprk8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIg' +
    'Y2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJyZW50Ij48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3ZnIHZp' +
    'ZXdCb3g9IjAgMCA2NCA2NCIgYXJpYS1oaWRkZW49InRydWUiPjxlbGxpcHNlIGN4PSIzMiIgY3k9IjU3IiByeD0iMTkiIHJ5PSIz' +
    'LjUiIGZpbGw9IiMwZjJhMWUiIG9wYWNpdHk9Ii4xNCIvPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaWgiIHgxPSIwIiB5MT0i' +
    'MCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmODcxNzEiLz48c3RvcCBvZmZzZXQ9IjEiIHN0' +
    'b3AtY29sb3I9IiNiOTFjMWMiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB4PSIxNCIgeT0iMjgiIHdpZHRoPSIzNiIg' +
    'aGVpZ2h0PSIyOCIgcng9IjMiIGZpbGw9IiNmZWYzYzciLz48cGF0aCBkPSJNNyAzMEwzMiA5bDI1IDIxLTYgMUwzMiAxNiAxMyAz' +
    'MXoiIGZpbGw9InVybCgjaWgpIi8+PGVsbGlwc2UgY3g9IjIyIiBjeT0iMTkiIHJ4PSI4IiByeT0iMi42IiBmaWxsPSIjZmZmIiBv' +
    'cGFjaXR5PSIuNCIgdHJhbnNmb3JtPSJyb3RhdGUoLTMyIDIyIDE5KSIvPjxyZWN0IHg9IjI2IiB5PSI0MSIgd2lkdGg9IjEyIiBo' +
    'ZWlnaHQ9IjE1IiByeD0iMiIgZmlsbD0iIzkyNDAwZSIvPjxjaXJjbGUgY3g9IjM1IiBjeT0iNDkiIHI9IjEuNyIgZmlsbD0iI2Zi' +
    'YmYyNCIvPjxyZWN0IHg9IjE3IiB5PSIzNiIgd2lkdGg9IjciIGhlaWdodD0iOCIgZmlsbD0iIzdkZDNmYyIvPjxyZWN0IHg9IjQw' +
    'IiB5PSIzNiIgd2lkdGg9IjciIGhlaWdodD0iOCIgZmlsbD0iIzdkZDNmYyIvPjxyZWN0IHg9IjM3IiB5PSIyIiB3aWR0aD0iMjUi' +
    'IGhlaWdodD0iMTIiIHJ4PSIzLjUiIGZpbGw9IiNmOTczMTYiLz48dGV4dCB4PSI0OS41IiB5PSIxMSIgdGV4dC1hbmNob3I9Im1p' +
    'ZGRsZSIgZm9udC1zaXplPSI4LjUiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiNmZmYiPlJFTlQ8L3RleHQ+PHBhdGggZD0iTTQx' +
    'IDE0djkiIHN0cm9rZT0iIzkyNDAwZSIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48L3N2Zz48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZp' +
    'Y2UtbGFiZWwiPuCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr48L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2Utc3ViIj7gpqvg' +
    'p43gprLgp43gpq/gpr7gpp8v4Kaw4KeB4KauPC9zcGFuPjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNz' +
    'PSJzZXJ2aWNlLXRpbGUiIGRhdGEtc2VydmljZT0ibWlzdHJpIj48c3BhbiBjbGFzcz0ic2VydmljZS1pY29uIj48c3ZnIHZpZXdC' +
    'b3g9IjAgMCA2NCA2NCIgYXJpYS1oaWRkZW49InRydWUiPjxlbGxpcHNlIGN4PSIzMiIgY3k9IjU3IiByeD0iMTkiIHJ5PSIzLjUi' +
    'IGZpbGw9IiMwZjJhMWUiIG9wYWNpdHk9Ii4xNCIvPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaW1pIiB4MT0iMCIgeTE9IjAi' +
    'IHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmRiYTc0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9w' +
    'LWNvbG9yPSIjZjk3MzE2Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PGcgZmlsbD0idXJsKCNpbWkpIj48Y2lyY2xlIGN4PSIy' +
    'NCIgY3k9IjEyIiByPSI2Ii8+PGNpcmNsZSBjeD0iNDEiIGN5PSIxOSIgcj0iNiIvPjxjaXJjbGUgY3g9IjQxIiBjeT0iMzYiIHI9' +
    'IjYiLz48Y2lyY2xlIGN4PSIyNCIgY3k9IjQzIiByPSI2Ii8+PGNpcmNsZSBjeD0iNyIgY3k9IjM2IiByPSI2Ii8+PGNpcmNsZSBj' +
    'eD0iNyIgY3k9IjE5IiByPSI2Ii8+PC9nPjxjaXJjbGUgY3g9IjI0IiBjeT0iMjciIHI9IjE4IiBmaWxsPSJ1cmwoI2ltaSkiLz48' +
    'Y2lyY2xlIGN4PSIyNCIgY3k9IjI3IiByPSIxMCIgZmlsbD0iI2ZmZjdlZCIvPjxwYXRoIGQ9Ik0yNiAxN2gtNmwtMiA5aDZsLTMg' +
    'MTEgMTEtMTNoLTd6IiBmaWxsPSIjZmRlMDQ3IiBzdHJva2U9IiNkOTc3MDYiIHN0cm9rZS13aWR0aD0iMS4yIi8+PHBhdGggZD0i' +
    'TTM0IDUyTDUyIDI0IiBzdHJva2U9IiM0NzU1NjkiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBh' +
    'dGggZD0iTTM3IDQ4TDUxIDI3IiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMi41IiBzdHJva2UtbGluZWNhcD0icm91' +
    'bmQiLz48Y2lyY2xlIGN4PSI1MiIgY3k9IjE5IiByPSIxMSIgZmlsbD0iIzk0YTNiOCIvPjxwYXRoIGQ9Ik01MiA4bDEwIDYtNiAx' +
    'MC04LTZ6IiBmaWxsPSIjZmZmN2VkIi8+PC9zdmc+PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWxhYmVsIj7gpq7gpr/gprjg' +
    'p43gpqTgp43gprDgpr8g4KaTIOCmuOCnh+CmrOCmvjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmh+CmsuCnh+Cm' +
    'leCmn+CnjeCmsOCmv+CmtuCmv+Cmr+CmvOCmvuCmqOKApjwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9u' +
    'IiBjbGFzcz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9InR1aXRpb24iPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxz' +
    'dmcgdmlld0JveD0iMCAwIDY0IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlwc2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIg' +
    'cnk9IjMuNSIgZmlsbD0iIzBmMmExZSIgb3BhY2l0eT0iLjE0Ii8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTksMykgc2NhbGUo' +
    'LjkyKSI+PHBhdGggZD0iTTE0IDU2YzEtMTMgNi0yMCAxMi0yMmw2IDkgNi05YzYgMiAxMSA5IDEyIDIyeiIgZmlsbD0iI2MwODRm' +
    'YyIvPjxwYXRoIGQ9Ik0yNiAzNGw2IDkgNi05LTIgMjJoLTh6IiBmaWxsPSIjZmZmZmZmIi8+PGNpcmNsZSBjeD0iMzIiIGN5PSIy' +
    'MSIgcj0iMTEiIGZpbGw9IiNmNmM0OGYiLz48cGF0aCBkPSJNMjEgMjBhMTEgMTEgMCAwIDEgMjIgMHYtM2ExMSA5IDAgMCAwLTIy' +
    'IDB6IiBmaWxsPSIjMmIyMTFjIi8+PGNpcmNsZSBjeD0iMjgiIGN5PSIyMiIgcj0iMS40IiBmaWxsPSIjMTcyMTFiIi8+PGNpcmNs' +
    'ZSBjeD0iMzYiIGN5PSIyMiIgcj0iMS40IiBmaWxsPSIjMTcyMTFiIi8+PHBhdGggZD0iTTI4IDI3cTQgMyA4IDAiIHN0cm9rZT0i' +
    'I2E1NWEzNyIgc3Ryb2tlLXdpZHRoPSIxLjgiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxjaXJjbGUgY3g9' +
    'IjI1IiBjeT0iMjYiIHI9IjIuNCIgZmlsbD0iI2Y5YThhOCIgb3BhY2l0eT0iLjY1Ii8+PGNpcmNsZSBjeD0iMzkiIGN5PSIyNiIg' +
    'cj0iMi40IiBmaWxsPSIjZjlhOGE4IiBvcGFjaXR5PSIuNjUiLz48L2c+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpdCIgeDE9' +
    'IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzkzYzVmZCIvPjxzdG9wIG9mZnNl' +
    'dD0iMSIgc3RvcC1jb2xvcj0iIzI1NjNlYiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik0zMSAzOGwxMy01IDEz' +
    'IDV2MThsLTEzLTUtMTMgNXoiIGZpbGw9InVybCgjaXQpIi8+PHBhdGggZD0iTTM0IDQxbDEwLTMuNVY1MWwtMTAgMy41ek01NCA0' +
    'MWwtMTAtMy41VjUxbDEwIDMuNXoiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNMzcgNDRsNS0xLjdNNDYgNDIuM2w1IDEuNyIgc3Ry' +
    'b2tlPSIjOTNjNWZkIiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBkPSJNMyAxMGwyMC03IDIwIDctMjAgN3oiIGZpbGw9IiMxZjI5' +
    'MzciLz48cGF0aCBkPSJNMyAxMGwyMC03IDggMi44TDExIDEzeiIgZmlsbD0iIzRiNTU2MyIvPjxwYXRoIGQ9Ik00MyAxMHYxMSIg' +
    'c3Ryb2tlPSIjZmJiZjI0IiBzdHJva2Utd2lkdGg9IjMiLz48Y2lyY2xlIGN4PSI0MyIgY3k9IjI0IiByPSIzLjQiIGZpbGw9IiNm' +
    'YmJmMjQiLz48cGF0aCBkPSJNNTYgMjdsMS40IDMuNEw2MSAzMmwtMy42IDEuNkw1NiAzN2wtMS40LTMuNEw1MSAzMmwzLjYtMS42' +
    'eiIgZmlsbD0iI2MwODRmYyIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kaf4Ka/4KaJ4Ka24Kao' +
    'IOCmkyDgprbgpr/gppXgp43gprfgppU8L3NwYW4+PHNwYW4gY2xhc3M9InNlcnZpY2Utc3ViIj7gprbgpr/gppXgp43gprfgppUg' +
    '4KaW4KeB4KaB4Kac4KeB4KaoPC9zcGFuPjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJzZXJ2aWNl' +
    'LXRpbGUiIGRhdGEtc2VydmljZT0iYmxvb2QiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDY0' +
    'IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlwc2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIgcnk9IjMuNSIgZmlsbD0iIzBm' +
    'MmExZSIgb3BhY2l0eT0iLjE0Ii8+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpYmwiIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHky' +
    'PSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmODcxNzEiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNi' +
    'OTFjMWMiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cGF0aCBkPSJNMzIgNGwyMiA4djE4YzAgMTQtOSAyNC0yMiAzMEMxOSA1' +
    'NCAxMCA0NCAxMCAzMFYxMnoiIGZpbGw9IiNmZmU0ZTYiIHN0cm9rZT0iI2Y4NzE3MSIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48cGF0' +
    'aCBkPSJNMzIgMTVjNyA5IDEyIDE1IDEyIDIyYTEyIDEyIDAgMSAxLTI0IDBjMC03IDUtMTMgMTItMjJ6IiBmaWxsPSJ1cmwoI2li' +
    'bCkiLz48ZWxsaXBzZSBjeD0iMjciIGN5PSIzNiIgcng9IjMuNCIgcnk9IjciIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii41Ii8+PHBh' +
    'dGggZD0iTTMwIDM4aDR2NGg0djRoLTR2NGgtNHYtNGgtNHYtNGg0eiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBj' +
    'bGFzcz0ic2VydmljZS1sYWJlbCI+4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+PC9zcGFuPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLXN1' +
    'YiI+4KaX4KeN4Kaw4KeB4KaqIOCmheCmqOCngeCmr+CmvuCmr+CmvOCngDwvc3Bhbj48L2J1dHRvbj4KICAgIDxidXR0b24gdHlw' +
    'ZT0iYnV0dG9uIiBjbGFzcz0ic2VydmljZS10aWxlIiBkYXRhLXNlcnZpY2U9Imxvc3Rmb3VuZCI+PHNwYW4gY2xhc3M9InNlcnZp' +
    'Y2UtaWNvbiI+PHN2ZyB2aWV3Qm94PSIwIDAgNjQgNjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1' +
    'NyIgcng9IjE5IiByeT0iMy41IiBmaWxsPSIjMGYyYTFlIiBvcGFjaXR5PSIuMTQiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9' +
    'ImlsIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmI5MjNjIi8+PHN0' +
    'b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZWE1ODBjIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PGNpcmNsZSBjeD0iMjci' +
    'IGN5PSIyNyIgcj0iMjAiIGZpbGw9IiNlMGYyZmUiIHN0cm9rZT0iIzA4OTFiMiIgc3Ryb2tlLXdpZHRoPSI1Ii8+PHBhdGggZD0i' +
    'TTQyIDQybDEzIDEzIiBzdHJva2U9IiMwZTc0OTAiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBh' +
    'dGggZD0iTTQ1IDQybDkgOSIgc3Ryb2tlPSIjNjdlOGY5IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5k' +
    'Ii8+PHBhdGggZD0iTTI3IDEzYTExIDExIDAgMCAxIDExIDExYzAgOC0xMSAxNy0xMSAxN1MxNiAzMiAxNiAyNGExMSAxMSAwIDAg' +
    'MSAxMS0xMXoiIGZpbGw9InVybCgjaWwpIi8+PGNpcmNsZSBjeD0iMjciIGN5PSIyNCIgcj0iNSIgZmlsbD0iI2ZmZiIvPjxlbGxp' +
    'cHNlIGN4PSIxOSIgY3k9IjE2IiByeD0iNiIgcnk9IjMiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii43NSIgdHJhbnNmb3JtPSJyb3Rh' +
    'dGUoLTMwIDE5IDE2KSIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Ka54Ka+4Kaw4Ka+4Kao4KeL' +
    'LeCmquCmvuCmk+Cmr+CmvOCmvjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmluCngeCmgeCmnOCngeCmqC/gppzg' +
    'pr7gpqjgpr7gpqg8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIg' +
    'ZGF0YS1zZXJ2aWNlPSJlbWVyZ2VuY3kiPjxzcGFuIGNsYXNzPSJzZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDY0IDY0' +
    'IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlwc2UgY3g9IjMyIiBjeT0iNTciIHJ4PSIxOSIgcnk9IjMuNSIgZmlsbD0iIzBmMmEx' +
    'ZSIgb3BhY2l0eT0iLjE0Ii8+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJpZSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEi' +
    'PjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2Y4NzE3MSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2RjMjYy' +
    'NiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzQiIHI9IjI1IiBmaWxsPSIjZmZlNGU2Ii8+' +
    'PHBhdGggZD0iTTE2IDE4YTI0IDI0IDAgMCAwIDI4IDI4IiBmaWxsPSJub25lIiBzdHJva2U9IiNiOTFjMWMiIHN0cm9rZS13aWR0' +
    'aD0iMTEiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xOSAyMGEyMSAyMSAwIDAgMCAyMyAyMyIgZmlsbD0ibm9u' +
    'ZSIgc3Ryb2tlPSIjZjg3MTcxIiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjgiIHk9' +
    'IjEzIiB3aWR0aD0iMTUiIGhlaWdodD0iMTUiIHJ4PSI2IiBmaWxsPSJ1cmwoI2llKSIgdHJhbnNmb3JtPSJyb3RhdGUoLTE4IDE1' +
    'IDIwKSIvPjxyZWN0IHg9IjM3IiB5PSI0MiIgd2lkdGg9IjE1IiBoZWlnaHQ9IjE1IiByeD0iNiIgZmlsbD0idXJsKCNpZSkiIHRy' +
    'YW5zZm9ybT0icm90YXRlKC0xOCA0NCA0OSkiLz48cmVjdCB4PSIzMyIgeT0iMyIgd2lkdGg9IjI5IiBoZWlnaHQ9IjE2IiByeD0i' +
    'NyIgZmlsbD0idXJsKCNpZSkiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48dGV4dCB4PSI0Ny41IiB5PSIxNSIg' +
    'dGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSIxMSIgZm9udC13ZWlnaHQ9IjgwMCIgZmlsbD0iI2ZmZiI+OTk5PC90ZXh0' +
    'Pjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsDwv' +
    'c3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPjk5OSDgprjgprk8L3NwYW4+PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9' +
    'ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJxYSI+PHNwYW4gY2xhc3M9InNlcnZpY2UtaWNvbiI+' +
    'PHN2ZyB2aWV3Qm94PSIwIDAgNjQgNjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48ZWxsaXBzZSBjeD0iMzIiIGN5PSI1NyIgcng9IjE5' +
    'IiByeT0iMy41IiBmaWxsPSIjMGYyYTFlIiBvcGFjaXR5PSIuMTQiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImlxIiB4MT0i' +
    'MCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNjBhNWZhIi8+PHN0b3Agb2Zmc2V0' +
    'PSIxIiBzdG9wLWNvbG9yPSIjMjU2M2ViIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTggMTJoMzZhNiA2IDAg' +
    'MCAxIDYgNnYyMGE2IDYgMCAwIDEtNiA2SDI0TDEyIDU0VjQ0SDhhNiA2IDAgMCAxLTYtNlYxOGE2IDYgMCAwIDEgNi02eiIgZmls' +
    'bD0idXJsKCNpcSkiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDIsMCkiLz48ZWxsaXBzZSBjeD0iMjIiIGN5PSIxOSIgcng9IjEwIiBy' +
    'eT0iMyIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iLjQiLz48dGV4dCB4PSIyOCIgeT0iMzgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZv' +
    'bnQtc2l6ZT0iMjQiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiNmZmYiPj88L3RleHQ+PGNpcmNsZSBjeD0iNTEiIGN5PSI0NSIg' +
    'cj0iMTEiIGZpbGw9IiNmNTllMGIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48cGF0aCBkPSJNNDYgNDVoMTBN' +
    'NTEgNDB2MTAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz48L3Nw' +
    'YW4+PHNwYW4gY2xhc3M9InNlcnZpY2UtbGFiZWwiPuCmquCnjeCmsOCmtuCnjeCmqOCni+CmpOCnjeCmpOCmsDwvc3Bhbj48c3Bh' +
    'biBjbGFzcz0ic2VydmljZS1zdWIiPuCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqg8L3NwYW4+PC9idXR0b24+CiAgICA8' +
    'YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNlcnZpY2UtdGlsZSIgZGF0YS1zZXJ2aWNlPSJhbGwiPjxzcGFuIGNsYXNzPSJz' +
    'ZXJ2aWNlLWljb24iPjxzdmcgdmlld0JveD0iMCAwIDY0IDY0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGVsbGlwc2UgY3g9IjMyIiBj' +
    'eT0iNTciIHJ4PSIxOSIgcnk9IjMuNSIgZmlsbD0iIzBmMmExZSIgb3BhY2l0eT0iLjE0Ii8+PGRlZnM+PGxpbmVhckdyYWRpZW50' +
    'IGlkPSJpYWxsIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmJiZjI0' +
    'Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZDk3NzA2Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3QgeD0i' +
    'OCIgeT0iOCIgd2lkdGg9IjIxIiBoZWlnaHQ9IjIxIiByeD0iNiIgZmlsbD0iI2Y5NzMxNiIvPjxyZWN0IHg9IjM1IiB5PSI4IiB3' +
    'aWR0aD0iMjEiIGhlaWdodD0iMjEiIHJ4PSI2IiBmaWxsPSIjM2I4MmY2Ii8+PHJlY3QgeD0iOCIgeT0iMzUiIHdpZHRoPSIyMSIg' +
    'aGVpZ2h0PSIyMSIgcng9IjYiIGZpbGw9IiMyMmM1NWUiLz48cmVjdCB4PSIzNSIgeT0iMzUiIHdpZHRoPSIyMSIgaGVpZ2h0PSIy' +
    'MSIgcng9IjYiIGZpbGw9IiNhODU1ZjciLz48ZyBmaWxsPSIjZmZmIiBvcGFjaXR5PSIuNDUiPjxlbGxpcHNlIGN4PSIxNiIgY3k9' +
    'IjE0IiByeD0iNiIgcnk9IjIuNCIvPjxlbGxpcHNlIGN4PSI0MyIgY3k9IjE0IiByeD0iNiIgcnk9IjIuNCIvPjxlbGxpcHNlIGN4' +
    'PSIxNiIgY3k9IjQxIiByeD0iNiIgcnk9IjIuNCIvPjxlbGxpcHNlIGN4PSI0MyIgY3k9IjQxIiByeD0iNiIgcnk9IjIuNCIvPjwv' +
    'Zz48cGF0aCBkPSJNNTIgMmwxLjQgMy40TDU3IDdsLTMuNiAxLjZMNTIgMTJsLTEuNC0zLjRMNDcgN2wzLjYtMS42eiIgZmlsbD0i' +
    'I2ZiYmYyNCIvPjwvc3ZnPjwvc3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1sYWJlbCI+4Ka44KasIOCmpuCnh+CmluCngeCmqDwv' +
    'c3Bhbj48c3BhbiBjbGFzcz0ic2VydmljZS1zdWIiPuCmuOCmrCDgprLgpr/gprjgp43gpp/gpr/gpoI8L3NwYW4+PC9idXR0b24+' +
    'CiAgICAgIDwvZGl2PgogICAgPC9kaXY+CiAgPC9kaXY+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJuZWFyYnktc3Ry' +
    'aXAiIGlkPSJuZWFyYnlCdG4iIGFyaWEtcHJlc3NlZD0iZmFsc2UiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn5ONPC9zcGFu' +
    'PiA8c3BhbiBpZD0ibmVhcmJ5QnRuVGV4dCI+4KaG4Kau4Ka+4KawIOCmhuCmtuCnh+CmquCmvuCmtuCnh+CmsCDgprjgp4fgpqzg' +
    'pr4g4KaTIOCmpuCni+CmleCmvuCmqCDgppbgp4HgpoHgppzgp4Hgpqg8L3NwYW4+IDxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7i' +
    'gLo8L3NwYW4+PC9idXR0b24+CiAgPHAgY2xhc3M9ImhpbnQgbmVhcmJ5LWhpbnQiIGlkPSJuZWFyYnlIaW50IiBoaWRkZW4+PC9w' +
    'Pgo8L3NlY3Rpb24+Cgo8c2VjdGlvbiBjbGFzcz0iYmFubmVyLXNsb3QiIGlkPSJzZWxsZXJCYW5uZXIiIGFyaWEtbGFiZWw9IuCm' +
    'rOCmv+CmnOCnjeCmnuCmvuCmquCmqOCnh+CmsCDgppzgpr7gpq/gprzgppfgpr4iPgogIDxkaXYgY2xhc3M9ImJhbm5lci1pbm5l' +
    'ciI+CiAgICA8ZGl2PjxzdHJvbmc+4KaG4Kaq4Kao4Ka+4KawIOCmrOCnjeCmr+CmrOCmuOCmvuCmsCDgpqzgpr/gppzgp43gpp7g' +
    'pr7gpqrgpqgg4KaP4KaW4Ka+4Kao4KeHIOCmpuCmv+CmqDwvc3Ryb25nPgogICAgPHNwYW4+4Kaq4KeN4Kaw4Kal4KauIOCnqOCn' +
    'piDgppzgpqgg4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmquCmvuCmrOCnh+CmqCDgp60g4Kam4Ka/4KaoIOCmq+CnjeCmsOCm' +
    'vyDigJzgprjgp4fgprDgpr4g4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4oCdPC9zcGFuPjwvZGl2PgogICAgPGJ1dHRvbiBjbGFz' +
    'cz0iYnRuIGJ0bi1yZWQiIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3Q+4Kar4KeN4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCn' +
    'jeCmnyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgIDxidXR0b24gY2xhc3M9ImJhbm5lci1jbG9zZSIgdHlwZT0iYnV0dG9uIiBp' +
    'ZD0iYmFubmVyQ2xvc2UiIGFyaWEtbGFiZWw9IuCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqCDgpqzgpqjgp43gpqcg4KaV4Kaw4KeB' +
    '4KaoIj7inJU8L2J1dHRvbj4KPC9kaXY+Cjwvc2VjdGlvbj4KCjxzZWN0aW9uIGNsYXNzPSJwb3B1bGFyIiBhcmlhLWxhYmVsbGVk' +
    'Ynk9InBvcHVsYXJUaXRsZSI+CiAgPGgyIGlkPSJwb3B1bGFyVGl0bGUiPvCflKUg4KaG4Kac4KaV4KeH4KawIOCmnOCmqOCmquCn' +
    'jeCmsOCmv+Cmr+CmvDwvaDI+CiAgPGRpdiBjbGFzcz0icG9wdWxhci10YWJzIiBpZD0icG9wdWxhclRhYnMiIHJvbGU9InRhYmxp' +
    'c3QiIGFyaWEtbGFiZWw9IuCmnOCmqOCmquCnjeCmsOCmv+Cmr+CmvCDgprjgp4fgpqzgpr4iPgogICAgPGJ1dHRvbiB0eXBlPSJi' +
    'dXR0b24iIGRhdGEtdHlwZT0iIiBhcmlhLXByZXNzZWQ9InRydWUiPuCmuOCmrDwvYnV0dG9uPgogICAgPHNwYW4gY2xhc3M9InRh' +
    'Yi1ncm91cCIgYXJpYS1oaWRkZW49InRydWUiPvCfm5Ig4Kau4Ka+4Kaw4KeN4KaV4KeH4KafPC9zcGFuPgogICAgPGJ1dHRvbiB0' +
    'eXBlPSJidXR0b24iIGRhdGEtdHlwZT0ibWFya2V0IiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gppXgp4fgpqjgpr7gpqzgp4fgpprg' +
    'pr48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXR5cGU9Indob2xlc2FsZSIgYXJpYS1wcmVzc2VkPSJm' +
    'YWxzZSI+4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmvuCmnOCmvuCmsDwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0' +
    'b24iIGRhdGEtdHlwZT0iY2FycmVudCIgYXJpYS1wcmVzc2VkPSJmYWxzZSI+4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCmoeCmvOCm' +
    'vjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0iYWdyaSIgYXJpYS1wcmVzc2VkPSJmYWxzZSI+' +
    '4KaV4KeD4Ka34Ka/IOCmrOCmvuCmnOCmvuCmsDwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0i' +
    'YnVzaW5lc3MiIGFyaWEtcHJlc3NlZD0iZmFsc2UiPuCmpuCni+CmleCmvuCmqDwvYnV0dG9uPgogICAgPHNwYW4gY2xhc3M9InRh' +
    'Yi1ncm91cCIgYXJpYS1oaWRkZW49InRydWUiPvCfpJ0g4Ka44KeH4Kas4Ka+PC9zcGFuPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0' +
    'b24iIGRhdGEtdHlwZT0iam9iIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gpprgpr7gppXgprDgpr8g4KaW4KeB4KaB4Kac4KeB4Kao' +
    'PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgZGF0YS10eXBlPSJkb2N0b3IiIGFyaWEtcHJlc3NlZD0iZmFsc2Ui' +
    'PuCmoeCmvuCmleCnjeCmpOCmvuCmsDwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0icmVudCIg' +
    'YXJpYS1wcmVzc2VkPSJmYWxzZSI+4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmvjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBl' +
    'PSJidXR0b24iIGRhdGEtdHlwZT0ibWlzdHJpIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gpq7gpr/gprjgp43gpqTgp43gprDgpr88' +
    'L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXR5cGU9InR1aXRpb24iIGFyaWEtcHJlc3NlZD0iZmFsc2Ui' +
    'PuCmn+Cmv+CmieCmtuCmqDwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtdHlwZT0iYmxvb2QiIGFyaWEt' +
    'cHJlc3NlZD0iZmFsc2UiPuCmsOCmleCnjeCmpOCmpuCmvuCmpOCmvjwvYnV0dG9uPgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24i' +
    'IGRhdGEtdHlwZT0ibG9zdGZvdW5kIiBhcmlhLXByZXNzZWQ9ImZhbHNlIj7gprngpr7gprDgpr7gpqjgp4st4Kaq4Ka+4KaT4Kav' +
    '4Ka84Ka+PC9idXR0b24+CiAgPC9kaXY+Cjwvc2VjdGlvbj4KCjxuYXYgY2xhc3M9ImNhdC13cmFwIiBpZD0iY2F0V3JhcCIgYXJp' +
    'YS1sYWJlbD0i4KaV4KeN4Kav4Ka+4Kaf4Ka+4KaX4Kaw4Ka/Ij4KICA8ZGl2IGlkPSJjYXRDaGlwcyIgY2xhc3M9ImNhdC1jaGlw' +
    'cyI+PC9kaXY+CjwvbmF2PgoKPHNlY3Rpb24gaWQ9Indob2xlc2FsZVNlY3Rpb24iIGNsYXNzPSJ3aG9sZXNhbGUtc2VjdGlvbiIg' +
    'YXJpYS1sYWJlbGxlZGJ5PSJ3aG9sZXNhbGVUaXRsZSIgaGlkZGVuPgogIDxkaXYgY2xhc3M9IndzLWhlcm8iPgogICAgPGRpdiBj' +
    'bGFzcz0id3MtaGVyby10ZXh0Ij4KICAgICAgPGgyIGlkPSJ3aG9sZXNhbGVUaXRsZSI+4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCm' +
    'rOCmvuCmnOCmvuCmsDwvaDI+CiAgICAgIDxwPuCmuOCmvuCmsOCmviDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgp4fgprAg4Kaq' +
    '4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviDgppMg4Kam4KeL4KaV4Ka+4Kao4Kam4Ka+4KawIOCm' +
    'j+CmlSDgppzgpr7gpq/gprzgppfgpr7gpq/gprzgpaQg4Kau4Ka+4KayIOCmpuCnh+CmluCngeCmqCwg4Kam4Ka+4KauIOCmnOCm' +
    'vuCmqOCngeCmqCwg4Ka44Kaw4Ka+4Ka44Kaw4Ka/IOCmleCmpeCmviDgpqzgprLgp4Hgpqgg4oCUIOCmuOCmruCnjeCmquCnguCm' +
    'sOCnjeCmoyDgpqvgp43gprDgpr/gpaQ8L3A+CiAgICAgIDxkaXYgY2xhc3M9IndzLXN0YXRzIiBpZD0id3NTdGF0cyIgYXJpYS1s' +
    'aXZlPSJwb2xpdGUiPjwvZGl2PgogICAgPC9kaXY+CiAgICA8ZGl2IGNsYXNzPSJ3cy1oZXJvLWFjdGlvbnMiPgogICAgICA8YnV0' +
    'dG9uIGNsYXNzPSJidG4gd3MtYnRuLXNlbGwiIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3QgZGF0YS1wb3N0LXR5cGU9Indo' +
    'b2xlc2FsZSI+8J+TpiDgpq7gpr7gprIg4Kas4KeH4Kaa4KeB4KaoIOKAlCDgpqvgp43gprDgpr8g4Kaq4KeL4Ka44KeN4KafPC9i' +
    'dXR0b24+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biB3cy1idG4tYnV5IiB0eXBlPSJidXR0b24iIGRhdGEtb3Blbi1wb3N0IGRh' +
    'dGEtcG9zdC10eXBlPSJyZXF1aXJlbWVudCI+8J+bkiDgpobgpq7gpr7gprAg4Kau4Ka+4KayIOCmsuCmvuCml+CmrOCnhzwvYnV0' +
    'dG9uPgogICAgPC9kaXY+CiAgPC9kaXY+CiAgPGRpdiBjbGFzcz0id3MtdGFicyIgcm9sZT0idGFibGlzdCIgYXJpYS1sYWJlbD0i' +
    '4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmvuCmnOCmvuCmsCI+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgcm9sZT0idGFi' +
    'IiBkYXRhLXdzLXRhYj0id2hvbGVzYWxlIj7gpqrgpr7gpofgppXgpr7gprDgpr8g4Kau4Ka+4KayPC9idXR0b24+CiAgICA8YnV0' +
    'dG9uIHR5cGU9ImJ1dHRvbiIgcm9sZT0idGFiIiBkYXRhLXdzLXRhYj0icmVxdWlyZW1lbnQiPuCmleCnjeCmsOCnh+CmpOCmvuCm' +
    'sCDgpprgpr7gprngpr/gpqbgpr48L2J1dHRvbj4KICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiByb2xlPSJ0YWIiIGRhdGEtd3Mt' +
    'dGFiPSJzZWxsZXJzIj7gpqzgpr/gppXgp43gprDgp4fgpqTgpr48L2J1dHRvbj4KICA8L2Rpdj4KICA8ZGl2IGlkPSJ3c0NhdHMi' +
    'IGNsYXNzPSJ3cy1jYXRzIiBhcmlhLWxhYmVsPSLgpq7gpr7gprLgp4fgprAg4Kan4Kaw4KaoIj48L2Rpdj4KICA8ZGl2IGlkPSJ3' +
    'c1NlbGxlcnNXcmFwIj4KICAgIDxkaXYgY2xhc3M9ImFkcy1oZWFkIj48aDMgY2xhc3M9IndzLXN1YmhlYWQiPvCfj6og4Kaq4Ka+' +
    '4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmvjwvaDM+PC9kaXY+CiAgICA8cCBjbGFzcz0icWEtaW50cm8i' +
    'PuCmpuCni+CmleCmvuCmqOCnhyDgpp/gp43gpq/gpr7gpqog4KaV4Kaw4Kay4KeHIOCmk+CmhyDgpqzgpr/gppXgp43gprDgp4fg' +
    'pqTgpr7gprAg4Ka44KasIOCmquCmvuCmh+CmleCmvuCmsOCmvyDgpq7gpr7gprIg4KaP4KaV4Ka44Ka+4Kal4KeHIOCmpuCnh+Cm' +
    'luCmrOCnh+CmqOClpDwvcD4KICAgIDxkaXYgaWQ9Indob2xlc2FsZVNlbGxlcnMiIGNsYXNzPSJzZWxsZXItbGlzdCI+PC9kaXY+' +
    'CiAgPC9kaXY+CiAgPGRpdiBjbGFzcz0id3Mtc2FmZXR5Ij4KICAgIDxoMz7wn5uh77iPIOCmqOCmv+CmsOCmvuCmquCmpuCnhyDg' +
    'prLgp4fgpqjgpqbgp4fgpqgg4KaV4Kaw4KeB4KaoPC9oMz4KICAgIDxwPuCmj+CmhyDgppPgpq/gprzgp4fgpqzgprjgpr7gpofg' +
    'pp/gp4cg4Kaf4Ka+4KaV4Ka+IOCmsuCnh+CmqOCmpuCnh+CmqCDgprngpq/gprwg4Kao4Ka+IOKAlCDgppXgp43gprDgp4fgpqTg' +
    'pr4g4KaTIOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviDgpqjgpr/gppzgp4fgprDgpr4g4KaV4Kal4Ka+IOCmrOCmsuCnhyDgpqDg' +
    'pr/gppUg4KaV4Kaw4Kas4KeH4Kao4KWkIOCmqOCmv+CmsOCmvuCmquCmpiDgpqXgpr7gppXgpqTgp4c6PC9wPgogICAgPHVsPgog' +
    'ICAgICA8bGk+4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+4KawIOCmpuCni+CmleCmvuCmqC/gppfgp4vgpqHgpr7gpongpqgg4Kav' +
    '4Ka+4Kaa4Ka+4KaHIOCmleCmsOCngeCmqCwg4oCc4pyTIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgpr4g4Kas4Ka/4KaV4KeN4Kaw' +
    '4KeH4Kak4Ka+4oCdIOCmmuCmv+CmueCnjeCmqCDgpqbgp4fgppbgp4cg4Kao4Ka/4Kao4KWkPC9saT4KICAgICAgPGxpPuCmreCm' +
    'v+CmoeCmv+CmkyDgppXgprLgp4cg4Kau4Ka+4KayIOCmpuCnh+CmluCnhyDgpqjgpr/gpqgg4oCUIOCmquCmsOCmv+CmruCmvuCm' +
    'oywg4Kau4Ka+4KaoIOCmhuCmsCDgpqrgp43gpq/gpr7gppXgpr/gpoIg4Kau4Ka/4Kay4Ka/4Kav4Ka84KeHIOCmpuCnh+CmluCn' +
    'geCmqOClpDwvbGk+CiAgICAgIDxsaT7gprjgpq7gp43gpq3gpqwg4Ka54Kay4KeHIOCmleCngeCmsOCmv+Cmr+CmvOCmvuCmsOCn' +
    'hyA8c3Ryb25nPuCmleCnjeCmr+CmvuCmtiDgpoXgpqgg4Kah4KeH4Kay4Ka/4Kat4Ka+4Kaw4Ka/PC9zdHJvbmc+4Kak4KeHIOCm' +
    'qOCmv+CmqCwg4Kau4Ka+4KayIOCmueCmvuCmpOCnhyDgpqrgp4fgpq/gprzgp4cg4Kaf4Ka+4KaV4Ka+IOCmpuCmv+CmqOClpDwv' +
    'bGk+CiAgICAgIDxsaT7gpoXgpprgp4fgpqjgpr4g4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+4KaV4KeHIOCmquCngeCmsOCniyDg' +
    'pp/gpr7gppXgpr4g4KaF4KaX4KeN4Kaw4Ka/4KauIOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQ8L2xpPgogICAgICA8' +
    'bGk+4Kaf4Ka+4KaV4Ka+IOCmquCmvuCmoOCmvuCmsuCnhyDgpqzgpr/gppXgpr7gprYv4Kao4KaX4Kam4KeH4KawIFRyeElEIOCm' +
    'huCmsCDgprDgprjgpr/gpqYv4Ka44KeN4KaV4KeN4Kaw4Ka/4Kao4Ka24KafIOCmsOCnh+CmluCnhyDgpqbgpr/gpqjgpaQ8L2xp' +
    'PgogICAgPC91bD4KICA8L2Rpdj4KPC9zZWN0aW9uPgoKPHNlY3Rpb24gaWQ9ImZlYXR1cmVkU2VjdGlvbiIgY2xhc3M9ImZlYXR1' +
    'cmVkLXNlY3Rpb24iIGFyaWEtbGFiZWxsZWRieT0iZmVhdHVyZWRUaXRsZSIgaGlkZGVuPgogIDxkaXYgY2xhc3M9ImFkcy1oZWFk' +
    'Ij48aDIgaWQ9ImZlYXR1cmVkVGl0bGUiPuKYhSDgprjgp4fgprDgpr4g4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoPC9oMj48L2Rp' +
    'dj4KICA8ZGl2IGlkPSJmZWF0dXJlZFJvdyIgY2xhc3M9ImZlYXR1cmVkLXJvdyI+PC9kaXY+Cjwvc2VjdGlvbj4KCjxkaXYgY2xh' +
    'c3M9ImZpbHRlci10b2dnbGUtd3JhcCI+PGJ1dHRvbiB0eXBlPSJidXR0b24iIGlkPSJmaWx0ZXJUb2dnbGUiIGNsYXNzPSJmaWx0' +
    'ZXItdG9nZ2xlIiBhcmlhLWV4cGFuZGVkPSJmYWxzZSIgYXJpYS1jb250cm9scz0iZmlsdGVyc1NlY3Rpb24iPuKamSDgppvgpr7g' +
    'poHgppXgpqjgpr8gKOCmnOCnh+CmsuCmviDCtyDgpqbgpr7gpq4gwrcg4Ka44Ka+4Kac4Ka+4KaoKSA8c3BhbiBhcmlhLWhpZGRl' +
    'bj0idHJ1ZSI+4pa+PC9zcGFuPjwvYnV0dG9uPjwvZGl2Pgo8c2VjdGlvbiBjbGFzcz0iZmlsdGVycyIgaWQ9ImZpbHRlcnNTZWN0' +
    'aW9uIiBhcmlhLWxhYmVsPSLgppvgpr7gpoHgppXgpqjgpr8iPgogIDxsYWJlbCBjbGFzcz0iZmlsdGVyLWZpZWxkIj48c3Bhbj7g' +
    'ppzgp4fgprLgpr48L3NwYW4+PHNlbGVjdCBpZD0iZGlzdHJpY3RGaWx0ZXIiPjwvc2VsZWN0PjwvbGFiZWw+CiAgPGxhYmVsIGNs' +
    'YXNzPSJmaWx0ZXItZmllbGQiPjxzcGFuPuCmuOCmsOCnjeCmrOCmqOCmv+CmruCnjeCmqCDgpp/gpr7gppXgpr48L3NwYW4+PGlu' +
    'cHV0IGlkPSJwcmljZU1pbiIgdHlwZT0idGV4dCIgaW5wdXRtb2RlPSJudW1lcmljIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4Kao' +
    'OiDgp6vgp6bgp6bgp6YiPjwvbGFiZWw+CiAgPGxhYmVsIGNsYXNzPSJmaWx0ZXItZmllbGQiPjxzcGFuPuCmuOCmsOCnjeCmrOCn' +
    'i+CmmuCnjeCmmiDgpp/gpr7gppXgpr48L3NwYW4+PGlucHV0IGlkPSJwcmljZU1heCIgdHlwZT0idGV4dCIgaW5wdXRtb2RlPSJu' +
    'dW1lcmljIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgp6vgp6bgp6bgp6bgp6YiPjwvbGFiZWw+CiAgPGxhYmVsIGNsYXNz' +
    'PSJmaWx0ZXItZmllbGQiPjxzcGFuPuCmuOCmvuCmnOCmvuCmqDwvc3Bhbj4KICAgIDxzZWxlY3QgaWQ9InNvcnRGaWx0ZXIiPgog' +
    'ICAgICA8b3B0aW9uIHZhbHVlPSJuZXciPuCmqOCmpOCngeCmqCDgpobgppfgp4c8L29wdGlvbj4KICAgICAgPG9wdGlvbiB2YWx1' +
    'ZT0ibmVhciI+4KaG4Ka24KeH4Kaq4Ka+4Ka24KeHIOCmhuCml+Cnhzwvb3B0aW9uPgogICAgICA8b3B0aW9uIHZhbHVlPSJwcmlj' +
    'ZS1sb3ciPuCmn+CmvuCmleCmviDgppXgpq4g4Kal4KeH4KaV4KeHIOCmrOCnh+CmtuCmvzwvb3B0aW9uPgogICAgICA8b3B0aW9u' +
    'IHZhbHVlPSJwcmljZS1oaWdoIj7gpp/gpr7gppXgpr4g4Kas4KeH4Ka24Ka/IOCmpeCnh+CmleCnhyDgppXgpq48L29wdGlvbj4K' +
    'ICAgIDwvc2VsZWN0PgogIDwvbGFiZWw+CiAgPGJ1dHRvbiBpZD0iY2xlYXJGaWx0ZXJzIiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5l' +
    'IGNsZWFyLWJ0biIgdHlwZT0iYnV0dG9uIj7gprjgpqwg4Kau4KeB4Kab4KeB4KaoPC9idXR0b24+Cjwvc2VjdGlvbj4KCjxtYWlu' +
    'IGlkPSJhZHMiPgogIDxkaXYgY2xhc3M9ImFkcy1oZWFkIj4KICAgIDxoMiBpZD0iYWRzVGl0bGUiPuCmuOCmrCDgprLgpr/gprjg' +
    'p43gpp/gpr/gpoI8L2gyPgogICAgPHAgaWQ9InJlc3VsdEluZm8iIGNsYXNzPSJyZXN1bHQtaW5mbyIgcm9sZT0ic3RhdHVzIj48' +
    'L3A+CiAgPC9kaXY+CiAgPGRpdiBpZD0iZ3JpZCIgY2xhc3M9ImdyaWQiIGFyaWEtbGl2ZT0icG9saXRlIj48L2Rpdj4KICA8ZGl2' +
    'IGlkPSJlbXB0eSIgY2xhc3M9ImVtcHR5IiBoaWRkZW4+CiAgICA8ZGl2IGNsYXNzPSJlbXB0eS1hcnQiIGFyaWEtaGlkZGVuPSJ0' +
    'cnVlIj4KICAgICAgPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCI+PHBhdGggZmlsbD0ibm9u' +
    'ZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS41IiBkPSJNNCA3aDE2bC0xLjUgMTJhMiAyIDAgMCAxLTIg' +
    'MS44aC05QTIgMiAwIDAgMSA1LjUgMTlMNCA3WiIvPjxwYXRoIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJv' +
    'a2Utd2lkdGg9IjEuNSIgZD0iTTguNSAxMFY2YTMuNSAzLjUgMCAwIDEgNyAwdjQiLz48L3N2Zz4KICAgIDwvZGl2PgogICAgPGgz' +
    'IGlkPSJlbXB0eVRpdGxlIj7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLIOCmquCni+CmuOCnjeCmnyDgpqjgp4fgpoc8L2gzPgog' +
    'ICAgPHAgaWQ9ImVtcHR5VGV4dCI+4Kaq4KeN4Kaw4Kal4KauIOCmquCni+CmuOCnjeCmn+Cmn+CmviDgpobgpqrgpqjgpr/gpocg' +
    '4KaV4Kaw4KeB4KaoISDgpq7gpr7gpqTgp43gprAg4KaP4KaVIOCmruCmv+CmqOCmv+CmnyDgprLgpr7gppfgpqzgp4fgpaQ8L3A+' +
    'CiAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdyZWVuIGJ0bi1iaWctaW5saW5lIiB0eXBlPSJidXR0b24iIGRhdGEtb3Blbi1w' +
    'b3N0Pisg4Kar4KeN4Kaw4Ka/4Kak4KeHIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICA8L2Rpdj4KICA8' +
    'ZGl2IGlkPSJsb2FkRXJyb3IiIGNsYXNzPSJlbXB0eSIgaGlkZGVuPgogICAgPGgzPuCmsuCmv+CmuOCnjeCmn+Cmv+CmgiDgprLg' +
    'p4vgpqEg4KaV4Kaw4Ka+IOCmr+CmvuCmr+CmvOCmqOCmvzwvaDM+CiAgICA8cD7gpofgpqjgp43gpp/gpr7gprDgpqjgp4fgpp8g' +
    '4Ka44KaC4Kav4KeL4KaXIOCmpuCnh+CmluCnhyDgpobgpqzgpr7gprAg4Kaa4KeH4Ka34KeN4Kaf4Ka+IOCmleCmsOCngeCmqOCl' +
    'pDwvcD4KICAgIDxidXR0b24gaWQ9InJldHJ5QnRuIiBjbGFzcz0iYnRuIGJ0bi1ncmVlbiBidG4tYmlnLWlubGluZSIgdHlwZT0i' +
    'YnV0dG9uIj7gpobgpqzgpr7gprAg4Kaa4KeH4Ka34KeN4Kaf4Ka+IOCmleCmsOCngeCmqDwvYnV0dG9uPgogIDwvZGl2Pgo8L21h' +
    'aW4+Cgo8ZGl2IGlkPSJ0eXBlU2VjdGlvbnMiPjwvZGl2PgoKPHNlY3Rpb24gY2xhc3M9InFhLXNlY3Rpb24iIGlkPSJxYVNlY3Rp' +
    'b24iIGFyaWEtbGFiZWxsZWRieT0icWFUaXRsZSI+CiAgPGRpdiBjbGFzcz0iYWRzLWhlYWQiPgogICAgPGgyIGlkPSJxYVRpdGxl' +
    'Ij7wn5KsIOCmquCnjeCmsOCmtuCnjeCmqOCni+CmpOCnjeCmpOCmsDwvaDI+CiAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLXJl' +
    'ZCIgdHlwZT0iYnV0dG9uIiBpZD0iYXNrQnRuIj4rIOCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICA8' +
    'L2Rpdj4KICA8cCBjbGFzcz0icWEtaW50cm8iPuCmr+Cnh+CmleCni+CmqOCniyDgpqrgp43gprDgprbgp43gpqgg4KaV4Kaw4KeB' +
    '4KaoIOKAlCDgpq7gpr7gpqjgp4Hgprcg4KaJ4Kak4KeN4Kak4KawIOCmpuCnh+CmrOCnhywg4KaG4Kau4Ka+4Kam4KeH4KawIOCm' +
    'n+Cmv+CmruCmkyDgpqrgp43gprDgpqTgpr/gpqbgpr/gpqgg4KaJ4Kak4KeN4Kak4KawIOCmpuCnh+Cmr+CmvOClpCDgpq7gp4vg' +
    'pqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4KawIOCmsuCmvuCml+CmrOCnhyDgpqjgpr7gpaQ8L3A+CiAgPGZvcm0gaWQ9InFhU2Vh' +
    'cmNoIiBjbGFzcz0icWEtc2VhcmNoIiByb2xlPSJzZWFyY2giPgogICAgPGlucHV0IGlkPSJxYVEiIHR5cGU9InNlYXJjaCIgcGxh' +
    'Y2Vob2xkZXI9IuCmquCnjeCmsOCmtuCnjeCmqCDgppbgp4HgpoHgppzgp4HgpqjigKYg4Kav4KeH4Kau4KaoOiDgprbgpr/gprbg' +
    'p4Eg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawIiBhdXRvY29tcGxldGU9Im9mZiIgZW50ZXJrZXloaW50PSJzZWFyY2giPgogICAgPHNl' +
    'bGVjdCBpZD0icWFUb3BpY0ZpbHRlciIgYXJpYS1sYWJlbD0i4Kas4Ka/4Ka34Kav4Ka8Ij48L3NlbGVjdD4KICAgIDxidXR0b24g' +
    'Y2xhc3M9ImJ0biBidG4tZ3JlZW4iIHR5cGU9InN1Ym1pdCI+4KaW4KeB4KaB4Kac4KeB4KaoPC9idXR0b24+CiAgPC9mb3JtPgog' +
    'IDxkaXYgaWQ9InFhTGlzdCIgY2xhc3M9InFhLWxpc3QiIGFyaWEtbGl2ZT0icG9saXRlIj48L2Rpdj4KICA8ZGl2IGlkPSJxYUVt' +
    'cHR5IiBjbGFzcz0iZW1wdHkiIGhpZGRlbj4KICAgIDxoMz7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLIOCmquCnjeCmsOCmtuCn' +
    'jeCmqCDgpqjgp4fgpoc8L2gzPgogICAgPHA+4Kaq4KeN4Kaw4Kal4KauIOCmquCnjeCmsOCmtuCnjeCmqOCmn+CmviDgpobgpqrg' +
    'pqjgpr/gpocg4KaV4Kaw4KeB4KaoITwvcD4KICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZy1pbmxpbmUi' +
    'IHR5cGU9ImJ1dHRvbiIgaWQ9ImFza0J0bkVtcHR5Ij4rIOCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4Hgpqg8L2J1dHRvbj4K' +
    'ICA8L2Rpdj4KICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIHR5cGU9ImJ1dHRvbiIgaWQ9InFhTW9yZUJ0biIgaGlk' +
    'ZGVuPuCmhuCmsOCniyDgpqrgp43gprDgprbgp43gpqgg4Kam4KeH4KaW4KeB4KaoPC9idXR0b24+Cjwvc2VjdGlvbj4KCgoKPHNl' +
    'Y3Rpb24gY2xhc3M9ImVtZXJnZW5jeSIgaWQ9ImVtZXJnZW5jeVNlY3Rpb24iIGFyaWEtbGFiZWxsZWRieT0iZW1lcmdlbmN5VGl0' +
    'bGUiPgogIDxkaXYgY2xhc3M9ImFkcy1oZWFkIj48aDIgaWQ9ImVtZXJnZW5jeVRpdGxlIj7wn5qoIOCmnOCmsOCngeCmsOCmvyDg' +
    'pqjgpq7gp43gpqzgprA8L2gyPjwvZGl2PgogIDxwIGNsYXNzPSJxYS1pbnRybyI+4Kac4Kaw4KeB4Kaw4Ka/IOCmquCnjeCmsOCm' +
    'r+CmvOCni+CmnOCmqOCnhyDgprjgprDgpr7gprjgprDgpr8g4KaV4KayIOCmleCmsOCngeCmqOClpCDgp6/gp6/gp68sIOCnp+Cn' +
    'puCnrywg4Ken4Kem4Kev4KeuIOCmkyDgp6ngp6ngp6kg4Kao4Kau4KeN4Kas4Kaw4KeHIOCmleCmsiDgprjgpq7gp43gpqrgp4Lg' +
    'prDgp43gpqMg4Kar4KeN4Kaw4Ka/4KWkPC9wPgogIDxkaXYgY2xhc3M9ImVtZXJnZW5jeS1ncmlkIj4KICAgIDxhIGNsYXNzPSJl' +
    'bWVyZ2VuY3ktY2FyZCBpcy1tYWluIiBocmVmPSJ0ZWw6OTk5Ij48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Kev4Kev4Kev' +
    'PC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktbGFiZWwiPuCmnOCmvuCmpOCngOCmr+CmvCDgppzgprDgp4HgprDgpr8g4Ka4' +
    '4KeH4Kas4Ka+PC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktc3ViIj7gpqrgp4HgprLgpr/gprYgwrcg4Kar4Ka+4Kav4Ka8' +
    '4Ka+4KawIMK3IOCmheCnjeCmr+CmvuCmruCnjeCmrOCngeCmsuCnh+CmqOCnjeCmuCDigJQg4Kar4KeN4Kaw4Ka/PC9zcGFuPjxz' +
    'cGFuIGNsYXNzPSJlbWVyZ2VuY3ktY2FsbCI+8J+TniDgppXgprIg4KaV4Kaw4KeB4KaoPC9zcGFuPjwvYT4KICAgIDxhIGNsYXNz' +
    'PSJlbWVyZ2VuY3ktY2FyZCIgaHJlZj0idGVsOjEwMiI+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1udW0iPuCnp+CnpuCnqDwvc3Bh' +
    'bj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LWxhYmVsIj7gpqvgpr7gpq/gprzgpr7gprAg4Ka44Ka+4Kaw4KeN4Kat4Ka/4Ka4PC9z' +
    'cGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktc3ViIj7gpobgppfgp4Hgpqgg4Kay4Ka+4KaX4Kay4KeHPC9zcGFuPjxzcGFuIGNs' +
    'YXNzPSJlbWVyZ2VuY3ktY2FsbCI+8J+TniDgppXgprIg4KaV4Kaw4KeB4KaoPC9zcGFuPjwvYT4KICAgIDxhIGNsYXNzPSJlbWVy' +
    'Z2VuY3ktY2FyZCIgaHJlZj0idGVsOjEwOSI+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1udW0iPuCnp+CnpuCnrzwvc3Bhbj48c3Bh' +
    'biBjbGFzcz0iZW1lcmdlbmN5LWxhYmVsIj7gpqjgpr7gprDgp4Ag4KaTIOCmtuCmv+CmtuCngSDgpqjgpr/gprDgp43gpq/gpr7g' +
    'pqTgpqgg4Kaq4KeN4Kaw4Kak4Ka/4Kaw4KeL4KanPC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktc3ViIj7gpqvgp43gprDg' +
    'pr88L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1jYWxsIj7wn5OeIOCmleCmsiDgppXgprDgp4Hgpqg8L3NwYW4+PC9hPgog' +
    'ICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIiBocmVmPSJ0ZWw6MTA5OCI+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1udW0iPuCn' +
    'p+CnpuCnr+Cnrjwvc3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LWxhYmVsIj7gprbgpr/gprbgp4Eg4Ka54KeH4Kay4KeN4Kaq' +
    '4Kay4Ka+4KaH4KaoPC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktc3ViIj7gpqvgp43gprDgpr88L3NwYW4+PHNwYW4gY2xh' +
    'c3M9ImVtZXJnZW5jeS1jYWxsIj7wn5OeIOCmleCmsiDgppXgprDgp4Hgpqg8L3NwYW4+PC9hPgogICAgPGEgY2xhc3M9ImVtZXJn' +
    'ZW5jeS1jYXJkIiBocmVmPSJ0ZWw6MzMzIj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Kep4Kep4KepPC9zcGFuPjxzcGFu' +
    'IGNsYXNzPSJlbWVyZ2VuY3ktbGFiZWwiPuCmuOCmsOCmleCmvuCmsOCmvyDgpqTgpqXgp43gpq8g4KaTIOCmuOCnh+CmrOCmvjwv' +
    'c3Bhbj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LXN1YiI+4Kar4KeN4Kaw4Ka/PC9zcGFuPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3kt' +
    'Y2FsbCI+8J+TniDgppXgprIg4KaV4Kaw4KeB4KaoPC9zcGFuPjwvYT4KICAgIDxhIGNsYXNzPSJlbWVyZ2VuY3ktY2FyZCIgaHJl' +
    'Zj0idGVsOjE2MjYzIj48c3BhbiBjbGFzcz0iZW1lcmdlbmN5LW51bSI+4Ken4Kes4Keo4Kes4KepPC9zcGFuPjxzcGFuIGNsYXNz' +
    'PSJlbWVyZ2VuY3ktbGFiZWwiPuCmuOCnjeCmrOCmvuCmuOCnjeCmpeCnjeCmryDgpqzgpr7gpqTgpr7gpq/gprzgpqg8L3NwYW4+' +
    'PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1zdWIiPuCmoeCmvuCmleCnjeCmpOCmvuCmsOCnh+CmsCDgpqrgprDgpr7gpq7gprDgp43g' +
    'prY8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1jYWxsIj7wn5OeIOCmleCmsiDgppXgprDgp4Hgpqg8L3NwYW4+PC9hPgog' +
    'ICAgPGEgY2xhc3M9ImVtZXJnZW5jeS1jYXJkIiBocmVmPSJ0ZWw6MTY0MzAiPjxzcGFuIGNsYXNzPSJlbWVyZ2VuY3ktbnVtIj7g' +
    'p6fgp6zgp6rgp6ngp6Y8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1sYWJlbCI+4Ka44Kaw4KaV4Ka+4Kaw4Ka/IOCmhuCm' +
    'h+CmqOCmvyDgprjgprngpr7gpq/gprzgpqTgpr48L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1zdWIiPuCmhuCmh+CmqOCm' +
    'vyDgpqrgprDgpr7gpq7gprDgp43gprY8L3NwYW4+PHNwYW4gY2xhc3M9ImVtZXJnZW5jeS1jYWxsIj7wn5OeIOCmleCmsiDgppXg' +
    'prDgp4Hgpqg8L3NwYW4+PC9hPgogIDwvZGl2Pgo8L3NlY3Rpb24+Cgo8c2VjdGlvbiBjbGFzcz0iaG93dG8iIGFyaWEtbGFiZWxs' +
    'ZWRieT0iaG93dG9UaXRsZSI+CiAgPGgyIGlkPSJob3d0b1RpdGxlIj7gppXgp4Dgpq3gpr7gpqzgp4cg4Kaq4KeL4Ka44KeN4Kaf' +
    'IOCmleCmsOCmrOCnh+CmqD88L2gyPgogIDxkaXYgY2xhc3M9InN0ZXBzIj4KICAgIDxkaXYgY2xhc3M9InN0ZXAiPjxzcGFuIGNs' +
    'YXNzPSJzdGVwLW51bSI+4KenPC9zcGFuPjxoMz7gprjgp4fgpqzgpr4g4Kas4KeH4Kab4KeHIOCmqOCmv+CmqDwvaDM+PHA+4Kau' +
    '4Ka+4Kaw4KeN4KaV4KeH4KafLCDgpprgpr7gppXgprDgpr8sIOCmoeCmvuCmleCnjeCmpOCmvuCmsCwg4Kaw4KaV4KeN4Kak4Kam' +
    '4Ka+4Kak4Ka+LCDgprngpr7gprDgpr7gpqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+LCDgpqbgp4vgppXgpr7gpqgg4Kao4Ka+4KaV' +
    '4Ka/IOCmrOCmvuCmuOCmviDgpq3gpr7gpqHgprzgpr4g4oCUIOCmquCnjeCmsOCmpeCmruCnhyDgpqfgprDgpqgg4Kas4KeH4Kab' +
    '4KeHIOCmqOCmv+CmqOClpDwvcD48L2Rpdj4KICAgIDxkaXYgY2xhc3M9InN0ZXAiPjxzcGFuIGNsYXNzPSJzdGVwLW51bSI+4Keo' +
    'PC9zcGFuPjxoMz7gpqTgpqXgp43gpq8g4Kay4Ka/4KaW4KeB4KaoPC9oMz48cD7gppvgpqzgpr8gKOCmpeCmvuCmleCmsuCnhyks' +
    'IOCmpuCmvuCmri/gpqzgp4fgpqTgpqgv4Kat4Ka+4Kah4Ka84Ka+LCDgpqDgpr/gppXgpr7gpqjgpr4g4KaG4KawIOCmruCni+Cm' +
    'rOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprAg4Kam4Ka/4Kao4KWkPC9wPjwvZGl2PgogICAgPGRpdiBjbGFzcz0ic3RlcCI+PHNw' +
    'YW4gY2xhc3M9InN0ZXAtbnVtIj7gp6k8L3NwYW4+PGgzPuCmuOCmsOCmvuCmuOCmsOCmvyDgpqvgp4vgpqgg4Kaq4Ka+4KaoPC9o' +
    'Mz48cD7gpobgppfgp43gprDgprngp4Ag4Kau4Ka+4Kao4KeB4Ka3IOCmuOCmsOCmvuCmuOCmsOCmvyDgpobgpqrgpqjgpr7gppXg' +
    'p4cg4KaV4KayIOCmrOCmviDgprngp4vgpq/gprzgpr7gpp/gprjgpoXgp43gpq/gpr7gpqog4KaV4Kaw4Kas4KeH4KWkPC9wPjwv' +
    'ZGl2PgogIDwvZGl2PgogIDxidXR0b24gY2xhc3M9ImJ0biBidG4tcmVkIGJ0bi1iaWctaW5saW5lIiB0eXBlPSJidXR0b24iIGRh' +
    'dGEtb3Blbi1wb3N0PuCmj+CmluCmqOCmhyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoIOKAlCDgpqvgp43gprDgpr88L2J1' +
    'dHRvbj4KPC9zZWN0aW9uPgoKPHNlY3Rpb24gY2xhc3M9InNhZmV0eSIgYXJpYS1sYWJlbGxlZGJ5PSJzYWZldHlUaXRsZSI+CiAg' +
    'PGgyIGlkPSJzYWZldHlUaXRsZSI+4Kao4Ka/4Kaw4Ka+4Kaq4Kam4KeHIOCmpeCmvuCmleCngeCmqDwvaDI+CiAgPHVsPgogICAg' +
    'PGxpPjxzdHJvbmc+4KaF4KaX4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWk' +
    'PC9zdHJvbmc+IOCmnOCmv+CmqOCmv+CmuCDgprngpr7gpqTgp4cg4Kao4Ka+IOCmquCnh+Cmr+CmvOCnhyDgpqzgpr/gppXgpr7g' +
    'prYv4Kao4KaX4Kam4KeHIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqjgp4vgpocg4Ka44Kas4Kaa4KeH4Kav4Ka84KeHIOCm' +
    'rOCmoeCmvCDgpqrgp43gprDgpqTgpr7gprDgpqPgpr7gpaQ8L2xpPgogICAgPGxpPuCmnOCmqOCmuOCmruCmvuCml+CmruCnh+Cm' +
    'sCDgppzgpr7gpq/gprzgppfgpr7gpq/gprwsIOCmpuCmv+CmqOCnh+CmsCDgpqzgp4fgprLgpr7gpq/gprwg4Kam4KeH4KaW4Ka+' +
    'IOCmleCmsOCngeCmqOClpCDgpo/gppXgpr4g4Kao4Ka/4Kaw4KeN4Kac4KaoIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCDgpq/g' +
    'pr7gpqzgp4fgpqgg4Kao4Ka+4KWkPC9saT4KICAgIDxsaT7gppzgpr/gpqjgpr/gprgg4Ka54Ka+4Kak4KeHIOCmqOCmv+Cmr+Cm' +
    'vOCnhyDgpq3gpr7gprLgp4sg4KaV4Kaw4KeHIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4cg4Kak4Ka+4Kaw4Kaq4KawIOCmn+Cm' +
    'vuCmleCmviDgpqbgpr/gpqjgpaQ8L2xpPgogICAgPGxpPuCmleCnh+CmiSBPVFAg4Kas4Ka+IOCmquCmv+CmqCDgpqjgpq7gp43g' +
    'pqzgprAg4Kaa4Ka+4KaH4Kay4KeHIOCmpuCnh+CmrOCnh+CmqCDgpqjgpr4g4oCUIOCmhuCmuOCmsiDgppXgp43gprDgp4fgpqTg' +
    'pr4t4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmj+Cml+CngeCmsuCniyDgpprgpr7gpq/gprwg4Kao4Ka+4KWkPC9saT4KICAg' +
    'IDxsaT7gprjgpqjgp43gpqbgp4fgprngppzgpqjgppUg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCnh+CmluCmsuCnhyDg' +
    'pqzgpr/gppzgp43gpp7gpr7gpqrgpqjgp4fgprAg4Kat4Ka/4Kak4Kaw4KeHIOKAnOCmsOCmv+CmquCni+CmsOCnjeCmnyDgppXg' +
    'prDgp4HgpqjigJ0g4Kas4KeL4Kak4Ka+4Kau4KeHIOCmnOCmvuCmqOCmvuCmqOClpDwvbGk+CiAgICA8bGk+PHN0cm9uZz7gpprg' +
    'pr7gppXgprDgpr86PC9zdHJvbmc+IOCmmuCmvuCmleCmsOCmvyDgpqrgp4fgpqTgp4cg4KaG4KaX4KeHIOCmn+CmvuCmleCmvi/g' +
    'pqvgpr8g4Kaa4Ka+4KaH4Kay4KeHIOCmpuCnh+CmrOCnh+CmqCDgpqjgpr4g4oCUIOCmhuCmuOCmsiDgpqjgpr/gpq/gprzgp4vg' +
    'ppfgpqbgpr7gpqTgpr4g4Kaf4Ka+4KaV4Ka+IOCmmuCmvuCmr+CmvCDgpqjgpr7gpaQ8L2xpPgogICAgPGxpPjxzdHJvbmc+4Kah' +
    '4Ka+4KaV4KeN4Kak4Ka+4KawOjwvc3Ryb25nPiDgpprgp4fgpq7gp43gpqzgpr7gprDgp4cg4KaX4Ka/4Kav4Ka84KeHIOCmoeCm' +
    'vuCmleCnjeCmpOCmvuCmsOCnh+CmsCDgpqrgprDgpr/gpprgpq/gprwg4KaTIOCmr+Cni+Cml+CnjeCmr+CmpOCmviDgpq/gpr7g' +
    'pprgpr7gpocg4KaV4Kaw4KeHIOCmqOCmv+CmqOClpDwvbGk+CiAgICA8bGk+PHN0cm9uZz7gpqzgpr7gprjgpr4g4Kat4Ka+4Kah' +
    '4Ka84Ka+Ojwvc3Ryb25nPiDgpqzgpr7gprjgpr4g4Kao4Ka+IOCmpuCnh+CmluCnhyDgpoXgppfgp43gprDgpr/gpq4v4Kas4KeB' +
    '4KaV4Ka/4KaCIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWkPC9saT4KICAgIDxsaT48c3Ryb25n' +
    'PuCmsOCmleCnjeCmpDo8L3N0cm9uZz4g4Kaw4KaV4KeN4Kak4KeH4KawIOCmnOCmqOCnjeCmryDgppXgppbgpqjgp4sg4KaF4KaX' +
    '4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDgpqbgp4fgpqzgp4fgpqgg4Kao4Ka+4KWkIOCmueCmvuCmuOCmquCmvuCmpOCmvuCm' +
    'suCnhyDgppfgpr/gpq/gprzgp4cg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCngeCmqOClpDwvbGk+CiAgICA8bGk+PHN0cm9uZz7g' +
    'prngpr7gprDgpr7gpqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+Ojwvc3Ryb25nPiDgppzgpr/gpqjgpr/gprgg4Kar4KeH4Kaw4Kak' +
    'IOCmpuCnh+Cmk+Cmr+CmvOCmvuCmsCDgpobgppfgp4cg4KaG4Ka44KayIOCmruCmvuCmsuCmv+CmlSDgppXgpr/gpqjgpr4g4Kav' +
    '4Ka+4Kaa4Ka+4KaHIOCmleCmsOCngeCmqOClpDwvbGk+CiAgICA8bGk+PHN0cm9uZz7gpq7gpr/gprjgp43gpqTgp43gprDgpr8v' +
    '4Kaf4Ka/4KaJ4Ka24KaoOjwvc3Ryb25nPiDgppXgpr7gppwg4Kas4Ka+IOCmquCmoeCmvOCmviDgprbgp4HgprDgp4HgprAg4KaG' +
    '4KaX4KeHIOCmruCmnOCngeCmsOCmvy/gpqvgpr8g4Kag4Ka/4KaVIOCmleCmsOCnhyDgpqjgpr/gpqgsIOCmr+Cni+Cml+CnjeCm' +
    'r+CmpOCmviDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4Kao4KWkPC9saT4KICA8bGk+PHN0cm9uZz7gppfgpr7gpqHgprzgpr8g' +
    '4Kat4Ka+4Kah4Ka84Ka+Ojwvc3Ryb25nPiDgppfgpr7gpqHgprzgpr8g4KaTIOCmoeCnjeCmsOCmvuCmh+CmreCmvuCmsCDgpq/g' +
    'pr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmreCmvuCmoeCmvOCmviDgpqDgpr/gppUg4KaV4Kaw4KeB4KaoLCDgpoXgppfgp43gprDg' +
    'pr/gpq7gp4fgprAg4KaG4KaX4KeHIOCml+CmvuCmoeCmvOCmvyDgpqbgp4fgppbgp4HgpqjgpaQ8L2xpPgogIDxsaT48c3Ryb25n' +
    'PuCmleCng+Cmt+CmvyDgpqzgpr7gppzgpr7gprA6PC9zdHJvbmc+IOCmq+CmuOCmsiDgpqbgp4fgppbgp4cg4KaT4Kac4KaoL+Cm' +
    'ruCmvuCmqCDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmn+CmvuCmleCmviDgpqbgpr/gpqjgpaQ8L2xpPgogIDxsaT48c3Ry' +
    'b25nPuCmquCmvuCmh+CmleCmvuCmsOCmvyDgpqzgpr7gppzgpr7gprA6PC9zdHJvbmc+IOCmheCml+CnjeCmsOCmv+CmriDgpp/g' +
    'pr7gppXgpr4g4Kaq4Ka+4Kag4Ka+4Kao4KeL4KawIOCmhuCml+CnhyDgpqzgpr/gppXgp43gprDgp4fgpqTgpr4g4KaTIOCmruCm' +
    'vuCmsiDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4KaoLCDgprjgpq7gp43gpq3gpqwg4Ka54Kay4KeHIOCmleCnjeCmr+CmvuCm' +
    'tiDgpoXgpqgg4Kah4KeH4Kay4Ka/4Kat4Ka+4Kaw4Ka/4Kak4KeHIOCmqOCmv+CmqOClpDwvbGk+CiAgPC91bD4KPC9zZWN0aW9u' +
    'PgoKPHNlY3Rpb24gY2xhc3M9ImZhcSIgaWQ9ImZhcSIgYXJpYS1sYWJlbGxlZGJ5PSJmYXFUaXRsZSI+CiAgPGgyIGlkPSJmYXFU' +
    'aXRsZSI+4Ka44Ka+4Kan4Ka+4Kaw4KajIOCmquCnjeCmsOCmtuCnjeCmqDwvaDI+CiAgPGRldGFpbHM+PHN1bW1hcnk+4Kas4Ka/' +
    '4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCmv+CmpOCnhyDgppXgpr8g4Kaf4Ka+4KaV4Ka+IOCmsuCmvuCml+Cnhz88L3N1bW1hcnk+' +
    'PHA+4Kao4Ka+LCBBcG5hciBTaGViYS3gpqTgp4cg4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCmviDgprjgpq7gp43gpqrgp4LgprDg' +
    'p43gpqMg4Kar4KeN4Kaw4Ka/4KWkIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgppbgp4vgprLgpr7gprDgppMg4Kam' +
    '4Kaw4KaV4Ka+4KawIOCmqOCnh+Cmh+ClpDwvcD48L2RldGFpbHM+CiAgPGRldGFpbHM+PHN1bW1hcnk+4KaV4KeN4Kaw4KeH4Kak' +
    '4Ka+IOCmhuCmruCmvuCmsCDgprjgpr7gpqXgp4cg4KaV4KeA4Kat4Ka+4Kas4KeHIOCmr+Cni+Cml+CmvuCmr+Cni+CmlyDgppXg' +
    'prDgpqzgp4c/PC9zdW1tYXJ5PjxwPuCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqOCnhyDgpobgpqrgpqjgpr7gprAg4Kau4KeL4Kas' +
    '4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsCDgpqXgpr7gppXgpqzgp4fgpaQg4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmuOCmsOCmvuCm' +
    'uOCmsOCmvyDgppXgprIg4Kas4Ka+IOCmueCni+Cmr+CmvOCmvuCmn+CmuOCmheCnjeCmr+CmvuCmquCnhyDgpq/gp4vgppfgpr7g' +
    'pq/gp4vgppcg4KaV4Kaw4Kas4KeH4KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0YWlscz48c3VtbWFyeT7gppzgpr/gpqjgpr/gprgg' +
    '4Kas4Ka/4KaV4KeN4Kaw4Ka/IOCmueCmr+CmvOCnhyDgppfgp4fgprLgp4cg4KaV4KeAIOCmleCmsOCmrD88L3N1bW1hcnk+PHA+' +
    '4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCnh+Cmk+Cmr+CmvOCmvuCmsCDgprjgpq7gpq/gprwg4Kaq4Ka+4KaT4Kav4Ka8' +
    '4Ka+IOCml+Cni+CmquCmqCDgppXgp4vgpqEg4Kam4Ka/4Kav4Ka84KeHIOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqOCnhyDigJzg' +
    'pqzgpr/gppXgp43gprDgpr8g4Ka54Kav4Ka84KeHIOCml+Cnh+Cmm+Cnh+KAnSDgprLgpr/gppbgp4Hgpqgg4Kas4Ka+IOCmruCn' +
    'geCmm+CnhyDgpqvgp4fgprLgp4HgpqjgpaQ8L3A+PC9kZXRhaWxzPgogIDxkZXRhaWxzPjxzdW1tYXJ5PuCml+Cni+CmquCmqCDg' +
    'ppXgp4vgpqEg4Ka54Ka+4Kaw4Ka/4Kav4Ka84KeHIOCmq+Cnh+CmsuCmsuCnhz88L3N1bW1hcnk+PHA+4KaV4KeL4KahIOCmhuCm' +
    'ruCmsOCmviDgpqvgp4fgprDgpqQg4Kam4Ka/4Kak4KeHIOCmquCmvuCmsOCmvyDgpqjgpr4sIOCmpOCmvuCmhyDgppXgp4vgpqHg' +
    'pp/gpr4g4Kay4Ka/4KaW4KeHIOCmsOCmvuCmluCngeCmqCDgpqzgpr4g4Ka44KeN4KaV4KeN4Kaw4Ka/4Kao4Ka24KafIOCmqOCm' +
    'v+CmqOClpCDgppXgp4vgpqEg4Kab4Ka+4Kah4Ka84Ka+IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCmqCDgpq7gp4vgppvgpr4g4Kav' +
    '4Ka+4Kas4KeHIOCmqOCmvuClpDwvcD48L2RldGFpbHM+CiAgPGRldGFpbHM+PHN1bW1hcnk+4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq' +
    '4KaoIOCmleCmpOCmpuCmv+CmqCDgpqXgpr7gppXgp4c/PC9zdW1tYXJ5PjxwPuCmquCnjeCmsOCmpOCmv+Cmn+CmviDgpqzgpr/g' +
    'ppzgp43gpp7gpr7gpqrgpqgg4Kep4KemIOCmpuCmv+CmqCDgpqXgpr7gppXgp4fgpaQg4Kau4KeH4Kav4Ka84Ka+4KamIOCmtuCn' +
    'h+CmtyDgprngprLgp4cg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4Kaf4Ka+IOCmpOCmvuCmsuCmv+CmleCmviDgpqXgp4fgppXg' +
    'p4cg4Ka44Kaw4KeHIOCmr+CmvuCmrOCnh+ClpCDgpqTgppbgpqgg4KaX4KeL4Kaq4KaoIOCmleCni+CmoSDgpqbgpr/gpq/gprzg' +
    'p4cg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4Kaf4Ka+IOCmluCngeCmsuCnhyDigJzgpobgpqzgpr7gprAg4Kas4Ka/4KaV4KeN' +
    '4Kaw4Ka/4KawIOCmnOCmqOCnjeCmryDgpqbgpr/gpqjigJ0g4Kaa4Ka+4Kaq4Kay4KeH4KaHIOCmhuCmrOCmvuCmsCDgp6ngp6Yg' +
    '4Kam4Ka/4Kao4KeH4KawIOCmnOCmqOCnjeCmryDgpprgpr7gprLgp4Eg4Ka54Kas4KeH4KWkIOCmrOCmv+CmnOCnjeCmnuCmvuCm' +
    'quCmqCDgpqzgpqbgprLgpr7gprLgp4fgppMg4Kau4KeH4Kav4Ka84Ka+4KamIOCmqOCmpOCngeCmqCDgppXgprDgp4cg4Ka24KeB' +
    '4Kaw4KeBIOCmueCmr+CmvOClpDwvcD48L2RldGFpbHM+CiAgPGRldGFpbHM+PHN1bW1hcnk+4Kar4KeL4Kao4KeHIOCmheCnjeCm' +
    'r+CmvuCmquCnh+CmsCDgpq7gpqTgp4sg4Kaw4Ka+4KaW4Ka+IOCmr+CmvuCmrOCnhz88L3N1bW1hcnk+PHA+4Ka54KeN4Kav4Ka+' +
    '4KaB4KWkIOCmrOCnjeCmsOCmvuCmieCmnOCmvuCmsOCnh+CmsCDgpq7gp4fgpqjgp4Eg4Kal4KeH4KaV4KeHIOKAnEFkZCB0byBI' +
    'b21lIHNjcmVlbuKAnSAvIOKAnOCmueCni+CmriDgprjgp43gppXgp43gprDgpr/gpqjgp4cg4Kav4KeL4KaXIOCmleCmsOCngeCm' +
    'qOKAnSDgpprgpr7gpqrgprLgp4fgpocgQXBuYXIgU2hlYmEt4KawIOCmhuCmh+CmleCmqCDgpqvgp4vgpqjgp4cg4KaF4KeN4Kav' +
    '4Ka+4Kaq4KeH4KawIOCmruCmpOCniyDgpqXgpr7gppXgpqzgp4fgpaQ8L3A+PC9kZXRhaWxzPgogIDxkZXRhaWxzPjxzdW1tYXJ5' +
    'PuCmleCni+CmqCDgppzgp4fgprLgpr7gprAg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCnh+Cmk+Cmr+CmvOCmviDgpq/g' +
    'pr7gpqzgp4c/PC9zdW1tYXJ5PjxwPuCmrOCmvuCmguCmsuCmvuCmpuCnh+CmtuCnh+CmsCDgp6zgp6og4Kac4KeH4Kay4Ka+4Kaw' +
    'IOCmr+Cnh+CmleCni+CmqOCniyDgppzgpr7gpq/gprzgppfgpr4g4Kal4KeH4KaV4KeHIOCmrOCmv+CmnOCnjeCmnuCmvuCmquCm' +
    'qCDgpqbgp4fgppPgpq/gprzgpr4g4Kav4Ka+4Kas4KeH4KWkPC9wPjwvZGV0YWlscz4KICA8ZGV0YWlscz48c3VtbWFyeT7gpqHg' +
    'pr7gppXgp43gpqTgpr7gprAv4Kam4KeL4KaV4Ka+4Kao4KeH4KawIOCmpOCmpeCnjeCmryDgppXgp4Dgpq3gpr7gpqzgp4cg4Kav' +
    '4KeL4KaXIOCmleCmsOCmrD88L3N1bW1hcnk+PHA+4oCcKyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4Kao4oCdIOCmmuCnh+Cm' +
    'quCnhyDgpqHgpr7gppXgp43gpqTgpr7gprAg4Kas4Ka+IOCmrOCnjeCmr+CmrOCmuOCmvi/gpqbgp4vgppXgpr7gpqgg4Kas4KeH' +
    '4Kab4KeHIOCmqOCmv+CmqCwg4Kao4Ka+4KauLeCmoOCmv+CmleCmvuCmqOCmvi3gpq7gp4vgpqzgpr7gpofgprIg4Kay4Ka/4KaW' +
    '4Kay4KeH4KaHIOCmpOCmvuCmsuCmv+CmleCmvuCmr+CmvCDgpongpqDgpqzgp4fgpaQg4Ka44Kau4KeN4Kaq4KeC4Kaw4KeN4Kaj' +
    'IOCmq+CnjeCmsOCmv+ClpDwvcD48L2RldGFpbHM+CiAgPGRldGFpbHM+PHN1bW1hcnk+4Kaa4Ka+4KaV4Kaw4Ka/4KawIOCmrOCm' +
    'v+CmnOCnjeCmnuCmvuCmquCmqCDgpqbgpr/gpqTgp4cg4Kaf4Ka+4KaV4Ka+IOCmsuCmvuCml+Cnhz88L3N1bW1hcnk+PHA+4Kao' +
    '4Ka+LCDgpprgpr7gppXgprDgpr/gprAg4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4Kao4KaTIOCmq+CnjeCmsOCmv+ClpCDgpqTgpqzg' +
    'p4cg4Kaa4Ka+4KaV4Kaw4Ka/4Kaq4KeN4Kaw4Ka+4Kaw4KeN4Kal4KeA4KawIOCmleCmvuCmm+CnhyDgppXgppbgpqjgp4sg4Kaf' +
    '4Ka+4KaV4Ka+IOCmmuCmvuCmh+CmrOCnh+CmqCDgpqjgpr7gpaQ8L3A+PC9kZXRhaWxzPgo8L3NlY3Rpb24+Cgo8Zm9vdGVyPgog' +
    'IDxpbWcgc3JjPSIvaW1nL2xvZ28ucG5nP3Y9MTgiIGFsdD0iIiB3aWR0aD0iNTQiIGhlaWdodD0iNTQiIGNsYXNzPSJmb290ZXIt' +
    'bG9nbyI+CiAgPHAgY2xhc3M9ImZvb3Rlci1uYW1lIj5BcG5hciBTaGViYTwvcD4KICA8cD7gpqzgpr7gpoLgprLgpr7gpqbgp4fg' +
    'prbgp4fgprAg4Ka44KasIOCmuOCnh+CmrOCmviDgpo/gppUg4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka84KWkPGJyPvCfm5Ig4Kau' +
    '4Ka+4Kaw4KeN4KaV4KeH4KafIOCmrOCmv+CmreCmvuCmlzog4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+IMK3IOCmquCmvuCmh+Cm' +
    'leCmvuCmsOCmvyDgpqzgpr7gppzgpr7gprAgwrcg4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCmoeCmvOCmviDCtyDgppXgp4Pgprfg' +
    'pr8g4Kas4Ka+4Kac4Ka+4KawIMK3IOCmrOCnjeCmr+CmrOCmuOCmvi/gpqbgp4vgppXgpr7gpqg8YnI+8J+knSDgprjgp4fgpqzg' +
    'pr4g4Kas4Ka/4Kat4Ka+4KaXOiDgpprgpr7gppXgprDgpr8gwrcg4Kah4Ka+4KaV4KeN4Kak4Ka+4KawIMK3IOCmrOCmvuCmuOCm' +
    'viDgpq3gpr7gpqHgprzgpr4gwrcg4Kau4Ka/4Ka44KeN4Kak4KeN4Kaw4Ka/IOCmkyDgprjgp4fgpqzgpr4gwrcg4Kaf4Ka/4KaJ' +
    '4Ka24KaoIOCmkyDgprbgpr/gppXgp43gprfgppUgwrcg4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+IMK3IOCmueCmvuCmsOCmvuCm' +
    'qOCniy3gpqrgpr7gppPgpq/gprzgpr4gwrcg4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCDCtyDgpqrgp43gprDgprbg' +
    'p43gpqjgp4vgpqTgp43gpqTgprA8L3A+CiAgPHAgY2xhc3M9InNtYWxsIj7gprLgp4fgpqjgpqbgp4fgpqgg4KaTIOCmr+Cni+Cm' +
    'l+CmvuCmr+Cni+Cml+Cnh+CmsCDgpqbgpr7gpq/gprzgpr/gpqTgp43gpqwg4Kam4KeB4KaHIOCmquCmleCnjeCmt+Cnh+CmsCDg' +
    'pqjgpr/gppzgp4fgprDgpaQg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCnhyDgprjgpr/gpqbgp43gpqfgpr7gpqjgp43gpqQg4Kao' +
    '4Ka/4Kao4KWkIOCmheCml+CnjeCmsOCmv+CmriDgpp/gpr7gppXgpr4g4Kaq4Ka+4Kag4Ka+4Kas4KeH4KaoIOCmqOCmvuClpDwv' +
    'cD4KICA8cCBjbGFzcz0ic21hbGwiPjxhIGhyZWY9Ii9wcml2YWN5IiBzdHlsZT0iY29sb3I6I2ZmZiI+4KaX4KeL4Kaq4Kao4KeA' +
    '4Kav4Ka84Kak4Ka+IOCmqOCngOCmpOCmvzwvYT4gwrcgPGEgaHJlZj0iL3Rlcm1zIiBzdHlsZT0iY29sb3I6I2ZmZiI+4Kas4KeN' +
    '4Kav4Kas4Ka54Ka+4Kaw4KeH4KawIOCmtuCmsOCnjeCmpDwvYT48L3A+CjwvZm9vdGVyPgoKPG5hdiBjbGFzcz0iYm90dG9tLW5h' +
    'diIgYXJpYS1sYWJlbD0i4Kau4KeL4Kas4Ka+4KaH4KayIOCmruCnh+CmqOCngSI+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRh' +
    'dGEtbmF2PSJob21lIj48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+PoDwvc3Bhbj7gprngp4vgpq48L2J1dHRvbj4KICA8YnV0' +
    'dG9uIHR5cGU9ImJ1dHRvbiIgZGF0YS1uYXY9Im1hcmtldCI+PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPvCfm5I8L3NwYW4+4Kau' +
    '4Ka+4Kaw4KeN4KaV4KeH4KafPC9idXR0b24+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJib3R0b20tcG9zdCIgZGF0' +
    'YS1vcGVuLXBvc3QgYXJpYS1sYWJlbD0i4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqCI+PHNwYW4gYXJpYS1oaWRkZW49InRy' +
    'dWUiPis8L3NwYW4+PHNtYWxsPuCmquCni+CmuOCnjeCmnzwvc21hbGw+PC9idXR0b24+CiAgPGJ1dHRvbiB0eXBlPSJidXR0b24i' +
    'IGRhdGEtbmF2PSJzZXJ2aWNlIj48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+knTwvc3Bhbj7gprjgp4fgpqzgpr48L2J1dHRv' +
    'bj4KICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgZGF0YS1uYXY9Im1vcmUiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7imLA8L3Nw' +
    'YW4+4KaG4Kaw4KeLPC9idXR0b24+CjwvbmF2PgoKPCEtLSDgpqzgpr/gppzgp43gpp7gpr7gpqrgpqjgp4fgprAg4Kas4Ka/4Ka4' +
    '4KeN4Kak4Ka+4Kaw4Ka/4KakIC0tPgo8ZGl2IGlkPSJkZXRhaWxNb2RhbCIgY2xhc3M9Im1vZGFsIiBoaWRkZW4gcm9sZT0iZGlh' +
    'bG9nIiBhcmlhLW1vZGFsPSJ0cnVlIiBhcmlhLWxhYmVsPSLgpqzgpr/gppzgp43gpp7gpr7gpqrgpqjgp4fgprAg4Kas4Ka/4Ka4' +
    '4KeN4Kak4Ka+4Kaw4Ka/4KakIj4KICA8ZGl2IGNsYXNzPSJtb2RhbC1jYXJkIj4KICAgIDxidXR0b24gY2xhc3M9Im1vZGFsLWNs' +
    'b3NlIiB0eXBlPSJidXR0b24iIGRhdGEtY2xvc2UgYXJpYS1sYWJlbD0i4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqCI+4pyVPC9i' +
    'dXR0b24+CiAgICA8ZGl2IGlkPSJkZXRhaWxCb2R5Ij48L2Rpdj4KICA8L2Rpdj4KPC9kaXY+Cgo8IS0tIOCmrOCmv+CmnOCnjeCm' +
    'nuCmvuCmquCmqCDgpqrgp4vgprjgp43gpp8gLyDgpo/gpqHgpr/gpp/gp4fgprAg4Kar4Kaw4KeN4KauIC0tPgo8ZGl2IGlkPSJw' +
    'b3N0TW9kYWwiIGNsYXNzPSJtb2RhbCIgaGlkZGVuIHJvbGU9ImRpYWxvZyIgYXJpYS1tb2RhbD0idHJ1ZSIgYXJpYS1sYWJlbD0i' +
    '4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmpuCmv+CmqCI+CiAgPGRpdiBjbGFzcz0ibW9kYWwtY2FyZCI+CiAgICA8YnV0dG9u' +
    'IGNsYXNzPSJtb2RhbC1jbG9zZSIgdHlwZT0iYnV0dG9uIiBkYXRhLWNsb3NlIGFyaWEtbGFiZWw9IuCmrOCmqOCnjeCmpyDgppXg' +
    'prDgp4HgpqgiPuKclTwvYnV0dG9uPgogICAgPGgyIGlkPSJwb3N0VGl0bGUiPuCmquCni+CmuOCnjeCmnyDgppXgprDgp4Hgpqg8' +
    'L2gyPgogICAgPHAgY2xhc3M9ImhpbnQiIGlkPSJwb3N0U3ViIj7gprjgpq7gp43gpqrgp4LgprDgp43gpqMg4Kar4KeN4Kaw4Ka/' +
    '4KWkIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmnyDgprLgpr7gppfgpqzgp4cg4Kao4Ka+4KWkPC9wPgogICAgPGZvcm0g' +
    'aWQ9InBvc3RGb3JtIiBub3ZhbGlkYXRlPgogICAgICA8ZmllbGRzZXQgY2xhc3M9InR5cGUtY2hvb3NlciIgaWQ9InR5cGVDaG9v' +
    'c2VyIj4KICAgICAgICA8bGVnZW5kPuCmleCngCDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4Kas4KeH4KaoPyAqPC9sZWdlbmQ+CiAg' +
    'ICAgICAgPGRpdiBjbGFzcz0idHlwZS1ncmlkIiBpZD0idHlwZUdyaWQiPjwvZGl2PgogICAgICA8L2ZpZWxkc2V0PgogICAgICA8' +
    'bGFiZWw+PHNwYW4gaWQ9InBob3RvTGFiZWwiPuCmm+CmrOCmvyAo4Ka44Kaw4KeN4Kas4KeL4Kaa4KeN4KaaIOCnquCmn+Cmviwg' +
    '4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4cpPC9zcGFuPgogICAgICAgIDxpbnB1dCBpZD0icGhvdG9zIiB0eXBl' +
    'PSJmaWxlIiBhY2NlcHQ9ImltYWdlL2pwZWcsaW1hZ2UvcG5nLGltYWdlL3dlYnAiIG11bHRpcGxlPgogICAgICAgIDxzcGFuIGNs' +
    'YXNzPSJoaW50Ij7gpq3gpr7gprLgp4sg4Kab4Kas4Ka/IOCmpuCmv+CmsuCnhyDgpq7gpr7gpqjgp4Hgprcg4Kas4KeH4Ka24Ka/' +
    'IOCmhuCml+CnjeCmsOCmueCngCDgprngpq/gprzgpaQg4Kas4Kah4Ka8IOCmm+CmrOCmvyDgpqjgpr/gppzgp4cg4Kal4KeH4KaV' +
    '4KeH4KaHIOCmm+Cni+CmnyDgprngpq/gprzgp4cg4Kav4Ka+4Kas4KeH4KWkPC9zcGFuPgogICAgICA8L2xhYmVsPgogICAgICA8' +
    'ZGl2IGlkPSJwaG90b1ByZXZpZXciIGNsYXNzPSJwaG90by1wcmV2aWV3Ij48L2Rpdj4KICAgICAgPGxhYmVsIGlkPSJ0aXRsZUZp' +
    'ZWxkIj48c3BhbiBpZD0idGl0bGVMYWJlbCI+4Kac4Ka/4Kao4Ka/4Ka44KeH4KawIOCmqOCmvuCmriAqPC9zcGFuPgogICAgICAg' +
    'IDxpbnB1dCBuYW1lPSJ0aXRsZSIgcmVxdWlyZWQgbWF4bGVuZ3RoPSI5MCIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCmqDogU2Ft' +
    'c3VuZyBHYWxheHkgQTUyIOCmruCni+CmrOCmvuCmh+CmsiIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICA8L2xhYmVsPgogICAg' +
    'ICA8bGFiZWwgaWQ9Im9yZ0ZpZWxkIiBoaWRkZW4+PHNwYW4gaWQ9Im9yZ0xhYmVsIj7gpqrgp43gprDgpqTgpr/gprfgp43gpqDg' +
    'pr7gpqgv4Kaa4KeH4Kau4KeN4Kas4Ka+4Kaw4KeH4KawIOCmqOCmvuCmrjwvc3Bhbj4KICAgICAgICA8aW5wdXQgbmFtZT0ib3Jn' +
    'IiBtYXhsZW5ndGg9IjkwIiBwbGFjZWhvbGRlcj0iIiBhdXRvY29tcGxldGU9Im9mZiI+CiAgICAgIDwvbGFiZWw+CiAgICAgIDxk' +
    'aXYgY2xhc3M9InJvdyI+CiAgICAgICAgPGxhYmVsPjxzcGFuIGlkPSJjYXRlZ29yeUxhYmVsIj7gppXgp43gpq/gpr7gpp/gpr7g' +
    'ppfgprDgpr8gKjwvc3Bhbj4KICAgICAgICAgIDxzZWxlY3QgbmFtZT0iY2F0ZWdvcnkiIGlkPSJjYXRlZ29yeUlucHV0IiByZXF1' +
    'aXJlZD48L3NlbGVjdD4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJlbCBpZD0iY29uZGl0aW9uRmllbGQiPuCmnOCmv+Cm' +
    'qOCmv+CmuOCnh+CmsCDgpoXgpqzgprjgp43gpqXgpr4gKgogICAgICAgICAgPHNlbGVjdCBuYW1lPSJjb25kaXRpb24iIGlkPSJj' +
    'b25kaXRpb25JbnB1dCI+PC9zZWxlY3Q+CiAgICAgICAgPC9sYWJlbD4KICAgICAgICA8bGFiZWwgaWQ9InZpc2l0aW5nRmllbGQi' +
    'IGhpZGRlbj7gprDgp4vgppfgp4Ag4Kam4KeH4KaW4Ka+4KawIOCmuOCmruCmr+CmvAogICAgICAgICAgPGlucHV0IG5hbWU9InZp' +
    'c2l0aW5nVGltZSIgbWF4bGVuZ3RoPSI5MCIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCmqDog4Ka24Kao4Ka/4oCT4Kas4KeD4Ka5' +
    '4KaDLCDgpqzgpr/gppXgpr7gprIg4Ker4Kaf4Ka+4oCT4Kaw4Ka+4KakIOCnr+Cmn+CmviIgYXV0b2NvbXBsZXRlPSJvZmYiPgog' +
    'ICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsIGlkPSJyb29tc0ZpZWxkIiBoaWRkZW4+4Kaw4KeB4KauL+CmrOCmvuCmpeCm' +
    'sOCngeCmrgogICAgICAgICAgPGlucHV0IG5hbWU9InJvb21zIiBtYXhsZW5ndGg9IjMwIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau' +
    '4KaoOiDgp6kg4Kaw4KeB4KauLCDgp6gg4Kas4Ka+4KalIiBhdXRvY29tcGxldGU9Im9mZiI+CiAgICAgICAgPC9sYWJlbD4KICAg' +
    'ICAgICA8bGFiZWwgaWQ9Imxhc3REb25hdGlvbkZpZWxkIiBoaWRkZW4+4Ka24KeH4Ka3IOCmsOCmleCnjeCmpCDgpqbgp4fgppPg' +
    'pq/gprzgpr7gprAg4Kak4Ka+4Kaw4Ka/4KaWICjgpqjgpr4g4Kam4Ka/4Kay4KeH4KaTIOCmmuCmsuCmrOCnhykKICAgICAgICAg' +
    'IDxpbnB1dCBuYW1lPSJsYXN0RG9uYXRpb24iIHR5cGU9ImRhdGUiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsIGlk' +
    'PSJldmVudERhdGVGaWVsZCIgaGlkZGVuPuCmueCmvuCmsOCmvuCmqOCniy/gpqrgpr7gppPgpq/gprzgpr7gprAg4Kak4Ka+4Kaw' +
    '4Ka/4KaWICjgpqjgpr4g4Kam4Ka/4Kay4KeH4KaTIOCmmuCmsuCmrOCnhykKICAgICAgICAgIDxpbnB1dCBuYW1lPSJldmVudERh' +
    'dGUiIHR5cGU9ImRhdGUiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsIGlkPSJtaW5RdHlGaWVsZCIgaGlkZGVuPuCm' +
    'leCmruCmquCmleCnjeCmt+CnhyDgppXgpqQg4Kaq4Ka/4Ka4IOCmqOCmv+CmpOCnhyDgprngpqzgp4cgKgogICAgICAgICAgPGlu' +
    'cHV0IG5hbWU9Im1pblF0eSIgaW5wdXRtb2RlPSJudW1lcmljIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgp6fgp6giIGF1' +
    'dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJlbCBpZD0id2FudFF0eUZpZWxkIiBoaWRkZW4+' +
    '4KaV4KakIOCmquCmv+CmuC/gpqrgprDgpr/gpq7gpr7gpqMg4Kau4Ka+4KayIOCmsuCmvuCml+CmrOCnhyAqCiAgICAgICAgICA8' +
    'aW5wdXQgbmFtZT0id2FudFF0eSIgaW5wdXRtb2RlPSJudW1lcmljIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiDgp6vgp6bg' +
    'p6YiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgICA8L2xhYmVsPgogICAgICA8L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0icm93' +
    'Ij4KICAgICAgICA8bGFiZWwgaWQ9InByaWNlRmllbGQiPjxzcGFuIGlkPSJwcmljZUxhYmVsIj7gpqbgpr7gpq4gKOCmn+CmvuCm' +
    'leCmvikgKjwvc3Bhbj4KICAgICAgICAgIDxpbnB1dCBuYW1lPSJwcmljZSIgaW5wdXRtb2RlPSJudW1lcmljIiBwbGFjZWhvbGRl' +
    'cj0i4Kav4KeH4Kau4KaoOiDgp6fgp67gp6bgp6bgp6YiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgICA8L2xhYmVsPgogICAg' +
    'ICAgIDxsYWJlbCBpZD0ic2FsYXJ5TWF4RmllbGQiIGhpZGRlbj7gprjgprDgp43gpqzgp4vgpprgp43gppog4Kas4KeH4Kak4Kao' +
    'ICjgpp/gpr7gppXgpr4pCiAgICAgICAgICA8aW5wdXQgbmFtZT0ic2FsYXJ5TWF4IiBpbnB1dG1vZGU9Im51bWVyaWMiIHBsYWNl' +
    'aG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCnqOCnq+CnpuCnpuCnpiIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICAgIDwvbGFiZWw+' +
    'CiAgICAgICAgPGxhYmVsIGNsYXNzPSJjaGVjayIgaWQ9Im5lZ290aWFibGVGaWVsZCI+CiAgICAgICAgICA8aW5wdXQgbmFtZT0i' +
    'bmVnb3RpYWJsZSIgdHlwZT0iY2hlY2tib3giPiA8c3BhbiBpZD0ibmVnb3RpYWJsZUxhYmVsIj7gpqbgpr7gpq4g4KaG4Kay4KeL' +
    '4Kaa4Kao4Ka+IOCmleCmsOCmviDgpq/gpr7gpqzgp4c8L3NwYW4+CiAgICAgICAgPC9sYWJlbD4KICAgICAgPC9kaXY+CiAgICAg' +
    'IDxsYWJlbCBpZD0iZGVsaXZlcnlGaWVsZCIgaGlkZGVuPuCmoeCnh+CmsuCmv+CmreCmvuCmsOCmvyDgpqTgpqXgp43gpq8gKOCm' +
    'leCni+CmqCDgppzgp4fgprLgpr7gpq/gprwg4Kaq4Ka+4Kag4Ka+4Kak4KeHIOCmquCmvuCmsOCmrOCnh+CmqCAvIOCmleCngeCm' +
    'sOCmv+Cmr+CmvOCmvuCmsOCnhyDgpqrgpr7gpqDgpr7gpqgg4KaV4Ka/IOCmqOCmvikKICAgICAgICA8aW5wdXQgbmFtZT0iZGVs' +
    'aXZlcnlJbmZvIiBtYXhsZW5ndGg9IjIwMCIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCmqDog4Ka44Ka+4Kaw4Ka+4Kam4KeH4Ka2' +
    '4KeHIOCmleCngeCmsOCmv+Cmr+CmvOCmvuCmsOCnhyDgpqrgpr7gpqDgpr7gpocsIOCmleCnjeCmr+CmvuCmtiDgpoXgpqgg4Kah' +
    '4KeH4Kay4Ka/4Kat4Ka+4Kaw4Ka/IiBhdXRvY29tcGxldGU9Im9mZiI+CiAgICAgIDwvbGFiZWw+CiAgICAgIDxsYWJlbCBpZD0i' +
    'cGF5bWVudFRlcm1zRmllbGQiIGhpZGRlbj7gpqrgp4fgpq7gp4fgpqjgp43gpp/gp4fgprAg4Ka24Kaw4KeN4KakCiAgICAgICAg' +
    'PHNlbGVjdCBuYW1lPSJwYXltZW50VGVybXMiIGlkPSJwYXltZW50VGVybXNJbnB1dCI+CiAgICAgICAgICA8b3B0aW9uIHZhbHVl' +
    'PSIiPuCmrOCnh+Cmm+CnhyDgpqjgpr/gpqggKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKTwvb3B0aW9uPgog' +
    'ICAgICAgICAgPG9wdGlvbiB2YWx1ZT0i4KaV4KeN4Kav4Ka+4Ka2IOCmheCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8g4KaG' +
    '4Kab4KeHIj7gppXgp43gpq/gpr7gprYg4KaF4KaoIOCmoeCnh+CmsuCmv+CmreCmvuCmsOCmvyDgpobgppvgp4c8L29wdGlvbj4K' +
    'ICAgICAgICAgIDxvcHRpb24gdmFsdWU9IuCmheCml+CnjeCmsOCmv+CmriDgpqrgp4fgpq7gp4fgpqjgp43gpp8iPuCmheCml+Cn' +
    'jeCmsOCmv+CmriDgpqrgp4fgpq7gp4fgpqjgp43gpp88L29wdGlvbj4KICAgICAgICAgIDxvcHRpb24gdmFsdWU9IuCmrOCmvuCm' +
    'leCmvy/gpprgp4HgppXgp43gpqTgpr8g4KaF4Kao4KeB4Kav4Ka+4Kav4Ka84KeAIj7gpqzgpr7gppXgpr8v4Kaa4KeB4KaV4KeN' +
    '4Kak4Ka/IOCmheCmqOCngeCmr+CmvuCmr+CmvOCngDwvb3B0aW9uPgogICAgICAgIDwvc2VsZWN0PgogICAgICAgIDxzcGFuIGNs' +
    'YXNzPSJoaW50Ij7gpp/gpr7gppXgpr4g4Kay4KeH4Kao4Kam4KeH4KaoIOCmk+Cmr+CmvOCnh+CmrOCmuOCmvuCmh+Cmn+CnhyDg' +
    'prngpq/gprwg4Kao4Ka+IOKAlCDgppXgp43gprDgp4fgpqTgpr4t4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmqOCmv+CmnOCn' +
    'h+CmsOCmviDgpqDgpr/gppUg4KaV4Kaw4Kas4KeH4Kao4KWkPC9zcGFuPgogICAgICA8L2xhYmVsPgogICAgICA8bGFiZWwgaWQ9' +
    'ImV4dHJhRmllbGQiIGhpZGRlbj48c3BhbiBpZD0iZXh0cmFMYWJlbCI+4Kak4Kal4KeN4KavPC9zcGFuPgogICAgICAgIDxpbnB1' +
    'dCBuYW1lPSJleHRyYSIgbWF4bGVuZ3RoPSIxNjAiIHBsYWNlaG9sZGVyPSIiIGF1dG9jb21wbGV0ZT0ib2ZmIj4KICAgICAgPC9s' +
    'YWJlbD4KICAgICAgPGxhYmVsPuCmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgpqzgpr/gpqzgprDgpqMKICAgICAgICA8dGV4' +
    'dGFyZWEgbmFtZT0iZGVzY3JpcHRpb24iIHJvd3M9IjQiIG1heGxlbmd0aD0iMjAwMCIgcGxhY2Vob2xkZXI9IuCmrOCmv+CmuOCn' +
    'jeCmpOCmvuCmsOCmv+CmpCDgprLgpr/gppbgp4Hgpqgg4oCUIOCmruCmvuCmqOCngeCmtyDgpq/gpqQg4Kac4Ka+4Kao4Kas4KeH' +
    'LCDgpqTgpqQg4KaG4KaX4KeN4Kaw4Ka54KeAIOCmueCmrOCnh+ClpCI+PC90ZXh0YXJlYT4KICAgICAgPC9sYWJlbD4KICAgICAg' +
    'PGRpdiBjbGFzcz0icm93Ij4KICAgICAgICA8bGFiZWw+4Kac4KeH4Kay4Ka+ICoKICAgICAgICAgIDxzZWxlY3QgbmFtZT0iZGlz' +
    'dHJpY3QiIGlkPSJkaXN0cmljdElucHV0IiByZXF1aXJlZD48L3NlbGVjdD4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxsYWJl' +
    'bD48c3BhbiBpZD0iYXJlYUxhYmVsIj7gpo/gprLgpr7gppXgpr4gLyDgpqDgpr/gppXgpr7gpqjgpr4gKjwvc3Bhbj4KICAgICAg' +
    'ICAgIDxpbnB1dCBuYW1lPSJhcmVhIiByZXF1aXJlZCBtYXhsZW5ndGg9IjE2MCIgcGxhY2Vob2xkZXI9IuCmr+Cnh+CmruCmqDog' +
    '4Kau4Ka/4Kaw4Kaq4KeB4KawIOCnp+CnpiIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICAgIDwvbGFiZWw+CiAgICAgIDwvZGl2' +
    'PgogICAgICA8ZGl2IGNsYXNzPSJsb2MtYm94Ij4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBidG4t' +
    'b3V0bGluZSBsb2MtYnRuIiBpZD0icG9zdExvY0J0biIgYXJpYS1wcmVzc2VkPSJmYWxzZSI+8J+TjSDgpobgpq7gpr7gprAg4KaF' +
    '4Kas4Ka44KeN4Kal4Ka+4KaoIOCmr+Cni+CmlyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgICA8c3BhbiBjbGFzcz0iaGlu' +
    'dCI+4KaF4Kas4Ka44KeN4Kal4Ka+4KaoIOCmpuCmv+CmsuCnhyDgpq7gpr7gpqjgp4Hgprcg4KaG4Kaq4Kao4Ka+4KawIOCmquCn' +
    'i+CmuOCnjeCmnyDgpqXgp4fgppXgp4cg4KaV4KakIOCmpuCnguCmsOCnhyDgpobgppvgp4cg4Kak4Ka+IOCmpuCnh+CmluCmpOCn' +
    'hyDgpqrgpr7gpqzgp4csIOCmhuCmtuCnh+CmquCmvuCmtuCnhyDgppbgp4HgpoHgppzgprLgp4cg4KaG4Kaq4Kao4Ka+4KawIOCm' +
    'quCni+CmuOCnjeCmnyDgpobgppfgp4cg4KaG4Ka44Kas4KeH4KWkIOCmuOCmoOCmv+CmlSDgpqzgpr7gpqHgprzgpr/gprAg4Kag' +
    '4Ka/4KaV4Ka+4Kao4Ka+IOCmpuCnh+CmluCmvuCmqOCniyDgprngpqzgp4cg4Kao4Ka+4KWkIOCmqOCmviDgpqbgpr/gprLgp4fg' +
    'ppMg4Kaq4KeL4Ka44KeN4KafIOCmueCmrOCnh+ClpDwvc3Bhbj4KICAgICAgICA8c3BhbiBjbGFzcz0iaGludCBsb2Mtc3RhdHVz' +
    'IiBpZD0icG9zdExvY1N0YXR1cyIgcm9sZT0ic3RhdHVzIj48L3NwYW4+CiAgICAgIDwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJy' +
    'b3ciPgogICAgICAgIDxsYWJlbD48c3BhbiBpZD0ic2VsbGVyTGFiZWwiPuCmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4gKjwvc3Bh' +
    'bj4KICAgICAgICAgIDxpbnB1dCBuYW1lPSJzZWxsZXJOYW1lIiByZXF1aXJlZCBtYXhsZW5ndGg9IjYwIiBwbGFjZWhvbGRlcj0i' +
    '4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmriIgYXV0b2NvbXBsZXRlPSJuYW1lIj4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxs' +
    'YWJlbD7gpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4KawICoKICAgICAgICAgIDxpbnB1dCBuYW1lPSJtb2JpbGUiIHJl' +
    'cXVpcmVkIGlucHV0bW9kZT0idGVsIiBwbGFjZWhvbGRlcj0iMDFYWFhYWFhYWFgiIGF1dG9jb21wbGV0ZT0idGVsIj4KICAgICAg' +
    'ICAgIDxzcGFuIGNsYXNzPSJoaW50Ij7gpo/gpocg4Kao4Kau4KeN4Kas4Kaw4KeHIOCmruCmvuCmqOCngeCmtyDgppXgprIg4KaV' +
    '4Kaw4Kas4KeH4KWkPC9zcGFuPgogICAgICAgIDwvbGFiZWw+CiAgICAgIDwvZGl2PgogICAgICA8aW5wdXQgbmFtZT0id2Vic2l0' +
    'ZSIgdHlwZT0idGV4dCIgdGFiaW5kZXg9Ii0xIiBhdXRvY29tcGxldGU9Im9mZiIgY2xhc3M9ImhvbmV5cG90IiBhcmlhLWhpZGRl' +
    'bj0idHJ1ZSI+CiAgICAgIDxwIGlkPSJwb3N0RXJyb3IiIGNsYXNzPSJlcnJvciIgcm9sZT0iYWxlcnQiIGhpZGRlbj48L3A+CiAg' +
    'ICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZyIgdHlwZT0ic3VibWl0IiBpZD0icG9zdFN1Ym1pdCI+4Kaq' +
    '4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqDwvYnV0dG9uPgogICAgPC9mb3JtPgogICAgPGRpdiBpZD0icG9zdFN1Y2Nlc3MiIGhp' +
    'ZGRlbj4KICAgICAgPGRpdiBjbGFzcz0ic3VjY2Vzcy1hcnQiIGFyaWEtaGlkZGVuPSJ0cnVlIj7inJM8L2Rpdj4KICAgICAgPGgz' +
    'PuCmquCni+CmuOCnjeCmnyDgprngpq/gprzgp4fgppvgp4chPC9oMz4KICAgICAgPHA+4KaG4Kaq4Kao4Ka+4KawIOCml+Cni+Cm' +
    'quCmqCDgppXgp4vgpqE8L3A+CiAgICAgIDxwIGNsYXNzPSJzZWNyZXQtY29kZSIgaWQ9InNlY3JldENvZGUiPjwvcD4KICAgICAg' +
    'PGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIiB0eXBlPSJidXR0b24iIGlkPSJjb3B5Q29kZUJ0biI+4KaV4KeL4KahIOCm' +
    'leCmquCmvyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgPHAgY2xhc3M9ImhpbnQgd2FybiI+4pqg77iPIOCmj+CmhyDgppXg' +
    'p4vgpqHgpp/gpr4g4KaP4KaW4Kao4KaHIOCmsuCmv+CmluCnhyDgprDgpr7gppbgp4Hgpqgg4Kas4Ka+IOCmuOCnjeCmleCnjeCm' +
    'sOCmv+CmqOCmtuCmnyDgpqjgpr/gpqjgpaQg4Kaq4KeL4Ka44KeN4KafIOCmrOCmpuCmsuCmvuCmpOCnhywg4Ka24KeH4Ka3IOCm' +
    'ueCmsuCnhyDgpqzgpqjgp43gpqcg4KaV4Kaw4Kak4KeHIOCmrOCmviDgpq7gp4HgppvgpqTgp4cg4KaP4KaHIOCmleCni+CmoSDg' +
    'prLgpr7gppfgpqzgp4fgpaQg4KaV4KeL4KahIOCmueCmvuCmsOCmvuCmsuCnhyDgpobgpq7gprDgpr4g4Kar4KeH4Kaw4KakIOCm' +
    'puCmv+CmpOCnhyDgpqrgpr7gprDgpqwg4Kao4Ka+4KWkPC9wPgogICAgICA8ZGl2IGNsYXNzPSJzdWNjZXNzLWFjdGlvbnMiPgog' +
    'ICAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4iIHR5cGU9ImJ1dHRvbiIgaWQ9InZpZXdNeUFkQnRuIj7gpobgpq7g' +
    'pr7gprAg4Kaq4KeL4Ka44KeN4KafIOCmpuCnh+CmluCngeCmqDwvYnV0dG9uPgogICAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBi' +
    'dG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0ic2hhcmVNeUFkQnRuIj7gprbgp4fgpq/gprzgpr7gprAg4KaV4Kaw4KeB4Kao' +
    'PC9idXR0b24+CiAgICAgIDwvZGl2PgogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdob3N0LWRhcmsiIHR5cGU9ImJ1dHRv' +
    'biIgZGF0YS1jbG9zZT7gpqzgpqjgp43gpqcg4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICA8L2Rpdj4KICA8L2Rpdj4KPC9kaXY+' +
    'CgoKPCEtLSDgpqrgp43gprDgprbgp43gpqgg4KaV4Kaw4Ka+IC0tPgo8ZGl2IGlkPSJhc2tNb2RhbCIgY2xhc3M9Im1vZGFsIiBo' +
    'aWRkZW4gcm9sZT0iZGlhbG9nIiBhcmlhLW1vZGFsPSJ0cnVlIiBhcmlhLWxhYmVsPSLgpqrgp43gprDgprbgp43gpqgg4KaV4Kaw' +
    '4KeB4KaoIj4KICA8ZGl2IGNsYXNzPSJtb2RhbC1jYXJkIj4KICAgIDxidXR0b24gY2xhc3M9Im1vZGFsLWNsb3NlIiB0eXBlPSJi' +
    'dXR0b24iIGRhdGEtY2xvc2UgYXJpYS1sYWJlbD0i4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqCI+4pyVPC9idXR0b24+CiAgICA8' +
    'aDI+4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCmsOCngeCmqDwvaDI+CiAgICA8cCBjbGFzcz0iaGludCI+4Ka44Kau4KeN4Kaq4KeC' +
    '4Kaw4KeN4KajIOCmq+CnjeCmsOCmv+ClpCDgpqjgpr7gpq4g4KaG4KawIOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzg' +
    'prAg4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4fgpaQ8L3A+CiAgICA8Zm9ybSBpZD0iYXNrRm9ybSIgbm92YWxp' +
    'ZGF0ZT4KICAgICAgPGxhYmVsPuCmhuCmquCmqOCmvuCmsCDgpqrgp43gprDgprbgp43gpqggKgogICAgICAgIDxpbnB1dCBuYW1l' +
    'PSJ0aXRsZSIgcmVxdWlyZWQgbWF4bGVuZ3RoPSIxNDAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCmmuCmn+CnjeCmn+Cm' +
    'l+CnjeCmsOCmvuCmruCnhyDgpq3gpr7gprLgp4sg4Ka24Ka/4Ka24KeBIOCmoeCmvuCmleCnjeCmpOCmvuCmsCDgppXgp4vgpqXg' +
    'pr7gpq/gprwg4Kaq4Ka+4KasPyIgYXV0b2NvbXBsZXRlPSJvZmYiPgogICAgICA8L2xhYmVsPgogICAgICA8bGFiZWw+4Kas4Ka/' +
    '4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakICjgpqXgpr7gppXgprLgp4cpCiAgICAgICAgPHRleHRhcmVhIG5hbWU9ImRldGFpbHMiIHJv' +
    'd3M9IjQiIG1heGxlbmd0aD0iMjAwMCIgcGxhY2Vob2xkZXI9IuCmhuCmsOCniyDgppXgpr/gppvgp4Eg4Kac4Ka+4Kao4Ka+4Kay' +
    '4KeHIOCmieCmpOCnjeCmpOCmsCDgpqrgp4fgpqTgp4cg4Ka44KeB4Kas4Ka/4Kan4Ka+IOCmueCmrOCnh+ClpCI+PC90ZXh0YXJl' +
    'YT4KICAgICAgPC9sYWJlbD4KICAgICAgPGRpdiBjbGFzcz0icm93Ij4KICAgICAgICA8bGFiZWw+4Kas4Ka/4Ka34Kav4Ka8ICoK' +
    'ICAgICAgICAgIDxzZWxlY3QgbmFtZT0idG9waWMiIGlkPSJxYVRvcGljSW5wdXQiIHJlcXVpcmVkPjwvc2VsZWN0PgogICAgICAg' +
    'IDwvbGFiZWw+CiAgICAgICAgPGxhYmVsPuCmnOCnh+CmsuCmviAo4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4cp' +
    'CiAgICAgICAgICA8c2VsZWN0IG5hbWU9ImRpc3RyaWN0IiBpZD0icWFEaXN0cmljdElucHV0Ij48L3NlbGVjdD4KICAgICAgICA8' +
    'L2xhYmVsPgogICAgICA8L2Rpdj4KICAgICAgPGxhYmVsPuCmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4gLyDgpqHgpr7gppXgpqjg' +
    'pr7gpq4gKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKQogICAgICAgIDxpbnB1dCBuYW1lPSJhc2tlck5hbWUi' +
    'IG1heGxlbmd0aD0iNjAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCmsOCmueCmv+CmriIgYXV0b2NvbXBsZXRlPSJvZmYi' +
    'PgogICAgICA8L2xhYmVsPgogICAgICA8aW5wdXQgbmFtZT0id2Vic2l0ZSIgdHlwZT0idGV4dCIgdGFiaW5kZXg9Ii0xIiBhdXRv' +
    'Y29tcGxldGU9Im9mZiIgY2xhc3M9ImhvbmV5cG90IiBhcmlhLWhpZGRlbj0idHJ1ZSI+CiAgICAgIDxwIGlkPSJhc2tFcnJvciIg' +
    'Y2xhc3M9ImVycm9yIiByb2xlPSJhbGVydCIgaGlkZGVuPjwvcD4KICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1ncmVlbiBi' +
    'dG4tYmlnIiB0eXBlPSJzdWJtaXQiIGlkPSJhc2tTdWJtaXQiPuCmquCnjeCmsOCmtuCnjeCmqCDgpqrgpr7gpqDgpr7gpqg8L2J1' +
    'dHRvbj4KICAgIDwvZm9ybT4KICAgIDxkaXYgaWQ9ImFza1N1Y2Nlc3MiIGhpZGRlbj4KICAgICAgPGRpdiBjbGFzcz0ic3VjY2Vz' +
    'cy1hcnQiIGFyaWEtaGlkZGVuPSJ0cnVlIj7inJM8L2Rpdj4KICAgICAgPGgzPuCmquCnjeCmsOCmtuCnjeCmqCDgpqrgpr7gpqDg' +
    'pr7gpqjgp4sg4Ka54Kav4Ka84KeH4Kab4KeHITwvaDM+CiAgICAgIDxwPuCmhuCmquCmqOCmvuCmsCDgppfgp4vgpqrgpqgg4KaV' +
    '4KeL4KahPC9wPgogICAgICA8cCBjbGFzcz0ic2VjcmV0LWNvZGUiIGlkPSJxYVNlY3JldENvZGUiPjwvcD4KICAgICAgPGJ1dHRv' +
    'biBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIiB0eXBlPSJidXR0b24iIGlkPSJjb3B5UWFDb2RlQnRuIj7gppXgp4vgpqEg4KaV4Kaq' +
    '4Ka/IOCmleCmsOCngeCmqDwvYnV0dG9uPgogICAgICA8cCBjbGFzcz0iaGludCB3YXJuIj7imqDvuI8g4Kaq4KeN4Kaw4Ka24KeN' +
    '4KaoIOCmruCngeCmm+CmpOCnhyDgpprgpr7gpofgprLgp4cg4KaP4KaHIOCmleCni+CmoSDgprLgpr7gppfgpqzgp4fgpaQg4Kay' +
    '4Ka/4KaW4KeHIOCmsOCmvuCmluCngeCmqCDgpqzgpr4g4Ka44KeN4KaV4KeN4Kaw4Ka/4Kao4Ka24KafIOCmqOCmv+CmqOClpDwv' +
    'cD4KICAgICAgPGRpdiBjbGFzcz0ic3VjY2Vzcy1hY3Rpb25zIj4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLWdyZWVu' +
    'IiB0eXBlPSJidXR0b24iIGlkPSJ2aWV3TXlRdWVzdGlvbkJ0biI+4KaG4Kau4Ka+4KawIOCmquCnjeCmsOCmtuCnjeCmqCDgpqbg' +
    'p4fgppbgp4Hgpqg8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIHR5cGU9ImJ1dHRvbiIg' +
    'ZGF0YS1jbG9zZT7gpqzgpqjgp43gpqcg4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAgIDwvZGl2PgogICAgPC9kaXY+CiAgPC9k' +
    'aXY+CjwvZGl2PgoKPCEtLSDgpqrgp43gprDgprbgp43gpqjgp4fgprAg4Kas4Ka/4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakIOCmkyDg' +
    'pongpqTgp43gpqTgprAgLS0+CjxkaXYgaWQ9InF1ZXN0aW9uTW9kYWwiIGNsYXNzPSJtb2RhbCIgaGlkZGVuIHJvbGU9ImRpYWxv' +
    'ZyIgYXJpYS1tb2RhbD0idHJ1ZSIgYXJpYS1sYWJlbD0i4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmkyDgpongpqTgp43gpqTgprAiPgog' +
    'IDxkaXYgY2xhc3M9Im1vZGFsLWNhcmQiPgogICAgPGJ1dHRvbiBjbGFzcz0ibW9kYWwtY2xvc2UiIHR5cGU9ImJ1dHRvbiIgZGF0' +
    'YS1jbG9zZSBhcmlhLWxhYmVsPSLgpqzgpqjgp43gpqcg4KaV4Kaw4KeB4KaoIj7inJU8L2J1dHRvbj4KICAgIDxkaXYgaWQ9InF1' +
    'ZXN0aW9uQm9keSI+PC9kaXY+CiAgPC9kaXY+CjwvZGl2PgoKPCEtLSDgprLgppfgpofgpqggLyDgpoXgp43gpq/gpr7gppXgpr7g' +
    'pongpqjgp43gpp8gLS0+CjxkaXYgaWQ9ImF1dGhNb2RhbCIgY2xhc3M9Im1vZGFsIiBoaWRkZW4gcm9sZT0iZGlhbG9nIiBhcmlh' +
    'LW1vZGFsPSJ0cnVlIiBhcmlhLWxhYmVsPSJMb2dpbiI+CiAgPGRpdiBjbGFzcz0ibW9kYWwtY2FyZCBhdXRoLWNhcmQiPgogICAg' +
    'PGJ1dHRvbiBjbGFzcz0ibW9kYWwtY2xvc2UiIHR5cGU9ImJ1dHRvbiIgZGF0YS1jbG9zZSBhcmlhLWxhYmVsPSLgpqzgpqjgp43g' +
    'pqcg4KaV4Kaw4KeB4KaoIj7inJU8L2J1dHRvbj4KICAgIDxkaXYgaWQ9ImF1dGhHdWVzdCI+CiAgICAgIDxoMiBpZD0iYXV0aFRp' +
    'dGxlIj5Mb2dpbjwvaDI+CiAgICAgIDxwIGNsYXNzPSJoaW50Ij7gprLgppfgpofgpqgg4KaV4Kaw4Kay4KeHIOCmhuCmquCmqOCm' +
    'vuCmsCDgpqrgp4vgprjgp43gpp/gppfgp4HgprLgp4sg4KaP4KaVIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCDgpqbgp4fgppbg' +
    'pqTgp4cg4KaTIOCmruCngeCmm+CmpOCnhyDgpqrgpr7gprDgpqzgp4fgpqjgpaQg4Kay4KaX4KaH4KaoIOCmm+CmvuCmoeCmvOCm' +
    'vuCmkyDgpqvgp43gprDgpr/gpqTgp4cg4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCmviDgpq/gpr7gpqzgp4fgpaQ8L3A+CiAgICAg' +
    'IDxkaXYgaWQ9Imdvb2dsZVdyYXAiIGNsYXNzPSJnb29nbGUtd3JhcCIgaGlkZGVuPgogICAgICAgIDxkaXYgaWQ9Imdvb2dsZUJ0' +
    'biI+PC9kaXY+CiAgICAgIDwvZGl2PgogICAgICA8cCBpZD0iZ29vZ2xlTm90ZSIgY2xhc3M9ImhpbnQgZ29vZ2xlLW5vdGUiIGhp' +
    'ZGRlbj5Hb29nbGUgTG9naW4g4KaP4KaW4KaoIOCmquCmvuCmk+Cmr+CmvOCmviDgpq/gpr7gpprgp43gppvgp4cg4Kao4Ka+4KWk' +
    'IOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprAg4Kam4Ka/4Kav4Ka84KeHIExvZ2luIOCmleCmsOCngeCmqOClpDwv' +
    'cD4KICAgICAgPGRpdiBjbGFzcz0iYXV0aC1kaXZpZGVyIiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHNwYW4+4KaF4Kal4Kas4Ka+IOCm' +
    'ruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprAg4Kam4Ka/4Kav4Ka84KeHPC9zcGFuPjwvZGl2PgogICAgICA8Zm9ybSBp' +
    'ZD0ibG9naW5Gb3JtIiBub3ZhbGlkYXRlPgogICAgICAgIDxsYWJlbD7gpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4Kaw' +
    'ICoKICAgICAgICAgIDxpbnB1dCBuYW1lPSJwaG9uZSIgcmVxdWlyZWQgaW5wdXRtb2RlPSJ0ZWwiIHBsYWNlaG9sZGVyPSIwMVhY' +
    'WFhYWFhYWCIgYXV0b2NvbXBsZXRlPSJ0ZWwiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsPuCmquCmvuCmuOCmk+Cm' +
    'r+CmvOCmvuCmsOCnjeCmoSAqCiAgICAgICAgICA8aW5wdXQgbmFtZT0icGFzc3dvcmQiIHR5cGU9InBhc3N3b3JkIiByZXF1aXJl' +
    'ZCBwbGFjZWhvbGRlcj0i4KaG4Kaq4Kao4Ka+4KawIOCmquCmvuCmuOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSIgYXV0b2NvbXBsZXRl' +
    'PSJjdXJyZW50LXBhc3N3b3JkIj4KICAgICAgICA8L2xhYmVsPgogICAgICAgIDxwIGlkPSJsb2dpbkVycm9yIiBjbGFzcz0iZXJy' +
    'b3IiIHJvbGU9ImFsZXJ0IiBoaWRkZW4+PC9wPgogICAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZyIg' +
    'dHlwZT0ic3VibWl0IiBpZD0ibG9naW5TdWJtaXQiPkxvZ2luPC9idXR0b24+CiAgICAgIDwvZm9ybT4KICAgICAgPGZvcm0gaWQ9' +
    'InJlZ2lzdGVyRm9ybSIgbm92YWxpZGF0ZSBoaWRkZW4+CiAgICAgICAgPGxhYmVsPuCmhuCmquCmqOCmvuCmsCDgpqjgpr7gpq4g' +
    'KgogICAgICAgICAgPGlucHV0IG5hbWU9Im5hbWUiIHJlcXVpcmVkIG1heGxlbmd0aD0iNjAiIHBsYWNlaG9sZGVyPSLgpobgpqrg' +
    'pqjgpr7gprAg4Kao4Ka+4KauIiBhdXRvY29tcGxldGU9Im5hbWUiPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPGxhYmVsPuCm' +
    'ruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprAgKgogICAgICAgICAgPGlucHV0IG5hbWU9InBob25lIiByZXF1aXJlZCBp' +
    'bnB1dG1vZGU9InRlbCIgcGxhY2Vob2xkZXI9IjAxWFhYWFhYWFhYIiBhdXRvY29tcGxldGU9InRlbCI+CiAgICAgICAgPC9sYWJl' +
    'bD4KICAgICAgICA8bGFiZWw+4Kaq4Ka+4Ka44KaT4Kav4Ka84Ka+4Kaw4KeN4KahICogPHNwYW4gY2xhc3M9ImhpbnQiPuCmleCm' +
    'ruCmquCmleCnjeCmt+CnhyDgp6wg4KaF4KaV4KeN4Ka34Kaw4KWkIOCmruCmqOCnhyDgprDgpr7gppbgp4HgpqgsIOCmquCmvuCm' +
    'uOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSDgpq3gp4HgprLgp4cg4KaX4KeH4Kay4KeHIOCmj+CmluCmqCDgpqvgp4fgprDgpqQg4Kaq' +
    '4Ka+4KaT4Kav4Ka84Ka+4KawIOCmieCmquCmvuCmr+CmvCDgpqjgp4fgpofgpaQ8L3NwYW4+CiAgICAgICAgICA8aW5wdXQgbmFt' +
    'ZT0icGFzc3dvcmQiIHR5cGU9InBhc3N3b3JkIiByZXF1aXJlZCBwbGFjZWhvbGRlcj0i4Kao4Kak4KeB4KaoIOCmquCmvuCmuOCm' +
    'k+Cmr+CmvOCmvuCmsOCnjeCmoSDgpqbgpr/gpqgiIGF1dG9jb21wbGV0ZT0ibmV3LXBhc3N3b3JkIj4KICAgICAgICA8L2xhYmVs' +
    'PgogICAgICAgIDxwIGlkPSJyZWdpc3RlckVycm9yIiBjbGFzcz0iZXJyb3IiIHJvbGU9ImFsZXJ0IiBoaWRkZW4+PC9wPgogICAg' +
    'ICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZyIgdHlwZT0ic3VibWl0IiBpZD0icmVnaXN0ZXJTdWJtaXQi' +
    'PlJlZ2lzdGVyPC9idXR0b24+CiAgICAgIDwvZm9ybT4KICAgICAgPHAgY2xhc3M9ImF1dGgtc3dpdGNoIiBpZD0idG9SZWdpc3Rl' +
    'clJvdyI+4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ4Kao4KeN4KafIOCmqOCnh+Cmhz8KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRv' +
    'biIgY2xhc3M9ImxpbmstYnRuIiBpZD0ic2hvd1JlZ2lzdGVyQnRuIj5SZWdpc3RlcjwvYnV0dG9uPjwvcD4KICAgICAgPHAgY2xh' +
    'c3M9ImF1dGgtc3dpdGNoIiBpZD0idG9Mb2dpblJvdyIgaGlkZGVuPuCmhuCml+Cnh+CmhyDgpoXgp43gpq/gpr7gppXgpr7gpong' +
    'pqjgp43gpp8g4KaG4Kab4KeHPwogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ibGluay1idG4iIGlkPSJzaG93' +
    'TG9naW5CdG4iPkxvZ2luPC9idXR0b24+PC9wPgogICAgPC9kaXY+CiAgICA8ZGl2IGlkPSJhdXRoQWNjb3VudCIgaGlkZGVuPgog' +
    'ICAgICA8aDI+TXkgQWNjb3VudDwvaDI+CiAgICAgIDxwIGNsYXNzPSJoaW50IiBpZD0iYWNjb3VudEluZm8iPjwvcD4KICAgICAg' +
    'PGgzIGNsYXNzPSJhdXRoLWgzIj5NeSBQb3N0czwvaDM+CiAgICAgIDxkaXYgaWQ9Im15UG9zdHMiPjwvZGl2PgogICAgICA8aDMg' +
    'Y2xhc3M9ImF1dGgtaDMiPk15IFF1ZXN0aW9uczwvaDM+CiAgICAgIDxkaXYgaWQ9Im15UXVlc3Rpb25zIj48L2Rpdj4KICAgICAg' +
    'PGJ1dHRvbiBjbGFzcz0iYnRuIGJ0bi1vdXRsaW5lIGJ0bi1iaWciIHR5cGU9ImJ1dHRvbiIgaWQ9ImxvZ291dEJ0biI+TG9nb3V0' +
    'PC9idXR0b24+CiAgICA8L2Rpdj4KICA8L2Rpdj4KPC9kaXY+CgoKPCEtLSDgpobgprDgp4sg4Kau4KeH4Kao4KeBIC0tPgo8ZGl2' +
    'IGlkPSJtb3JlTW9kYWwiIGNsYXNzPSJtb2RhbCIgaGlkZGVuIHJvbGU9ImRpYWxvZyIgYXJpYS1tb2RhbD0idHJ1ZSIgYXJpYS1s' +
    'YWJlbD0i4KaG4Kaw4KeLIj4KICA8ZGl2IGNsYXNzPSJtb2RhbC1jYXJkIj4KICAgIDxidXR0b24gY2xhc3M9Im1vZGFsLWNsb3Nl' +
    'IiB0eXBlPSJidXR0b24iIGRhdGEtY2xvc2UgYXJpYS1sYWJlbD0i4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqCI+4pyVPC9idXR0' +
    'b24+CiAgICA8aDI+4KaG4Kaw4KeLPC9oMj4KICAgIDxkaXYgY2xhc3M9Im1vcmUtbGlzdCI+CiAgICAgIDxwIGNsYXNzPSJtb3Jl' +
    'LWdyb3VwIj7wn5uSIOCmruCmvuCmsOCnjeCmleCnh+CmnyDgpqzgpr/gpq3gpr7gppc8L3A+CiAgICAgIDxidXR0b24gdHlwZT0i' +
    'YnV0dG9uIiBjbGFzcz0ibW9yZS1pdGVtIiBpZD0ibW9yZU1hcmtldCI+PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPvCfm43vuI88' +
    'L3NwYW4+IOCmleCnh+CmqOCmvuCmrOCnh+CmmuCmviA8c21hbGw+4Kac4Ka/4Kao4Ka/4Ka4IOCmleCmv+CmqOCngeCmqC/gpqzg' +
    'p4fgpprgp4Hgpqg8L3NtYWxsPjwvYnV0dG9uPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Im1vcmUtaXRlbSIg' +
    'aWQ9Im1vcmVXaG9sZXNhbGUiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn5OmPC9zcGFuPiDgpqrgpr7gpofgppXgpr7gprDg' +
    'pr8g4Kas4Ka+4Kac4Ka+4KawIDxzbWFsbD7gprngp4vgprLgprjgp4fgprIg4Kau4Ka+4KayIOCmleCmv+CmqOCngeCmqC/gpqzg' +
    'p4fgpprgp4Hgpqg8L3NtYWxsPjwvYnV0dG9uPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Im1vcmUtaXRlbSIg' +
    'aWQ9Im1vcmVDYXJyZW50Ij48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+alzwvc3Bhbj4g4KaX4Ka+4Kah4Ka84Ka/IOCmreCm' +
    'vuCmoeCmvOCmviA8c21hbGw+4Kah4KeN4Kaw4Ka+4KaH4Kat4Ka+4Kaw4Ka44Ka5IOCml+CmvuCmoeCmvOCmvzwvc21hbGw+PC9i' +
    'dXR0b24+CiAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ibW9yZS1pdGVtIiBpZD0ibW9yZUFncmkiPjxzcGFuIGFy' +
    'aWEtaGlkZGVuPSJ0cnVlIj7wn4y+PC9zcGFuPiDgppXgp4Pgprfgpr8g4Kas4Ka+4Kac4Ka+4KawIDxzbWFsbD7gppXgp4Pgprfg' +
    'ppXgp4fgprAg4Kar4Ka44KayPC9zbWFsbD48L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3Jl' +
    'LWl0ZW0iIGlkPSJtb3JlQnVzaW5lc3MiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn4+qPC9zcGFuPiDgpqzgp43gpq/gpqzg' +
    'prjgpr4v4Kam4KeL4KaV4Ka+4KaoIDxzbWFsbD7gpqbgp4vgppXgpr7gpqjgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+PC9zbWFs' +
    'bD48L2J1dHRvbj4KICAgICAgPHAgY2xhc3M9Im1vcmUtZ3JvdXAiPvCfpJ0g4Ka44KeH4Kas4Ka+IOCmrOCmv+CmreCmvuCmlzwv' +
    'cD4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlTWlzdHJpIj48c3BhbiBhcmlh' +
    'LWhpZGRlbj0idHJ1ZSI+8J+Upzwvc3Bhbj4g4Kau4Ka/4Ka44KeN4Kak4KeN4Kaw4Ka/IOCmkyDgprjgp4fgpqzgpr4gPHNtYWxs' +
    'PuCmh+CmsuCnh+CmleCmn+CnjeCmsOCmv+CmtuCmv+Cmr+CmvOCmvuCmqCwg4Kaq4KeN4Kay4Ka+4Kau4KeN4Kas4Ka+4Kaw4oCm' +
    'PC9zbWFsbD48L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlVHVp' +
    'dGlvbiI+PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPvCfjpM8L3NwYW4+IOCmn+Cmv+CmieCmtuCmqCDgppMg4Ka24Ka/4KaV4KeN' +
    '4Ka34KaVIDxzbWFsbD7gprbgpr/gppXgp43gprfgppUg4KaW4KeB4KaB4Kac4KeB4KaoPC9zbWFsbD48L2J1dHRvbj4KICAgICAg' +
    'PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJtb3JlLWl0ZW0iIGlkPSJtb3JlRW1lcmdlbmN5Ij48c3BhbiBhcmlhLWhpZGRl' +
    'bj0idHJ1ZSI+8J+aqDwvc3Bhbj4g4Kac4Kaw4KeB4Kaw4Ka/IOCmqOCmruCnjeCmrOCmsCA8c21hbGw+4Kev4Kev4KevLCDgpqvg' +
    'pr7gpq/gprzgpr7gprAsIOCmueCnh+CmsuCnjeCmquCmsuCmvuCmh+CmqDwvc21hbGw+PC9idXR0b24+CiAgICAgIDxidXR0b24g' +
    'dHlwZT0iYnV0dG9uIiBjbGFzcz0ibW9yZS1pdGVtIiBpZD0ibW9yZUJsb29kIj48c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+p' +
    'uDwvc3Bhbj4g4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+IDxzbWFsbD7gppfgp43gprDgp4Hgpqog4KaF4Kao4KeB4Kav4Ka+4Kav' +
    '4Ka84KeAIOCmluCngeCmgeCmnOCngeCmqDwvc21hbGw+PC9idXR0b24+CiAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFz' +
    'cz0ibW9yZS1pdGVtIiBpZD0ibW9yZUxvc3QiPjxzcGFuIGFyaWEtaGlkZGVuPSJ0cnVlIj7wn5SNPC9zcGFuPiDgprngpr7gprDg' +
    'pr7gpqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+IDxzbWFsbD7gprngpr7gprDgpr/gpq/gprzgp4fgppvgp4cgLyDgpqrgp4fgpq/g' +
    'przgp4fgppvgpr88L3NtYWxsPjwvYnV0dG9uPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Im1vcmUtaXRlbSIg' +
    'aWQ9Im1vcmVRYSI+PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPvCfkqw8L3NwYW4+IOCmquCnjeCmsOCmtuCnjeCmqOCni+CmpOCn' +
    'jeCmpOCmsCA8c21hbGw+4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmleCmsOCngeCmqCwg4KaJ4Kak4KeN4Kak4KawIOCmquCmvuCmqDwv' +
    'c21hbGw+PC9idXR0b24+CiAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ibW9yZS1pdGVtIiBpZD0ibW9yZUZhdiI+' +
    'PHNwYW4gYXJpYS1oaWRkZW49InRydWUiPuKdpDwvc3Bhbj4g4KaG4Kau4Ka+4KawIOCmquCmm+CmqOCnjeCmpiA8c21hbGw+4Kaq' +
    '4Kab4Kao4KeN4Kam4KeH4KawIOCmquCni+CmuOCnjeCmnyDgppMg4Kam4Ka+4KauLeCmleCmruCmviDgppbgpqzgprA8L3NtYWxs' +
    'PjwvYnV0dG9uPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Im1vcmUtaXRlbSIgaWQ9Im1vcmVBY2NvdW50Ij48' +
    'c3BhbiBhcmlhLWhpZGRlbj0idHJ1ZSI+8J+RpDwvc3Bhbj4gTXkgQWNjb3VudCA8c21hbGw+TG9naW4gLyBNeSBQb3N0czwvc21h' +
    'bGw+PC9idXR0b24+CiAgICA8L2Rpdj4KICA8L2Rpdj4KPC9kaXY+Cgo8ZGl2IGlkPSJ0b2FzdCIgY2xhc3M9InRvYXN0IiByb2xl' +
    'PSJzdGF0dXMiIGhpZGRlbj48L2Rpdj4KCjxzY3JpcHQ+CihmdW5jdGlvbigpewogIHZhciBiPWRvY3VtZW50LmdldEVsZW1lbnRC' +
    'eUlkKCdzZWxsZXJCYW5uZXInKSxjPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5uZXJDbG9zZScpOwogIHRyeXtpZihzZXNz' +
    'aW9uU3RvcmFnZS5nZXRJdGVtKCdhcy1iYW5uZXItb2ZmJyk9PT0nMScmJmIpYi5oaWRkZW49dHJ1ZTt9Y2F0Y2goZSl7fQogIGlm' +
    'KGMmJmIpYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsZnVuY3Rpb24oKXtiLmhpZGRlbj10cnVlO3RyeXtzZXNzaW9uU3RvcmFn' +
    'ZS5zZXRJdGVtKCdhcy1iYW5uZXItb2ZmJywnMScpO31jYXRjaChlKXt9fSk7CiAgdmFyIHQ9ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5' +
    'SWQoJ2ZpbHRlclRvZ2dsZScpLGY9ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbHRlcnNTZWN0aW9uJyk7CiAgaWYodCYmZil7' +
    'Zi5jbGFzc0xpc3QuYWRkKCdmaWx0ZXJzLWNvbGxhcHNlZCcpOwogICAgdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsZnVuY3Rp' +
    'b24oKXt2YXIgb3Blbj1mLmNsYXNzTGlzdC50b2dnbGUoJ2ZpbHRlcnMtY29sbGFwc2VkJyk9PT1mYWxzZTsKICAgICAgdC5zZXRB' +
    'dHRyaWJ1dGUoJ2FyaWEtZXhwYW5kZWQnLG9wZW4/J3RydWUnOidmYWxzZScpO30pO30KICB2YXIgaGQ9ZG9jdW1lbnQuZ2V0RWxl' +
    'bWVudEJ5SWQoJ2hlcm9EaXN0cmljdCcpLGRmPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXN0cmljdEZpbHRlcicpOwogIGlm' +
    'KGhkJiZkZil7dmFyIHRyaWVzPTA7dmFyIGl2PXNldEludGVydmFsKGZ1bmN0aW9uKCl7dHJpZXMrKzsKICAgICAgaWYoZGYub3B0' +
    'aW9ucy5sZW5ndGg+MSl7aGQuaW5uZXJIVE1MPWRmLmlubmVySFRNTDtoZC52YWx1ZT1kZi52YWx1ZTtjbGVhckludGVydmFsKGl2' +
    'KTt9CiAgICAgIGVsc2UgaWYodHJpZXM+NDApY2xlYXJJbnRlcnZhbChpdik7fSwyNTApOwogICAgaGQuYWRkRXZlbnRMaXN0ZW5l' +
    'cignY2hhbmdlJyxmdW5jdGlvbigpe2RmLnZhbHVlPWhkLnZhbHVlOwogICAgICBkZi5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgn' +
    'Y2hhbmdlJyx7YnViYmxlczp0cnVlfSkpO30pOwogICAgZGYuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJyxmdW5jdGlvbigpe2hk' +
    'LnZhbHVlPWRmLnZhbHVlO30pO30KfSkoKTsKPC9zY3JpcHQ+CjxzY3JpcHQgc3JjPSIvYXBwLmpzP3Y9MjEiPjwvc2NyaXB0Pgo8' +
    'L2JvZHk=', 'base64') },
  '/style.css': { type: 'text/css; charset=utf-8', body: Buffer.from(
    'OnJvb3R7CiAgLS1ncmVlbjojMDA2YTRlOyAtLWdyZWVuLWRhcms6IzAwNGQzODsgLS1ncmVlbi1zb2Z0OiNlNmYyZWM7CiAgLS1y' +
    'ZWQ6I2Q5MmIyYjsgLS1yZWQtZGFyazojYjAxZjFmOyAtLWFtYmVyOiNiNzc5MWY7CiAgLS1iZzojZjRmN2Y1OyAtLWNhcmQ6I2Zm' +
    'ZjsgLS10ZXh0OiMxYzJiMjQ7IC0tbXV0ZWQ6IzUyNjY1YjsgLS1ib3JkZXI6I2Q4ZTRkYzsKICAtLXNoYWRvdzowIDRweCAxNnB4' +
    'IHJnYmEoMCw2MCw0MCwuMTApOyAtLXJhZGl1czoxNHB4Owp9Cip7Ym94LXNpemluZzpib3JkZXItYm94fQpbaGlkZGVuXXtkaXNw' +
    'bGF5Om5vbmUhaW1wb3J0YW50fQpodG1se3Njcm9sbC1iZWhhdmlvcjpzbW9vdGh9CmJvZHl7bWFyZ2luOjA7Zm9udC1mYW1pbHk6' +
    'IkhpbmQgU2lsaWd1cmkiLCJOb3RvIFNhbnMgQmVuZ2FsaSIsIkJhbG9vIERhIDIiLHN5c3RlbS11aSwtYXBwbGUtc3lzdGVtLCJT' +
    'ZWdvZSBVSSIsc2Fucy1zZXJpZjtiYWNrZ3JvdW5kOnZhcigtLWJnKTtjb2xvcjp2YXIoLS10ZXh0KTtsaW5lLWhlaWdodDoxLjU1' +
    'Oy13ZWJraXQtdGV4dC1zaXplLWFkanVzdDoxMDAlO292ZXJmbG93LXg6aGlkZGVufQouc3Itb25seXtwb3NpdGlvbjphYnNvbHV0' +
    'ZTt3aWR0aDoxcHg7aGVpZ2h0OjFweDtvdmVyZmxvdzpoaWRkZW47Y2xpcDpyZWN0KDAgMCAwIDApO3doaXRlLXNwYWNlOm5vd3Jh' +
    'cH0KLnNraXAtbGlua3twb3NpdGlvbjphYnNvbHV0ZTtsZWZ0Oi05OTk5cHg7dG9wOjA7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZh' +
    'cigtLWdyZWVuLWRhcmspO3BhZGRpbmc6MTBweCAxNnB4O3otaW5kZXg6MTAwO2JvcmRlci1yYWRpdXM6MCAwIDEwcHggMDtmb250' +
    'LXdlaWdodDo3MDB9Ci5za2lwLWxpbms6Zm9jdXN7bGVmdDowfQo6Zm9jdXMtdmlzaWJsZXtvdXRsaW5lOjNweCBzb2xpZCAjZjJi' +
    'NzA1O291dGxpbmUtb2Zmc2V0OjJweDtib3JkZXItcmFkaXVzOjZweH0KaW1ne21heC13aWR0aDoxMDAlfQpoMntmb250LXNpemU6' +
    'MS40NXJlbTtsaW5lLWhlaWdodDoxLjN9CgovKiAtLS0tLS0tLS0tIGhlYWRlciAtLS0tLS0tLS0tICovCi50b3BiYXJ7cG9zaXRp' +
    'b246c3RpY2t5O3RvcDowO3otaW5kZXg6NDA7ZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWdu' +
    'LWl0ZW1zOmNlbnRlcjtnYXA6MTBweDtwYWRkaW5nOjhweCAxNHB4O2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2NvbG9yOiNmZmY7' +
    'Ym94LXNoYWRvdzowIDJweCAxMHB4IHJnYmEoMCwwLDAsLjIyKX0KLmJyYW5ke2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50' +
    'ZXI7Z2FwOjEwcHg7Y29sb3I6I2ZmZjt0ZXh0LWRlY29yYXRpb246bm9uZTttaW4taGVpZ2h0OjQ4cHh9Ci5icmFuZCBpbWd7d2lk' +
    'dGg6NDRweDtoZWlnaHQ6NDRweDtib3JkZXItcmFkaXVzOjUwJTtvYmplY3QtZml0OmNvdmVyO2JhY2tncm91bmQ6I2ZmZjtmbGV4' +
    'Om5vbmV9Ci5icmFuZC10ZXh0e2ZvbnQtc2l6ZToxLjNyZW07Zm9udC13ZWlnaHQ6ODAwO2xpbmUtaGVpZ2h0OjEuMTU7ZGlzcGxh' +
    'eTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6MnB4O21pbi13aWR0aDowfQouYnJhbmQtdGV4dCBzbWFsbHtmb250LXNp' +
    'emU6LjY4cmVtO2ZvbnQtd2VpZ2h0OjUwMDtvcGFjaXR5Oi44ODt3aGl0ZS1zcGFjZTpub3dyYXB9Ci50b3BiYXItYWN0aW9uc3tk' +
    'aXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2dhcDo4cHh9Ci5idG57Ym9yZGVyOjA7Ym9yZGVyLXJhZGl1czoxMHB4O3Bh' +
    'ZGRpbmc6MTFweCAxOHB4O21pbi1oZWlnaHQ6NDZweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6NzAwO2N1cnNvcjpwb2ludGVy' +
    'O3RleHQtZGVjb3JhdGlvbjpub25lO2Rpc3BsYXk6aW5saW5lLWZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVu' +
    'dDpjZW50ZXI7Z2FwOjdweDt0ZXh0LWFsaWduOmNlbnRlcjt0cmFuc2l0aW9uOmJhY2tncm91bmQgLjE1cyx0cmFuc2Zvcm0gLjFz' +
    'fQouYnRuOmFjdGl2ZXt0cmFuc2Zvcm06c2NhbGUoLjk4KX0KLmJ0bi1yZWR7YmFja2dyb3VuZDp2YXIoLS1yZWQpO2NvbG9yOiNm' +
    'ZmZ9LmJ0bi1yZWQ6aG92ZXJ7YmFja2dyb3VuZDp2YXIoLS1yZWQtZGFyayl9Ci5idG4tZ3JlZW57YmFja2dyb3VuZDp2YXIoLS1n' +
    'cmVlbik7Y29sb3I6I2ZmZn0uYnRuLWdyZWVuOmhvdmVye2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tZGFyayl9Ci5idG4tb3V0bGlu' +
    'ZXtiYWNrZ3JvdW5kOiNmZmY7Y29sb3I6dmFyKC0tZ3JlZW4tZGFyayk7Ym9yZGVyOjJweCBzb2xpZCB2YXIoLS1ncmVlbil9Ci5i' +
    'dG4tb3V0bGluZTpob3ZlcntiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNvZnQpfQouYnRuLWdob3N0e2JhY2tncm91bmQ6cmdiYSgy' +
    'NTUsMjU1LDI1NSwuMTQpO2NvbG9yOiNmZmY7Ym9yZGVyOjFweCBzb2xpZCByZ2JhKDI1NSwyNTUsMjU1LC40NSl9Ci5idG4tZ2hv' +
    'c3RbYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLXJlZC1kYXJrKX0KLmJ0bi1naG9zdC1k' +
    'YXJre2JhY2tncm91bmQ6dHJhbnNwYXJlbnQ7Y29sb3I6dmFyKC0tbXV0ZWQpO3RleHQtZGVjb3JhdGlvbjp1bmRlcmxpbmV9Ci5i' +
    'dG4tYmlne3dpZHRoOjEwMCU7cGFkZGluZzoxNXB4O2ZvbnQtc2l6ZToxLjEycmVtfQouYnRuLWJpZy1pbmxpbmV7cGFkZGluZzox' +
    'M3B4IDI2cHg7Zm9udC1zaXplOjEuMDVyZW19Ci5idG5bZGlzYWJsZWRde29wYWNpdHk6LjY7Y3Vyc29yOndhaXR9Ci5mYXYtY291' +
    'bnR7YmFja2dyb3VuZDp2YXIoLS1yZWQpO2NvbG9yOiNmZmY7Ym9yZGVyLXJhZGl1czo5OTlweDttaW4td2lkdGg6MjJweDtoZWln' +
    'aHQ6MjJweDtkaXNwbGF5OmlubGluZS1mbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2ZvbnQt' +
    'c2l6ZTouOHJlbTtwYWRkaW5nOjAgNnB4fQpAbWVkaWEobWF4LXdpZHRoOjU2MHB4KXsuYnJhbmQtdGV4dCBzbWFsbHtkaXNwbGF5' +
    'Om5vbmV9LmJyYW5kLXRleHR7Zm9udC1zaXplOjEuMTJyZW19LmZhdi1sYWJlbHtkaXNwbGF5Om5vbmV9I3Bvc3RCdG57cGFkZGlu' +
    'ZzoxMXB4IDEzcHh9fQoKLyogLS0tLS0tLS0tLSBoZXJvIC0tLS0tLS0tLS0gKi8KLmhlcm97cG9zaXRpb246cmVsYXRpdmU7YmFj' +
    'a2dyb3VuZDp2YXIoLS1ncmVlbi1kYXJrKTtjb2xvcjojZmZmO292ZXJmbG93OmhpZGRlbn0KLmhlcm8tY292ZXJ7cG9zaXRpb246' +
    'YWJzb2x1dGU7aW5zZXQ6MDt3aWR0aDoxMDAlO2hlaWdodDoxMDAlO29iamVjdC1maXQ6Y292ZXI7b2JqZWN0LXBvc2l0aW9uOjY4' +
    'JSBjZW50ZXI7ZGlzcGxheTpibG9ja30KLmhlcm86OmFmdGVye2NvbnRlbnQ6IiI7cG9zaXRpb246YWJzb2x1dGU7aW5zZXQ6MDti' +
    'YWNrZ3JvdW5kOmxpbmVhci1ncmFkaWVudCg5MGRlZyxyZ2JhKDAsNDIsMzAsLjk0KSAwJSxyZ2JhKDAsNTUsMzksLjg2KSA1NSUs' +
    'cmdiYSgwLDU1LDM5LC40MikgODUlLHJnYmEoMCw1NSwzOSwuMTYpIDEwMCUpfQouaGVyby10ZXh0e3Bvc2l0aW9uOnJlbGF0aXZl' +
    'O3otaW5kZXg6MTtkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2p1c3RpZnktY29udGVudDpjZW50ZXI7YWxpZ24t' +
    'aXRlbXM6ZmxleC1zdGFydDtwYWRkaW5nOjI2cHggMThweDttYXgtd2lkdGg6MTEwMHB4O21hcmdpbjphdXRvO21pbi1oZWlnaHQ6' +
    'MzMwcHh9Ci5oZXJvLXRleHQgaDF7bWFyZ2luOjAgMCA4cHg7bWF4LXdpZHRoOjY0MHB4O2ZvbnQtc2l6ZTpjbGFtcCgxLjhyZW0s' +
    'NS40dncsMi44cmVtKTtsaW5lLWhlaWdodDoxLjI4O3RleHQtc2hhZG93OjAgMnB4IDEwcHggcmdiYSgwLDAsMCwuNTUpfQouaGVy' +
    'by10ZXh0IHB7bWFyZ2luOjAgMCAxNnB4O21heC13aWR0aDo1NjBweDtmb250LXNpemU6MS4wMnJlbTt0ZXh0LXNoYWRvdzowIDFw' +
    'eCA4cHggcmdiYSgwLDAsMCwuNjUpfQouaGVyby1zZWFyY2h7ZGlzcGxheTpmbGV4O2dhcDo4cHg7d2lkdGg6MTAwJTttYXgtd2lk' +
    'dGg6NTYwcHg7YmFja2dyb3VuZDojZmZmO3BhZGRpbmc6NnB4O2JvcmRlci1yYWRpdXM6MTRweDtib3gtc2hhZG93OjAgOHB4IDI0' +
    'cHggcmdiYSgwLDAsMCwuMjgpfQouaGVyby1zZWFyY2ggaW5wdXR7ZmxleDoxO21pbi13aWR0aDowO2JvcmRlcjowO3BhZGRpbmc6' +
    'MTBweCAxMnB4O2ZvbnQ6aW5oZXJpdDtmb250LXNpemU6MS4wMnJlbTtjb2xvcjp2YXIoLS10ZXh0KTtiYWNrZ3JvdW5kOnRyYW5z' +
    'cGFyZW50fQouaGVyby1zZWFyY2ggaW5wdXQ6Zm9jdXN7b3V0bGluZTpub25lfQouaGVyby1zZWFyY2g6Zm9jdXMtd2l0aGlue291' +
    'dGxpbmU6M3B4IHNvbGlkICNmMmI3MDU7b3V0bGluZS1vZmZzZXQ6MnB4fQouaGVyby10cnVzdHtkaXNwbGF5OmZsZXg7ZmxleC13' +
    'cmFwOndyYXA7Z2FwOjZweCAxNnB4O21hcmdpbi10b3A6MTRweDtmb250LXdlaWdodDo2MDA7Zm9udC1zaXplOi45NXJlbTt0ZXh0' +
    'LXNoYWRvdzowIDFweCA2cHggcmdiYSgwLDAsMCwuNyl9CkBtZWRpYShtaW4td2lkdGg6NzIwcHgpey5oZXJvLWNvdmVye29iamVj' +
    'dC1wb3NpdGlvbjpjZW50ZXJ9Lmhlcm86OmFmdGVye2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDkwZGVnLHJnYmEoMCw0Miwz' +
    'MCwuOTIpIDAlLHJnYmEoMCw1NSwzOSwuNzYpIDQ1JSxyZ2JhKDAsNTUsMzksLjI0KSA3NCUscmdiYSgwLDU1LDM5LC4wNSkgMTAw' +
    'JSl9Lmhlcm8tdGV4dHtwYWRkaW5nOjI4cHggMjRweDttaW4taGVpZ2h0OjM3MHB4fX0KCi8qIC0tLS0tLS0tLS0gY2F0ZWdvcmll' +
    'cyAtLS0tLS0tLS0tICovCi5jYXQtd3JhcHttYXgtd2lkdGg6MTEwMHB4O21hcmdpbjphdXRvO3BhZGRpbmc6MTZweCAxNHB4IDJw' +
    'eH0KLmNhdC1jaGlwc3tkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7b3ZlcmZsb3cteDphdXRvO3BhZGRpbmc6NHB4IDJweCAxMnB4O3Nj' +
    'cm9sbGJhci13aWR0aDpub25lOy13ZWJraXQtb3ZlcmZsb3ctc2Nyb2xsaW5nOnRvdWNofQouY2F0LWNoaXBzOjotd2Via2l0LXNj' +
    'cm9sbGJhcntkaXNwbGF5Om5vbmV9Ci5jYXQtY2hpcHtmbGV4Om5vbmU7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVt' +
    'bjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjZweDttaW4td2lkdGg6ODJweDttaW4taGVpZ2h0Ojc4cHg7cGFkZGluZzoxMnB4IDEw' +
    'cHg7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoycHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE2cHg7Zm9udDpp' +
    'bmhlcml0O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjp2YXIoLS10ZXh0KTtjdXJzb3I6cG9pbnRlcn0KLmNhdC1jaGlwIHN2Z3t3aWR0' +
    'aDoyOHB4O2hlaWdodDoyOHB4O2NvbG9yOnZhcigtLWdyZWVuKX0KLmNhdC1jaGlwOmhvdmVye2JvcmRlci1jb2xvcjp2YXIoLS1n' +
    'cmVlbil9Ci5jYXQtY2hpcFthcmlhLXByZXNzZWQ9InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3JkZXItY29sb3I6' +
    'dmFyKC0tZ3JlZW4pO2NvbG9yOiNmZmZ9Ci5jYXQtY2hpcFthcmlhLXByZXNzZWQ9InRydWUiXSBzdmd7Y29sb3I6I2ZmZn0KCi8q' +
    'IC0tLS0tLS0tLS0gZmlsdGVycyAtLS0tLS0tLS0tICovCi5maWx0ZXJze2Rpc3BsYXk6Z3JpZDtncmlkLXRlbXBsYXRlLWNvbHVt' +
    'bnM6MWZyIDFmcjtnYXA6MTBweDtwYWRkaW5nOjEwcHggMTRweCA0cHg7bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bzthbGln' +
    'bi1pdGVtczplbmR9Ci5maWx0ZXItZmllbGR7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6NHB4O2ZvbnQt' +
    'd2VpZ2h0OjYwMDtmb250LXNpemU6LjkycmVtO2NvbG9yOnZhcigtLW11dGVkKTttaW4td2lkdGg6MH0KLmZpbHRlcnMgaW5wdXQs' +
    'LmZpbHRlcnMgc2VsZWN0LGZvcm0gaW5wdXQsZm9ybSBzZWxlY3QsZm9ybSB0ZXh0YXJlYXt3aWR0aDoxMDAlO21pbi13aWR0aDow' +
    'O3BhZGRpbmc6MTJweDttaW4taGVpZ2h0OjQ4cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6' +
    'MTBweDtmb250OmluaGVyaXQ7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLXRleHQpfQouY2xlYXItYnRue21pbi1oZWlnaHQ6' +
    'NDhweDtncmlkLWNvbHVtbjoxLy0xfQpAbWVkaWEobWluLXdpZHRoOjkwMHB4KXsuZmlsdGVyc3tncmlkLXRlbXBsYXRlLWNvbHVt' +
    'bnM6MS40ZnIgMWZyIDFmciAxLjJmciBhdXRvfS5jbGVhci1idG57Z3JpZC1jb2x1bW46YXV0b319CgovKiAtLS0tLS0tLS0tIGFk' +
    'cyBncmlkIC0tLS0tLS0tLS0gKi8KbWFpbnttYXgtd2lkdGg6MTEwMHB4O21hcmdpbjphdXRvO3BhZGRpbmc6NnB4IDE0cHggMjhw' +
    'eH0KLmFkcy1oZWFke2Rpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDthbGlnbi1pdGVtczpiYXNlbGluZTtnYXA6NHB4IDE2cHg7' +
    'bWFyZ2luOjE0cHggMCA0cHh9Ci5hZHMtaGVhZCBoMnttYXJnaW46MH0KLnJlc3VsdC1pbmZve2NvbG9yOnZhcigtLW11dGVkKTtt' +
    'YXJnaW46MH0KLmdyaWR7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maWxsLG1pbm1heCgx' +
    'NThweCwxZnIpKTtnYXA6MTRweDttYXJnaW4tdG9wOjEycHh9CkBtZWRpYShtaW4td2lkdGg6NzIwcHgpey5ncmlke2dyaWQtdGVt' +
    'cGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maWxsLG1pbm1heCgyMzJweCwxZnIpKTtnYXA6MThweH19Ci5jYXJke2JhY2tncm91' +
    'bmQ6dmFyKC0tY2FyZCk7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6dmFyKC0tcmFkaXVzKTtv' +
    'dmVyZmxvdzpoaWRkZW47cG9zaXRpb246cmVsYXRpdmU7Ym94LXNoYWRvdzowIDFweCA0cHggcmdiYSgwLDYwLDQwLC4wNik7dHJh' +
    'bnNpdGlvbjpib3gtc2hhZG93IC4xNXMsdHJhbnNmb3JtIC4xNXN9Ci5jYXJkOmhvdmVye2JveC1zaGFkb3c6dmFyKC0tc2hhZG93' +
    'KTt0cmFuc2Zvcm06dHJhbnNsYXRlWSgtMnB4KX0KLmNhcmQtbWFpbntkaXNwbGF5OmJsb2NrO3dpZHRoOjEwMCU7dGV4dC1hbGln' +
    'bjpsZWZ0O3BhZGRpbmc6MDtib3JkZXI6MDtiYWNrZ3JvdW5kOm5vbmU7Zm9udDppbmhlcml0O2NvbG9yOmluaGVyaXQ7Y3Vyc29y' +
    'OnBvaW50ZXJ9Ci5jYXJkLXBob3Rve3Bvc2l0aW9uOnJlbGF0aXZlfQouY2FyZCBpbWcucGh7d2lkdGg6MTAwJTtoZWlnaHQ6MTUw' +
    'cHg7b2JqZWN0LWZpdDpjb3ZlcjtkaXNwbGF5OmJsb2NrO2JhY2tncm91bmQ6I2U4ZjBlY30KQG1lZGlhKG1pbi13aWR0aDo3MjBw' +
    'eCl7LmNhcmQgaW1nLnBoe2hlaWdodDoxODBweH19Ci5uby1waG90b3toZWlnaHQ6MTUwcHg7ZGlzcGxheTpmbGV4O2FsaWduLWl0' +
    'ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCk7Y29sb3I6dmFyKC0t' +
    'Z3JlZW4pfQpAbWVkaWEobWluLXdpZHRoOjcyMHB4KXsubm8tcGhvdG97aGVpZ2h0OjE4MHB4fX0KLnBob3RvLWNvdW50e3Bvc2l0' +
    'aW9uOmFic29sdXRlO3JpZ2h0OjhweDtib3R0b206OHB4O2JhY2tncm91bmQ6cmdiYSgwLDAsMCwuNjIpO2NvbG9yOiNmZmY7Zm9u' +
    'dC1zaXplOi43OHJlbTtwYWRkaW5nOjJweCA4cHg7Ym9yZGVyLXJhZGl1czo5OTlweH0KLmNhcmQtYm9keXtwYWRkaW5nOjEycHh9' +
    'Ci5jYXJkIGgze21hcmdpbjowIDAgNXB4O2ZvbnQtc2l6ZToxLjAycmVtO2xpbmUtaGVpZ2h0OjEuMzU7ZGlzcGxheTotd2Via2l0' +
    'LWJveDstd2Via2l0LWxpbmUtY2xhbXA6Mjstd2Via2l0LWJveC1vcmllbnQ6dmVydGljYWw7b3ZlcmZsb3c6aGlkZGVuO21pbi1o' +
    'ZWlnaHQ6Mi43ZW19Ci5wcmljZXtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKTtmb250LXdlaWdodDo4MDA7Zm9udC1zaXplOjEuMThy' +
    'ZW19Ci5tZXRhe2NvbG9yOnZhcigtLW11dGVkKTtmb250LXNpemU6LjlyZW07bWFyZ2luLXRvcDoycHh9Ci5iYWRnZXtwb3NpdGlv' +
    'bjphYnNvbHV0ZTt0b3A6MTBweDtsZWZ0OjEwcHg7YmFja2dyb3VuZDojZjJiNzA1O2NvbG9yOiM0YTM1MDA7cGFkZGluZzozcHgg' +
    'MTBweDtib3JkZXItcmFkaXVzOjk5OXB4O2ZvbnQtc2l6ZTouOHJlbTtmb250LXdlaWdodDo4MDA7ei1pbmRleDoyO2JveC1zaGFk' +
    'b3c6MCAycHggNnB4IHJnYmEoMCwwLDAsLjI1KX0KLmJhZGdlLnNvbGR7YmFja2dyb3VuZDojM2Q0YTQzO2NvbG9yOiNmZmZ9Ci5w' +
    'aWxse2Rpc3BsYXk6aW5saW5lLWJsb2NrO3BhZGRpbmc6MXB4IDlweDtib3JkZXItcmFkaXVzOjk5OXB4O2ZvbnQtc2l6ZTouOHJl' +
    'bTtmb250LXdlaWdodDo3MDA7dmVydGljYWwtYWxpZ246bWlkZGxlfQoucGlsbC1uZWd7YmFja2dyb3VuZDojZmZmM2Q2O2NvbG9y' +
    'OiM3YTUyMDB9Ci5waWxsLWNvbmR7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0K' +
    'LmZhdi1oZWFydHtwb3NpdGlvbjphYnNvbHV0ZTt0b3A6NnB4O3JpZ2h0OjZweDt6LWluZGV4OjM7d2lkdGg6NDRweDtoZWlnaHQ6' +
    'NDRweDtib3JkZXI6MDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnJnYmEoMjU1LDI1NSwyNTUsLjkyKTtjb2xvcjojOGFh' +
    'Mzk4O2N1cnNvcjpwb2ludGVyO2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OmNlbnRlcjti' +
    'b3gtc2hhZG93OjAgMnB4IDhweCByZ2JhKDAsMCwwLC4xOCl9Ci5mYXYtaGVhcnRbYXJpYS1wcmVzc2VkPSJ0cnVlIl17Y29sb3I6' +
    'dmFyKC0tcmVkKX0KLmNhcmQuaXMtc29sZCAuY2FyZC1waG90byBpbWcucGh7ZmlsdGVyOmdyYXlzY2FsZSguNyk7b3BhY2l0eTou' +
    'NzV9Ci5za2VsZXRvbntib3JkZXItcmFkaXVzOnZhcigtLXJhZGl1cyk7b3ZlcmZsb3c6aGlkZGVuO2JhY2tncm91bmQ6I2ZmZjti' +
    'b3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcil9Ci5za2VsZXRvbiAuc2staW1ne2hlaWdodDoxNTBweDtiYWNrZ3JvdW5kOmxp' +
    'bmVhci1ncmFkaWVudCgxMDBkZWcsI2U4ZjBlYyA0MCUsI2Y1ZmFmNyA1MCUsI2U4ZjBlYyA2MCUpO2JhY2tncm91bmQtc2l6ZToy' +
    'MDAlIDEwMCU7YW5pbWF0aW9uOnNoaW1tZXIgMS4zcyBpbmZpbml0ZX0KLnNrZWxldG9uIC5zay1saW5le2hlaWdodDoxNHB4O21h' +
    'cmdpbjoxMnB4O2JvcmRlci1yYWRpdXM6NnB4O2JhY2tncm91bmQ6I2U4ZjBlY30KQGtleWZyYW1lcyBzaGltbWVye3Rve2JhY2tn' +
    'cm91bmQtcG9zaXRpb246LTIwMCUgMH19CkBtZWRpYShwcmVmZXJzLXJlZHVjZWQtbW90aW9uOnJlZHVjZSl7LnNrZWxldG9uIC5z' +
    'ay1pbWd7YW5pbWF0aW9uOm5vbmV9aHRtbHtzY3JvbGwtYmVoYXZpb3I6YXV0b30uY2FyZHt0cmFuc2l0aW9uOm5vbmV9fQouZW1w' +
    'dHl7dGV4dC1hbGlnbjpjZW50ZXI7cGFkZGluZzo1MnB4IDE4cHg7Y29sb3I6dmFyKC0tbXV0ZWQpO2JhY2tncm91bmQ6I2ZmZjti' +
    'b3JkZXI6MS41cHggZGFzaGVkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czp2YXIoLS1yYWRpdXMpO21hcmdpbi10b3A6MTRw' +
    'eH0KLmVtcHR5IGgze2NvbG9yOnZhcigtLXRleHQpO21hcmdpbjoxMHB4IDAgNHB4O2ZvbnQtc2l6ZToxLjI1cmVtfQouZW1wdHkt' +
    'YXJ0e2NvbG9yOnZhcigtLWdyZWVuKTtvcGFjaXR5Oi43NX0KCi8qIC0tLS0tLS0tLS0gc2VjdGlvbnMgLS0tLS0tLS0tLSAqLwou' +
    'aG93dG8sLnNhZmV0eSwuZmFxe21heC13aWR0aDoxMTAwcHg7bWFyZ2luOjAgYXV0byAyMnB4O3BhZGRpbmc6MjRweCAxOHB4O2Jv' +
    'cmRlci1yYWRpdXM6dmFyKC0tcmFkaXVzKX0KLmhvd3Rve2JhY2tncm91bmQ6I2ZmZjtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJv' +
    'cmRlcik7dGV4dC1hbGlnbjpjZW50ZXI7bWFyZ2luLWxlZnQ6MTRweDttYXJnaW4tcmlnaHQ6MTRweH0KQG1lZGlhKG1pbi13aWR0' +
    'aDoxMTI4cHgpey5ob3d0b3ttYXJnaW4tbGVmdDphdXRvO21hcmdpbi1yaWdodDphdXRvfX0KLmhvd3RvIGgyLC5zYWZldHkgaDIs' +
    'LmZhcSBoMnttYXJnaW4tdG9wOjB9Ci5zdGVwc3tkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOjFmcjtnYXA6MTRw' +
    'eDttYXJnaW46MThweCAwIDIycHg7dGV4dC1hbGlnbjpsZWZ0fQpAbWVkaWEobWluLXdpZHRoOjkwMHB4KXsuc3RlcHN7Z3JpZC10' +
    'ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgzLDFmcil9fQouc3RlcHtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNvZnQpO2JvcmRlci1y' +
    'YWRpdXM6dmFyKC0tcmFkaXVzKTtwYWRkaW5nOjE4cHg7cG9zaXRpb246cmVsYXRpdmU7bWluLXdpZHRoOjA7b3ZlcmZsb3ctd3Jh' +
    'cDpicmVhay13b3JkfQouc3RlcC1udW17ZGlzcGxheTppbmxpbmUtZmxleDt3aWR0aDozOHB4O2hlaWdodDozOHB4O2JvcmRlci1y' +
    'YWRpdXM6NTAlO2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2NvbG9yOiNmZmY7Zm9udC13ZWlnaHQ6ODAwO2ZvbnQtc2l6ZToxLjE1' +
    'cmVtO2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyfQouc3RlcCBoM3ttYXJnaW46MTBweCAwIDRweDtm' +
    'b250LXNpemU6MS4xOHJlbX0KLnN0ZXAgcHttYXJnaW46MDtjb2xvcjp2YXIoLS1tdXRlZCk7Zm9udC1zaXplOjEuMDNyZW19Ci5z' +
    'YWZldHl7YmFja2dyb3VuZDojZmZmOGU2O2JvcmRlcjoxcHggc29saWQgI2YwZGZhZTttYXJnaW4tbGVmdDoxNHB4O21hcmdpbi1y' +
    'aWdodDoxNHB4fQpAbWVkaWEobWluLXdpZHRoOjExMjhweCl7LnNhZmV0eXttYXJnaW4tbGVmdDphdXRvO21hcmdpbi1yaWdodDph' +
    'dXRvfX0KLnNhZmV0eSBoMntjb2xvcjojN2E1MjAwfQouc2FmZXR5IHVse21hcmdpbjowO3BhZGRpbmctbGVmdDoyMnB4fQouc2Fm' +
    'ZXR5IGxpe21hcmdpbjo4cHggMH0KLmZhcXtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO21h' +
    'cmdpbi1sZWZ0OjE0cHg7bWFyZ2luLXJpZ2h0OjE0cHh9CkBtZWRpYShtaW4td2lkdGg6MTEyOHB4KXsuZmFxe21hcmdpbi1sZWZ0' +
    'OmF1dG87bWFyZ2luLXJpZ2h0OmF1dG99fQouZmFxIGRldGFpbHN7Ym9yZGVyLWJvdHRvbToxcHggc29saWQgdmFyKC0tYm9yZGVy' +
    'KTtwYWRkaW5nOjZweCAwfQouZmFxIHN1bW1hcnl7Y3Vyc29yOnBvaW50ZXI7Zm9udC13ZWlnaHQ6NzAwO3BhZGRpbmc6MTBweCA0' +
    'cHg7bWluLWhlaWdodDo0NHB4fQouZmFxIGRldGFpbHMgcHttYXJnaW46MnB4IDRweCAxMnB4O2NvbG9yOnZhcigtLW11dGVkKX0K' +
    'Zm9vdGVye2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tZGFyayk7Y29sb3I6I2RjZWZlNjt0ZXh0LWFsaWduOmNlbnRlcjtwYWRkaW5n' +
    'OjMwcHggMTZweCA5NnB4fQouZm9vdGVyLWxvZ297Ym9yZGVyLXJhZGl1czo1MCU7YmFja2dyb3VuZDojZmZmO29iamVjdC1maXQ6' +
    'Y292ZXJ9Ci5mb290ZXItbmFtZXtmb250LXNpemU6MS40cmVtO2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjojZmZmO21hcmdpbjo4cHgg' +
    'MCA0cHh9CmZvb3RlciAuc21hbGx7Zm9udC1zaXplOi44NnJlbTtvcGFjaXR5Oi44NTttYXgtd2lkdGg6NTYwcHg7bWFyZ2luOjE0' +
    'cHggYXV0byAwfQouZmFie3Bvc2l0aW9uOmZpeGVkO3JpZ2h0OjE2cHg7Ym90dG9tOjE2cHg7ei1pbmRleDozOTtiYWNrZ3JvdW5k' +
    'OnZhcigtLXJlZCk7Y29sb3I6I2ZmZjtib3JkZXI6MDtib3JkZXItcmFkaXVzOjk5OXB4O3BhZGRpbmc6MTVweCAyMnB4O21pbi1o' +
    'ZWlnaHQ6NTRweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6ODAwO2ZvbnQtc2l6ZToxLjAycmVtO2JveC1zaGFkb3c6MCA4cHgg' +
    'MjJweCByZ2JhKDE3NiwzMSwzMSwuNDIpO2N1cnNvcjpwb2ludGVyfQouZmFiOmhvdmVye2JhY2tncm91bmQ6dmFyKC0tcmVkLWRh' +
    'cmspfQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsuZmFie2Rpc3BsYXk6bm9uZX1mb290ZXJ7cGFkZGluZy1ib3R0b206MzRweH19' +
    'CgovKiAtLS0tLS0tLS0tIG1vZGFsIC8gZm9ybXMgLS0tLS0tLS0tLSAqLwoubW9kYWx7cG9zaXRpb246Zml4ZWQ7aW5zZXQ6MDti' +
    'YWNrZ3JvdW5kOnJnYmEoMTAsMzAsMjIsLjU4KTt6LWluZGV4OjUwO292ZXJmbG93LXk6YXV0bztwYWRkaW5nOjEycHg7LXdlYmtp' +
    'dC1vdmVyZmxvdy1zY3JvbGxpbmc6dG91Y2h9Ci5tb2RhbC1jYXJke2JhY2tncm91bmQ6I2ZmZjtib3JkZXItcmFkaXVzOjE4cHg7' +
    'bWF4LXdpZHRoOjY2MHB4O21hcmdpbjoxOHB4IGF1dG87cGFkZGluZzoyMnB4IDE4cHg7cG9zaXRpb246cmVsYXRpdmU7Ym94LXNo' +
    'YWRvdzowIDE4cHggNTBweCByZ2JhKDAsMCwwLC4zKX0KQG1lZGlhKG1pbi13aWR0aDo2NDBweCl7Lm1vZGFsLWNhcmR7cGFkZGlu' +
    'ZzoyNnB4fX0KLm1vZGFsLWNsb3Nle3Bvc2l0aW9uOmFic29sdXRlO3RvcDoxMHB4O3JpZ2h0OjEwcHg7Ym9yZGVyOjA7YmFja2dy' +
    'b3VuZDojZWVmM2YwO3dpZHRoOjQ0cHg7aGVpZ2h0OjQ0cHg7Ym9yZGVyLXJhZGl1czo1MCU7Zm9udC1zaXplOjEuMXJlbTtjdXJz' +
    'b3I6cG9pbnRlcjt6LWluZGV4OjM7Y29sb3I6dmFyKC0tdGV4dCl9Ci5tb2RhbC1jYXJkIGgye21hcmdpbjowIDQ0cHggNHB4IDB9' +
    'CmZvcm0gbGFiZWx7ZGlzcGxheTpibG9jazttYXJnaW46MTRweCAwO2ZvbnQtd2VpZ2h0OjYwMH0KZm9ybSBsYWJlbCBpbnB1dCxm' +
    'b3JtIGxhYmVsIHNlbGVjdCxmb3JtIGxhYmVsIHRleHRhcmVhe21hcmdpbi10b3A6NnB4O2ZvbnQtd2VpZ2h0OjQwMH0KLnJvd3tk' +
    'aXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOjFmcjtnYXA6MCAxNHB4fQpAbWVkaWEobWluLXdpZHRoOjU2MHB4KXsu' +
    'cm93e2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIgMWZyfX0KLmNoZWNre2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7' +
    'Z2FwOjlweH0KQG1lZGlhKG1pbi13aWR0aDo1NjBweCl7LmNoZWNre3BhZGRpbmctdG9wOjM4cHh9fQouY2hlY2sgaW5wdXR7d2lk' +
    'dGg6MjJweDtoZWlnaHQ6MjJweDttaW4taGVpZ2h0OjA7bWFyZ2luOjA7YWNjZW50LWNvbG9yOnZhcigtLWdyZWVuKX0KLmhpbnR7' +
    'ZGlzcGxheTpibG9jaztjb2xvcjp2YXIoLS1tdXRlZCk7Zm9udC1zaXplOi45cmVtO2ZvbnQtd2VpZ2h0OjQwMDttYXJnaW4tdG9w' +
    'OjRweH0KLmhpbnQud2FybntiYWNrZ3JvdW5kOiNmZmY4ZTY7Ym9yZGVyOjFweCBzb2xpZCAjZjBkZmFlO2JvcmRlci1yYWRpdXM6' +
    'MTBweDtwYWRkaW5nOjEwcHggMTJweDtjb2xvcjojNmI0ZTAwO21hcmdpbjoxNnB4IDA7dGV4dC1hbGlnbjpsZWZ0fQouaG9uZXlw' +
    'b3R7cG9zaXRpb246YWJzb2x1dGU7bGVmdDotOTk5OXB4O29wYWNpdHk6MDtoZWlnaHQ6MDttaW4taGVpZ2h0OjB9Ci5lcnJvcnti' +
    'YWNrZ3JvdW5kOiNmZGVjZWM7Y29sb3I6IzljMWMxYztib3JkZXI6MXB4IHNvbGlkICNmNWMyYzI7Ym9yZGVyLXJhZGl1czoxMHB4' +
    'O3BhZGRpbmc6MTFweCAxNHB4O2ZvbnQtd2VpZ2h0OjYwMH0KLnBob3RvLXByZXZpZXd7ZGlzcGxheTpmbGV4O2dhcDo5cHg7Zmxl' +
    'eC13cmFwOndyYXB9Ci5waG90by1wcmV2aWV3IGZpZ3VyZXttYXJnaW46MDtwb3NpdGlvbjpyZWxhdGl2ZX0KLnBob3RvLXByZXZp' +
    'ZXcgaW1ne3dpZHRoOjgycHg7aGVpZ2h0OjgycHg7b2JqZWN0LWZpdDpjb3Zlcjtib3JkZXItcmFkaXVzOjExcHg7Ym9yZGVyOjFw' +
    'eCBzb2xpZCB2YXIoLS1ib3JkZXIpO2Rpc3BsYXk6YmxvY2t9Ci5waG90by1yZW1vdmV7cG9zaXRpb246YWJzb2x1dGU7dG9wOi04' +
    'cHg7cmlnaHQ6LThweDt3aWR0aDoyOHB4O2hlaWdodDoyOHB4O2JvcmRlci1yYWRpdXM6NTAlO2JvcmRlcjowO2JhY2tncm91bmQ6' +
    'dmFyKC0tcmVkKTtjb2xvcjojZmZmO2N1cnNvcjpwb2ludGVyO2ZvbnQtc2l6ZTouOXJlbTtsaW5lLWhlaWdodDoxfQojcG9zdFN1' +
    'Y2Nlc3N7dGV4dC1hbGlnbjpjZW50ZXI7cGFkZGluZzo4cHggMH0KLnN1Y2Nlc3MtYXJ0e3dpZHRoOjcycHg7aGVpZ2h0OjcycHg7' +
    'bWFyZ2luOjZweCBhdXRvO2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2NvbG9yOiNmZmY7Zm9udC1z' +
    'aXplOjIuMnJlbTtmb250LXdlaWdodDo4MDA7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6' +
    'Y2VudGVyfQouc2VjcmV0LWNvZGV7Zm9udC1zaXplOjIuMXJlbTtsZXR0ZXItc3BhY2luZzo2cHg7Y29sb3I6dmFyKC0tcmVkLWRh' +
    'cmspO2ZvbnQtd2VpZ2h0OjgwMDttYXJnaW46NHB4IDAgMTJweDt3b3JkLWJyZWFrOmJyZWFrLWFsbH0KLnN1Y2Nlc3MtYWN0aW9u' +
    'c3tkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOjFmciAxZnI7Z2FwOjEwcHg7bWFyZ2luOjE0cHggMCA2cHh9Cgov' +
    'KiAtLS0tLS0tLS0tIGRldGFpbCAtLS0tLS0tLS0tICovCi5kZXRhaWwtcGhvdG9zIGltZy5tYWlue3dpZHRoOjEwMCU7bWF4LWhl' +
    'aWdodDozODBweDtvYmplY3QtZml0OmNvdmVyO2JvcmRlci1yYWRpdXM6MTNweDtkaXNwbGF5OmJsb2NrO2JhY2tncm91bmQ6I2U4' +
    'ZjBlY30KLmRldGFpbC1waG90b3MgLnRodW1ic3tkaXNwbGF5OmZsZXg7Z2FwOjhweDttYXJnaW4tdG9wOjhweDtvdmVyZmxvdy14' +
    'OmF1dG99Ci50aHVtYi1idG57Ym9yZGVyOjNweCBzb2xpZCB0cmFuc3BhcmVudDtib3JkZXItcmFkaXVzOjExcHg7cGFkZGluZzow' +
    'O2JhY2tncm91bmQ6bm9uZTtjdXJzb3I6cG9pbnRlcjtmbGV4Om5vbmV9Ci50aHVtYi1idG4gaW1ne3dpZHRoOjc0cHg7aGVpZ2h0' +
    'Ojc0cHg7b2JqZWN0LWZpdDpjb3Zlcjtib3JkZXItcmFkaXVzOjhweDtkaXNwbGF5OmJsb2NrfQoudGh1bWItYnRuW2FyaWEtY3Vy' +
    'cmVudD0idHJ1ZSJde2JvcmRlci1jb2xvcjp2YXIoLS1ncmVlbil9Ci5kZXRhaWwtbm8tcGhvdG97aGVpZ2h0OjE5MHB4O2Rpc3Bs' +
    'YXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OmNlbnRlcjtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNv' +
    'ZnQpO2NvbG9yOnZhcigtLWdyZWVuKTtib3JkZXItcmFkaXVzOjEzcHh9Ci5kZXRhaWwtdGl0bGV7bWFyZ2luOjE2cHggMCAwO2Zv' +
    'bnQtc2l6ZToxLjVyZW07bGluZS1oZWlnaHQ6MS4zfQouZGV0YWlsLXByaWNle2ZvbnQtc2l6ZToxLjc1cmVtO2NvbG9yOnZhcigt' +
    'LWdyZWVuLWRhcmspO2ZvbnQtd2VpZ2h0OjgwMDttYXJnaW46OHB4IDB9Ci5kZXRhaWwtdGFibGV7d2lkdGg6MTAwJTtib3JkZXIt' +
    'Y29sbGFwc2U6Y29sbGFwc2U7bWFyZ2luOjE0cHggMH0KLmRldGFpbC10YWJsZSB0ZHtwYWRkaW5nOjlweCA4cHg7Ym9yZGVyLWJv' +
    'dHRvbToxcHggc29saWQgdmFyKC0tYm9yZGVyKTt2ZXJ0aWNhbC1hbGlnbjp0b3B9Ci5kZXRhaWwtdGFibGUgdGQ6Zmlyc3QtY2hp' +
    'bGR7Y29sb3I6dmFyKC0tbXV0ZWQpO3dpZHRoOjM2JX0KLmRlc2N7d2hpdGUtc3BhY2U6cHJlLWxpbmU7YmFja2dyb3VuZDojZjhm' +
    'YmY5O2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjEycHg7cGFkZGluZzoxNHB4fQouY29udGFj' +
    'dC1yb3d7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIgMWZyO2dhcDoxMHB4O21hcmdpbjoxNnB4IDAgOHB4' +
    'fQouY29udGFjdC1yb3cgLmJ0bnttaW4taGVpZ2h0OjU0cHg7Zm9udC1zaXplOjEuMDVyZW19Ci5idG4td2F7YmFja2dyb3VuZDoj' +
    'MTI4YzRiO2NvbG9yOiNmZmZ9LmJ0bi13YTpob3ZlcntiYWNrZ3JvdW5kOiMwZDcwMzl9Ci5kZXRhaWwtdG9vbHN7ZGlzcGxheTpm' +
    'bGV4O2ZsZXgtd3JhcDp3cmFwO2dhcDo4cHg7bWFyZ2luOjEwcHggMH0KLnNvbGQtbm90ZXtiYWNrZ3JvdW5kOiNlZWYxZWY7Ym9y' +
    'ZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTJweDtwYWRkaW5nOjEzcHggMTVweDtmb250LXdlaWdo' +
    'dDo3MDA7dGV4dC1hbGlnbjpjZW50ZXJ9Ci5zZWxsZXItYWN0aW9uc3tib3JkZXItdG9wOjFweCBkYXNoZWQgdmFyKC0tYm9yZGVy' +
    'KTttYXJnaW4tdG9wOjIwcHg7cGFkZGluZy10b3A6MTVweDtkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7Z2FwOjhweDthbGln' +
    'bi1pdGVtczpjZW50ZXJ9Ci5zZWxsZXItYWN0aW9ucyAuYnRue3BhZGRpbmc6OXB4IDE0cHg7bWluLWhlaWdodDo0NHB4O2ZvbnQt' +
    'c2l6ZTouOTVyZW19Ci5yZXBvcnQtbGlua3tiYWNrZ3JvdW5kOm5vbmU7Ym9yZGVyOjA7Y29sb3I6dmFyKC0tbXV0ZWQpO3RleHQt' +
    'ZGVjb3JhdGlvbjp1bmRlcmxpbmU7Y3Vyc29yOnBvaW50ZXI7Zm9udDppbmhlcml0O3BhZGRpbmc6MTBweCA2cHg7bWluLWhlaWdo' +
    'dDo0NHB4fQouc2ltaWxhcnttYXJnaW4tdG9wOjI0cHh9Ci5zaW1pbGFyIGgze21hcmdpbjowIDAgMTBweH0KLnNpbWlsYXItZ3Jp' +
    'ZHtkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdChhdXRvLWZpbGwsbWlubWF4KDE0MHB4LDFmcikpO2dh' +
    'cDoxMnB4fQouYWRtaW4tYmFye2JhY2tncm91bmQ6IzJiMjExODtjb2xvcjojZmZlOWM0O3BhZGRpbmc6MTJweCAxNnB4O3RleHQt' +
    'YWxpZ246Y2VudGVyO2ZvbnQtd2VpZ2h0OjcwMH0KLmFkbWluLWJhciBidXR0b257bWFyZ2luLWxlZnQ6MTBweH0KLnRvYXN0e3Bv' +
    'c2l0aW9uOmZpeGVkO2xlZnQ6NTAlO2JvdHRvbTo4NHB4O3RyYW5zZm9ybTp0cmFuc2xhdGVYKC01MCUpO3otaW5kZXg6ODA7YmFj' +
    'a2dyb3VuZDojMTczNTJhO2NvbG9yOiNmZmY7cGFkZGluZzoxM3B4IDIwcHg7Ym9yZGVyLXJhZGl1czoxMnB4O2JveC1zaGFkb3c6' +
    'MCAxMHB4IDI4cHggcmdiYSgwLDAsMCwuMzIpO21heC13aWR0aDpjYWxjKDEwMHZ3IC0gMzJweCk7dGV4dC1hbGlnbjpjZW50ZXI7' +
    'Zm9udC13ZWlnaHQ6NjAwfQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsudG9hc3R7Ym90dG9tOjI4cHh9fQoKLyogLS0tLS0tLS0t' +
    'LSB2MzogZmVhdHVyZWQgcm93LCBiYWRnZXMsIHByaWNlIGRyb3AgLS0tLS0tLS0tLSAqLwouZmVhdHVyZWQtc2VjdGlvbnttYXgt' +
    'd2lkdGg6MTEwMHB4O21hcmdpbjphdXRvO3BhZGRpbmc6NnB4IDE0cHggMnB4fQouZmVhdHVyZWQtc2VjdGlvbiAuYWRzLWhlYWR7' +
    'bWFyZ2luLXRvcDoxMHB4fQouZmVhdHVyZWQtcm93e2Rpc3BsYXk6Z3JpZDtncmlkLWF1dG8tZmxvdzpjb2x1bW47Z3JpZC1hdXRv' +
    'LWNvbHVtbnM6bWlubWF4KDE1OHB4LDcydncpO2dhcDoxNHB4O292ZXJmbG93LXg6YXV0bztwYWRkaW5nOjRweCAycHggMTRweDtz' +
    'Y3JvbGxiYXItd2lkdGg6bm9uZTstd2Via2l0LW92ZXJmbG93LXNjcm9sbGluZzp0b3VjaH0KLmZlYXR1cmVkLXJvdzo6LXdlYmtp' +
    'dC1zY3JvbGxiYXJ7ZGlzcGxheTpub25lfQpAbWVkaWEobWluLXdpZHRoOjcyMHB4KXsuZmVhdHVyZWQtcm93e2dyaWQtYXV0by1j' +
    'b2x1bW5zOjIzMnB4fX0KLmJhZGdlc3twb3NpdGlvbjphYnNvbHV0ZTt0b3A6MTBweDtsZWZ0OjEwcHg7ei1pbmRleDoyO2Rpc3Bs' +
    'YXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47YWxpZ24taXRlbXM6ZmxleC1zdGFydDtnYXA6NXB4fQouYmFkZ2VzIC5iYWRn' +
    'ZXtwb3NpdGlvbjpzdGF0aWN9Ci5iYWRnZS5kcm9we2JhY2tncm91bmQ6IzEyOGM0Yjtjb2xvcjojZmZmfQouYmFkZ2UuZXhwaXJl' +
    'ZHtiYWNrZ3JvdW5kOiM4YTVhMDA7Y29sb3I6I2ZmZn0KLm9sZC1wcmljZXtjb2xvcjp2YXIoLS1tdXRlZCk7Zm9udC13ZWlnaHQ6' +
    'NjAwO2ZvbnQtc2l6ZTouOTVlbX0KLmRldGFpbC1wcmljZSAub2xkLXByaWNle2ZvbnQtc2l6ZTouNTVlbX0KCi8qIOCmruCni+Cm' +
    'rOCmvuCmh+CmsuCnhyDgpqvgpr/gprLgp43gpp/gpr7gprAg4KeoeOCnqCwg4Kay4KeH4KaW4Ka+IOCmrOCmoeCmvCDgppMg4Kaq' +
    '4Kah4Ka84Ka+4KawIOCmruCmpOCniyAoMzYwLTQwMHB4LeCmj+CmkyDgpongpqrgpprgp4cg4Kaq4Kah4Ka84Kas4KeHIOCmqOCm' +
    'vikgKi8KQG1lZGlhKG1heC13aWR0aDo4OTlweCl7CiAgLmZpbHRlcnN7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOjFmciAxZnI7Z2Fw' +
    'OjEwcHh9CiAgLmZpbHRlci1maWVsZHtmb250LXNpemU6Ljk4cmVtfQogIC5maWx0ZXJzIGlucHV0LC5maWx0ZXJzIHNlbGVjdHtt' +
    'aW4taGVpZ2h0OjUwcHg7Zm9udC1zaXplOjFyZW19CiAgLnN0ZXBze2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnJ9Cn0KQG1lZGlh' +
    'KG1heC13aWR0aDo0MDBweCl7CiAgLmZpbHRlcnN7Z2FwOjhweDtwYWRkaW5nLWxlZnQ6MTBweDtwYWRkaW5nLXJpZ2h0OjEwcHh9' +
    'CiAgLmdyaWR7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdChhdXRvLWZpbGwsbWlubWF4KDE1MHB4LDFmcikpO2dhcDoxMHB4' +
    'fQogIG1haW57cGFkZGluZy1sZWZ0OjEwcHg7cGFkZGluZy1yaWdodDoxMHB4fQogIC5mZWF0dXJlZC1zZWN0aW9ue3BhZGRpbmct' +
    'bGVmdDoxMHB4O3BhZGRpbmctcmlnaHQ6MTBweH0KfQoKLyog4KaV4KeN4Kav4Ka+4Kaf4Ka+4KaX4Kaw4Ka/4KawIOCmm+CmrOCm' +
    'v+CmsCDgpp/gpr7gpofgprI6IOCmruCni+CmrOCmvuCmh+CmsuCnhyDgp6rgpp/gpr4g4KaV4Kaw4KeHIOCnqCDgprjgpr7gprDg' +
    'pr8sIOCmrOCmoeCmvCDgpqrgprDgp43gpqbgpr7gpq/gprwg4Keu4Kaf4Ka+IOCmj+CmlSDgprjgpr7gprDgpr/gpqTgp4cgKi8K' +
    'LmNhdC1jaGlwc3tkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCg0LDFmcik7Z2FwOjEwcHg7b3ZlcmZs' +
    'b3c6dmlzaWJsZTtwYWRkaW5nOjRweCAwIDEycHh9CkBtZWRpYShtaW4td2lkdGg6NzIwcHgpey5jYXQtY2hpcHN7Z3JpZC10ZW1w' +
    'bGF0ZS1jb2x1bW5zOnJlcGVhdCg4LDFmcil9fQouY2F0LWNoaXB7bWluLXdpZHRoOjA7bWluLWhlaWdodDowO3BhZGRpbmc6MDtv' +
    'dmVyZmxvdzpoaWRkZW47Z2FwOjA7Ym9yZGVyLXJhZGl1czoxNHB4fQouY2F0LXBob3Rve3dpZHRoOjEwMCU7aGVpZ2h0OjYycHg7' +
    'b2JqZWN0LWZpdDpjb3ZlcjtkaXNwbGF5OmJsb2NrO2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCl9CkBtZWRpYShtaW4td2lk' +
    'dGg6NzIwcHgpey5jYXQtcGhvdG97aGVpZ2h0Ojc2cHh9fQouY2F0LWxhYmVse2Rpc3BsYXk6YmxvY2s7d2lkdGg6MTAwJTtwYWRk' +
    'aW5nOjdweCAycHggOHB4O2ZvbnQtc2l6ZTouOTJyZW07bGluZS1oZWlnaHQ6MS4yNX0KLmNhdC1jaGlwW2FyaWEtcHJlc3NlZD0i' +
    'dHJ1ZSJde2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2JvcmRlci1jb2xvcjp2YXIoLS1ncmVlbi1kYXJrKTtib3gtc2hhZG93OjAg' +
    'MCAwIDJweCB2YXIoLS1ncmVlbi1kYXJrKX0KLmNhdC1jaGlwW2FyaWEtcHJlc3NlZD0idHJ1ZSJdIC5jYXQtbGFiZWx7Y29sb3I6' +
    'I2ZmZn0KQG1lZGlhKG1heC13aWR0aDo0MDBweCl7LmNhdC1jaGlwc3tnYXA6OHB4fS5jYXQtcGhvdG97aGVpZ2h0OjU2cHh9LmNh' +
    'dC1sYWJlbHtmb250LXNpemU6Ljg2cmVtO3BhZGRpbmc6NnB4IDFweCA3cHh9fQoKLyogLS0tLS0tLS0tLSB2NDog4KaG4Kaq4Kao' +
    '4Ka+4KawIOCmuOCnh+CmrOCmviDigJQgYmFubmVyLCBzZXJ2aWNlcywgcG9wdWxhciwgYm90dG9tIG5hdiAtLS0tLS0tLS0tICov' +
    'Cjpyb290ey0tYmx1ZTojMGI1Y2FkOy0tYmx1ZS1zb2Z0OiNlOGYxZmF9Ci5icmFuZCBpbWd7Ym9yZGVyLXJhZGl1czoxMnB4fQou' +
    'Zm9vdGVyLWxvZ297Ym9yZGVyLXJhZGl1czoxNHB4fQouYmFubmVyLXNsb3R7bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztw' +
    'YWRkaW5nOjE0cHggMTRweH0KLmJhbm5lci1pbm5lcntkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7Z2FwOjEwcHg7YWxpZ24t' +
    'aXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDkwZGVn' +
    'LCNmZmYzZDYsI2ZmZTllYyk7Ym9yZGVyOjEuNXB4IGRhc2hlZCAjZDlhNDQxO2JvcmRlci1yYWRpdXM6MTZweDtwYWRkaW5nOjE2' +
    'cHggMThweH0KLmJhbm5lci1pbm5lciBzdHJvbmd7ZGlzcGxheTpibG9jaztmb250LXNpemU6MS4xMnJlbTtjb2xvcjojNmI0ZTAw' +
    'fQouYmFubmVyLWlubmVyIHNwYW57Y29sb3I6IzdhNWMxNDtmb250LXNpemU6Ljk1cmVtfQouc2VydmljZXMsLnBvcHVsYXJ7bWF4' +
    'LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjE4cHggMTRweCAycHh9Ci5zZXJ2aWNlcyBoMiwucG9wdWxhciBoMntt' +
    'YXJnaW46MCAwIDEycHh9Ci5zZXJ2aWNlLWdyaWR7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoNCwx' +
    'ZnIpO2dhcDoxMHB4fQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsuc2VydmljZS1ncmlke2dyaWQtdGVtcGxhdGUtY29sdW1uczpy' +
    'ZXBlYXQoOCwxZnIpfX0KLnNlcnZpY2UtdGlsZXtkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2FsaWduLWl0ZW1z' +
    'OmNlbnRlcjtnYXA6M3B4O3BhZGRpbmc6MTRweCA0cHggMTFweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNvbGlkIHZh' +
    'cigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4O2ZvbnQ6aW5oZXJpdDtjdXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0' +
    'KTttaW4td2lkdGg6MH0KLnNlcnZpY2UtdGlsZTpob3Zlcntib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pO2JveC1zaGFkb3c6dmFy' +
    'KC0tc2hhZG93KX0KLnNlcnZpY2UtdGlsZVthcmlhLXByZXNzZWQ9InRydWUiXXtib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4tZGFy' +
    'ayk7Ym94LXNoYWRvdzowIDAgMCAycHggdmFyKC0tZ3JlZW4tZGFyayk7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KX0KLnNl' +
    'cnZpY2UtaWNvbnt3aWR0aDo0OHB4O2hlaWdodDo0OHB4O2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4t' +
    'c29mdCk7Y29sb3I6dmFyKC0tZ3JlZW4tZGFyayk7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRl' +
    'bnQ6Y2VudGVyfQouc2VydmljZS1pY29uIHN2Z3t3aWR0aDoyN3B4O2hlaWdodDoyN3B4fQouc2VydmljZS10aWxlW2RhdGEtc2Vy' +
    'dmljZT0iam9iIl0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5kOnZhcigtLWJsdWUtc29mdCk7Y29sb3I6dmFyKC0tYmx1ZSl9Ci5z' +
    'ZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJkb2N0b3IiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6I2U2ZjZmMTtjb2xvcjoj' +
    'MGQ3YTVmfQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0iY2FyIl0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5kOiNmZGVjZWM7' +
    'Y29sb3I6dmFyKC0tcmVkLWRhcmspfQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0icmVudCJdIC5zZXJ2aWNlLWljb257YmFj' +
    'a2dyb3VuZDojZmZmM2Q2O2NvbG9yOiM4YTVhMDB9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJidXNpbmVzcyJdIC5zZXJ2' +
    'aWNlLWljb257YmFja2dyb3VuZDojZWZlOWZiO2NvbG9yOiM1YjNlYTh9Ci5zZXJ2aWNlLWxhYmVse2ZvbnQtd2VpZ2h0OjgwMDtm' +
    'b250LXNpemU6LjkycmVtO2xpbmUtaGVpZ2h0OjEuMjU7dGV4dC1hbGlnbjpjZW50ZXJ9Ci5zZXJ2aWNlLXN1Yntmb250LXNpemU6' +
    'Ljc4cmVtO2NvbG9yOnZhcigtLW11dGVkKTt0ZXh0LWFsaWduOmNlbnRlcn0KLm5lYXJieS1zdHJpcHt3aWR0aDoxMDAlO21hcmdp' +
    'bi10b3A6MTJweDtwYWRkaW5nOjE1cHggMTZweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNvbGlkIHZhcigtLWJvcmRl' +
    'cik7Ym9yZGVyLXJhZGl1czoxNHB4O2ZvbnQ6aW5oZXJpdDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tbXV0ZWQpO2N1cnNv' +
    'cjpwb2ludGVyO3RleHQtYWxpZ246bGVmdDttaW4taGVpZ2h0OjUycHh9Ci5uZWFyYnktc3RyaXA6aG92ZXJ7Ym9yZGVyLWNvbG9y' +
    'OnZhcigtLWdyZWVuKTtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLnBvcHVsYXItdGFic3tkaXNwbGF5OmZsZXg7Z2FwOjhweDtv' +
    'dmVyZmxvdy14OmF1dG87cGFkZGluZzoycHggMnB4IDEwcHg7c2Nyb2xsYmFyLXdpZHRoOm5vbmU7LXdlYmtpdC1vdmVyZmxvdy1z' +
    'Y3JvbGxpbmc6dG91Y2h9Ci5wb3B1bGFyLXRhYnM6Oi13ZWJraXQtc2Nyb2xsYmFye2Rpc3BsYXk6bm9uZX0KLnBvcHVsYXItdGFi' +
    'cyBidXR0b257ZmxleDpub25lO3BhZGRpbmc6MTBweCAxOHB4O21pbi1oZWlnaHQ6NDZweDtib3JkZXItcmFkaXVzOjk5OXB4O2Jv' +
    'cmRlcjoxLjVweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JhY2tncm91bmQ6I2ZmZjtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6NzAw' +
    'O2N1cnNvcjpwb2ludGVyO2NvbG9yOnZhcigtLXRleHQpfQoucG9wdWxhci10YWJzIGJ1dHRvblthcmlhLXByZXNzZWQ9InRydWUi' +
    'XXtiYWNrZ3JvdW5kOnZhcigtLWJsdWUpO2JvcmRlci1jb2xvcjp2YXIoLS1ibHVlKTtjb2xvcjojZmZmfQoudHlwZS1zZWN0aW9u' +
    'e21heC13aWR0aDoxMTAwcHg7bWFyZ2luOmF1dG87cGFkZGluZzo4cHggMTRweCA0cHh9Ci50eXBlLXNlY3Rpb24gLmFkcy1oZWFk' +
    'e2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVufQoudHlwZS1zZWN0aW9uIC5zZWUtYWxse2JhY2tncm91bmQ6bm9uZTtib3Jk' +
    'ZXI6MS41cHggc29saWQgdmFyKC0tZ3JlZW4pO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2JvcmRlci1yYWRpdXM6OTk5cHg7cGFk' +
    'ZGluZzo4cHggMTZweDttaW4taGVpZ2h0OjQycHg7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjcwMDtjdXJzb3I6cG9pbnRlcn0K' +
    'LnR5cGUtZW1wdHl7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBkYXNoZWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVz' +
    'OnZhcigtLXJhZGl1cyk7cGFkZGluZzoyMHB4O3RleHQtYWxpZ246Y2VudGVyO2NvbG9yOnZhcigtLW11dGVkKX0KLnR5cGUtZW1w' +
    'dHkgcHttYXJnaW46MCAwIDEycHh9Ci5jYXJkIC5kZXRhaWwtY3Rhe2Rpc3BsYXk6YmxvY2s7bWFyZ2luLXRvcDoxMHB4O2JhY2tn' +
    'cm91bmQ6dmFyKC0tYmx1ZSk7Y29sb3I6I2ZmZjt0ZXh0LWFsaWduOmNlbnRlcjtmb250LXdlaWdodDo4MDA7Ym9yZGVyLXJhZGl1' +
    'czoxMHB4O3BhZGRpbmc6MTBweH0KLmNhcmQgLnR5cGUtcGlsbHtkaXNwbGF5OmlubGluZS1ibG9jaztiYWNrZ3JvdW5kOnZhcigt' +
    'LWJsdWUtc29mdCk7Y29sb3I6dmFyKC0tYmx1ZSk7cGFkZGluZzoxcHggOXB4O2JvcmRlci1yYWRpdXM6OTk5cHg7Zm9udC1zaXpl' +
    'Oi44cmVtO2ZvbnQtd2VpZ2h0OjgwMH0KLm5vLXBob3Rve2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6NnB4O2ZvbnQtd2VpZ2h0' +
    'OjgwMDtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLmJvdHRvbS1uYXZ7ZGlzcGxheTpub25lfQpAbWVkaWEobWF4LXdpZHRoOjgx' +
    'OXB4KXsKICBib2R5e3BhZGRpbmctYm90dG9tOjc4cHh9CiAgLmJvdHRvbS1uYXZ7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUt' +
    'Y29sdW1uczoxZnIgMWZyIDEuMWZyIDFmciAxZnI7cG9zaXRpb246Zml4ZWQ7bGVmdDowO3JpZ2h0OjA7Ym90dG9tOjA7ei1pbmRl' +
    'eDo0NTtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyLXRvcDoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3gtc2hhZG93OjAgLTRweCAx' +
    'OHB4IHJnYmEoMCw2MCw0MCwuMTIpO3BhZGRpbmc6NnB4IDRweCBjYWxjKDZweCArIGVudihzYWZlLWFyZWEtaW5zZXQtYm90dG9t' +
    'KSl9CiAgLmJvdHRvbS1uYXYgYnV0dG9ue2JvcmRlcjowO2JhY2tncm91bmQ6bm9uZTtmb250OmluaGVyaXQ7Zm9udC1zaXplOi44' +
    'MnJlbTtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tbXV0ZWQpO2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47' +
    'YWxpZ24taXRlbXM6Y2VudGVyO2dhcDoxcHg7bWluLWhlaWdodDo1MnB4O2N1cnNvcjpwb2ludGVyO2JvcmRlci1yYWRpdXM6MTJw' +
    'eH0KICAuYm90dG9tLW5hdiBidXR0b24gc3Bhbntmb250LXNpemU6MS4yNXJlbTtsaW5lLWhlaWdodDoxLjF9CiAgLmJvdHRvbS1u' +
    'YXYgLmJvdHRvbS1wb3N0e2NvbG9yOnZhcigtLWdyZWVuLWRhcmspfQogIC5ib3R0b20tbmF2IC5ib3R0b20tcG9zdCBzcGFue3dp' +
    'ZHRoOjUycHg7aGVpZ2h0OjUycHg7bWFyZ2luLXRvcDotMjZweDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnZhcigtLWdy' +
    'ZWVuKTtjb2xvcjojZmZmO2ZvbnQtc2l6ZToycmVtO2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250' +
    'ZW50OmNlbnRlcjtib3gtc2hhZG93OjAgOHB4IDIwcHggcmdiYSgwLDEwNiw3OCwuNDUpO2JvcmRlcjo0cHggc29saWQgI2ZmZn0K' +
    'ICAuYm90dG9tLW5hdiAuYm90dG9tLXBvc3Qgc21hbGx7Zm9udC1zaXplOi44MnJlbTtmb250LXdlaWdodDo4MDB9CiAgZm9vdGVy' +
    'e3BhZGRpbmctYm90dG9tOjM0cHh9CiAgLnRvYXN0e2JvdHRvbTo5NnB4fQp9Ci50eXBlLWNob29zZXJ7Ym9yZGVyOjEuNXB4IHNv' +
    'bGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTJweDttYXJnaW46NnB4IDAgNHB4fQoudHlwZS1j' +
    'aG9vc2VyIGxlZ2VuZHtmb250LXdlaWdodDo4MDA7cGFkZGluZzowIDZweH0KLnR5cGUtZ3JpZHtkaXNwbGF5OmdyaWQ7Z3JpZC10' +
    'ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgzLDFmcik7Z2FwOjhweH0KQG1lZGlhKG1pbi13aWR0aDo1NjBweCl7LnR5cGUtZ3JpZHtn' +
    'cmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KDUsMWZyKX19Ci50eXBlLWdyaWQgYnV0dG9ue3BhZGRpbmc6MTJweCA0cHg7bWlu' +
    'LWhlaWdodDo1NnB4O2JvcmRlci1yYWRpdXM6MTJweDtib3JkZXI6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtiYWNrZ3JvdW5k' +
    'OiNmZmY7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjgwMDtjdXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0KX0KLnR5cGUt' +
    'Z3JpZCBidXR0b25bYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Ym9yZGVyLWNvbG9yOnZhcigt' +
    'LWdyZWVuLWRhcmspO2NvbG9yOiNmZmZ9Ci50eXBlLWdyaWQgYnV0dG9uOmRpc2FibGVke29wYWNpdHk6LjU1O2N1cnNvcjpub3Qt' +
    'YWxsb3dlZH0KQG1lZGlhKG1heC13aWR0aDo0MDBweCl7CiAgLnNlcnZpY2UtZ3JpZHtnYXA6OHB4fS5zZXJ2aWNlLWxhYmVse2Zv' +
    'bnQtc2l6ZTouODRyZW19LnNlcnZpY2Utc3Vie2Rpc3BsYXk6bm9uZX0KICAuc2VydmljZS1pY29ue3dpZHRoOjQycHg7aGVpZ2h0' +
    'OjQycHh9CiAgLmJhbm5lci1pbm5lcntwYWRkaW5nOjE0cHh9CiAgLnNlcnZpY2VzLC5wb3B1bGFyLC50eXBlLXNlY3Rpb257cGFk' +
    'ZGluZy1sZWZ0OjEwcHg7cGFkZGluZy1yaWdodDoxMHB4fQogIC5iYW5uZXItc2xvdHtwYWRkaW5nLWxlZnQ6MTBweDtwYWRkaW5n' +
    'LXJpZ2h0OjEwcHh9Cn0KCi8qIC0tLS0tLS0tLS0g4Kaq4KeN4Kaw4Ka24KeN4Kao4KeL4Kak4KeN4Kak4KawIC0tLS0tLS0tLS0g' +
    'Ki8KLnFhLXNlY3Rpb257bWF4LXdpZHRoOjExMDBweDttYXJnaW46YXV0bztwYWRkaW5nOjEwcHggMTRweCA2cHh9Ci5xYS1zZWN0' +
    'aW9uIC5hZHMtaGVhZHtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEwcHh9Ci5x' +
    'YS1pbnRyb3tjb2xvcjp2YXIoLS1tdXRlZCk7bWFyZ2luOjJweCAwIDEycHh9Ci5xYS1zZWFyY2h7ZGlzcGxheTpmbGV4O2dhcDo4' +
    'cHg7ZmxleC13cmFwOndyYXA7bWFyZ2luLWJvdHRvbToxMnB4fQoucWEtc2VhcmNoIGlucHV0e2ZsZXg6MiAxIDIwMHB4O21pbi13' +
    'aWR0aDowO3BhZGRpbmc6MTJweDttaW4taGVpZ2h0OjQ4cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1y' +
    'YWRpdXM6MTBweDtmb250OmluaGVyaXQ7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLXRleHQpfQoucWEtc2VhcmNoIHNlbGVj' +
    'dHtmbGV4OjEgMSAxNTBweDttaW4td2lkdGg6MDtwYWRkaW5nOjEycHg7bWluLWhlaWdodDo0OHB4O2JvcmRlcjoxcHggc29saWQg' +
    'dmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjEwcHg7Zm9udDppbmhlcml0O2JhY2tncm91bmQ6I2ZmZjtjb2xvcjp2YXIoLS10' +
    'ZXh0KX0KLnFhLWxpc3R7ZGlzcGxheTpncmlkO2dhcDoxMHB4fQpAbWVkaWEobWluLXdpZHRoOjgyMHB4KXsucWEtbGlzdHtncmlk' +
    'LXRlbXBsYXRlLWNvbHVtbnM6MWZyIDFmcn19Ci5xYS1jYXJke2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47YWxp' +
    'Z24taXRlbXM6ZmxleC1zdGFydDtnYXA6NXB4O3RleHQtYWxpZ246bGVmdDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNv' +
    'bGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTRweCAxNnB4O2ZvbnQ6aW5oZXJpdDtjdXJzb3I6' +
    'cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0KTttaW4td2lkdGg6MDt3aWR0aDoxMDAlfQoucWEtY2FyZDpob3Zlcntib3JkZXItY29s' +
    'b3I6dmFyKC0tZ3JlZW4pO2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLnFhLWNhcmQgc3Ryb25ne2ZvbnQtc2l6ZToxLjAycmVt' +
    'O2xpbmUtaGVpZ2h0OjEuNDtvdmVyZmxvdy13cmFwOmFueXdoZXJlfQoucWEtY2FyZC10b3B7ZGlzcGxheTpmbGV4O2dhcDo2cHg7' +
    'ZmxleC13cmFwOndyYXA7YWxpZ24taXRlbXM6Y2VudGVyfQoucWEtdGVhbS1iYWRnZXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNv' +
    'ZnQpO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO3BhZGRpbmc6MXB4IDlweDtib3JkZXItcmFkaXVzOjk5OXB4O2ZvbnQtc2l6ZTou' +
    'NzhyZW07Zm9udC13ZWlnaHQ6ODAwfQoucWEtc2VjdGlvbiAuZW1wdHl7bWFyZ2luLXRvcDowfQojcWFNb3JlQnRue21hcmdpbi10' +
    'b3A6MTJweH0KLnFhLWFjdGlvbnN7ZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7bWFyZ2luOjEwcHggMH0KLnFh' +
    'LWFuc3dlcnN7ZGlzcGxheTpncmlkO2dhcDoxMHB4O21hcmdpbi1ib3R0b206MTRweH0KLnFhLWFuc3dlcntiYWNrZ3JvdW5kOiNm' +
    'NmZhZjg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTRweDtwYWRkaW5nOjEzcHggMTVweDtv' +
    'dmVyZmxvdy13cmFwOmFueXdoZXJlfQoucWEtYW5zd2VyLXRlYW17YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtib3JkZXIt' +
    'Y29sb3I6dmFyKC0tZ3JlZW4pfQoucWEtYW5zd2VyLWhlYWR7ZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7YWxp' +
    'Z24taXRlbXM6Y2VudGVyO21hcmdpbi1ib3R0b206NHB4fQoucWEtYW5zd2VyIC5kZXNje21hcmdpbjo0cHggMDt3aGl0ZS1zcGFj' +
    'ZTpwcmUtd3JhcH0KLnFhLWFuc3dlci1mb3Jte2JvcmRlci10b3A6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtwYWRkaW5nLXRv' +
    'cDoxMnB4fQpAbWVkaWEobWF4LXdpZHRoOjQwMHB4KXsucWEtc2VjdGlvbntwYWRkaW5nLWxlZnQ6MTBweDtwYWRkaW5nLXJpZ2h0' +
    'OjEwcHh9LnFhLXNlYXJjaCAuYnRue2ZsZXg6MX19CgovKiAtLS0tLS0tLS0tIHY3OiBsb2dpbiAvIGFjY291bnQgLS0tLS0tLS0t' +
    'LSAqLwojYXV0aEJ0bnttYXgtd2lkdGg6MTUwcHg7d2hpdGUtc3BhY2U6bm93cmFwO292ZXJmbG93OmhpZGRlbjt0ZXh0LW92ZXJm' +
    'bG93OmVsbGlwc2lzfQpAbWVkaWEobWF4LXdpZHRoOjU2MHB4KXsjYXV0aEJ0bntwYWRkaW5nOjExcHggMTBweDttYXgtd2lkdGg6' +
    'MTA0cHh9fQouYXV0aC1jYXJke21heC13aWR0aDo1MjBweH0KLmdvb2dsZS13cmFwe2Rpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRl' +
    'bnQ6Y2VudGVyO21hcmdpbjoxNnB4IDAgNHB4O21pbi1oZWlnaHQ6NDRweH0KLmdvb2dsZS1ub3Rle3RleHQtYWxpZ246Y2VudGVy' +
    'O21hcmdpbjoxMnB4IDAgMH0KLmF1dGgtZGl2aWRlcntkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2dhcDoxMnB4O21h' +
    'cmdpbjoxOHB4IDAgNHB4O2NvbG9yOnZhcigtLW11dGVkKTtmb250LXdlaWdodDo2MDB9Ci5hdXRoLWRpdmlkZXI6OmJlZm9yZSwu' +
    'YXV0aC1kaXZpZGVyOjphZnRlcntjb250ZW50OiIiO2ZsZXg6MTtib3JkZXItdG9wOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpfQou' +
    'YXV0aC1zd2l0Y2h7dGV4dC1hbGlnbjpjZW50ZXI7Y29sb3I6dmFyKC0tbXV0ZWQpO21hcmdpbjoxNnB4IDAgMnB4fQoubGluay1i' +
    'dG57YmFja2dyb3VuZDpub25lO2JvcmRlcjowO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2ZvbnQ6aW5oZXJpdDtmb250LXdlaWdo' +
    'dDo4MDA7Y3Vyc29yOnBvaW50ZXI7dGV4dC1kZWNvcmF0aW9uOnVuZGVybGluZTtwYWRkaW5nOjhweCA0cHg7bWluLWhlaWdodDo0' +
    'NHB4fQouYXV0aC1oM3ttYXJnaW46MjBweCAwIDhweH0KLm15LXJvd3tkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2dh' +
    'cDoxMHB4O2JhY2tncm91bmQ6I2Y4ZmJmOTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxMnB4' +
    'O3BhZGRpbmc6MTJweDttYXJnaW46OHB4IDB9Ci5teS1yb3ctbWFpbntmbGV4OjE7bWluLXdpZHRoOjB9Ci5teS1yb3ctbWFpbiBz' +
    'dHJvbmd7ZGlzcGxheTpibG9jaztvdmVyZmxvdzpoaWRkZW47dGV4dC1vdmVyZmxvdzplbGxpcHNpczt3aGl0ZS1zcGFjZTpub3dy' +
    'YXB9Ci5teS1yb3cgLmJ0bntwYWRkaW5nOjlweCAxM3B4O21pbi1oZWlnaHQ6NDRweDtmb250LXNpemU6Ljk1cmVtO2ZsZXg6bm9u' +
    'ZX0KLm15LWVtcHR5e2NvbG9yOnZhcigtLW11dGVkKTtiYWNrZ3JvdW5kOiNmOGZiZjk7Ym9yZGVyOjEuNXB4IGRhc2hlZCB2YXIo' +
    'LS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTJweDtwYWRkaW5nOjE2cHg7dGV4dC1hbGlnbjpjZW50ZXJ9CiNsb2dvdXRCdG57bWFy' +
    'Z2luLXRvcDoyMnB4fQoKLyogLS0tLS0tLS0tLSDgppzgprDgp4HgprDgpr8g4Kao4Kau4KeN4Kas4KawIC8g4KaG4Kaw4KeLIOCm' +
    'ruCnh+CmqOCngSAodjgpIC0tLS0tLS0tLS0gKi8KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9ImJsb29kIl0gLnNlcnZpY2Ut' +
    'aWNvbntiYWNrZ3JvdW5kOiNmZGVjZWM7Y29sb3I6I2M2MjgyOH0KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9Imxvc3Rmb3Vu' +
    'ZCJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDojZmZmM2Q2O2NvbG9yOiM4YTVhMDB9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2' +
    'aWNlPSJ3aG9sZXNhbGUiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6I2UzZjJmZDtjb2xvcjojMTU2NWMwfQouYmFkZ2UudmVy' +
    'aWZpZWR7YmFja2dyb3VuZDojMTU2NWMwO2NvbG9yOiNmZmZ9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJlbWVyZ2VuY3ki' +
    'XSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6I2ZkZWNlYztjb2xvcjojYjcxYzFjfQouZW1lcmdlbmN5e21heC13aWR0aDoxMTAw' +
    'cHg7bWFyZ2luOmF1dG87cGFkZGluZzo4cHggMTRweCA0cHh9Ci5lbWVyZ2VuY3ktZ3JpZHtkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1w' +
    'bGF0ZS1jb2x1bW5zOnJlcGVhdCgyLDFmcik7Z2FwOjEwcHh9CkBtZWRpYShtaW4td2lkdGg6ODIwcHgpey5lbWVyZ2VuY3ktZ3Jp' +
    'ZHtncmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KDQsMWZyKX19Ci5lbWVyZ2VuY3ktY2FyZHtkaXNwbGF5OmZsZXg7ZmxleC1k' +
    'aXJlY3Rpb246Y29sdW1uO2dhcDoycHg7cGFkZGluZzoxNHB4O2JhY2tncm91bmQ6I2ZmZjtib3JkZXI6MS41cHggc29saWQgdmFy' +
    'KC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE2cHg7dGV4dC1kZWNvcmF0aW9uOm5vbmU7Y29sb3I6dmFyKC0tdGV4dCk7bWluLXdp' +
    'ZHRoOjB9Ci5lbWVyZ2VuY3ktY2FyZC5pcy1tYWlue2JvcmRlci1jb2xvcjojYzYyODI4O2JhY2tncm91bmQ6I2ZmZjVmNX0KLmVt' +
    'ZXJnZW5jeS1udW17Zm9udC1zaXplOjEuN3JlbTtmb250LXdlaWdodDo5MDA7Y29sb3I6I2M2MjgyODtsaW5lLWhlaWdodDoxLjF9' +
    'Ci5lbWVyZ2VuY3ktbGFiZWx7Zm9udC13ZWlnaHQ6ODAwO292ZXJmbG93LXdyYXA6YW55d2hlcmV9Ci5lbWVyZ2VuY3ktc3Vie2Nv' +
    'bG9yOnZhcigtLW11dGVkKTtmb250LXNpemU6Ljg2cmVtfQouZW1lcmdlbmN5LWNhbGx7bWFyZ2luLXRvcDo4cHg7Zm9udC13ZWln' +
    'aHQ6ODAwO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspfQoubW9yZS1saXN0e2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1' +
    'bW47Z2FwOjEwcHg7bWFyZ2luLXRvcDo2cHh9Ci5tb3JlLWl0ZW17ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6' +
    'MTBweDtwYWRkaW5nOjE1cHg7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1y' +
    'YWRpdXM6MTRweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6ODAwO2N1cnNvcjpwb2ludGVyO2NvbG9yOnZhcigtLXRleHQpO3Rl' +
    'eHQtYWxpZ246bGVmdDttaW4taGVpZ2h0OjU2cHh9Ci5tb3JlLWl0ZW0gc21hbGx7Y29sb3I6dmFyKC0tbXV0ZWQpO2ZvbnQtd2Vp' +
    'Z2h0OjUwMDttYXJnaW4tbGVmdDphdXRvO3RleHQtYWxpZ246cmlnaHR9CkBtZWRpYShtYXgtd2lkdGg6NDAwcHgpey5lbWVyZ2Vu' +
    'Y3ktZ3JpZHtnYXA6OHB4fS5lbWVyZ2VuY3ktY2FyZHtwYWRkaW5nOjExcHh9LmVtZXJnZW5jeS1udW17Zm9udC1zaXplOjEuNDVy' +
    'ZW19fQovKiDgprLgp4vgppXgp4fgprbgpqggLyDgpobgprbgp4fgpqrgpr7gprbgp4cgKi8KLm5lYXJieS1oZXJve21hcmdpbi10' +
    'b3A6MTJweDtwYWRkaW5nOjEycHggMjBweDtiYWNrZ3JvdW5kOnJnYmEoMjU1LDI1NSwyNTUsLjk1KTtib3JkZXI6MnB4IHNvbGlk' +
    'ICNmZmY7Ym9yZGVyLXJhZGl1czo5OTlweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6ODAwO2NvbG9yOnZhcigtLWdyZWVuLWRh' +
    'cmspO2N1cnNvcjpwb2ludGVyO21pbi1oZWlnaHQ6NDhweDtib3gtc2hhZG93OjAgNHB4IDE0cHggcmdiYSgwLDAsMCwuMjUpfQou' +
    'bmVhcmJ5LWhlcm9bYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Ym9yZGVyLWNvbG9yOnZhcigt' +
    'LWdyZWVuKTtjb2xvcjojZmZmfQoubmVhcmJ5LXN0cmlwW2FyaWEtcHJlc3NlZD0idHJ1ZSJde2JhY2tncm91bmQ6dmFyKC0tZ3Jl' +
    'ZW4pO2JvcmRlci1jb2xvcjp2YXIoLS1ncmVlbik7Y29sb3I6I2ZmZn0KLm5lYXJieS1oaW50e21hcmdpbjo4cHggMnB4IDB9Ci5k' +
    'aXN0e2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2ZvbnQtd2VpZ2h0OjgwMH0KLmxvYy1ib3h7ZGlzcGxheTpmbGV4O2ZsZXgtZGly' +
    'ZWN0aW9uOmNvbHVtbjtnYXA6NnB4O21hcmdpbjo0cHggMCAxMnB4O3BhZGRpbmc6MTJweDtib3JkZXI6MS41cHggZGFzaGVkIHZh' +
    'cigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxMnB4fQoubG9jLWJ0bnthbGlnbi1zZWxmOmZsZXgtc3RhcnQ7bWluLWhlaWdodDo0' +
    'OHB4fQoubG9jLWJ0blthcmlhLXByZXNzZWQ9InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3JkZXItY29sb3I6dmFy' +
    'KC0tZ3JlZW4pO2NvbG9yOiNmZmZ9Ci5sb2Mtc3RhdHVze2NvbG9yOnZhcigtLWdyZWVuLWRhcmspO2ZvbnQtd2VpZ2h0OjcwMH0K' +
    'LmRpc3QtYmFkZ2V7cG9zaXRpb246YWJzb2x1dGU7bGVmdDo4cHg7Ym90dG9tOjhweDt6LWluZGV4OjI7YmFja2dyb3VuZDp2YXIo' +
    'LS1ncmVlbik7Y29sb3I6I2ZmZjtmb250LXNpemU6LjhyZW07Zm9udC13ZWlnaHQ6ODAwO3BhZGRpbmc6M3B4IDEwcHg7Ym9yZGVy' +
    'LXJhZGl1czo5OTlweDtib3gtc2hhZG93OjAgMnB4IDhweCByZ2JhKDAsMCwwLC4zKX0KCi8qIC0tLS0tLS0tLS0gdjEzOiDgpqrg' +
    'pr7gpofgppXgpr7gprDgpr8g4Kam4KeL4KaV4Ka+4KaoIC8g4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmpOCmvuCmsuCmv+Cm' +
    'leCmviAtLS0tLS0tLS0tICovCi53aG9sZXNhbGUtc2VjdGlvbnttYXgtd2lkdGg6MTEwMHB4O21hcmdpbjphdXRvO3BhZGRpbmc6' +
    'OHB4IDE0cHggNHB4fQoud2hvbGVzYWxlLXNlY3Rpb24gLmFkcy1oZWFke2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVufQou' +
    'c2VsbGVyLWxpc3R7ZGlzcGxheTpncmlkO2dhcDoxMHB4O21hcmdpbi1ib3R0b206MTBweH0KQG1lZGlhKG1pbi13aWR0aDo4MjBw' +
    'eCl7LnNlbGxlci1saXN0e2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIgMWZyfX0KLnNlbGxlci1jYXJke2Rpc3BsYXk6ZmxleDtm' +
    'bGV4LWRpcmVjdGlvbjpjb2x1bW47YWxpZ24taXRlbXM6ZmxleC1zdGFydDtnYXA6NXB4O3RleHQtYWxpZ246bGVmdDtiYWNrZ3Jv' +
    'dW5kOiNmZmY7Ym9yZGVyOjEuNXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTRweCAx' +
    'NnB4O2ZvbnQ6aW5oZXJpdDtjdXJzb3I6cG9pbnRlcjtjb2xvcjp2YXIoLS10ZXh0KTttaW4td2lkdGg6MDt3aWR0aDoxMDAlfQou' +
    'c2VsbGVyLWNhcmQ6aG92ZXJ7Ym9yZGVyLWNvbG9yOnZhcigtLWdyZWVuKTtib3gtc2hhZG93OnZhcigtLXNoYWRvdyl9Ci5zZWxs' +
    'ZXItY2FyZC10b3B7ZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7YWxpZ24taXRlbXM6Y2VudGVyfQouc2VsbGVy' +
    'LWNhcmQgc3Ryb25ne2ZvbnQtc2l6ZToxLjA1cmVtO292ZXJmbG93LXdyYXA6YW55d2hlcmV9Ci5zZWxsZXItY3Rhe2NvbG9yOnZh' +
    'cigtLWJsdWUpO2ZvbnQtd2VpZ2h0OjgwMH0KLnNob3AtYnRue2Rpc3BsYXk6YmxvY2s7d2lkdGg6Y2FsYygxMDAlIC0gMjBweCk7' +
    'bWFyZ2luOjAgMTBweCAxMnB4O3BhZGRpbmc6MTFweCA4cHg7YmFja2dyb3VuZDp2YXIoLS1ibHVlLXNvZnQpO2NvbG9yOnZhcigt' +
    'LWJsdWUpO2JvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1ibHVlKTtib3JkZXItcmFkaXVzOjEwcHg7Zm9udDppbmhlcml0O2ZvbnQt' +
    'd2VpZ2h0OjgwMDtjdXJzb3I6cG9pbnRlcjttaW4taGVpZ2h0OjQ2cHg7b3ZlcmZsb3ctd3JhcDphbnl3aGVyZX0KLnNob3AtZGV0' +
    'YWlsLWJ0bntkaXNwbGF5OmJsb2NrO3dpZHRoOjEwMCU7bWFyZ2luOjEwcHggMCA0cHg7bWluLWhlaWdodDo1MHB4O292ZXJmbG93' +
    'LXdyYXA6YW55d2hlcmV9Ci5jYXQtY291bnR7ZGlzcGxheTpibG9jaztmb250LXNpemU6Ljc4cmVtO2ZvbnQtd2VpZ2h0OjcwMDtj' +
    'b2xvcjp2YXIoLS1tdXRlZCl9Ci5jYXQtY2hpcFthcmlhLXByZXNzZWQ9InRydWUiXSAuY2F0LWNvdW50e2NvbG9yOiNmZmZ9CkBt' +
    'ZWRpYShtYXgtd2lkdGg6NDAwcHgpey53aG9sZXNhbGUtc2VjdGlvbntwYWRkaW5nLWxlZnQ6MTBweDtwYWRkaW5nLXJpZ2h0OjEw' +
    'cHh9fQoKLyogLS0tLS0tLS0tLSB2MTQ6IOCmquCmvuCmh+CmleCmvuCmsOCmvyDgprngpr7gpqwgKEluZGlhTUFSVC3gpqfgpr7g' +
    'poHgppopIC0tLS0tLS0tLS0gKi8KLndzLWhlcm97ZGlzcGxheTpmbGV4O2ZsZXgtd3JhcDp3cmFwO2dhcDoxNnB4O2p1c3RpZnkt' +
    'Y29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmNlbnRlcjtiYWNrZ3JvdW5kOmxpbmVhci1ncmFkaWVudCgxMjBkZWcs' +
    'IzBiM2Q5MSAwJSwjMGI1Y2FkIDU1JSwjMDA2YTRlIDEzMCUpO2NvbG9yOiNmZmY7Ym9yZGVyLXJhZGl1czoyMHB4O3BhZGRpbmc6' +
    'MjJweCAyMHB4O21hcmdpbjoxMHB4IDAgMTRweDtib3gtc2hhZG93OjAgMTBweCAyNnB4IHJnYmEoMTEsNjEsMTQ1LC4yOCl9Ci53' +
    'cy1oZXJvIGgye21hcmdpbjowIDAgNnB4O2ZvbnQtc2l6ZToxLjlyZW07bGluZS1oZWlnaHQ6MS4yfQoud3MtaGVybyBwe21hcmdp' +
    'bjowO21heC13aWR0aDo1NjBweDtvcGFjaXR5Oi45NH0KLndzLWhlcm8tdGV4dHttaW4td2lkdGg6MDtmbGV4OjEgMSAzMDBweH0K' +
    'LndzLXN0YXRze2Rpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDtnYXA6OHB4O21hcmdpbi10b3A6MTRweH0KLndzLXN0YXRzIHNw' +
    'YW57YmFja2dyb3VuZDpyZ2JhKDI1NSwyNTUsMjU1LC4xNik7Ym9yZGVyOjFweCBzb2xpZCByZ2JhKDI1NSwyNTUsMjU1LC4zNSk7' +
    'Ym9yZGVyLXJhZGl1czo5OTlweDtwYWRkaW5nOjVweCAxNHB4O2ZvbnQtc2l6ZTouOTJyZW19Ci53cy1zdGF0cyBzdHJvbmd7Zm9u' +
    'dC1zaXplOjEuMDVyZW19Ci53cy1oZXJvLWFjdGlvbnN7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6MTBw' +
    'eDtmbGV4OjAgMSAyODBweDt3aWR0aDoxMDAlfQoud3MtYnRuLXNlbGx7YmFja2dyb3VuZDojZjJiNzA1O2NvbG9yOiMzYTJhMDA7' +
    'Zm9udC1zaXplOjEuMDVyZW07cGFkZGluZzoxNXB4IDE4cHg7Ym9yZGVyLXJhZGl1czoxNHB4O2JveC1zaGFkb3c6MCA2cHggMTZw' +
    'eCByZ2JhKDAsMCwwLC4yNSl9Ci53cy1idG4tc2VsbDpob3ZlcntiYWNrZ3JvdW5kOiNmZmM2MWF9Ci53cy1idG4tYnV5e2JhY2tn' +
    'cm91bmQ6I2ZmZjtjb2xvcjojMGIzZDkxO2ZvbnQtc2l6ZToxLjA1cmVtO3BhZGRpbmc6MTVweCAxOHB4O2JvcmRlci1yYWRpdXM6' +
    'MTRweDtib3gtc2hhZG93OjAgNnB4IDE2cHggcmdiYSgwLDAsMCwuMil9Ci53cy1idG4tYnV5OmhvdmVye2JhY2tncm91bmQ6I2U4' +
    'ZjFmYX0KLndzLXRhYnN7ZGlzcGxheTpmbGV4O2dhcDo4cHg7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBzb2xpZCB2YXIo' +
    'LS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTRweDtwYWRkaW5nOjZweDttYXJnaW4tYm90dG9tOjE0cHh9Ci53cy10YWJzIGJ1dHRv' +
    'bntmbGV4OjE7Ym9yZGVyOjA7YmFja2dyb3VuZDp0cmFuc3BhcmVudDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6ODAwO2NvbG9y' +
    'OnZhcigtLW11dGVkKTtwYWRkaW5nOjEycHggNnB4O2JvcmRlci1yYWRpdXM6MTBweDtjdXJzb3I6cG9pbnRlcjttaW4taGVpZ2h0' +
    'OjUwcHh9Ci53cy10YWJzIGJ1dHRvbi5pcy1vbntiYWNrZ3JvdW5kOnZhcigtLWJsdWUpO2NvbG9yOiNmZmY7Ym94LXNoYWRvdzow' +
    'IDRweCAxMnB4IHJnYmEoMTEsOTIsMTczLC4zKX0KLndzLWNhdHN7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpy' +
    'ZXBlYXQoMywxZnIpO2dhcDoxMHB4O21hcmdpbi1ib3R0b206MTZweH0KQG1lZGlhKG1pbi13aWR0aDo4MjBweCl7LndzLWNhdHN7' +
    'Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCg2LDFmcil9fQoud3MtY2F0e2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpj' +
    'b2x1bW47YWxpZ24taXRlbXM6Y2VudGVyO2dhcDozcHg7YmFja2dyb3VuZDojZmZmO2JvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1i' +
    'b3JkZXIpO2JvcmRlci1yYWRpdXM6MTZweDtwYWRkaW5nOjE0cHggNnB4IDExcHg7Zm9udDppbmhlcml0O2N1cnNvcjpwb2ludGVy' +
    'O2NvbG9yOnZhcigtLXRleHQpO21pbi1oZWlnaHQ6MTA0cHg7dHJhbnNpdGlvbjpib3JkZXItY29sb3IgLjE1cyxib3gtc2hhZG93' +
    'IC4xNXN9Ci53cy1jYXQ6aG92ZXJ7Ym9yZGVyLWNvbG9yOnZhcigtLWJsdWUpO2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLndz' +
    'LWNhdC5pcy1vbntib3JkZXItY29sb3I6dmFyKC0tYmx1ZSk7YmFja2dyb3VuZDp2YXIoLS1ibHVlLXNvZnQpfQoud3MtY2F0LWlj' +
    'b257d2lkdGg6NDZweDtoZWlnaHQ6NDZweDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5kOnZhcigtLWJsdWUtc29mdCk7Y29s' +
    'b3I6dmFyKC0tYmx1ZSk7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyfQoud3Mt' +
    'Y2F0LWljb24gc3Zne3dpZHRoOjI2cHg7aGVpZ2h0OjI2cHh9Ci53cy1jYXQuaXMtb24gLndzLWNhdC1pY29ue2JhY2tncm91bmQ6' +
    'dmFyKC0tYmx1ZSk7Y29sb3I6I2ZmZn0KLndzLWNhdC1uYW1le2ZvbnQtd2VpZ2h0OjgwMH0KLndzLWNhdC1jb3VudHtmb250LXNp' +
    'emU6LjhyZW07Y29sb3I6dmFyKC0tbXV0ZWQpO2ZvbnQtd2VpZ2h0OjcwMH0KLndzLXN1YmhlYWR7Zm9udC1zaXplOjEuMnJlbTtt' +
    'YXJnaW46NnB4IDB9Ci5zZWxsZXItY2FyZHtmbGV4LWRpcmVjdGlvbjpyb3c7YWxpZ24taXRlbXM6Y2VudGVyO2dhcDoxNHB4fQou' +
    'c2VsbGVyLWF2YXRhcntmbGV4Om5vbmU7d2lkdGg6NTRweDtoZWlnaHQ6NTRweDtib3JkZXItcmFkaXVzOjUwJTtiYWNrZ3JvdW5k' +
    'OmxpbmVhci1ncmFkaWVudCgxMzVkZWcsIzBiNWNhZCwjMDA2YTRlKTtjb2xvcjojZmZmO2ZvbnQtc2l6ZToxLjVyZW07Zm9udC13' +
    'ZWlnaHQ6OTAwO2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OmNlbnRlcn0KLnNlbGxlci1h' +
    'dmF0YXItYmlne3dpZHRoOjcycHg7aGVpZ2h0OjcycHg7Zm9udC1zaXplOjJyZW19Ci5zZWxsZXItbWFpbntkaXNwbGF5OmZsZXg7' +
    'ZmxleC1kaXJlY3Rpb246Y29sdW1uO2dhcDo0cHg7bWluLXdpZHRoOjB9Ci5zaG9wLWhlYWR7ZGlzcGxheTpmbGV4O2dhcDoxNnB4' +
    'O2FsaWduLWl0ZW1zOmNlbnRlcjtiYWNrZ3JvdW5kOmxpbmVhci1ncmFkaWVudCgxMjBkZWcsI2U4ZjFmYSwjZTZmMmVjKTtib3Jk' +
    'ZXI6MS41cHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE4cHg7cGFkZGluZzoxOHB4O21hcmdpbi1ib3R0b206' +
    'MTRweH0KLnNob3AtaGVhZCAuZGV0YWlsLXRpdGxle21hcmdpbjo0cHggMH0KLmNhcmQtd3N7Ym9yZGVyLWNvbG9yOiNjOWRkZWZ9' +
    'Ci5jYXJkLXdzIC5wcmljZXtjb2xvcjojMGIzZDkxO2ZvbnQtc2l6ZToxLjI4cmVtfQouY2FyZC13cyAuZGV0YWlsLWN0YXtiYWNr' +
    'Z3JvdW5kOiNmMmI3MDU7Y29sb3I6IzNhMmEwMH0KLndzLXNhZmV0eXtiYWNrZ3JvdW5kOiNmZmY4ZTY7Ym9yZGVyOjEuNXB4IHNv' +
    'bGlkICNmMGQ0OGE7Ym9yZGVyLXJhZGl1czoxOHB4O3BhZGRpbmc6MThweCAyMHB4O21hcmdpbjoxNnB4IDAgOHB4fQoud3Mtc2Fm' +
    'ZXR5IGgze21hcmdpbjowIDAgNnB4O2NvbG9yOiM3YTUyMDB9Ci53cy1zYWZldHkgcHttYXJnaW46MCAwIDhweH0KLndzLXNhZmV0' +
    'eSB1bHttYXJnaW46MDtwYWRkaW5nLWxlZnQ6MjBweDtkaXNwbGF5OmdyaWQ7Z2FwOjVweH0KQG1lZGlhKG1heC13aWR0aDo1NjBw' +
    'eCl7LndzLWhlcm97cGFkZGluZzoxOHB4IDE2cHh9LndzLWhlcm8gaDJ7Zm9udC1zaXplOjEuNTVyZW19LndzLWhlcm8tYWN0aW9u' +
    'c3tmbGV4LWJhc2lzOjEwMCV9LndzLXRhYnMgYnV0dG9ue2ZvbnQtc2l6ZTouOTVyZW07cGFkZGluZzoxMXB4IDJweH19CgovKiAt' +
    'LS0tLS0tLS0tIOCmruCmvuCmsOCnjeCmleCnh+CmnyDgpqzgpr/gpq3gpr7gppcgLyDgprjgp4fgpqzgpr4g4Kas4Ka/4Kat4Ka+' +
    '4KaXIC0tLS0tLS0tLS0gKi8KLmRpdmlzaW9uLWludHJve2NvbG9yOnZhcigtLW11dGVkKTttYXJnaW46LTRweCAwIDE0cHh9Ci5k' +
    'aXZpc2lvbi1ncmlke2Rpc3BsYXk6Z3JpZDtnYXA6MTRweH0KLmRpdmlzaW9ue2JvcmRlci1yYWRpdXM6MjBweDtwYWRkaW5nOjE2' +
    'cHggMTRweCAxNHB4O2JvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1ib3JkZXIpfQouZGl2aXNpb24tbWFya2V0e2JhY2tncm91bmQ6' +
    'bGluZWFyLWdyYWRpZW50KDE2MGRlZywjZThmNmVmLCNmNGZiZjcpfQouZGl2aXNpb24tc2VydmljZXtiYWNrZ3JvdW5kOmxpbmVh' +
    'ci1ncmFkaWVudCgxNjBkZWcsI2U4ZjFmYSwjZjVmOWZkKX0KLmRpdmlzaW9uLWhlYWR7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1z' +
    'OmNlbnRlcjtnYXA6MTJweDttYXJnaW4tYm90dG9tOjEzcHh9Ci5kaXZpc2lvbi1pY29ue3dpZHRoOjUycHg7aGVpZ2h0OjUycHg7' +
    'ZmxleDpub25lO2JvcmRlci1yYWRpdXM6MTZweDtkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVu' +
    'dDpjZW50ZXI7Zm9udC1zaXplOjEuNjVyZW07YmFja2dyb3VuZDojZmZmO2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLmRpdmlz' +
    'aW9uLW1hcmtldCAuZGl2aXNpb24taGVhZCBoM3tjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLmRpdmlzaW9uLXNlcnZpY2UgLmRp' +
    'dmlzaW9uLWhlYWQgaDN7Y29sb3I6dmFyKC0tYmx1ZSl9Ci5kaXZpc2lvbi1oZWFkIGgze21hcmdpbjowO2ZvbnQtc2l6ZToxLjNy' +
    'ZW07bGluZS1oZWlnaHQ6MS4yfQouZGl2aXNpb24taGVhZCBwe21hcmdpbjoycHggMCAwO2NvbG9yOnZhcigtLW11dGVkKTtmb250' +
    'LXNpemU6LjlyZW07Zm9udC13ZWlnaHQ6NjAwfQouZGl2aXNpb24tdGlsZXN7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCg0' +
    'LDFmcil9CkBtZWRpYShtaW4td2lkdGg6ODIwcHgpewogIC5kaXZpc2lvbi1ncmlke2dyaWQtdGVtcGxhdGUtY29sdW1uczoxZnIg' +
    'MS41NWZyO2FsaWduLWl0ZW1zOnN0YXJ0fQogIC5kaXZpc2lvbi1tYXJrZXQgLmRpdmlzaW9uLXRpbGVze2dyaWQtdGVtcGxhdGUt' +
    'Y29sdW1uczpyZXBlYXQoMiwxZnIpfQogIC5kaXZpc2lvbi1zZXJ2aWNlIC5kaXZpc2lvbi10aWxlc3tncmlkLXRlbXBsYXRlLWNv' +
    'bHVtbnM6cmVwZWF0KDQsMWZyKX0KfQpAbWVkaWEobWF4LXdpZHRoOjQwMHB4KXsuZGl2aXNpb257cGFkZGluZzoxM3B4IDlweCAx' +
    'MXB4fS5kaXZpc2lvbi1oZWFkIGgze2ZvbnQtc2l6ZToxLjE1cmVtfS5kaXZpc2lvbi1pY29ue3dpZHRoOjQ0cHg7aGVpZ2h0OjQ0' +
    'cHg7Zm9udC1zaXplOjEuMzVyZW07Ym9yZGVyLXJhZGl1czoxM3B4fX0KLnRhYi1ncm91cHtmbGV4Om5vbmU7YWxpZ24tc2VsZjpj' +
    'ZW50ZXI7Zm9udC13ZWlnaHQ6ODAwO2NvbG9yOnZhcigtLW11dGVkKTtmb250LXNpemU6Ljg4cmVtO3BhZGRpbmc6MCAycHh9Ci5t' +
    'b3JlLWdyb3Vwe21hcmdpbjo4cHggMnB4IDA7Zm9udC13ZWlnaHQ6OTAwO2NvbG9yOnZhcigtLWdyZWVuLWRhcmspfQoubW9yZS1n' +
    'cm91cDpmaXJzdC1jaGlsZHttYXJnaW4tdG9wOjB9CgouZmF2LWRyb3B7YmFja2dyb3VuZDojZThmN2VlO2NvbG9yOiMwNjdhM2Q7' +
    'Ym9yZGVyOjFweCBzb2xpZCAjMDY3YTNkO2JvcmRlci1yYWRpdXM6OTk5cHg7Zm9udC1zaXplOi43OHJlbTtmb250LXdlaWdodDo3' +
    'MDA7cGFkZGluZzoycHggN3B4fQoKLyogPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09' +
    'PT09PT09PT09CiAgIHYxOCBSRURFU0lHTiAoMjAyNi0xMi0yNikg4oCUIGRlZXAgZm9yZXN0IGdyZWVuIC8gc2FnZSAvIGFtYmVy' +
    'CiAgIE1vYmlsZS1maXJzdCBwcm8gcG9saXNoLiBGdW5jdGlvbmFsaXR5IHVuY2hhbmdlZC4KICAgPT09PT09PT09PT09PT09PT09' +
    'PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09ICovCjpyb290ewogIC0tZ3JlZW46IzE0NTMyRDsgLS1n' +
    'cmVlbi1kYXJrOiMwRTNCMjA7IC0tZ3JlZW4tc29mdDojRjNGN0Y0OwogIC0tcmVkOiNEOTc3MDY7IC0tcmVkLWRhcms6I0I0NTMw' +
    'OTsgLS1hbWJlcjojRDk3NzA2OwogIC0tYmc6I0Y4RkFGQzsgLS1jYXJkOiNmZmY7IC0tdGV4dDojMTcyMTFCOyAtLW11dGVkOiM1' +
    'QjZCNjE7CiAgLS1ib3JkZXI6I0U1RTdFQjsgLS1ibHVlOiMxNDUzMkQ7IC0tYmx1ZS1zb2Z0OiNGM0Y3RjQ7CiAgLS1zaGFkb3c6' +
    'MCA2cHggMjBweCByZ2JhKDIwLDgzLDQ1LC4wOCk7IC0tcmFkaXVzOjE2cHg7Cn0KYm9keXtmb250LWZhbWlseToiSGluZCBTaWxp' +
    'Z3VyaSIsIk5vdG8gU2FucyBCZW5nYWxpIixzeXN0ZW0tdWksLWFwcGxlLXN5c3RlbSwiU2Vnb2UgVUkiLHNhbnMtc2VyaWY7bGlu' +
    'ZS1oZWlnaHQ6MS42NTtmb250LXdlaWdodDo1MDB9CmgxLGgyLGgzLC5icmFuZC10ZXh0LC5mb290ZXItbmFtZSwuZW1lcmdlbmN5' +
    'LW51bSwucHJpY2UsLmRldGFpbC1wcmljZXtmb250LXdlaWdodDo3MDA7bGluZS1oZWlnaHQ6MS4zNX0KLmJyYW5kLXRleHQsLmZv' +
    'b3Rlci1uYW1lLCNhdXRoQnRue2ZvbnQtZmFtaWx5OiJQbHVzIEpha2FydGEgU2FucyIsIkhpbmQgU2lsaWd1cmkiLHNhbnMtc2Vy' +
    'aWZ9Cjpmb2N1cy12aXNpYmxle291dGxpbmU6M3B4IHNvbGlkICNEOTc3MDY7b3V0bGluZS1vZmZzZXQ6MnB4fQovKiBuYXZiYXI6' +
    'IG1pbmltYWwsIGxpZ2h0LCB0cnVzdHdvcnRoeSAqLwoudG9wYmFye2JhY2tncm91bmQ6cmdiYSgyNTUsMjU1LDI1NSwuOTYpO2Nv' +
    'bG9yOnZhcigtLXRleHQpO2JvcmRlci1ib3R0b206MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym94LXNoYWRvdzowIDFweCA4cHgg' +
    'cmdiYSgyMCw4Myw0NSwuMDYpO3BhZGRpbmc6OHB4IDE0cHg7YmFja2Ryb3AtZmlsdGVyOmJsdXIoOHB4KX0KLmJyYW5ke2NvbG9y' +
    'OnZhcigtLWdyZWVuKX0KLmJyYW5kIGltZ3t3aWR0aDo0MHB4O2hlaWdodDo0MHB4O2JvcmRlci1yYWRpdXM6MTJweH0KLmJyYW5k' +
    'LXRleHR7Zm9udC1zaXplOjEuMThyZW07bGV0dGVyLXNwYWNpbmc6LjFweH0KLmJyYW5kLXRleHQgc21hbGx7Y29sb3I6dmFyKC0t' +
    'bXV0ZWQpO29wYWNpdHk6MTtmb250LWZhbWlseToiSGluZCBTaWxpZ3VyaSIsc2Fucy1zZXJpZn0KLmJ0bntib3JkZXItcmFkaXVz' +
    'OjEycHg7Zm9udC13ZWlnaHQ6NjAwfQouYnRuLXJlZHtiYWNrZ3JvdW5kOnZhcigtLWFtYmVyKTtjb2xvcjojZmZmfS5idG4tcmVk' +
    'OmhvdmVye2JhY2tncm91bmQ6dmFyKC0tcmVkLWRhcmspfQouYnRuLWdyZWVue2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pfS5idG4t' +
    'Z3JlZW46aG92ZXJ7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1kYXJrKX0KLmJ0bi1vdXRsaW5le2JvcmRlcjoxcHggc29saWQgdmFy' +
    'KC0tZ3JlZW4pO2NvbG9yOnZhcigtLWdyZWVuKX0KLmJ0bi1vdXRsaW5lOmhvdmVye2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29m' +
    'dCl9Ci5idG4tZ2hvc3R7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtjb2xvcjp2YXIoLS1ncmVlbik7Ym9yZGVyOjFweCBz' +
    'b2xpZCB2YXIoLS1ib3JkZXIpfQouYnRuLWdob3N0W2FyaWEtcHJlc3NlZD0idHJ1ZSJde2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4p' +
    'O2NvbG9yOiNmZmZ9Ci5mYXYtY291bnR7YmFja2dyb3VuZDp2YXIoLS1hbWJlcil9Ci8qIGhlcm8gKi8KLmhlcm97YmFja2dyb3Vu' +
    'ZDp2YXIoLS1ncmVlbi1kYXJrKX0KLmhlcm86OmFmdGVye2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDE4MGRlZyxyZ2JhKDEw' +
    'LDM1LDIwLC41NSkgMCUscmdiYSgxMCwzNSwyMCwuNzgpIDYyJSxyZ2JhKDEwLDM1LDIwLC45MikgMTAwJSl9Ci5oZXJvLXRleHR7' +
    'cGFkZGluZzo0MHB4IDE4cHggMzRweDttaW4taGVpZ2h0OjM2MHB4O2p1c3RpZnktY29udGVudDpmbGV4LWVuZH0KLmhlcm8tdGV4' +
    'dCBoMXtmb250LXNpemU6Y2xhbXAoMS45cmVtLDZ2dywyLjlyZW0pO2xpbmUtaGVpZ2h0OjEuM30KLmhlcm8tdGV4dCBwe2ZvbnQt' +
    'c2l6ZToxcmVtO29wYWNpdHk6Ljk2fQouaGVyby1zZWFyY2h7Ym9yZGVyLXJhZGl1czoxNnB4O3BhZGRpbmc6NnB4O21heC13aWR0' +
    'aDo2NDBweDtib3gtc2hhZG93OjAgMTJweCAzMnB4IHJnYmEoMCwwLDAsLjMpfQouaGVyby1kaXN0cmljdHtmbGV4Om5vbmU7bWF4' +
    'LXdpZHRoOjExOHB4O2JvcmRlcjowO2JvcmRlci1sZWZ0OjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JhY2tncm91bmQ6dHJhbnNw' +
    'YXJlbnQ7Zm9udDppbmhlcml0O2ZvbnQtd2VpZ2h0OjYwMDtjb2xvcjp2YXIoLS1ncmVlbik7cGFkZGluZzoxMHB4IDRweDttaW4t' +
    'aGVpZ2h0OjQ2cHh9Ci5oZXJvLXNlYXJjaDpmb2N1cy13aXRoaW57b3V0bGluZTozcHggc29saWQgI0Q5NzcwNn0KLm5lYXJieS1o' +
    'ZXJve2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4pO2JvcmRlci1jb2xvcjpyZ2JhKDI1NSwyNTUsMjU1LC41KTtjb2xvcjojZmZmfQou' +
    'bmVhcmJ5LWhlcm9bYXJpYS1wcmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1hbWJlcik7Ym9yZGVyLWNvbG9yOnZhcigt' +
    'LWFtYmVyKX0KLmhlcm8tdHJ1c3R7Z2FwOjhweH0KLmhlcm8tdHJ1c3Qgc3BhbntiYWNrZ3JvdW5kOnJnYmEoMjU1LDI1NSwyNTUs' +
    'LjE0KTtib3JkZXI6MXB4IHNvbGlkIHJnYmEoMjU1LDI1NSwyNTUsLjM1KTtib3JkZXItcmFkaXVzOjk5OXB4O3BhZGRpbmc6NHB4' +
    'IDEzcHg7Zm9udC1zaXplOi45cmVtfQpAbWVkaWEobWluLXdpZHRoOjcyMHB4KXsuaGVybzo6YWZ0ZXJ7YmFja2dyb3VuZDpsaW5l' +
    'YXItZ3JhZGllbnQoOTBkZWcscmdiYSgxMCwzNSwyMCwuOSkgMCUscmdiYSgxMCwzNSwyMCwuNzIpIDQ4JSxyZ2JhKDEwLDM1LDIw' +
    'LC4yNSkgNzglLHJnYmEoMTAsMzUsMjAsLjA4KSAxMDAlKX0uaGVyby10ZXh0e2p1c3RpZnktY29udGVudDpjZW50ZXI7cGFkZGlu' +
    'Zzo0NHB4IDI0cHh9fQpAbWVkaWEobWF4LXdpZHRoOjQ4MHB4KXsuaGVyby1kaXN0cmljdHttYXgtd2lkdGg6OTZweDtmb250LXNp' +
    'emU6LjkycmVtfS5oZXJvLXNlYXJjaCBpbnB1dHtwYWRkaW5nOjEwcHggNnB4fX0KLyogc2VsbGVyIGJhbm5lcjogc2xlZWsgZGlz' +
    'bWlzc2libGUgc3RyaXAgYmVsb3cgZm9sZCAqLwouYmFubmVyLXNsb3R7cGFkZGluZzo2cHggMTRweCAycHh9Ci5iYW5uZXItaW5u' +
    'ZXJ7cG9zaXRpb246cmVsYXRpdmU7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJv' +
    'cmRlcik7Ym9yZGVyLXJhZGl1czoxNHB4O3BhZGRpbmc6MTRweCA0NHB4IDE0cHggMTZweDtib3gtc2hhZG93Om5vbmV9Ci5iYW5u' +
    'ZXItaW5uZXIgc3Ryb25ne2NvbG9yOnZhcigtLWdyZWVuKTtmb250LXNpemU6MS4wMnJlbX0KLmJhbm5lci1pbm5lciBzcGFue2Nv' +
    'bG9yOnZhcigtLW11dGVkKX0KLmJhbm5lci1jbG9zZXtwb3NpdGlvbjphYnNvbHV0ZTt0b3A6OHB4O3JpZ2h0OjhweDt3aWR0aDoz' +
    'NnB4O2hlaWdodDozNnB4O2JvcmRlcjowO2JvcmRlci1yYWRpdXM6NTAlO2JhY2tncm91bmQ6I2ZmZjtjb2xvcjp2YXIoLS1tdXRl' +
    'ZCk7Zm9udC1zaXplOi45NXJlbTtjdXJzb3I6cG9pbnRlcjtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcil9Ci8qIGRpdmlz' +
    'aW9ucyAvIHNlcnZpY2VzICovCi5zZXJ2aWNlcywucG9wdWxhcntwYWRkaW5nOjI0cHggMTRweCA0cHh9Ci5zZXJ2aWNlcyBoMiwu' +
    'cG9wdWxhciBoMntmb250LXNpemU6MS4zNXJlbTtjb2xvcjp2YXIoLS1ncmVlbi1kYXJrKX0KLmRpdmlzaW9ue2JvcmRlcjoxcHgg' +
    'c29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE2cHg7YmFja2dyb3VuZDojZmZmO3BhZGRpbmc6MThweCAxNHB4IDE0' +
    'cHg7Ym94LXNoYWRvdzp2YXIoLS1zaGFkb3cpfQouZGl2aXNpb24tbWFya2V0LC5kaXZpc2lvbi1zZXJ2aWNle2JhY2tncm91bmQ6' +
    'I2ZmZn0KLmRpdmlzaW9uLWljb257Ym9yZGVyLXJhZGl1czo1MCU7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtib3gtc2hh' +
    'ZG93Om5vbmU7d2lkdGg6NDhweDtoZWlnaHQ6NDhweDtmb250LXNpemU6MS40cmVtfQouZGl2aXNpb24taGVhZCBoM3tjb2xvcjp2' +
    'YXIoLS1ncmVlbi1kYXJrKSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGV7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2Jv' +
    'cmRlci1yYWRpdXM6MTRweDtwYWRkaW5nOjE0cHggNHB4IDEycHg7Ym94LXNoYWRvdzowIDFweCA0cHggcmdiYSgyMCw4Myw0NSwu' +
    'MDQpfQouc2VydmljZS10aWxlOmhvdmVye2JvcmRlci1jb2xvcjojQjlEMkMwO2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLnNl' +
    'cnZpY2UtdGlsZVthcmlhLXByZXNzZWQ9InRydWUiXXtib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pO2JveC1zaGFkb3c6MCAwIDAg' +
    'MXB4IHZhcigtLWdyZWVuKTtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuLXNvZnQpfQouc2VydmljZS1pY29ue2JhY2tncm91bmQ6dmFy' +
    'KC0tZ3JlZW4tc29mdCkhaW1wb3J0YW50O2NvbG9yOnZhcigtLWdyZWVuKSFpbXBvcnRhbnQ7d2lkdGg6NDZweDtoZWlnaHQ6NDZw' +
    'eH0KLnNlcnZpY2UtbGFiZWx7Zm9udC13ZWlnaHQ6NjAwO2xpbmUtaGVpZ2h0OjEuMzV9Ci5zZXJ2aWNlLXN1YntkaXNwbGF5OmJs' +
    'b2NrIWltcG9ydGFudDtmb250LXNpemU6Ljc2cmVtO2xpbmUtaGVpZ2h0OjEuMzt3aGl0ZS1zcGFjZTpub3JtYWx9Ci5uZWFyYnkt' +
    'c3RyaXB7YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Y29sb3I6I2ZmZjtib3JkZXI6MDtib3JkZXItcmFkaXVzOjk5OXB4O3RleHQt' +
    'YWxpZ246Y2VudGVyO2ZvbnQtd2VpZ2h0OjcwMDtib3gtc2hhZG93OjAgOHB4IDIwcHggcmdiYSgyMCw4Myw0NSwuMjUpfQoubmVh' +
    'cmJ5LXN0cmlwOmhvdmVye2NvbG9yOiNmZmY7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1kYXJrKX0KLm5lYXJieS1zdHJpcFthcmlh' +
    'LXByZXNzZWQ9InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWFtYmVyKTtjb2xvcjojZmZmfQovKiBwaWxscyAvIGNoaXBzIC8gdGFi' +
    'cyAqLwoucG9wdWxhci10YWJzIGJ1dHRvbntib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Zm9udC13ZWlnaHQ6NjAwfQou' +
    'cG9wdWxhci10YWJzIGJ1dHRvblthcmlhLXByZXNzZWQ9InRydWUiXXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3JkZXItY29s' +
    'b3I6dmFyKC0tZ3JlZW4pfQouY2F0LWNoaXB7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTRw' +
    'eDtwb3NpdGlvbjpyZWxhdGl2ZX0KLmNhdC1jaGlwOmhvdmVye2JvcmRlci1jb2xvcjojQjlEMkMwfQouY2F0LWNoaXBbYXJpYS1w' +
    'cmVzc2VkPSJ0cnVlIl17YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Ym9yZGVyLWNvbG9yOnZhcigtLWdyZWVuKTtib3gtc2hhZG93' +
    'OjAgMCAwIDFweCB2YXIoLS1ncmVlbil9Ci5jYXQtcGhvdG97aGVpZ2h0OjY0cHh9Ci5jYXQtbGFiZWx7Zm9udC13ZWlnaHQ6NjAw' +
    'fQovKiBmaWx0ZXJzOiBjb21wYWN0LCBjb2xsYXBzaWJsZSBvbiBtb2JpbGUgKi8KLmZpbHRlci10b2dnbGUtd3JhcHttYXgtd2lk' +
    'dGg6MTEwMHB4O21hcmdpbjphdXRvO3BhZGRpbmc6MTBweCAxNHB4IDA7ZGlzcGxheTpub25lfQouZmlsdGVyLXRvZ2dsZXt3aWR0' +
    'aDoxMDAlO3BhZGRpbmc6MTNweCAxNnB4O21pbi1oZWlnaHQ6NTBweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjFweCBzb2xpZCB2' +
    'YXIoLS1ib3JkZXIpO2JvcmRlci1yYWRpdXM6MTJweDtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6NzAwO2NvbG9yOnZhcigtLWdy' +
    'ZWVuKTtjdXJzb3I6cG9pbnRlcjt0ZXh0LWFsaWduOmxlZnR9Ci5maWx0ZXJze2JhY2tncm91bmQ6I2ZmZjtib3JkZXI6MXB4IHNv' +
    'bGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4O21hcmdpbjoxMnB4IDE0cHggNHB4O3BhZGRpbmc6MTRweDtib3gt' +
    'c2hhZG93OnZhcigtLXNoYWRvdyl9CkBtZWRpYShtaW4td2lkdGg6MTEyOHB4KXsuZmlsdGVyc3ttYXJnaW4tbGVmdDphdXRvO21h' +
    'cmdpbi1yaWdodDphdXRvfX0KLmZpbHRlcnMgaW5wdXQsLmZpbHRlcnMgc2VsZWN0LGZvcm0gaW5wdXQsZm9ybSBzZWxlY3QsZm9y' +
    'bSB0ZXh0YXJlYXtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxMnB4fQouZmlsdGVycyBpbnB1' +
    'dDpmb2N1cywuZmlsdGVycyBzZWxlY3Q6Zm9jdXMsZm9ybSBpbnB1dDpmb2N1cyxmb3JtIHNlbGVjdDpmb2N1cyxmb3JtIHRleHRh' +
    'cmVhOmZvY3Vze291dGxpbmU6MnB4IHNvbGlkIHZhcigtLWdyZWVuKTtvdXRsaW5lLW9mZnNldDoxcHg7Ym9yZGVyLWNvbG9yOnZh' +
    'cigtLWdyZWVuKX0KQG1lZGlhKG1heC13aWR0aDo4MTlweCl7CiAgLmZpbHRlci10b2dnbGUtd3JhcHtkaXNwbGF5OmJsb2NrfQog' +
    'IC5maWx0ZXJzLmZpbHRlcnMtY29sbGFwc2Vke2Rpc3BsYXk6bm9uZX0KfQovKiBsaXN0aW5nIGNhcmRzICovCi5ncmlke2dhcDox' +
    'NHB4fQouY2FyZHtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4O2JveC1zaGFkb3c6MCAy' +
    'cHggMTBweCByZ2JhKDIwLDgzLDQ1LC4wNSl9Ci5jYXJkOmhvdmVye2JveC1zaGFkb3c6dmFyKC0tc2hhZG93KX0KLmNhcmQtYm9k' +
    'eXtwYWRkaW5nOjE0cHh9Ci5jYXJkIGgze2ZvbnQtd2VpZ2h0OjYwMDtsaW5lLWhlaWdodDoxLjQ1fQoucHJpY2V7Y29sb3I6dmFy' +
    'KC0tZ3JlZW4pO2ZvbnQtd2VpZ2h0OjcwMH0KLmNhcmQtcGhvdG86OmFmdGVye2NvbnRlbnQ6IiI7cG9zaXRpb246YWJzb2x1dGU7' +
    'bGVmdDowO3JpZ2h0OjA7Ym90dG9tOjA7aGVpZ2h0OjQ0cHg7YmFja2dyb3VuZDpsaW5lYXItZ3JhZGllbnQoMTgwZGVnLHRyYW5z' +
    'cGFyZW50LHJnYmEoMTAsMzUsMjAsLjI4KSk7cG9pbnRlci1ldmVudHM6bm9uZX0KLmJhZGdle2JhY2tncm91bmQ6dmFyKC0tYW1i' +
    'ZXIpO2NvbG9yOiNmZmY7Ym94LXNoYWRvdzpub25lfQouYmFkZ2UudmVyaWZpZWR7YmFja2dyb3VuZDp2YXIoLS1ncmVlbik7Y29s' +
    'b3I6I2ZmZn0KLmJhZGdlLmRyb3B7YmFja2dyb3VuZDp2YXIoLS1ncmVlbil9Ci5jYXJkIC5kZXRhaWwtY3Rhe2JhY2tncm91bmQ6' +
    'dmFyKC0tZ3JlZW4pO2JvcmRlci1yYWRpdXM6MTJweDtmb250LXdlaWdodDo3MDB9Ci5jYXJkIC50eXBlLXBpbGx7YmFja2dyb3Vu' +
    'ZDp2YXIoLS1ncmVlbi1zb2Z0KTtjb2xvcjp2YXIoLS1ncmVlbil9Ci5kaXN0LWJhZGdle2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4p' +
    'fQouZmF2LWhlYXJ0W2FyaWEtcHJlc3NlZD0idHJ1ZSJde2NvbG9yOiNCOTFDMUN9Ci5uby1waG90b3tiYWNrZ3JvdW5kOnZhcigt' +
    'LWdyZWVuLXNvZnQpO2NvbG9yOnZhcigtLWdyZWVuKX0KLyogd2hvbGVzYWxlIC8gcWEgLyBlbWVyZ2VuY3kgLyBtaXNjIHN1cmZh' +
    'Y2VzICovCi53cy1oZXJve2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDEyMGRlZywjMEUzQjIwLCMxNDUzMkQgNjAlLCMxQjZC' +
    'M0MpO2JvcmRlci1yYWRpdXM6MTZweDtib3gtc2hhZG93OnZhcigtLXNoYWRvdyl9Ci53cy1idG4tc2VsbHtiYWNrZ3JvdW5kOnZh' +
    'cigtLWFtYmVyKTtjb2xvcjojZmZmfS53cy1idG4tc2VsbDpob3ZlcntiYWNrZ3JvdW5kOnZhcigtLXJlZC1kYXJrKX0KLndzLWJ0' +
    'bi1idXl7Y29sb3I6dmFyKC0tZ3JlZW4pfS53cy1idG4tYnV5OmhvdmVye2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCl9Ci53' +
    'cy10YWJze2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE0cHh9Ci53cy10YWJzIGJ1dHRvbi5p' +
    'cy1vbntiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3gtc2hhZG93Om5vbmV9Ci53cy1jYXQsLnFhLWNhcmQsLnNlbGxlci1jYXJk' +
    'LC5tb3JlLWl0ZW0sLmVtZXJnZW5jeS1jYXJke2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE0' +
    'cHh9Ci53cy1jYXQ6aG92ZXIsLnFhLWNhcmQ6aG92ZXIsLnNlbGxlci1jYXJkOmhvdmVye2JvcmRlci1jb2xvcjojQjlEMkMwfQou' +
    'd3MtY2F0LmlzLW9ue2JvcmRlci1jb2xvcjp2YXIoLS1ncmVlbik7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KX0KLndzLWNh' +
    'dC1pY29ue2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCk7Y29sb3I6dmFyKC0tZ3JlZW4pfQoud3MtY2F0LmlzLW9uIC53cy1j' +
    'YXQtaWNvbntiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKX0KLnNlbGxlci1hdmF0YXJ7YmFja2dyb3VuZDp2YXIoLS1ncmVlbil9Ci5z' +
    'ZWxsZXItY3Rhe2NvbG9yOnZhcigtLWdyZWVuKX0KLnNob3AtYnRue2JhY2tncm91bmQ6dmFyKC0tZ3JlZW4tc29mdCk7Y29sb3I6' +
    'dmFyKC0tZ3JlZW4pO2JvcmRlcjoxcHggc29saWQgI0I5RDJDMH0KLmNhcmQtd3N7Ym9yZGVyLWNvbG9yOnZhcigtLWJvcmRlcil9' +
    'Ci5jYXJkLXdzIC5wcmljZXtjb2xvcjp2YXIoLS1ncmVlbil9Ci5jYXJkLXdzIC5kZXRhaWwtY3Rhe2JhY2tncm91bmQ6dmFyKC0t' +
    'YW1iZXIpO2NvbG9yOiNmZmZ9Ci5zaG9wLWhlYWR7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1zb2Z0KTtib3JkZXI6MXB4IHNvbGlk' +
    'IHZhcigtLWJvcmRlcik7Ym9yZGVyLXJhZGl1czoxNnB4fQouZW1lcmdlbmN5LWNhcmQuaXMtbWFpbntib3JkZXItY29sb3I6I0Yz' +
    'QzJDMjtiYWNrZ3JvdW5kOiNGRkY3Rjd9Ci5lbWVyZ2VuY3ktbnVte2NvbG9yOiNCOTFDMUN9Ci5zdGVwe2JhY2tncm91bmQ6dmFy' +
    'KC0tZ3JlZW4tc29mdCk7Ym9yZGVyLXJhZGl1czoxNHB4fQouc2FmZXR5LC53cy1zYWZldHl7YmFja2dyb3VuZDojRkZGOUVDO2Jv' +
    'cmRlcjoxcHggc29saWQgI0YwREZCNDtib3JkZXItcmFkaXVzOjE2cHh9Ci5ob3d0bywuZmFxe2JvcmRlcjoxcHggc29saWQgdmFy' +
    'KC0tYm9yZGVyKTtib3JkZXItcmFkaXVzOjE2cHg7Ym94LXNoYWRvdzp2YXIoLS1zaGFkb3cpfQpmb290ZXJ7YmFja2dyb3VuZDp2' +
    'YXIoLS1ncmVlbi1kYXJrKX0KLmZhYntiYWNrZ3JvdW5kOnZhcigtLWFtYmVyKTtib3gtc2hhZG93OjAgOHB4IDIycHggcmdiYSgy' +
    'MTcsMTE5LDYsLjQpfQouZmFiOmhvdmVye2JhY2tncm91bmQ6dmFyKC0tcmVkLWRhcmspfQouYm90dG9tLW5hdntib3JkZXItdG9w' +
    'OjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpO2JveC1zaGFkb3c6MCAtNHB4IDE4cHggcmdiYSgyMCw4Myw0NSwuMDgpfQouYm90dG9t' +
    'LW5hdiAuYm90dG9tLXBvc3R7Y29sb3I6dmFyKC0tZ3JlZW4pfQouYm90dG9tLW5hdiAuYm90dG9tLXBvc3Qgc3BhbntiYWNrZ3Jv' +
    'dW5kOnZhcigtLWFtYmVyKTtib3gtc2hhZG93OjAgOHB4IDIwcHggcmdiYSgyMTcsMTE5LDYsLjQ1KX0KLm1vZGFsLWNhcmR7Ym9y' +
    'ZGVyLXJhZGl1czoxNnB4fQoudHlwZS1jaG9vc2Vye2JvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKX0KLnR5cGUtZ3JpZCBi' +
    'dXR0b257Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpfQoudHlwZS1ncmlkIGJ1dHRvblthcmlhLXByZXNzZWQ9InRydWUi' +
    'XXtiYWNrZ3JvdW5kOnZhcigtLWdyZWVuKTtib3JkZXItY29sb3I6dmFyKC0tZ3JlZW4pfQouc2VjcmV0LWNvZGV7Y29sb3I6dmFy' +
    'KC0tYW1iZXIpfQoudG9hc3R7YmFja2dyb3VuZDp2YXIoLS1ncmVlbi1kYXJrKX0KCi8qIHYyMSAzRCBDT0xPVVJGVUwgQ0FURUdP' +
    'UlkgSUNPTlMgKDIwMjYtMTItMjYsIHByZXZpZXcgdjIgc3R5bGUpOgogICBiaWcgZ2xvc3N5IGdyYWRpZW50IGlsbHVzdHJhdGlv' +
    'biBpY29ucyBvbiBzb2Z0IHBhc3RlbCB0aW50IGJsb2JzLAogICB3aGl0ZSB0aWxlcywgc2FnZSBkaXZpc2lvbiBwYW5lbHMuIEZ1' +
    'bmN0aW9uYWxpdHkgdW5jaGFuZ2VkLiAqLwouZGl2aXNpb257YmFja2dyb3VuZDojRjBGNkYyfQouZGl2aXNpb24taWNvbntiYWNr' +
    'Z3JvdW5kOmxpbmVhci1ncmFkaWVudCgxNjBkZWcsIzIyQzU1RSwjMTQ1MzJEKTtib3gtc2hhZG93OjAgNnB4IDE0cHggcmdiYSgy' +
    'MCw4Myw0NSwuMjUpfQouc2VydmljZS10aWxle3BhZGRpbmc6OHB4IDZweCAxMHB4O2dhcDoycHg7Ym9yZGVyLXJhZGl1czoxNnB4' +
    'O2JhY2tncm91bmQ6I2ZmZjtib3gtc2hhZG93OjAgM3B4IDEwcHggcmdiYSgxNSw0MCwzMCwuMDcpfQouc2VydmljZS10aWxlOmhv' +
    'dmVye3RyYW5zZm9ybTp0cmFuc2xhdGVZKC0xcHgpfQouc2VydmljZS1pY29ue3dpZHRoOjEwMCUhaW1wb3J0YW50O2hlaWdodDo3' +
    'MnB4O2JvcmRlci1yYWRpdXM6MTRweDtkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50' +
    'ZXI7YmFja2dyb3VuZDojRjNGN0Y0IWltcG9ydGFudDtjb2xvcjppbmhlcml0IWltcG9ydGFudDtvdmVyZmxvdzpoaWRkZW59Ci5z' +
    'ZXJ2aWNlLWljb24gc3Zne3dpZHRoOjY0cHg7aGVpZ2h0OjY0cHg7ZmlsdGVyOmRyb3Atc2hhZG93KDAgM3B4IDRweCByZ2JhKDE1' +
    'LDQwLDMwLC4xOCkpfQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0ibWFya2V0Il0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5k' +
    'OnJhZGlhbC1ncmFkaWVudChjaXJjbGUgYXQgNTAlIDQyJSwjRkZGN0VELCNGRkVERDUpIWltcG9ydGFudH0KLnNlcnZpY2UtdGls' +
    'ZVtkYXRhLXNlcnZpY2U9Indob2xlc2FsZSJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xl' +
    'IGF0IDUwJSA0MiUsI0ZFRkNFOCwjRkVGOUMzKSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJjYXIiXSAu' +
    'c2VydmljZS1pY29ue2JhY2tncm91bmQ6cmFkaWFsLWdyYWRpZW50KGNpcmNsZSBhdCA1MCUgNDIlLCNFRkY2RkYsI0RCRUFGRSkh' +
    'aW1wb3J0YW50fQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0iYnVzaW5lc3MiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6' +
    'cmFkaWFsLWdyYWRpZW50KGNpcmNsZSBhdCA1MCUgNDIlLCNGMEZERkEsI0NDRkJGMSkhaW1wb3J0YW50fQouc2VydmljZS10aWxl' +
    'W2RhdGEtc2VydmljZT0iY2FycmVudCJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0' +
    'IDUwJSA0MiUsI0YwRjlGRiwjRTBGMkZFKSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJhZ3JpIl0gLnNl' +
    'cnZpY2UtaWNvbntiYWNrZ3JvdW5kOnJhZGlhbC1ncmFkaWVudChjaXJjbGUgYXQgNTAlIDQyJSwjRjBGREY0LCNEQ0ZDRTcpIWlt' +
    'cG9ydGFudH0KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9ImpvYiJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDpyYWRpYWwt' +
    'Z3JhZGllbnQoY2lyY2xlIGF0IDUwJSA0MiUsI0VFRjJGRiwjRTBFN0ZGKSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1z' +
    'ZXJ2aWNlPSJkb2N0b3IiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6cmFkaWFsLWdyYWRpZW50KGNpcmNsZSBhdCA1MCUgNDIl' +
    'LCNGRkYxRjIsI0ZGRTRFNikhaW1wb3J0YW50fQouc2VydmljZS10aWxlW2RhdGEtc2VydmljZT0icmVudCJdIC5zZXJ2aWNlLWlj' +
    'b257YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0IDUwJSA0MiUsI0ZGRkJFQiwjRkVGM0M3KSFpbXBvcnRhbnR9' +
    'Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJtaXN0cmkiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6cmFkaWFsLWdyYWRp' +
    'ZW50KGNpcmNsZSBhdCA1MCUgNDIlLCNGRkY3RUQsI0ZGRURENSkhaW1wb3J0YW50fQouc2VydmljZS10aWxlW2RhdGEtc2Vydmlj' +
    'ZT0idHVpdGlvbiJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0IDUwJSA0MiUsI0ZB' +
    'RjVGRiwjRjNFOEZGKSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJibG9vZCJdIC5zZXJ2aWNlLWljb257' +
    'YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0IDUwJSA0MiUsI0ZGRjFGMiwjRkZFNEU2KSFpbXBvcnRhbnR9Ci5z' +
    'ZXJ2aWNlLXRpbGVbZGF0YS1zZXJ2aWNlPSJsb3N0Zm91bmQiXSAuc2VydmljZS1pY29ue2JhY2tncm91bmQ6cmFkaWFsLWdyYWRp' +
    'ZW50KGNpcmNsZSBhdCA1MCUgNDIlLCNFQ0ZFRkYsI0NGRkFGRSkhaW1wb3J0YW50fQouc2VydmljZS10aWxlW2RhdGEtc2Vydmlj' +
    'ZT0iZW1lcmdlbmN5Il0gLnNlcnZpY2UtaWNvbntiYWNrZ3JvdW5kOnJhZGlhbC1ncmFkaWVudChjaXJjbGUgYXQgNTAlIDQyJSwj' +
    'RkZGMUYyLCNGRkU0RTYpIWltcG9ydGFudH0KLnNlcnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9InFhIl0gLnNlcnZpY2UtaWNvbnti' +
    'YWNrZ3JvdW5kOnJhZGlhbC1ncmFkaWVudChjaXJjbGUgYXQgNTAlIDQyJSwjRUZGNkZGLCNEQkVBRkUpIWltcG9ydGFudH0KLnNl' +
    'cnZpY2UtdGlsZVtkYXRhLXNlcnZpY2U9ImFsbCJdIC5zZXJ2aWNlLWljb257YmFja2dyb3VuZDpyYWRpYWwtZ3JhZGllbnQoY2ly' +
    'Y2xlIGF0IDUwJSA0MiUsI0ZGRkJFQiwjRkVGM0M3KSFpbXBvcnRhbnR9Ci5zZXJ2aWNlLXRpbGVbYXJpYS1wcmVzc2VkPSJ0cnVl' +
    'Il17Ym9yZGVyLWNvbG9yOnZhcigtLWdyZWVuKTtib3gtc2hhZG93OjAgMCAwIDJweCB2YXIoLS1ncmVlbik7YmFja2dyb3VuZDoj' +
    'ZmZmfQpAbWVkaWEobWF4LXdpZHRoOjQwMHB4KXsuc2VydmljZS1pY29ue2hlaWdodDo2MHB4fS5zZXJ2aWNlLWljb24gc3Zne3dp' +
    'ZHRoOjU0cHg7aGVpZ2h0OjU0cHh9LnNlcnZpY2UtdGlsZXtwYWRkaW5nOjZweCAzcHggOHB4fX0K', 'base64') },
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
    'leCmvuCmquCmoeCmvCc6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgi' +
    'IGQ9Ik05IDQgNCA3bDIgMyAyLTF2MTFoOFY5bDIgMSAyLTMtNS0zYTMgMyAwIDAgMS02IDBaIi8+JywKICAn4Kac4KeB4Kak4Ka+' +
    'JzogJzxwYXRoIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjEuOCIgZD0iTTMgMTZ2LTRs' +
    'NiAxIDQtNCAyIDMgNiAydjJIM1oiLz4nLAogICfgppXgprjgpq7gp4fgpp/gpr/gppXgprgnOiAnPHBhdGggZmlsbD0ibm9uZSIg' +
    'c3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNMTAgM2g0djRoLTR6TTkgN2g2djEzSDl6TTkgMTJo' +
    'NiIvPicsCiAgJ+Cmh+CmsuCnh+CmleCmn+CnjeCmsOCmqOCmv+CmleCmuCc6ICc8cmVjdCB4PSIzIiB5PSI1IiB3aWR0aD0iMTgi' +
    'IGhlaWdodD0iMTIiIHJ4PSIxLjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjEuOCIv' +
    'PjxwYXRoIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjEuOCIgZD0iTTkgMjFoNk0xMiAxN3Y0Ii8+JywKICAn' +
    '4Kau4KeB4Kam4Ka/IOCmruCmvuCmsic6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdp' +
    'ZHRoPSIxLjgiIGQ9Ik00IDdoMTZsLTEuNSAxMmEyIDIgMCAwIDEtMiAxLjhoLTlBMiAyIDAgMCAxIDUuNSAxOUw0IDdaIi8+PHBh' +
    'dGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS44IiBkPSJNOC41IDEwVjZhMy41IDMu' +
    'NSAwIDAgMSA3IDB2NCIvPicsCiAgJ+CmheCmqOCnjeCmr+CmvuCmqOCnjeCmryc6ICc8cGF0aCBmaWxsPSJub25lIiBzdHJva2U9' +
    'ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIxLjgiIGQ9Ik00IDguNSAxMiA0bDggNC41djdMMTIgMjBsLTgtNC41di03Wk00' +
    'IDguNSAxMiAxM2w4LTQuNU0xMiAxM3Y3Ii8+Jwp9Owpjb25zdCBjYXRJY29uID0gbmFtZSA9PiBgPHN2ZyB2aWV3Qm94PSIwIDAg' +
    'MjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj4ke0NBVF9JQ09OU1tuYW1lXSB8fCBDQVRfSUNPTlNbJ+CmheCmqOCnjeCmr+CmvuCm' +
    'qOCnjeCmryddfTwvc3ZnPmA7Ci8qIOCmleCnjeCmr+CmvuCmn+CmvuCml+CmsOCmv+CmsCDgpobgprjgprIg4Kab4Kas4Ka/OiDg' +
    'pq7gp4vgpqzgpr7gpofgprLgp4fgprAg4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8IOCmruCni+CmrOCmvuCmh+Cmsiwg4Kar4Ka+' +
    '4Kaw4KeN4Kao4Ka/4Kaa4Ka+4Kaw4KeH4KawIOCmnOCmvuCmr+CmvOCml+CmvuCmr+CmvCDgprjgp4vgpqvgpr7igKYgKi8KY29u' +
    'c3QgQ0FUX1BIT1RPUyA9IHsKICAn4Ka44KasJzogJy9pbWcvY2F0LWFsbC5qcGcnLCAn4Kau4KeL4Kas4Ka+4KaH4KayJzogJy9p' +
    'bWcvY2F0LW1vYmlsZS5qcGcnLAogICfgpofgprLgp4fgppXgpp/gp43gprDgpqjgpr/gppXgp43gprgnOiAnL2ltZy9jYXQtZWxl' +
    'Y3Ryb25pY3MuanBnJywgJ+Cmq+CmvuCmsOCnjeCmqOCmv+CmmuCmvuCmsCc6ICcvaW1nL2NhdC1mdXJuaXR1cmUuanBnJywKICAn' +
    '4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCmvOCmvyc6ICcvaW1nL2NhdC1iaWtlLmpwZycsICfgpqrgp4vgprbgpr7gppUnOiAnL2lt' +
    'Zy9jYXQtY2xvdGhlcy5qcGcnLAogICfgpqzgpocnOiAnL2ltZy9jYXQtYm9va3MuanBnJywgJ+CmheCmqOCnjeCmr+CmvuCmqOCn' +
    'jeCmryc6ICcvaW1nL2NhdC1vdGhlci5qcGcnCn07CmNvbnN0IGhlYXJ0U3ZnID0gJzxzdmcgdmlld0JveD0iMCAwIDI0IDI0IiB3' +
    'aWR0aD0iMjEiIGhlaWdodD0iMjEiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBmaWxsPSJjdXJyZW50Q29sb3IiIGQ9Ik0xMiAy' +
    'MC43QzYuNCAxNi45IDMgMTMuNiAzIDkuOSAzIDcuMiA1IDUgNy42IDVjMS43IDAgMy4zLjkgNC40IDIuNEMxMy4xIDUuOSAxNC43' +
    'IDUgMTYuNCA1IDE5IDUgMjEgNy4yIDIxIDkuOWMwIDMuNy0zLjQgNy05IDEwLjhaIi8+PC9zdmc+JzsKY29uc3Qgbm9QaG90b1N2' +
    'ZyA9ICc8c3ZnIHZpZXdCb3g9IjAgMCAyNCAyNCIgd2lkdGg9IjU0IiBoZWlnaHQ9IjU0IiBhcmlhLWhpZGRlbj0idHJ1ZSI+PHBh' +
    'dGggZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMS41IiBkPSJNNCA4aDNsMi0yLjVoNkwx' +
    'NyA4aDNhMSAxIDAgMCAxIDEgMXYxMGExIDEgMCAwIDEtMSAxSDRhMSAxIDAgMCAxLTEtMVY5YTEgMSAwIDAgMSAxLTFaIi8+PGNp' +
    'cmNsZSBjeD0iMTIiIGN5PSIxNCIgcj0iMy40IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRo' +
    'PSIxLjUiLz48L3N2Zz4nOwoKbGV0IG1ldGEgPSB7IGNhdGVnb3JpZXM6IFtdLCBjb25kaXRpb25zOiBbXSwgZGlzdHJpY3RzOiBb' +
    'XSwgdHlwZXM6IHt9IH07Ci8qIOCmruCmvuCmsOCnjeCmleCnh+CmnyDgpqzgpr/gpq3gpr7gppcg4KaG4KaX4KeHLCDgpqTgpr7g' +
    'prDgpqrgprAg4Ka44KeH4Kas4Ka+IOCmrOCmv+CmreCmvuCmlyDigJQg4Kaq4KeL4Ka44KeN4Kaf4KeH4KawIOCmp+CmsOCmqCDg' +
    'pqzgpr7gppvgpr7gpofgpqTgp4fgppMg4KaP4KaHIOCmleCnjeCmsOCmriAqLwpjb25zdCBUWVBFX0xBQkVMUyA9IHsgbWFya2V0' +
    'OiAn4KaV4KeH4Kao4Ka+4Kas4KeH4Kaa4Ka+Jywgd2hvbGVzYWxlOiAn4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmvuCmnOCm' +
    'vuCmsCcsIHJlcXVpcmVtZW50OiAn4KaV4KeN4Kaw4KeH4Kak4Ka+4KawIOCmmuCmvuCmueCmv+CmpuCmvicsIGNhcnJlbnQ6ICfg' +
    'ppfgpr7gpqHgprzgpr8g4Kat4Ka+4Kah4Ka84Ka+JywgYWdyaTogJ+CmleCng+Cmt+CmvyDgpqzgpr7gppzgpr7gprAnLCBidXNp' +
    'bmVzczogJ+CmrOCnjeCmr+CmrOCmuOCmvi/gpqbgp4vgppXgpr7gpqgnLCBqb2I6ICfgpprgpr7gppXgprDgpr8nLCBkb2N0b3I6' +
    'ICfgpqHgpr7gppXgp43gpqTgpr7gprAnLCByZW50OiAn4Kas4Ka+4Ka44Ka+IOCmreCmvuCmoeCmvOCmvicsIG1pc3RyaTogJ+Cm' +
    'ruCmv+CmuOCnjeCmpOCnjeCmsOCmvyDgppMg4Ka44KeH4Kas4Ka+JywgdHVpdGlvbjogJ+Cmn+Cmv+CmieCmtuCmqCDgppMg4Ka2' +
    '4Ka/4KaV4KeN4Ka34KaVJywgYmxvb2Q6ICfgprDgppXgp43gpqTgpqbgpr7gpqTgpr4nLCBsb3N0Zm91bmQ6ICfgprngpr7gprDg' +
    'pr7gpqjgp4st4Kaq4Ka+4KaT4Kav4Ka84Ka+JyB9Owpjb25zdCB0eXBlT2YgPSBsID0+IFRZUEVfTEFCRUxTW2wgJiYgbC50eXBl' +
    'XSA/IGwudHlwZSA6ICdtYXJrZXQnOwpjb25zdCBTT0xEX0xBQkVMUyA9IHsgbWFya2V0OiAn4Kas4Ka/4KaV4KeN4Kaw4Ka/IOCm' +
    'ueCmr+CmvOCnhyDgppfgp4fgppvgp4cnLCBqb2I6ICfgpqjgpr/gpq/gprzgp4vgppcg4Ka54Kav4Ka84KeHIOCml+Cnh+Cmm+Cn' +
    'hycsIGRvY3RvcjogJ+CmrOCmqOCnjeCmpyDgpobgppvgp4cnLCBidXNpbmVzczogJ+CmrOCmqOCnjeCmpyDgpobgppvgp4cnLCBy' +
    'ZW50OiAn4Kat4Ka+4Kah4Ka84Ka+IOCmueCmr+CmvOCnhyDgppfgp4fgppvgp4cnLCBibG9vZDogJ+Cmj+CmluCmqCDgprDgppXg' +
    'p43gpqQg4Kam4Ka/4Kak4KeHIOCmquCmvuCmsOCmrOCnh+CmqCDgpqjgpr4nLCBsb3N0Zm91bmQ6ICfgpqrgpr7gppPgpq/gprzg' +
    'pr4g4KaX4KeH4Kab4KeHIC8g4Kar4KeH4Kaw4KakIOCmpuCnh+Cmk+Cmr+CmvOCmviDgprngpq/gprzgp4fgppvgp4cnLCB3aG9s' +
    'ZXNhbGU6ICfgpq7gpr7gprIg4Ka24KeH4Ka3JywgcmVxdWlyZW1lbnQ6ICfgpprgpr7gprngpr/gpqbgpr4g4Kaq4KeC4Kaw4Kaj' +
    'IOCmueCmr+CmvOCnh+Cmm+CnhycsIG1pc3RyaTogJ+Cmj+CmluCmqCDgppXgpr7gppwg4Kao4Ka/4Kaa4KeN4Kab4KeH4KaoIOCm' +
    'qOCmvicsIHR1aXRpb246ICfgpobgprjgpqgg4Kaq4KeC4Kaw4KeN4KajJywgY2FycmVudDogJ+CmreCmvuCmoeCmvOCmviDgprng' +
    'pq/gprzgp4cg4KaX4KeH4Kab4KeHJywgYWdyaTogJ+CmrOCmv+CmleCnjeCmsOCmvyDgprngpq/gprzgp4cg4KaX4KeH4Kab4KeH' +
    'JyB9OwpsZXQgbGlzdGluZ3MgPSBbXTsKbGV0IGNvbXByZXNzZWRQaG90b3MgPSBbXTsKbGV0IGFjdGl2ZUNhdGVnb3J5ID0gJyc7' +
    'CmxldCBhY3RpdmVUeXBlID0gJyc7CmxldCBwb3N0VHlwZSA9ICdtYXJrZXQnOwpsZXQgZmF2T25seSA9IGZhbHNlOwpsZXQgZWRp' +
    'dGluZyA9IG51bGw7IC8vIHtpZCwgY29kZX0KbGV0IG15QWRJZCA9ICcnOwpsZXQgbG9hZFNlcSA9IDA7CmxldCB3aG9sZXNhbGVN' +
    'ZXRhID0gbnVsbDsKbGV0IHdzVGFiID0gJ3dob2xlc2FsZSc7IC8vIHdob2xlc2FsZSB8IHJlcXVpcmVtZW50IHwgc2VsbGVycyAv' +
    'LyB7c2VsbGVycywgY2F0ZWdvcnlDb3VudHMsIHRvdGFsfSDigJQg4KaG4Ka44KayIOCmquCni+CmuOCnjeCmnyDgpqXgp4fgppXg' +
    'p4cKCi8qIC0tLS0tLS0tLS0g4Kay4KeL4KaV4KeH4Ka24KaoIC8g4KaG4Ka24KeH4Kaq4Ka+4Ka24KeHIC0tLS0tLS0tLS0KICAg' +
    'VXNlci3gpo/gprAg4KaF4Kas4Ka44KeN4Kal4Ka+4KaoIOCmtuCngeCmp+CngSDgpo/gpocgYnJvd3Nlci3gpo/gprAgbWVtb3J5' +
    'LeCmpOCnhyDgpqXgpr7gppXgp4csIHNlcnZlci3gpo8g4Kav4Ka+4Kav4Ka8IOCmqOCmvuClpAogICDgprbgp4Hgpqfgp4EgcG9z' +
    'dOCmpuCmvuCmpOCmviDgpqjgpr/gppzgp4cg4Kaa4Ka+4KaH4Kay4KeHIOCmpOCmvuCmsCDgpqrgp4vgprjgp43gpp/gp4fgprAg' +
    '4Kau4KeL4Kaf4Ka+4Kau4KeB4Kaf4Ka/IOCmheCmrOCmuOCnjeCmpeCmvuCmqCDgprjgp4fgpq0g4Ka54Kav4Ka84KWkICovCmxl' +
    'dCBteUxvYyA9IG51bGw7IC8vIHtsYXQsIGxuZ30KbGV0IG5lYXJieU1vZGUgPSBmYWxzZTsKbGV0IHBvc3RMb2MgPSBudWxsOyAv' +
    'LyBwb3N0IGZvcm0t4KaPIOCmr+Cni+CmlyDgppXgprDgpr4g4KaF4Kas4Ka44KeN4Kal4Ka+4KaoCmNvbnN0IGhhc0xvYyA9IGwg' +
    'PT4gbCAmJiB0eXBlb2YgbC5sYXQgPT09ICdudW1iZXInICYmIHR5cGVvZiBsLmxuZyA9PT0gJ251bWJlcic7CmZ1bmN0aW9uIGRp' +
    'c3RhbmNlS20oYSwgYikgewogIGNvbnN0IFIgPSA2MzcxLCByYWQgPSBkID0+IGQgKiBNYXRoLlBJIC8gMTgwOwogIGNvbnN0IGRM' +
    'YXQgPSByYWQoYi5sYXQgLSBhLmxhdCksIGRMbmcgPSByYWQoYi5sbmcgLSBhLmxuZyk7CiAgY29uc3QgaCA9IE1hdGguc2luKGRM' +
    'YXQgLyAyKSAqKiAyICsKICAgIE1hdGguY29zKHJhZChhLmxhdCkpICogTWF0aC5jb3MocmFkKGIubGF0KSkgKiBNYXRoLnNpbihk' +
    'TG5nIC8gMikgKiogMjsKICByZXR1cm4gMiAqIFIgKiBNYXRoLmFzaW4oTWF0aC5taW4oMSwgTWF0aC5zcXJ0KGgpKSk7Cn0KZnVu' +
    'Y3Rpb24gZGlzdGFuY2VUZXh0KGwpIHsKICBpZiAoIW15TG9jIHx8ICFoYXNMb2MobCkpIHJldHVybiAnJzsKICBjb25zdCBrbSA9' +
    'IGRpc3RhbmNlS20obXlMb2MsIGwpOwogIGlmIChrbSA8IDEpIHJldHVybiAn4Kaq4KeN4Kaw4Ka+4Kav4Ka8ICcgKyB0b0JuKE1h' +
    'dGgubWF4KDUwLCBNYXRoLnJvdW5kKGttICogMTAwMCAvIDUwKSAqIDUwKSkgKyAnIOCmruCmv+Cmn+CmvuCmsCDgpqbgp4LgprDg' +
    'p4cnOwogIGNvbnN0IHJvdW5kZWQgPSBrbSA8IDEwID8gTWF0aC5yb3VuZChrbSAqIDEwKSAvIDEwIDogTWF0aC5yb3VuZChrbSk7' +
    'CiAgcmV0dXJuICfgpqrgp43gprDgpr7gpq/gprwgJyArIHRvQm4oU3RyaW5nKHJvdW5kZWQpLnJlcGxhY2UoJy4nLCAnLicpKSAr' +
    'ICcg4KaV4Ka/4Kau4Ka/IOCmpuCnguCmsOCnhyc7Cn0KZnVuY3Rpb24gZGlzdGFuY2VCYWRnZShsKSB7CiAgY29uc3QgdCA9IGRp' +
    'c3RhbmNlVGV4dChsKTsKICByZXR1cm4gdCA/IHQucmVwbGFjZSgnIOCmpuCnguCmsOCnhycsICcnKSA6ICcnOwp9Ci8vIOCmhuCm' +
    'tuCnh+CmquCmvuCmtuCnhyBtb2RlOiDgpoXgpqzgprjgp43gpqXgpr7gpqjgppPgpq/gprzgpr7gprLgpr4g4Kaq4KeL4Ka44KeN' +
    '4KafIOCmpuCnguCmsOCmpOCnjeCmrCDgpoXgpqjgp4Hgpq/gpr7gpq/gprzgp4Ag4KaG4KaX4KeHLAovLyDgpoXgpqzgprjgp43g' +
    'pqXgpr7gpqgg4Kab4Ka+4Kah4Ka84Ka+4KaX4KeB4Kay4KeLIOCmhuCml+Cnh+CmsCDgppXgp43gprDgpq7gp4fgpocg4Kaq4Kaw' +
    '4KeHIOKAlCDgppXgp4vgpqjgp4vgpp/gpr4g4Ka54Ka+4Kaw4Ka+4Kav4Ka8IOCmqOCmvuClpApmdW5jdGlvbiBzb3J0TmVhcmJ5' +
    'KGl0ZW1zKSB7CiAgaWYgKCFuZWFyYnlNb2RlIHx8ICFteUxvYykgcmV0dXJuIGl0ZW1zOwogIHJldHVybiBpdGVtcy5tYXAoKGws' +
    'IGkpID0+ICh7IGwsIGksIGQ6IGhhc0xvYyhsKSA/IGRpc3RhbmNlS20obXlMb2MsIGwpIDogbnVsbCB9KSkKICAgIC5zb3J0KChh' +
    'LCBiKSA9PiAoYS5kID09IG51bGwpIC0gKGIuZCA9PSBudWxsKSB8fCAoYS5kICE9IG51bGwgJiYgYS5kIC0gYi5kKSB8fCBhLmkg' +
    'LSBiLmkpCiAgICAubWFwKHggPT4geC5sKTsKfQpmdW5jdGlvbiBnZXRNeUxvY2F0aW9uKCkgewogIHJldHVybiBuZXcgUHJvbWlz' +
    'ZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7CiAgICBpZiAoIW5hdmlnYXRvci5nZW9sb2NhdGlvbikgcmV0dXJuIHJlamVjdChuZXcg' +
    'RXJyb3IoJ3Vuc3VwcG9ydGVkJykpOwogICAgbmF2aWdhdG9yLmdlb2xvY2F0aW9uLmdldEN1cnJlbnRQb3NpdGlvbigKICAgICAg' +
    'cG9zID0+IHJlc29sdmUoeyBsYXQ6IHBvcy5jb29yZHMubGF0aXR1ZGUsIGxuZzogcG9zLmNvb3Jkcy5sb25naXR1ZGUgfSksCiAg' +
    'ICAgIGVyciA9PiByZWplY3QoZXJyKSwKICAgICAgeyBlbmFibGVIaWdoQWNjdXJhY3k6IGZhbHNlLCB0aW1lb3V0OiAxMjAwMCwg' +
    'bWF4aW11bUFnZTogMzAwMDAwIH0pOwogIH0pOwp9CmZ1bmN0aW9uIHN5bmNOZWFyYnlVaSgpIHsKICBjb25zdCBvbiA9IG5lYXJi' +
    'eU1vZGUgJiYgISFteUxvYzsKICBbJyNuZWFyYnlCdG4nLCAnI25lYXJieUhlcm9CdG4nXS5mb3JFYWNoKHNlbCA9PiB7CiAgICBj' +
    'b25zdCBiID0gJChzZWwpOwogICAgaWYgKGIpIGIuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcob24pKTsKICB9' +
    'KTsKICBjb25zdCB0ID0gJCgnI25lYXJieUJ0blRleHQnKTsKICBpZiAodCkgdC50ZXh0Q29udGVudCA9IG9uCiAgICA/ICfgpobg' +
    'prbgp4fgpqrgpr7gprbgp4fgprAg4Kaq4KeL4Ka44KeN4KafIOCmhuCml+CnhyDgpqbgp4fgppbgpr7gpqjgp4sg4Ka54Kaa4KeN' +
    '4Kab4KeHIOKAlCDgpqzgpqjgp43gpqcg4KaV4Kaw4Kak4KeHIOCmn+CnjeCmr+CmvuCmqiDgppXgprDgp4HgpqgnCiAgICA6ICfg' +
    'pobgpq7gpr7gprAg4KaG4Ka24KeH4Kaq4Ka+4Ka24KeH4KawIOCmuOCnh+CmrOCmviDgppMg4Kam4KeL4KaV4Ka+4KaoIOCmluCn' +
    'geCmgeCmnOCngeCmqCc7CiAgY29uc3QgaCA9ICQoJyNuZWFyYnlIZXJvQnRuJyk7CiAgaWYgKGgpIGgudGV4dENvbnRlbnQgPSBv' +
    'biA/ICfwn5ONIOCmhuCmtuCnh+CmquCmvuCmtuCnhyDgpprgpr7gprLgp4Eg4pyTICjgpqzgpqjgp43gpqcg4KaV4Kaw4Kak4KeH' +
    'IOCmn+CnjeCmr+CmvuCmqiDgppXgprDgp4HgpqgpJyA6ICfwn5ONIOCmhuCmtuCnh+CmquCmvuCmtuCnh+CmsCDgprjgp4fgpqzg' +
    'pr4g4KaW4KeB4KaB4Kac4KeB4KaoJzsKfQphc3luYyBmdW5jdGlvbiB0b2dnbGVOZWFyYnkoc2Nyb2xsKSB7CiAgaWYgKG5lYXJi' +
    'eU1vZGUpIHsKICAgIG5lYXJieU1vZGUgPSBmYWxzZTsKICAgIHN5bmNOZWFyYnlVaSgpOwogICAgcmVuZGVyR3JpZChsaXN0aW5n' +
    'cy5sZW5ndGgpOwogICAgdG9hc3QoJ+CmhuCmtuCnh+CmquCmvuCmtuCnhyBtb2RlIOCmrOCmqOCnjeCmpyDgppXgprDgpr4g4Ka5' +
    '4Kav4Ka84KeH4Kab4KeH4KWkJyk7CiAgICByZXR1cm47CiAgfQogIHRvYXN0KCfgpobgpqrgpqjgpr7gprAg4KaF4Kas4Ka44KeN' +
    '4Kal4Ka+4KaoIOCmqOCnh+Cmk+Cmr+CmvOCmviDgprngpprgp43gppvgp4figKYg4KaF4Kao4KeB4Kau4Kak4Ka/IOCmmuCmvuCm' +
    'h+CmsuCnhyDigJxBbGxvd+KAnSDgpprgpr7gpqrgp4HgpqjgpaQnKTsKICB0cnkgewogICAgbXlMb2MgPSBhd2FpdCBnZXRNeUxv' +
    'Y2F0aW9uKCk7CiAgfSBjYXRjaCB7CiAgICBjb25zdCBoaW50ID0gJCgnI25lYXJieUhpbnQnKTsKICAgIGlmIChoaW50KSB7CiAg' +
    'ICAgIGhpbnQuaGlkZGVuID0gZmFsc2U7CiAgICAgIGhpbnQudGV4dENvbnRlbnQgPSAn4KaF4Kas4Ka44KeN4Kal4Ka+4Kao4KeH' +
    '4KawIOCmheCmqOCngeCmruCmpOCmvyDgpqrgpr7gppPgpq/gprzgpr4g4Kav4Ka+4Kav4Ka84Kao4Ka/LCDgprjgpq7gprjgp43g' +
    'pq/gpr4g4Kao4KeH4KaHIOKAlCDgpqjgpr/gpprgp4cg4Kac4KeH4Kay4Ka+IOCmrOCnh+Cmm+CnhyDgpqjgpr/gpq/gprzgp4cg' +
    '4KaW4KeB4KaB4Kac4KeB4Kao4KWkJzsKICAgIH0KICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5maWx0ZXJzJykuc2Nyb2xs' +
    'SW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcsIGJsb2NrOiAnY2VudGVyJyB9KTsKICAgIHNldFRpbWVvdXQoKCkgPT4gJCgn' +
    'I2Rpc3RyaWN0RmlsdGVyJykuZm9jdXMoKSwgNDUwKTsKICAgIHJldHVybjsKICB9CiAgbmVhcmJ5TW9kZSA9IHRydWU7CiAgY29u' +
    'c3QgaGludCA9ICQoJyNuZWFyYnlIaW50Jyk7CiAgaWYgKGhpbnQpIGhpbnQuaGlkZGVuID0gdHJ1ZTsKICBzeW5jTmVhcmJ5VWko' +
    'KTsKICByZW5kZXJHcmlkKGxpc3RpbmdzLmxlbmd0aCk7CiAgdG9hc3QoJ+CmhuCmtuCnh+CmquCmvuCmtuCnh+CmsCDgpqrgp4vg' +
    'prjgp43gpp8g4KaG4KaX4KeHIOCmpuCnh+CmluCmvuCmqOCniyDgprngpprgp43gppvgp4cg8J+TjScpOwogIGlmIChzY3JvbGwp' +
    'ICQoJyNhZHMnKS5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJyB9KTsKfQoKLyog4Kaq4Kab4Kao4KeN4Kam4KeH' +
    '4KawIOCmpOCmvuCmsuCmv+CmleCmvjoge2lkLCBwcmljZSAo4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmuOCmruCmr+CmvOCnh+Cm' +
    'sCDgpqbgpr7gpq4pLCBhdH3gpaQg4Kaq4KeB4Kaw4Kao4KeLIOCmtuCngeCmp+CngS1pZAogICDgpqTgpr7gprLgpr/gppXgpr7g' +
    'ppMg4Kaq4Kah4Ka84Ka+IOCmr+CmvuCmr+CmvOClpCDgppfgp4fgprjgp43gpp/gp4cg4KaP4KaHIOCmq+Cni+CmqOCnhyDgpqXg' +
    'pr7gppXgp4c7IOCmsuCml+Cmh+CmqCDgpqXgpr7gppXgprLgp4cg4KaF4KeN4Kav4Ka+4KaV4Ka+4KaJ4Kao4KeN4Kaf4KeHIOCm' +
    'uOCmv+CmmeCnjeCmlSDgprngpq/gprzgpaQgKi8KY29uc3QgZmF2cyA9ICgpID0+IHsKICB0cnkgewogICAgY29uc3QgcmF3ID0g' +
    'SlNPTi5wYXJzZShsb2NhbFN0b3JhZ2UuZ2V0SXRlbSgncGItZmF2cycpIHx8ICdbXScpOwogICAgaWYgKCFBcnJheS5pc0FycmF5' +
    'KHJhdykpIHJldHVybiBbXTsKICAgIHJldHVybiByYXcubWFwKGYgPT4gdHlwZW9mIGYgPT09ICdzdHJpbmcnID8geyBpZDogZiwg' +
    'cHJpY2U6IDAsIGF0OiAwIH0KICAgICAgOiB7IGlkOiBTdHJpbmcoZi5pZCB8fCAnJyksIHByaWNlOiBOdW1iZXIoZi5wcmljZSkg' +
    'fHwgMCwgYXQ6IE51bWJlcihmLmF0KSB8fCAwIH0pCiAgICAgIC5maWx0ZXIoZiA9PiBmLmlkKTsKICB9IGNhdGNoIHsgcmV0dXJu' +
    'IFtdOyB9Cn07CmNvbnN0IHNhdmVGYXZzID0gZiA9PiB7IHRyeSB7IGxvY2FsU3RvcmFnZS5zZXRJdGVtKCdwYi1mYXZzJywgSlNP' +
    'Ti5zdHJpbmdpZnkoZi5zbGljZSgwLCAyMDApKSk7IH0gY2F0Y2gge30gfTsKY29uc3QgaXNGYXYgPSBpZCA9PiBmYXZzKCkuc29t' +
    'ZShmID0+IGYuaWQgPT09IGlkKTsKY29uc3QgZmF2RW50cnkgPSBpZCA9PiBmYXZzKCkuZmluZChmID0+IGYuaWQgPT09IGlkKSB8' +
    'fCBudWxsOwovKiDgpqrgppvgpqjgp43gpqbgp4fgprAg4Ka44Kau4Kav4Ka84KeH4KawIOCmmuCnh+Cmr+CmvOCnhyDgpo/gppbg' +
    'pqgg4Kam4Ka+4KauIOCmleCmriDgprngprLgp4cg4Ka44KeH4KaHIOCmluCmrOCmsCAo4KaG4KaX4KeH4KawIOCmpuCmvuCmriDg' +
    'pqvgp4fgprDgpqQg4Kam4KeH4Kav4Ka8KeClpCAqLwpmdW5jdGlvbiBmYXZQcmljZURyb3AobCkgewogIGNvbnN0IGUgPSBmYXZF' +
    'bnRyeShsLmlkKTsKICByZXR1cm4gZSAmJiBlLnByaWNlID4gMCAmJiBsLnByaWNlID4gMCAmJiBsLnByaWNlIDwgZS5wcmljZSA/' +
    'IGUucHJpY2UgOiAwOwp9CmZ1bmN0aW9uIHRvZ2dsZUZhdihpZCwgcHJpY2UpIHsKICBjb25zdCBmID0gZmF2cygpOwogIGNvbnN0' +
    'IGkgPSBmLmZpbmRJbmRleCh4ID0+IHguaWQgPT09IGlkKTsKICBpZiAoaSA+PSAwKSBmLnNwbGljZShpLCAxKTsKICBlbHNlIGYu' +
    'cHVzaCh7IGlkLCBwcmljZTogTnVtYmVyKHByaWNlKSB8fCAwLCBhdDogRGF0ZS5ub3coKSB9KTsKICBzYXZlRmF2cyhmKTsKICB1' +
    'cGRhdGVGYXZDb3VudCgpOwogIHN5bmNGYXZzVG9TZXJ2ZXIoKTsKICByZXR1cm4gaSA8IDA7Cn0KZnVuY3Rpb24gdXBkYXRlRmF2' +
    'Q291bnQoKSB7CiAgY29uc3QgbiA9IGZhdnMoKS5sZW5ndGg7CiAgY29uc3QgZWwgPSAkKCcjZmF2Q291bnQnKTsKICBlbC5oaWRk' +
    'ZW4gPSBuID09PSAwOwogIGVsLnRleHRDb250ZW50ID0gdG9CbihuKTsKICBjb25zdCBkcm9wcyA9IGxpc3RpbmdzLmZpbHRlcihs' +
    'ID0+IGZhdlByaWNlRHJvcChsKSkubGVuZ3RoOwogIGNvbnN0IGRyb3BFbCA9ICQoJyNmYXZEcm9wJyk7CiAgaWYgKGRyb3BFbCkg' +
    'ewogICAgZHJvcEVsLmhpZGRlbiA9IGRyb3BzID09PSAwOwogICAgZHJvcEVsLnRleHRDb250ZW50ID0gZHJvcHMgPyAn4oaTJyAr' +
    'IHRvQm4oZHJvcHMpIDogJyc7CiAgICBkcm9wRWwudGl0bGUgPSBkcm9wcyA/IHRvQm4oZHJvcHMpICsgJ+Cmn+CmvyDgpqrgppvg' +
    'pqjgp43gpqbgp4fgprAg4Kaq4KeL4Ka44KeN4Kaf4KeH4KawIOCmpuCmvuCmriDgppXgpq7gp4fgppvgp4cnIDogJyc7CiAgfQp9' +
    'Ci8qIOCmsuCml+Cmh+CmqCDgpqXgpr7gppXgprLgp4cg4Kaq4Kab4Kao4KeN4KamIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCn' +
    'jeCmn+CnhyDgpqrgpr7gpqDgpr7gpqjgp4sgKGZpcmUtYW5kLWZvcmdldCwg4Kas4KeN4Kav4Kaw4KeN4KalIOCmueCmsuCnhyDg' +
    'pqvgp4vgpqjgp4fgpocg4Kal4Ka+4KaV4KeHKeClpCAqLwpmdW5jdGlvbiBzeW5jRmF2c1RvU2VydmVyKCkgewogIGlmICh0eXBl' +
    'b2YgY3VycmVudFVzZXIgPT09ICd1bmRlZmluZWQnIHx8ICFjdXJyZW50VXNlcikgcmV0dXJuOwogIGFwaSgnL2FwaS9hdXRoL2Zh' +
    'dm9yaXRlcycsIHsgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgZmF2b3JpdGVzOiBmYXZzKCkgfSkgfSku' +
    'Y2F0Y2goKCkgPT4ge30pOwp9Ci8qIOCmsuCml+Cmh+CmqOCnh+CmsCDgpqrgprA6IOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCn' +
    'jeCmn+Cnh+CmsCDgpqrgppvgpqjgp43gpqYg4KaG4KawIOCmj+CmhyDgpqvgp4vgpqjgp4fgprAg4Kaq4Kab4Kao4KeN4KamIOCm' +
    'j+CmleCmuOCmvuCmpeCnhyDgpq7gp4fgprLgpr7gpqjgp4vgpaQgKi8KYXN5bmMgZnVuY3Rpb24gbWVyZ2VGYXZzRnJvbVNlcnZl' +
    'cigpIHsKICBpZiAoIWN1cnJlbnRVc2VyKSByZXR1cm47CiAgdHJ5IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkv' +
    'YXV0aC9mYXZvcml0ZXMnKTsKICAgIGNvbnN0IGJ5SWQgPSBuZXcgTWFwKCk7CiAgICBmb3IgKGNvbnN0IGYgb2YgWy4uLihkYXRh' +
    'LmZhdm9yaXRlcyB8fCBbXSksIC4uLmZhdnMoKV0pIHsKICAgICAgY29uc3QgY3VyID0gYnlJZC5nZXQoZi5pZCk7CiAgICAgIGlm' +
    'ICghY3VyIHx8IChmLmF0ICYmICghY3VyLmF0IHx8IGYuYXQgPCBjdXIuYXQpKSkgYnlJZC5zZXQoZi5pZCwgZik7CiAgICB9CiAg' +
    'ICBzYXZlRmF2cyhbLi4uYnlJZC52YWx1ZXMoKV0pOwogICAgdXBkYXRlRmF2Q291bnQoKTsKICAgIHN5bmNGYXZzVG9TZXJ2ZXIo' +
    'KTsKICAgIGlmIChmYXZPbmx5KSByZW5kZXJHcmlkKGxpc3RpbmdzLmxlbmd0aCk7CiAgfSBjYXRjaCB7IC8qIOCmuOCmv+CmmeCn' +
    'jeCmlSDgpqjgpr4g4Ka54Kay4KeH4KaTIOCmq+Cni+CmqOCnh+CmsCDgpqTgpr7gprLgpr/gppXgpr4g4Kaa4Kay4Kas4KeHICov' +
    'IH0KfQoKbGV0IHRvYXN0VGltZXI7CmZ1bmN0aW9uIHRvYXN0KG1zZykgewogIGNvbnN0IHQgPSAkKCcjdG9hc3QnKTsKICB0LnRl' +
    'eHRDb250ZW50ID0gbXNnOwogIHQuaGlkZGVuID0gZmFsc2U7CiAgY2xlYXJUaW1lb3V0KHRvYXN0VGltZXIpOwogIHRvYXN0VGlt' +
    'ZXIgPSBzZXRUaW1lb3V0KCgpID0+IHsgdC5oaWRkZW4gPSB0cnVlOyB9LCAzNDAwKTsKfQoKYXN5bmMgZnVuY3Rpb24gYXBpKHBh' +
    'dGgsIG9wdGlvbnMgPSB7fSkgewogIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKHBhdGgsIHsgaGVhZGVyczogeyAnQ29udGVudC1U' +
    'eXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nLCAuLi4ob3B0aW9ucy5oZWFkZXJzIHx8IHt9KSB9LCAuLi5vcHRpb25zIH0pOwogIGNv' +
    'bnN0IGRhdGEgPSBhd2FpdCByZXMuanNvbigpLmNhdGNoKCgpID0+ICh7fSkpOwogIGlmICghcmVzLm9rKSB0aHJvdyBuZXcgRXJy' +
    'b3IoZGF0YS5lcnJvciB8fCAn4KaV4Ka/4Kab4KeBIOCmj+CmleCmn+CmviDgpq3gp4HgprIg4Ka54Kav4Ka84KeH4Kab4KeH4KWk' +
    'IOCmhuCmrOCmvuCmsCDgpprgp4fgprfgp43gpp/gpr4g4KaV4Kaw4KeB4Kao4KWkJyk7CiAgcmV0dXJuIGRhdGE7Cn0KCmZ1bmN0' +
    'aW9uIHRpbWVBZ28odHMpIHsKICBjb25zdCBzID0gTWF0aC5tYXgoMCwgKERhdGUubm93KCkgLSBOdW1iZXIodHMgfHwgMCkpIC8g' +
    'MTAwMCk7CiAgaWYgKHMgPCAzNjAwKSByZXR1cm4gcyA8IDEyMCA/ICfgpo/gpofgpq7gpr7gpqTgp43gprAnIDogdG9CbihNYXRo' +
    'LmZsb29yKHMgLyA2MCkpICsgJyDgpq7gpr/gpqjgpr/gpp8g4KaG4KaX4KeHJzsKICBpZiAocyA8IDg2NDAwKSByZXR1cm4gdG9C' +
    'bihNYXRoLmZsb29yKHMgLyAzNjAwKSkgKyAnIOCmmOCmo+CnjeCmn+CmviDgpobgppfgp4cnOwogIGlmIChzIDwgODY0MDAgKiAz' +
    'MCkgcmV0dXJuIHRvQm4oTWF0aC5mbG9vcihzIC8gODY0MDApKSArICcg4Kam4Ka/4KaoIOCmhuCml+Cnhyc7CiAgcmV0dXJuIG5l' +
    'dyBEYXRlKHRzKS50b0xvY2FsZURhdGVTdHJpbmcoJ2JuLUJEJywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdsb25nJywgeWVh' +
    'cjogJ251bWVyaWMnIH0pOwp9CgpmdW5jdGlvbiBmaWxsU2VsZWN0KGVsLCBpdGVtcywgcGxhY2Vob2xkZXIpIHsKICBlbC5pbm5l' +
    'ckhUTUwgPSBgPG9wdGlvbiB2YWx1ZT0iIj4ke2VzYyhwbGFjZWhvbGRlcil9PC9vcHRpb24+YCArIGl0ZW1zLm1hcChpID0+IGA8' +
    'b3B0aW9uIHZhbHVlPSIke2VzYyhpKX0iPiR7ZXNjKGkpfTwvb3B0aW9uPmApLmpvaW4oJycpOwp9CgpmdW5jdGlvbiByZW5kZXJD' +
    'YXRDaGlwcygpIHsKICBjb25zdCB0eXBlQ2F0cyA9IChhY3RpdmVUeXBlICYmIGFjdGl2ZVR5cGUgIT09ICdtYXJrZXQnKQogICAg' +
    'PyAoKG1ldGEudHlwZXMgJiYgbWV0YS50eXBlc1thY3RpdmVUeXBlXSAmJiBtZXRhLnR5cGVzW2FjdGl2ZVR5cGVdLmNhdGVnb3Jp' +
    'ZXMpIHx8IFtdKSA6IG51bGw7CiAgY29uc3QgY2F0cyA9IHR5cGVDYXRzID8gWyfgprjgpqwnLCAuLi50eXBlQ2F0c10gOiBbJ+Cm' +
    'uOCmrCcsIC4uLm1ldGEuY2F0ZWdvcmllc107CiAgJCgnI2NhdENoaXBzJykuaW5uZXJIVE1MID0gY2F0cy5tYXAoYyA9PiB7CiAg' +
    'ICBjb25zdCB2YWwgPSBjID09PSAn4Ka44KasJyA/ICcnIDogYzsKICAgIGNvbnN0IHBob3RvID0gdHlwZUNhdHMgPyBudWxsIDog' +
    'Q0FUX1BIT1RPU1tjXTsKICAgIGNvbnN0IHZpc3VhbCA9IHBob3RvCiAgICAgID8gYDxpbWcgY2xhc3M9ImNhdC1waG90byIgc3Jj' +
    'PSIke3Bob3RvfSIgYWx0PSIiIHdpZHRoPSIyNTYiIGhlaWdodD0iMjA1IiBsb2FkaW5nPSJsYXp5IiBkZWNvZGluZz0iYXN5bmMi' +
    'PmAKICAgICAgOiBjYXRJY29uKGMpOwogICAgY29uc3QgY291bnQgPSAoYWN0aXZlVHlwZSA9PT0gJ3dob2xlc2FsZScgfHwgYWN0' +
    'aXZlVHlwZSA9PT0gJ3JlcXVpcmVtZW50JykgJiYgd2hvbGVzYWxlTWV0YSAmJiBhY3RpdmVUeXBlID09PSAnd2hvbGVzYWxlJwog' +
    'ICAgICA/IChjID09PSAn4Ka44KasJyA/IHdob2xlc2FsZU1ldGEudG90YWwgOiAod2hvbGVzYWxlTWV0YS5jYXRlZ29yeUNvdW50' +
    'c1tjXSB8fCAwKSkgOiBudWxsOwogICAgY29uc3QgY291bnRIdG1sID0gY291bnQgPT0gbnVsbCA/ICcnIDogYDxzcGFuIGNsYXNz' +
    'PSJjYXQtY291bnQiPiR7dG9Cbihjb3VudCl94Kaf4Ka/IOCmruCmvuCmsjwvc3Bhbj5gOwogICAgcmV0dXJuIGA8YnV0dG9uIHR5' +
    'cGU9ImJ1dHRvbiIgY2xhc3M9ImNhdC1jaGlwIiBkYXRhLWNhdD0iJHtlc2ModmFsKX0iIGFyaWEtcHJlc3NlZD0iJHthY3RpdmVD' +
    'YXRlZ29yeSA9PT0gdmFsfSIgYXJpYS1sYWJlbD0iJHtlc2MoYyl9IOCmleCnjeCmr+CmvuCmn+CmvuCml+CmsOCmvyR7Y291bnQg' +
    'PT0gbnVsbCA/ICcnIDogJyDigJQgJyArIHRvQm4oY291bnQpICsgJ+Cmn+CmvyDgpq7gpr7gprInfSI+JHt2aXN1YWx9PHNwYW4g' +
    'Y2xhc3M9ImNhdC1sYWJlbCI+JHtlc2MoYyl9JHtjb3VudEh0bWx9PC9zcGFuPjwvYnV0dG9uPmA7CiAgfSkuam9pbignJyk7CiAg' +
    'ZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmNhdC1jaGlwJykuZm9yRWFjaChjaCA9PiBjaC5hZGRFdmVudExpc3RlbmVyKCdj' +
    'bGljaycsICgpID0+IHsKICAgIGFjdGl2ZUNhdGVnb3J5ID0gY2guZGF0YXNldC5jYXQ7CiAgICByZW5kZXJDYXRDaGlwcygpOwog' +
    'ICAgbG9hZExpc3RpbmdzKCk7CiAgICAkKCcjYWRzJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcsIGJsb2Nr' +
    'OiAnc3RhcnQnIH0pOwogIH0pKTsKfQoKY29uc3QgUE9QVUxBUl9TRUFSQ0hFUyA9IFsn4Kau4KeL4Kas4Ka+4KaH4KayJywn4Ka4' +
    '4KeL4Kar4Ka+Jywn4Kas4Ka+4KaH4KaVJywn4Kar4KeN4Kaw4Ka/4KacJywn4Kaf4Ka/4Kat4Ka/Jywn4KaW4Ka+4KafJywn4Kay' +
    '4KeN4Kav4Ka+4Kaq4Kaf4KaqJywn4Kaa4Ka+4KaV4Kaw4Ka/Jywn4Kah4Ka+4KaV4KeN4Kak4Ka+4KawJywn4Kas4Ka+4Ka44Ka+' +
    'IOCmreCmvuCmoeCmvOCmvicsJ+CmpuCni+CmleCmvuCmqCcsJ+CmsOCmleCnjeCmpOCmpuCmvuCmpOCmvicsJ+CmueCmvuCmsOCm' +
    'vuCmqOCniycsJ+CmquCmvuCmh+CmleCmvuCmsOCmvycsJ+CmruCmv+CmuOCnjeCmpOCnjeCmsOCmvycsJ+Cmh+CmsuCnh+CmleCm' +
    'n+CnjeCmsOCmv+CmtuCmv+Cmr+CmvOCmvuCmqCcsJ+Cmn+Cmv+CmieCmtuCmqCcsJ+CmtuCmv+CmleCnjeCmt+CmlScsJ+Cml+Cm' +
    'vuCmoeCmvOCmvyDgpq3gpr7gpqHgprzgpr4nLCfgppXgp4Pgprfgpr8nLCfgpqfgpr7gpqgnLCd3aG9sZXNhbGUnLCdtb2JpbGUn' +
    'LCdiaWtlJywnam9iJywnZG9jdG9yJywnYmxvb2QnLCd0dWl0aW9uJ107CmZ1bmN0aW9uIGZpbGxTZWFyY2hTdWdnZXN0aW9ucygp' +
    'IHsKICBjb25zdCBlbCA9ICQoJyNzZWFyY2hTdWdnZXN0aW9ucycpOwogIGlmICghZWwpIHJldHVybjsKICBjb25zdCB3b3JkcyA9' +
    'IFsuLi5uZXcgU2V0KFsuLi5QT1BVTEFSX1NFQVJDSEVTLCAuLi5tZXRhLmNhdGVnb3JpZXMsIC4uLm1ldGEuZGlzdHJpY3RzXSld' +
    'OwogIGVsLmlubmVySFRNTCA9IHdvcmRzLm1hcCh3ID0+IGA8b3B0aW9uIHZhbHVlPSIke2VzYyh3KX0iPjwvb3B0aW9uPmApLmpv' +
    'aW4oJycpOwp9Cgphc3luYyBmdW5jdGlvbiBsb2FkTWV0YSgpIHsKICBtZXRhID0gYXdhaXQgYXBpKCcvYXBpL21ldGEnKTsKICBp' +
    'ZiAoIW1ldGEudHlwZXMgfHwgIW1ldGEudHlwZXMubWFya2V0KSB7CiAgICBtZXRhLnR5cGVzID0geyBtYXJrZXQ6IHsgbGFiZWw6' +
    'ICfgpq7gpr7gprDgp43gppXgp4fgpp8nLCBjYXRlZ29yaWVzOiBtZXRhLmNhdGVnb3JpZXMgfSB9OwogIH0KICBmaWxsU2VsZWN0' +
    'KCQoJyNkaXN0cmljdEZpbHRlcicpLCBtZXRhLmRpc3RyaWN0cywgJ+CmuOCmrCDgppzgp4fgprLgpr4nKTsKICBmaWxsU2VsZWN0' +
    'KCQoJyNjb25kaXRpb25JbnB1dCcpLCBtZXRhLmNvbmRpdGlvbnMsICfgpqzgp4fgppvgp4cg4Kao4Ka/4KaoJyk7CiAgZmlsbFNl' +
    'bGVjdCgkKCcjZGlzdHJpY3RJbnB1dCcpLCBtZXRhLmRpc3RyaWN0cywgJ+CmrOCnh+Cmm+CnhyDgpqjgpr/gpqgnKTsKICBmaWxs' +
    'U2VhcmNoU3VnZ2VzdGlvbnMoKTsKICBmaWxsU2VsZWN0KCQoJyNxYVRvcGljRmlsdGVyJyksIG1ldGEucWFUb3BpY3MgfHwgW10s' +
    'ICfgprjgpqwg4Kas4Ka/4Ka34Kav4Ka8Jyk7CiAgZmlsbFNlbGVjdCgkKCcjcWFUb3BpY0lucHV0JyksIG1ldGEucWFUb3BpY3Mg' +
    'fHwgW10sICfgpqzgp4fgppvgp4cg4Kao4Ka/4KaoJyk7CiAgZmlsbFNlbGVjdCgkKCcjcWFEaXN0cmljdElucHV0JyksIG1ldGEu' +
    'ZGlzdHJpY3RzLCAn4Kac4KeH4Kay4Ka+IOCmrOCnh+Cmm+CnhyDgpqjgpr/gpqggKOCmkOCmmuCnjeCmm+Cmv+CmlSknKTsKICBy' +
    'ZW5kZXJDYXRDaGlwcygpOwogIHJlbmRlclR5cGVHcmlkKCk7CiAgYXBwbHlQb3N0VHlwZShwb3N0VHlwZSk7CiAgc3luY1R5cGVV' +
    'aSgpOwp9CgpmdW5jdGlvbiBza2VsZXRvbigpIHsKICAkKCcjZ3JpZCcpLmlubmVySFRNTCA9IEFycmF5LmZyb20oeyBsZW5ndGg6' +
    'IDYgfSwgKCkgPT4KICAgICc8ZGl2IGNsYXNzPSJza2VsZXRvbiIgYXJpYS1oaWRkZW49InRydWUiPjxkaXYgY2xhc3M9InNrLWlt' +
    'ZyI+PC9kaXY+PGRpdiBjbGFzcz0ic2stbGluZSI+PC9kaXY+PGRpdiBjbGFzcz0ic2stbGluZSIgc3R5bGU9IndpZHRoOjU1JSI+' +
    'PC9kaXY+PC9kaXY+Jykuam9pbignJyk7Cn0KCi8qIC0tLS0tLS0tLS0g4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/OiDgpqzgpr/gppXg' +
    'p43gprDgp4fgpqTgpr4g4Kak4Ka+4Kay4Ka/4KaV4Ka+IOCmkyDgpqbgp4vgppXgpr7gpqgg4Kat4Ka/4KaJIC0tLS0tLS0tLS0g' +
    'Ki8KYXN5bmMgZnVuY3Rpb24gbG9hZFdob2xlc2FsZU1ldGEoKSB7CiAgdHJ5IHsKICAgIHdob2xlc2FsZU1ldGEgPSBhd2FpdCBh' +
    'cGkoJy9hcGkvd2hvbGVzYWxlJyk7CiAgfSBjYXRjaCB7IHdob2xlc2FsZU1ldGEgPSBudWxsOyB9CiAgcmVuZGVyV2hvbGVzYWxl' +
    'RGlyZWN0b3J5KCk7CiAgaWYgKGFjdGl2ZVR5cGUgPT09ICd3aG9sZXNhbGUnIHx8IGFjdGl2ZVR5cGUgPT09ICdyZXF1aXJlbWVu' +
    'dCcpIHJlbmRlckNhdENoaXBzKCk7Cn0KZnVuY3Rpb24gcmVuZGVyV2hvbGVzYWxlRGlyZWN0b3J5KCkgewogIGNvbnN0IHNlY3Rp' +
    'b24gPSAkKCcjd2hvbGVzYWxlU2VjdGlvbicpOwogIGlmICghc2VjdGlvbikgcmV0dXJuOwogIGNvbnN0IHNob3cgPSBhY3RpdmVU' +
    'eXBlID09PSAnd2hvbGVzYWxlJyB8fCBhY3RpdmVUeXBlID09PSAncmVxdWlyZW1lbnQnOwogIHNlY3Rpb24uaGlkZGVuID0gIXNo' +
    'b3c7CiAgaWYgKCFzaG93KSByZXR1cm47CiAgaWYgKGFjdGl2ZVR5cGUgPT09ICdyZXF1aXJlbWVudCcpIHdzVGFiID0gJ3JlcXVp' +
    'cmVtZW50JzsKICBlbHNlIGlmICh3c1RhYiA9PT0gJ3JlcXVpcmVtZW50Jykgd3NUYWIgPSAnd2hvbGVzYWxlJzsKICBkb2N1bWVu' +
    'dC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS13cy10YWJdJykuZm9yRWFjaChiID0+IHsKICAgIGNvbnN0IG9uID0gYi5kYXRhc2V0' +
    'LndzVGFiID09PSB3c1RhYjsKICAgIGIuc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgU3RyaW5nKG9uKSk7CiAgICBiLmNs' +
    'YXNzTGlzdC50b2dnbGUoJ2lzLW9uJywgb24pOwogIH0pOwogIGNvbnN0IHNlbGxlcnMgPSAod2hvbGVzYWxlTWV0YSAmJiB3aG9s' +
    'ZXNhbGVNZXRhLnNlbGxlcnMpIHx8IFtdOwogIGNvbnN0IHRvdGFsID0gd2hvbGVzYWxlTWV0YSA/IHdob2xlc2FsZU1ldGEudG90' +
    'YWwgOiAwOwogIGNvbnN0IHJlcVRvdGFsID0gd2hvbGVzYWxlTWV0YSA/ICh3aG9sZXNhbGVNZXRhLnJlcXVpcmVtZW50VG90YWwg' +
    'fHwgMCkgOiAwOwogIGNvbnN0IHN0YXRzID0gJCgnI3dzU3RhdHMnKTsKICBpZiAoc3RhdHMpIHN0YXRzLmlubmVySFRNTCA9CiAg' +
    'ICBgPHNwYW4+PHN0cm9uZz4ke3RvQm4odG90YWwpfTwvc3Ryb25nPiDgpqrgpr7gpofgppXgpr7gprDgpr8g4Kau4Ka+4KayPC9z' +
    'cGFuPmAgKwogICAgYDxzcGFuPjxzdHJvbmc+JHt0b0JuKHNlbGxlcnMubGVuZ3RoKX08L3N0cm9uZz4g4Kas4Ka/4KaV4KeN4Kaw' +
    '4KeH4Kak4Ka+PC9zcGFuPmAgKwogICAgYDxzcGFuPjxzdHJvbmc+JHt0b0JuKHJlcVRvdGFsKX08L3N0cm9uZz4g4KaV4KeN4Kaw' +
    '4KeH4Kak4Ka+4KawIOCmmuCmvuCmueCmv+CmpuCmvjwvc3Bhbj5gOwogIGNvbnN0IGNhdHNXcmFwID0gJCgnI3dzQ2F0cycpOwog' +
    'IGlmIChjYXRzV3JhcCkgewogICAgY29uc3QgY2F0cyA9IChtZXRhLnR5cGVzICYmIG1ldGEudHlwZXMud2hvbGVzYWxlICYmIG1l' +
    'dGEudHlwZXMud2hvbGVzYWxlLmNhdGVnb3JpZXMpIHx8IFtdOwogICAgY2F0c1dyYXAuaW5uZXJIVE1MID0gY2F0cy5tYXAoYyA9' +
    'PiB7CiAgICAgIGNvbnN0IG4gPSB3aG9sZXNhbGVNZXRhICYmIHdob2xlc2FsZU1ldGEuY2F0ZWdvcnlDb3VudHMgPyAod2hvbGVz' +
    'YWxlTWV0YS5jYXRlZ29yeUNvdW50c1tjXSB8fCAwKSA6IDA7CiAgICAgIHJldHVybiBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNs' +
    'YXNzPSJ3cy1jYXQke2FjdGl2ZUNhdGVnb3J5ID09PSBjID8gJyBpcy1vbicgOiAnJ30iIGRhdGEtd3MtY2F0PSIke2VzYyhjKX0i' +
    'IGFyaWEtcHJlc3NlZD0iJHthY3RpdmVDYXRlZ29yeSA9PT0gY30iPgogICAgICAgIDxzcGFuIGNsYXNzPSJ3cy1jYXQtaWNvbiI+' +
    'JHtjYXRJY29uKGMpfTwvc3Bhbj4KICAgICAgICA8c3BhbiBjbGFzcz0id3MtY2F0LW5hbWUiPiR7ZXNjKGMpfTwvc3Bhbj4KICAg' +
    'ICAgICA8c3BhbiBjbGFzcz0id3MtY2F0LWNvdW50Ij4ke3RvQm4obil94Kaf4Ka/IOCmruCmvuCmsjwvc3Bhbj48L2J1dHRvbj5g' +
    'OwogICAgfSkuam9pbignJyk7CiAgICBjYXRzV3JhcC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS13cy1jYXRdJykuZm9yRWFjaChi' +
    'ID0+IGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICAgIGFjdGl2ZUNhdGVnb3J5ID0gYWN0aXZlQ2F0ZWdv' +
    'cnkgPT09IGIuZGF0YXNldC53c0NhdCA/ICcnIDogYi5kYXRhc2V0LndzQ2F0OwogICAgICByZW5kZXJDYXRDaGlwcygpOyByZW5k' +
    'ZXJXaG9sZXNhbGVEaXJlY3RvcnkoKTsgbG9hZExpc3RpbmdzKCk7CiAgICAgICQoJyNhZHMnKS5zY3JvbGxJbnRvVmlldyh7IGJl' +
    'aGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICdzdGFydCcgfSk7CiAgICB9KSk7CiAgfQogIGNvbnN0IHNlbGxlcnNXcmFwID0gJCgn' +
    'I3dzU2VsbGVyc1dyYXAnKTsKICBpZiAoc2VsbGVyc1dyYXApIHNlbGxlcnNXcmFwLmhpZGRlbiA9IHdzVGFiID09PSAncmVxdWly' +
    'ZW1lbnQnOwogIGNvbnN0IHdyYXAgPSAkKCcjd2hvbGVzYWxlU2VsbGVycycpOwogIGlmICghc2VsbGVycy5sZW5ndGgpIHsKICAg' +
    'IHdyYXAuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9InR5cGUtZW1wdHkiPjxwPuCmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4Kaq' +
    '4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviBwb3N0IOCmleCmsOCnh+CmqOCmv+ClpCDgpobgpqrg' +
    'pqjgpr8g4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviDgprngprLgp4cg4Kaq4KeN4Kaw4Kal' +
    '4KauIOCmquCni+CmuOCnjeCmn+Cmn+CmviDgpobgpqrgpqjgpr/gpocg4KaV4Kaw4KeB4KaoIOKAlCDgpobgpqrgpqjgpr7gprAg' +
    '4Kam4KeL4KaV4Ka+4KaoIOCmj+CmluCmvuCmqOCnhyDgpqbgp4fgppbgpr4g4Kav4Ka+4Kas4KeHITwvcD4KICAgICAgPGJ1dHRv' +
    'biBjbGFzcz0iYnRuIGJ0bi1ncmVlbiIgdHlwZT0iYnV0dG9uIiBkYXRhLW9wZW4tcG9zdCBkYXRhLXBvc3QtdHlwZT0id2hvbGVz' +
    'YWxlIj4rIOCmquCmvuCmh+CmleCmvuCmsOCmvyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoIOKAlCDgpqvgp43gprDgpr88' +
    'L2J1dHRvbj48L2Rpdj5gOwogICAgcmV0dXJuOwogIH0KICB3cmFwLmlubmVySFRNTCA9IHNlbGxlcnMubWFwKHMgPT4gYDxidXR0' +
    'b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0ic2VsbGVyLWNhcmQiIGRhdGEtc2hvcC1rZXk9IiR7ZXNjKHMua2V5KX0iCiAgICAgIGFy' +
    'aWEtbGFiZWw9IiR7ZXNjKHMub3JnKX0g4oCUIOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmvuCmsCDgprjgpqwg4Kau4Ka+4KayIOCm' +
    'puCnh+CmluCngeCmqCI+CiAgICA8c3BhbiBjbGFzcz0ic2VsbGVyLWF2YXRhciIgYXJpYS1oaWRkZW49InRydWUiPiR7ZXNjKFN0' +
    'cmluZyhzLm9yZyB8fCAn4KamJykudHJpbSgpLmNoYXJBdCgwKSB8fCAn4KamJyl9PC9zcGFuPgogICAgPHNwYW4gY2xhc3M9InNl' +
    'bGxlci1tYWluIj4KICAgICAgPHNwYW4gY2xhc3M9InNlbGxlci1jYXJkLXRvcCI+PHN0cm9uZz4ke2VzYyhzLm9yZyl9PC9zdHJv' +
    'bmc+CiAgICAgICR7cy52ZXJpZmllZFNlbGxlciA/ICc8c3BhbiBjbGFzcz0iYmFkZ2UgdmVyaWZpZWQiIHN0eWxlPSJwb3NpdGlv' +
    'bjpzdGF0aWMiPuKckyDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4Ka+IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmvjwvc3Bhbj4nIDog' +
    'Jyd9PC9zcGFuPgogICAgICA8c3BhbiBjbGFzcz0ibWV0YSI+8J+TjSAke2VzYyhzLmFyZWEpfSwgJHtlc2Mocy5kaXN0cmljdCl9' +
    'IMK3ICR7dG9CbihzLml0ZW1Db3VudCl94Kaf4Ka/IOCmruCmvuCmsiR7cy5jYXRlZ29yaWVzICYmIHMuY2F0ZWdvcmllcy5sZW5n' +
    'dGggPyAnIMK3ICcgKyBlc2Mocy5jYXRlZ29yaWVzLmpvaW4oJywgJykpIDogJyd9PC9zcGFuPgogICAgICA8c3BhbiBjbGFzcz0i' +
    'c2VsbGVyLWN0YSI+4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+4KawIOCmuOCmrCDgpq7gpr7gprIg4Kam4KeH4KaW4KeB4KaoIOKA' +
    'ujwvc3Bhbj4KICAgIDwvc3Bhbj4KICA8L2J1dHRvbj5gKS5qb2luKCcnKTsKICB3cmFwLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRh' +
    'LXNob3Ata2V5XScpLmZvckVhY2goYiA9PgogICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5TaG9wKHsg' +
    'a2V5OiBiLmRhdGFzZXQuc2hvcEtleSB9KSkpOwp9CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXdzLXRhYl0nKS5m' +
    'b3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICBjb25zdCB0YWIgPSBiLmRhdGFzZXQud3NU' +
    'YWI7CiAgaWYgKHRhYiA9PT0gJ3JlcXVpcmVtZW50JykgeyB3c1RhYiA9ICdyZXF1aXJlbWVudCc7IGFjdGl2ZUNhdGVnb3J5ID0g' +
    'Jyc7IHNldFR5cGUoJ3JlcXVpcmVtZW50JywgdHJ1ZSk7IHJldHVybjsgfQogIHdzVGFiID0gdGFiOwogIGlmIChhY3RpdmVUeXBl' +
    'ICE9PSAnd2hvbGVzYWxlJykgeyBhY3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBlKCd3aG9sZXNhbGUnLCBmYWxzZSk7IH0KICBy' +
    'ZW5kZXJXaG9sZXNhbGVEaXJlY3RvcnkoKTsKICBjb25zdCB0YXJnZXQgPSB0YWIgPT09ICdzZWxsZXJzJyA/ICQoJyN3c1NlbGxl' +
    'cnNXcmFwJykgOiAkKCcjYWRzJyk7CiAgaWYgKHRhcmdldCkgdGFyZ2V0LnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9v' +
    'dGgnLCBibG9jazogJ3N0YXJ0JyB9KTsKfSkpOwphc3luYyBmdW5jdGlvbiBvcGVuU2hvcChyZWYpIHsKICBsZXQgZGF0YTsKICB0' +
    'cnkgewogICAgY29uc3QgcXMgPSByZWYua2V5ID8gJ2tleT0nICsgZW5jb2RlVVJJQ29tcG9uZW50KHJlZi5rZXkpIDogJ2Zyb209' +
    'JyArIGVuY29kZVVSSUNvbXBvbmVudChyZWYuZnJvbSk7CiAgICBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3dob2xlc2FsZS9zaG9w' +
    'PycgKyBxcyk7CiAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyByZXR1cm47IH0KICBjb25zdCBzID0gZGF0YS5zaG9w' +
    'OwogIGNvbnN0IG1vYmlsZSA9IFN0cmluZyhzLm1vYmlsZSB8fCAnJyk7CiAgY29uc3QgaW50bCA9ICcrODgwJyArIG1vYmlsZS5z' +
    'bGljZSgxKTsKICBjb25zdCB3YVRleHQgPSAn4KaG4Ka44Ka44Ka+4Kay4Ka+4Kau4KeBIOCmhuCmsuCmvuCmh+CmleCngeCmriwg' +
    'QXBuYXIgU2hlYmEt4Kak4KeHIOCmhuCmquCmqOCmvuCmsCDgpqbgp4vgppXgpr7gpqgg4oCYJyArIHMub3JnICsgJ+KAmS3gpo/g' +
    'prAg4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmruCmvuCmsiDgpqbgp4fgppbgprLgpr7gpq7gpaQg4Kam4Ka+4KauIOCmnOCmvuCm' +
    'qOCmpOCnhyDgpprgpr7gpofgpaQnOwogICQoJyNkZXRhaWxCb2R5JykuaW5uZXJIVE1MID0gYAogICAgPGRpdiBjbGFzcz0ic2hv' +
    'cC1oZWFkIj4KICAgICAgPHNwYW4gY2xhc3M9InNlbGxlci1hdmF0YXIgc2VsbGVyLWF2YXRhci1iaWciIGFyaWEtaGlkZGVuPSJ0' +
    'cnVlIj4ke2VzYyhTdHJpbmcocy5vcmcgfHwgJ+CmpicpLnRyaW0oKS5jaGFyQXQoMCkgfHwgJ+CmpicpfTwvc3Bhbj4KICAgICAg' +
    'PGRpdj4KICAgICAgICA8cD48c3BhbiBjbGFzcz0idHlwZS1waWxsIj7wn4+qIOCmquCmvuCmh+CmleCmvuCmsOCmvyDgpqzgpr/g' +
    'ppXgp43gprDgp4fgpqTgpr48L3NwYW4+JHtzLnZlcmlmaWVkU2VsbGVyID8gJyA8c3BhbiBjbGFzcz0iYmFkZ2UgdmVyaWZpZWQi' +
    'IHN0eWxlPSJwb3NpdGlvbjpzdGF0aWMiPuKckyDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4Ka+IOCmrOCmv+CmleCnjeCmsOCnh+Cm' +
    'pOCmvjwvc3Bhbj4nIDogJyd9PC9wPgogICAgICAgIDxoMiBjbGFzcz0iZGV0YWlsLXRpdGxlIj4ke2VzYyhzLm9yZyl9PC9oMj4K' +
    'ICAgICAgICA8ZGl2IGNsYXNzPSJtZXRhIj7wn5ONICR7ZXNjKHMuYXJlYSl9LCAke2VzYyhzLmRpc3RyaWN0KX0gwrcgJHt0b0Ju' +
    'KHMuaXRlbUNvdW50KX3gpp/gpr8g4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmruCmvuCmsjwvZGl2PgogICAgICA8L2Rpdj4KICAg' +
    'IDwvZGl2PgogICAgPGRpdiBjbGFzcz0iY29udGFjdC1yb3ciPgogICAgICA8YSBjbGFzcz0iYnRuIGJ0bi1ncmVlbiIgaHJlZj0i' +
    'dGVsOiR7ZXNjKGludGwpfSI+8J+TniDgppXgprIg4KaV4Kaw4KeB4KaoPC9hPgogICAgICA8YSBjbGFzcz0iYnRuIGJ0bi13YSIg' +
    'dGFyZ2V0PSJfYmxhbmsiIHJlbD0ibm9vcGVuZXIiIGhyZWY9Imh0dHBzOi8vd2EubWUvJHtlc2MoaW50bC5zbGljZSgxKSl9P3Rl' +
    'eHQ9JHtlbmNvZGVVUklDb21wb25lbnQod2FUZXh0KX0iPvCfkqwg4Ka54KeL4Kav4Ka84Ka+4Kaf4Ka44KaF4KeN4Kav4Ka+4Kaq' +
    'PC9hPgogICAgPC9kaXY+CiAgICA8cCBjbGFzcz0iaGludCI+4pqg77iPIOCmheCml+CnjeCmsOCmv+CmriDgpp/gpr7gppXgpr4g' +
    '4Kaq4Ka+4Kag4Ka+4Kao4KeL4KawIOCmhuCml+CnhyDgpqzgpr/gppXgp43gprDgp4fgpqTgpr4g4KaTIOCmruCmvuCmsiDgpq/g' +
    'pr7gpprgpr7gpocg4KaV4Kaw4KeB4Kao4KWkIOCmuOCmruCnjeCmreCmrCDgprngprLgp4cg4Kam4KeL4KaV4Ka+4KaoL+Cml+Cn' +
    'i+CmoeCmvuCmieCmqOCnhyDgppfgpr/gpq/gprzgp4cg4Kau4Ka+4KayIOCmpuCnh+CmluCnhywg4KaV4KeN4Kav4Ka+4Ka2IOCm' +
    'heCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr/gpqTgp4cg4Kao4Ka/4Kao4KWkPC9wPgogICAgPGgzPuCmj+CmhyDgpqzgpr/g' +
    'ppXgp43gprDgp4fgpqTgpr7gprAg4Ka44KasIOCmruCmvuCmsiAoJHt0b0JuKGRhdGEubGlzdGluZ3MubGVuZ3RoKX3gpp/gpr8p' +
    'PC9oMz4KICAgIDxkaXYgY2xhc3M9InNpbWlsYXItZ3JpZCIgaWQ9InNob3BHcmlkIj4ke2RhdGEubGlzdGluZ3MubWFwKGNhcmRI' +
    'dG1sKS5qb2luKCcnKX08L2Rpdj5gOwogIG9wZW5Nb2RhbCgnI2RldGFpbE1vZGFsJyk7CiAgJCgnI2RldGFpbE1vZGFsJykuc2Ny' +
    'b2xsVG9wID0gMDsKICBjb25zdCBncmlkID0gJCgnI3Nob3BHcmlkJyk7CiAgaWYgKGdyaWQpIGJpbmRDYXJkcyhncmlkKTsKfQoK' +
    'YXN5bmMgZnVuY3Rpb24gbG9hZExpc3RpbmdzKCkgewogIGNvbnN0IHNlcSA9ICsrbG9hZFNlcTsKICAkKCcjbG9hZEVycm9yJyku' +
    'aGlkZGVuID0gdHJ1ZTsKICBpZiAoIWxpc3RpbmdzLmxlbmd0aCkgc2tlbGV0b24oKTsKICBjb25zdCBwYXJhbXMgPSBuZXcgVVJM' +
    'U2VhcmNoUGFyYW1zKHsKICAgIHE6ICQoJyNxJykudmFsdWUudHJpbSgpLAogICAgdHlwZTogYWN0aXZlVHlwZSwKICAgIGNhdGVn' +
    'b3J5OiBhY3RpdmVDYXRlZ29yeSwKICAgIGRpc3RyaWN0OiAkKCcjZGlzdHJpY3RGaWx0ZXInKS52YWx1ZSwKICAgIHNvcnQ6ICQo' +
    'JyNzb3J0RmlsdGVyJykudmFsdWUgPT09ICduZWFyJyA/ICduZXcnIDogJCgnI3NvcnRGaWx0ZXInKS52YWx1ZSwKICAgIG1pbjog' +
    'dG9FbigkKCcjcHJpY2VNaW4nKS52YWx1ZSkucmVwbGFjZSgvW15cZF0vZywgJycpLAogICAgbWF4OiB0b0VuKCQoJyNwcmljZU1h' +
    'eCcpLnZhbHVlKS5yZXBsYWNlKC9bXlxkXS9nLCAnJykKICB9KTsKICBpZiAoYWN0aXZlVHlwZSA9PT0gJ3dob2xlc2FsZScgfHwg' +
    'YWN0aXZlVHlwZSA9PT0gJ3JlcXVpcmVtZW50JykgbG9hZFdob2xlc2FsZU1ldGEoKTsKICB0cnkgewogICAgY29uc3QgZGF0YSA9' +
    'IGF3YWl0IGFwaSgnL2FwaS9saXN0aW5ncz8nICsgcGFyYW1zKTsKICAgIGlmIChzZXEgIT09IGxvYWRTZXEpIHJldHVybjsgLy8g' +
    '4Kaq4KeB4Kaw4Kao4KeLIOCmieCmpOCnjeCmpOCmsCDgpqzgpr7gpqYKICAgIGxpc3RpbmdzID0gZGF0YS5saXN0aW5nczsKICAg' +
    'IHVwZGF0ZUZhdkNvdW50KCk7CiAgICByZW5kZXJHcmlkKGRhdGEudG90YWwpOwogIH0gY2F0Y2ggKGUpIHsKICAgIGlmIChzZXEg' +
    'IT09IGxvYWRTZXEpIHJldHVybjsKICAgICQoJyNncmlkJykuaW5uZXJIVE1MID0gJyc7CiAgICAkKCcjZW1wdHknKS5oaWRkZW4g' +
    'PSB0cnVlOwogICAgJCgnI2xvYWRFcnJvcicpLmhpZGRlbiA9IGZhbHNlOwogICAgJCgnI3Jlc3VsdEluZm8nKS50ZXh0Q29udGVu' +
    'dCA9ICcnOwogIH0KfQoKZnVuY3Rpb24gcHJpY2VMaW5lKGwpIHsKICBjb25zdCB0ID0gdHlwZU9mKGwpOwogIGlmICh0ID09PSAn' +
    'am9iJykgewogICAgaWYgKGwucHJpY2UgJiYgbC5zYWxhcnlNYXggJiYgbC5zYWxhcnlNYXggPiBsLnByaWNlKSByZXR1cm4gYOCm' +
    'rOCnh+CmpOCmqCAke3Rha2EobC5wcmljZSl9IOKAkyAke3Rha2EobC5zYWxhcnlNYXgpfWA7CiAgICBpZiAobC5wcmljZSkgcmV0' +
    'dXJuIGDgpqzgp4fgpqTgpqggJHt0YWthKGwucHJpY2UpfWA7CiAgICBpZiAobC5zYWxhcnlNYXgpIHJldHVybiBg4Kas4KeH4Kak' +
    '4KaoICR7dGFrYShsLnNhbGFyeU1heCl9IOCmquCmsOCnjeCmr+CmqOCnjeCmpGA7CiAgICByZXR1cm4gJ+CmrOCnh+CmpOCmqCDg' +
    'pobgprLgp4vgpprgpqjgpr4g4Ka44Ka+4Kaq4KeH4KaV4KeN4Ka34KeHJzsKICB9CiAgaWYgKHQgPT09ICdkb2N0b3InKSByZXR1' +
    'cm4gbC5wcmljZSA/IGDgpqvgpr8gJHt0YWthKGwucHJpY2UpfWAgOiAn4Kar4Ka/IOCmnOCmvuCmqOCmpOCnhyDgppXgprIg4KaV' +
    '4Kaw4KeB4KaoJzsKICBpZiAodCA9PT0gJ2J1c2luZXNzJykgcmV0dXJuIGVzYyhsLmNhdGVnb3J5IHx8ICfgpqbgp4vgppXgpr7g' +
    'pqgv4Kas4KeN4Kav4Kas4Ka44Ka+Jyk7CiAgaWYgKHQgPT09ICdyZW50JykgcmV0dXJuIGAke3Rha2EobC5wcmljZSl9PHNwYW4g' +
    'Y2xhc3M9Im1ldGEiPi/gpq7gpr7gprg8L3NwYW4+YDsKICBpZiAodCA9PT0gJ2Jsb29kJykgcmV0dXJuIGDwn6m4ICR7ZXNjKGwu' +
    'Ymxvb2RHcm91cCB8fCBsLmNhdGVnb3J5IHx8ICcnKX0g4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+YDsKICBpZiAodCA9PT0gJ2xv' +
    'c3Rmb3VuZCcpIHJldHVybiBsLmNhdGVnb3J5ID09PSAn4Kaq4KeH4Kav4Ka84KeH4Kab4Ka/JyA/ICfinIUg4Kaq4KeH4Kav4Ka8' +
    '4KeH4Kab4Ka/JyA6ICfwn5SNIOCmueCmvuCmsOCmv+Cmr+CmvOCnh+Cmm+Cnhyc7CiAgaWYgKHQgPT09ICd3aG9sZXNhbGUnKSBy' +
    'ZXR1cm4gYOCmquCmvuCmh+CmleCmvuCmsOCmvyAke3Rha2EobC5wcmljZSl9YDsKICBpZiAodCA9PT0gJ3JlcXVpcmVtZW50Jykg' +
    'cmV0dXJuIGwud2FudFF0eSA/IGDgprLgpr7gppfgpqzgp4cgJHt0b0JuKGwud2FudFF0eSl9IOCmquCmv+CmuGAgOiAn4Kau4Ka+' +
    '4KayIOCmsuCmvuCml+CmrOCnhyc7CiAgaWYgKHQgPT09ICdtaXN0cmknKSByZXR1cm4gbC5wcmljZSA/IGDgpq7gppzgp4HgprDg' +
    'pr8gJHt0YWthKGwucHJpY2UpfSDgpqXgp4fgppXgp4dgIDogJ+CmruCmnOCngeCmsOCmvyDgpobgprLgp4vgpprgpqjgpr4g4Ka4' +
    '4Ka+4Kaq4KeH4KaV4KeN4Ka34KeHJzsKICBpZiAodCA9PT0gJ3R1aXRpb24nKSByZXR1cm4gbC5wcmljZSA/IGDgpq7gpr7gprjg' +
    'pr/gppUg4Kar4Ka/ICR7dGFrYShsLnByaWNlKX1gIDogJ+Cmq+CmvyDgpobgprLgp4vgpprgpqjgpr4g4Ka44Ka+4Kaq4KeH4KaV' +
    '4KeN4Ka34KeHJzsKICBpZiAodCA9PT0gJ2NhcnJlbnQnKSByZXR1cm4gYCR7dGFrYShsLnByaWNlKX08c3BhbiBjbGFzcz0ibWV0' +
    'YSI+JHtsLmV4dHJhID8gJyAnICsgZXNjKGwuZXh0cmEpIDogJyd9PC9zcGFuPmA7CiAgaWYgKHQgPT09ICdhZ3JpJykgcmV0dXJu' +
    'IGAke3Rha2EobC5wcmljZSl9JHtsLmV4dHJhID8gJzxzcGFuIGNsYXNzPSJtZXRhIj4gwrcgJyArIGVzYyhsLmV4dHJhKSArICc8' +
    'L3NwYW4+JyA6ICcnfWA7CiAgcmV0dXJuIHRha2EobC5wcmljZSk7Cn0KZnVuY3Rpb24gY2FyZEh0bWwobCkgewogIGNvbnN0IHQg' +
    'PSB0eXBlT2YobCk7CiAgY29uc3QgcGhvdG8gPSBsLnBob3RvcyAmJiBsLnBob3Rvc1swXQogICAgPyBgPGltZyBjbGFzcz0icGgi' +
    'IHNyYz0iJHtlc2MobC5waG90b3NbMF0pfSIgYWx0PSIke2VzYyhsLnRpdGxlKX0iIGxvYWRpbmc9ImxhenkiPmAKICAgIDogYDxk' +
    'aXYgY2xhc3M9Im5vLXBob3RvIj4ke25vUGhvdG9Tdmd9PHNwYW4+JHtlc2MoVFlQRV9MQUJFTFNbdF0pfTwvc3Bhbj48L2Rpdj5g' +
    'OwogIGNvbnN0IHByaWNlRHJvcHBlZCA9IHQgPT09ICdtYXJrZXQnICYmIGwucHJldmlvdXNQcmljZSAmJiBsLnByZXZpb3VzUHJp' +
    'Y2UgPiBsLnByaWNlICYmIGwuc3RhdHVzICE9PSAnc29sZCcgJiYgbC5zdGF0dXMgIT09ICdleHBpcmVkJzsKICBjb25zdCBiYWRn' +
    'ZXMgPSBbCiAgICBsLnN0YXR1cyA9PT0gJ3NvbGQnID8gYDxzcGFuIGNsYXNzPSJiYWRnZSBzb2xkIj4ke2VzYyhTT0xEX0xBQkVM' +
    'U1t0XSl9PC9zcGFuPmAgOiAnJywKICAgIGwuc3RhdHVzID09PSAnZXhwaXJlZCcgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIGV4cGly' +
    'ZWQiPuCmruCnh+Cmr+CmvOCmvuCmpiDgprbgp4fgprc8L3NwYW4+JyA6ICcnLAogICAgbC5mZWF0dXJlZCAmJiBsLnN0YXR1cyA9' +
    'PT0gJ2FjdGl2ZScgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIj7imIUg4Ka44KeH4Kaw4Ka+IOCmrOCmv+CmnOCnjeCmnuCmvuCmquCm' +
    'qDwvc3Bhbj4nIDogJycsCiAgICBwcmljZURyb3BwZWQgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIGRyb3AiPuKGkyDgpqbgpr7gpq4g' +
    '4KaV4Kau4KeH4Kab4KeHPC9zcGFuPicgOiAnJywKICAgIGZhdlByaWNlRHJvcChsKSA/IGA8c3BhbiBjbGFzcz0iYmFkZ2UgZHJv' +
    'cCI+4oaTIOCmpuCmvuCmriDgppXgpq7gp4fgppvgp4c6IOCmhuCml+Cnh+CmsCAke3Rha2EoZmF2UHJpY2VEcm9wKGwpKX0g4oaS' +
    'IOCmj+CmluCmqCAke3Rha2EobC5wcmljZSl9PC9zcGFuPmAgOiAnJywKICAgIHQgPT09ICd3aG9sZXNhbGUnICYmIGwudmVyaWZp' +
    'ZWRTZWxsZXIgPyAnPHNwYW4gY2xhc3M9ImJhZGdlIHZlcmlmaWVkIj7inJMg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCmviDgpqzg' +
    'pr/gppXgp43gprDgp4fgpqTgpr48L3NwYW4+JyA6ICcnCiAgXS5maWx0ZXIoQm9vbGVhbikuam9pbignJyk7CiAgY29uc3QgYmFk' +
    'Z2UgPSBiYWRnZXMgPyBgPHNwYW4gY2xhc3M9ImJhZGdlcyI+JHtiYWRnZXN9PC9zcGFuPmAgOiAnJzsKICBjb25zdCBjb3VudCA9' +
    'IChsLnBob3RvQ291bnQgfHwgKGwucGhvdG9zIHx8IFtdKS5sZW5ndGgpID4gMQogICAgPyBgPHNwYW4gY2xhc3M9InBob3RvLWNv' +
    'dW50Ij4ke3RvQm4obC5waG90b0NvdW50IHx8IGwucGhvdG9zLmxlbmd0aCl94Kaf4Ka/IOCmm+CmrOCmvzwvc3Bhbj5gIDogJyc7' +
    'CiAgY29uc3Qgc3ViID0gdCA9PT0gJ21hcmtldCcKICAgID8gYDxzcGFuIGNsYXNzPSJwaWxsIHBpbGwtY29uZCI+JHtlc2MobC5j' +
    'b25kaXRpb24gfHwgJycpfTwvc3Bhbj4gJHtlc2MobC5jYXRlZ29yeSB8fCAnJyl9YAogICAgOiBgPHNwYW4gY2xhc3M9InR5cGUt' +
    'cGlsbCI+JHtlc2MoVFlQRV9MQUJFTFNbdF0pfTwvc3Bhbj4gJHtlc2MobC5jYXRlZ29yeSB8fCAnJyl9JHtsLm9yZyA/ICcgwrcg' +
    'JyArIGVzYyhsLm9yZykgOiAnJ30ke3QgPT09ICdkb2N0b3InICYmIGwudmlzaXRpbmdUaW1lID8gJyDCtyDwn5WQICcgKyBlc2Mo' +
    'bC52aXNpdGluZ1RpbWUpIDogJyd9JHt0ID09PSAncmVudCcgJiYgbC5yb29tcyA/ICcgwrcgJyArIGVzYyhsLnJvb21zKSA6ICcn' +
    'fSR7dCA9PT0gJ2Jsb29kJyAmJiBsLmxhc3REb25hdGlvbiA/ICcgwrcg4Ka24KeH4Ka3IOCmsOCmleCnjeCmpDogJyArIGVzYyhs' +
    'Lmxhc3REb25hdGlvbikgOiAnJ30ke3QgPT09ICdsb3N0Zm91bmQnICYmIGwuZXZlbnREYXRlID8gJyDCtyDgpqTgpr7gprDgpr/g' +
    'ppY6ICcgKyBlc2MobC5ldmVudERhdGUpIDogJyd9JHt0ID09PSAnd2hvbGVzYWxlJyAmJiBsLm1pblF0eSA/ICcgwrcg4KaV4Kau' +
    '4Kaq4KaV4KeN4Ka34KeHICcgKyB0b0JuKGwubWluUXR5KSArICcg4Kaq4Ka/4Ka4JyA6ICcnfSR7dCA9PT0gJ3JlcXVpcmVtZW50' +
    'JyAmJiBsLndhbnRRdHkgPyAnIMK3IOCmsuCmvuCml+CmrOCnhyAnICsgdG9CbihsLndhbnRRdHkpICsgJyDgpqrgpr/gprgnIDog' +
    'Jyd9JHt0ID09PSAnd2hvbGVzYWxlJyAmJiBsLmRlbGl2ZXJ5SW5mbyA/ICcgwrcg8J+amiAnICsgZXNjKGwuZGVsaXZlcnlJbmZv' +
    'KSA6ICcnfSR7bC5wYXltZW50VGVybXMgPyAnIMK3IPCfkrUgJyArIGVzYyhsLnBheW1lbnRUZXJtcykgOiAnJ30ke2wuZXh0cmEg' +
    'JiYgdCAhPT0gJ2NhcnJlbnQnICYmIHQgIT09ICdhZ3JpJyA/ICcgwrcgJyArIGVzYyhsLmV4dHJhKSA6ICcnfWA7CiAgcmV0dXJu' +
    'IGA8YXJ0aWNsZSBjbGFzcz0iY2FyZCR7dCA9PT0gJ3dob2xlc2FsZScgfHwgdCA9PT0gJ3JlcXVpcmVtZW50JyA/ICcgY2FyZC13' +
    'cycgOiAnJ30ke2wuc3RhdHVzID09PSAnc29sZCcgfHwgbC5zdGF0dXMgPT09ICdleHBpcmVkJyA/ICcgaXMtc29sZCcgOiAnJ30i' +
    'PgogICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJmYXYtaGVhcnQiIGRhdGEtZmF2PSIke2VzYyhsLmlkKX0iIGRhdGEt' +
    'ZmF2LXByaWNlPSIke051bWJlcihsLnByaWNlKSB8fCAwfSIgYXJpYS1wcmVzc2VkPSIke2lzRmF2KGwuaWQpfSIgYXJpYS1sYWJl' +
    'bD0i4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmpOCmvuCmsuCmv+CmleCmvuCmr+CmvCDgprDgpr7gppbgp4HgpqgiPiR7aGVhcnRT' +
    'dmd9PC9idXR0b24+CiAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImNhcmQtbWFpbiIgZGF0YS1pZD0iJHtlc2MobC5p' +
    'ZCl9IiBhcmlhLWxhYmVsPSIke2VzYyhsLnRpdGxlKX0g4oCUIOCmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgpqbgp4fgppbg' +
    'p4HgpqgiPgogICAgICA8c3BhbiBjbGFzcz0iY2FyZC1waG90byIgc3R5bGU9ImRpc3BsYXk6YmxvY2siPiR7YmFkZ2V9JHtwaG90' +
    'b30ke2NvdW50fSR7ZGlzdGFuY2VCYWRnZShsKSA/ICc8c3BhbiBjbGFzcz0iZGlzdC1iYWRnZSI+8J+TjSAnICsgZXNjKGRpc3Rh' +
    'bmNlQmFkZ2UobCkpICsgJzwvc3Bhbj4nIDogJyd9PC9zcGFuPgogICAgICA8c3BhbiBjbGFzcz0iY2FyZC1ib2R5IiBzdHlsZT0i' +
    'ZGlzcGxheTpibG9jayI+CiAgICAgICAgPGgzPiR7ZXNjKGwudGl0bGUpfTwvaDM+CiAgICAgICAgPHNwYW4gY2xhc3M9InByaWNl' +
    'Ij4ke3ByaWNlTGluZShsKX08L3NwYW4+JHtwcmljZURyb3BwZWQgPyBgIDxzIGNsYXNzPSJvbGQtcHJpY2UiPiR7dGFrYShsLnBy' +
    'ZXZpb3VzUHJpY2UpfTwvcz5gIDogJyd9CiAgICAgICAgJHtsLm5lZ290aWFibGUgJiYgdCAhPT0gJ2Jsb29kJyAmJiB0ICE9PSAn' +
    'bG9zdGZvdW5kJyAmJiB0ICE9PSAncmVxdWlyZW1lbnQnID8gJyA8c3BhbiBjbGFzcz0icGlsbCBwaWxsLW5lZyI+4KaG4Kay4KeL' +
    '4Kaa4Kao4Ka+IOCmuOCmvuCmquCnh+CmleCnjeCmt+Cnhzwvc3Bhbj4nIDogJyd9CiAgICAgICAgPHNwYW4gY2xhc3M9Im1ldGEi' +
    'IHN0eWxlPSJkaXNwbGF5OmJsb2NrIj7wn5ONICR7ZXNjKGwuYXJlYSl9LCAke2VzYyhsLmRpc3RyaWN0KX0ke2Rpc3RhbmNlVGV4' +
    'dChsKSA/ICcgwrcgPHNwYW4gY2xhc3M9ImRpc3QiPicgKyBlc2MoZGlzdGFuY2VUZXh0KGwpKSArICc8L3NwYW4+JyA6ICcnfTwv' +
    'c3Bhbj4KICAgICAgICA8c3BhbiBjbGFzcz0ibWV0YSIgc3R5bGU9ImRpc3BsYXk6YmxvY2siPiR7c3VifSDCtyAke3RpbWVBZ28o' +
    'bC5yZW5ld2VkQXQgfHwgbC5jcmVhdGVkQXQpfTwvc3Bhbj4KICAgICAgICA8c3BhbiBjbGFzcz0iZGV0YWlsLWN0YSI+JHt0ID09' +
    'PSAncmVxdWlyZW1lbnQnID8gJ+Cmr+Cni+Cml+CmvuCmr+Cni+CmlyDgppXgprDgp4Hgpqgg4oC6JyA6IHQgPT09ICd3aG9sZXNh' +
    'bGUnID8gJ+CmpuCmvuCmriDgppzgpr7gpqjgp4Hgpqgg4oC6JyA6ICfgpqbgp4fgppbgp4Hgpqgg4oC6J308L3NwYW4+CiAgICAg' +
    'IDwvc3Bhbj4KICAgIDwvYnV0dG9uPiR7dCA9PT0gJ3dob2xlc2FsZScgPyBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJz' +
    'aG9wLWJ0biIgZGF0YS1zaG9wLWZyb209IiR7ZXNjKGwuaWQpfSI+8J+PqiDgpqzgpr/gppXgp43gprDgp4fgpqTgpr7gprAg4Ka4' +
    '4KasIOCmruCmvuCmsiDgpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj5gIDogJyd9PC9hcnRpY2xlPmA7Cn0KCmZ1bmN0aW9uIGJpbmRD' +
    'YXJkcyhzY29wZSkgewogIHNjb3BlLnF1ZXJ5U2VsZWN0b3JBbGwoJy5jYXJkLW1haW4nKS5mb3JFYWNoKGMgPT4gYy5hZGRFdmVu' +
    'dExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5EZXRhaWwoYy5kYXRhc2V0LmlkKSkpOwogIHNjb3BlLnF1ZXJ5U2VsZWN0b3JB' +
    'bGwoJ1tkYXRhLXNob3AtZnJvbV0nKS5mb3JFYWNoKGIgPT4KICAgIGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBv' +
    'cGVuU2hvcCh7IGZyb206IGIuZGF0YXNldC5zaG9wRnJvbSB9KSkpOwogIHNjb3BlLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWZh' +
    'dl0nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgIGNvbnN0IGFkZGVkID0gdG9n' +
    'Z2xlRmF2KGIuZGF0YXNldC5mYXYsIE51bWJlcihiLmRhdGFzZXQuZmF2UHJpY2UpIHx8IDApOwogICAgYi5zZXRBdHRyaWJ1dGUo' +
    'J2FyaWEtcHJlc3NlZCcsIFN0cmluZyhhZGRlZCkpOwogICAgdG9hc3QoYWRkZWQgPyAn4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCm' +
    'pOCmvuCmsuCmv+CmleCmvuCmr+CmvCDgprDgpr7gppbgpr4g4Ka54Kav4Ka84KeH4Kab4KeHIOKdpCcgOiAn4Kaq4Kab4Kao4KeN' +
    '4Kam4KeH4KawIOCmpOCmvuCmsuCmv+CmleCmviDgpqXgp4fgppXgp4cg4Ka44Kaw4Ka+4Kao4KeLIOCmueCmr+CmvOCnh+Cmm+Cn' +
    'hycpOwogICAgaWYgKGZhdk9ubHkpIHJlbmRlckdyaWQobGlzdGluZ3MubGVuZ3RoKTsKICB9KSk7Cn0KCmZ1bmN0aW9uIHJlbmRl' +
    'ckZlYXR1cmVkKGZpbHRlcmluZykgewogIGNvbnN0IHNlY3Rpb24gPSAkKCcjZmVhdHVyZWRTZWN0aW9uJyk7CiAgaWYgKCFzZWN0' +
    'aW9uKSByZXR1cm47CiAgY29uc3QgZmVhdHVyZWQgPSBmaWx0ZXJpbmcgPyBbXSA6IGxpc3RpbmdzLmZpbHRlcihsID0+IGwuZmVh' +
    'dHVyZWQgJiYgbC5zdGF0dXMgPT09ICdhY3RpdmUnKS5zbGljZSgwLCA4KTsKICBzZWN0aW9uLmhpZGRlbiA9ICFmZWF0dXJlZC5s' +
    'ZW5ndGg7CiAgaWYgKGZlYXR1cmVkLmxlbmd0aCkgewogICAgJCgnI2ZlYXR1cmVkUm93JykuaW5uZXJIVE1MID0gZmVhdHVyZWQu' +
    'bWFwKGNhcmRIdG1sKS5qb2luKCcnKTsKICAgIGJpbmRDYXJkcygkKCcjZmVhdHVyZWRSb3cnKSk7CiAgfSBlbHNlIHsKICAgICQo' +
    'JyNmZWF0dXJlZFJvdycpLmlubmVySFRNTCA9ICcnOwogIH0KfQoKZnVuY3Rpb24gcmVuZGVyR3JpZCh0b3RhbCkgewogIGxldCBz' +
    'aG93biA9IHNvcnROZWFyYnkobGlzdGluZ3MpOwogIGlmIChmYXZPbmx5KSBzaG93biA9IHNob3duLmZpbHRlcihsID0+IGlzRmF2' +
    'KGwuaWQpKTsKICAkKCcjZ3JpZCcpLmlubmVySFRNTCA9IHNob3duLm1hcChjYXJkSHRtbCkuam9pbignJyk7CiAgYmluZENhcmRz' +
    'KCQoJyNncmlkJykpOwogIGNvbnN0IGZpbHRlcmluZyA9ICQoJyNxJykudmFsdWUudHJpbSgpIHx8IGFjdGl2ZUNhdGVnb3J5IHx8' +
    'IGFjdGl2ZVR5cGUgfHwgJCgnI2Rpc3RyaWN0RmlsdGVyJykudmFsdWUgfHwKICAgICQoJyNwcmljZU1pbicpLnZhbHVlIHx8ICQo' +
    'JyNwcmljZU1heCcpLnZhbHVlIHx8IGZhdk9ubHkgfHwgbmVhcmJ5TW9kZTsKICByZW5kZXJGZWF0dXJlZCghIWZpbHRlcmluZyk7' +
    'CiAgJCgnI2Fkc1RpdGxlJykudGV4dENvbnRlbnQgPSBmYXZPbmx5ID8gJ+CmhuCmruCmvuCmsCDgpqrgppvgpqjgp43gpqbgp4fg' +
    'prAg4Kaq4KeL4Ka44KeN4KafJwogICAgOiBuZWFyYnlNb2RlICYmIG15TG9jID8gJ+CmhuCmquCmqOCmvuCmsCDgpobgprbgp4fg' +
    'pqrgpr7gprbgp4cgKCcgKyB0b0JuKHNob3duLmxlbmd0aCkgKyAnKScKICAgIDogYWN0aXZlQ2F0ZWdvcnkgPyBhY3RpdmVDYXRl' +
    'Z29yeSArICcg4oCUICcgKyAoVFlQRV9MQUJFTFNbYWN0aXZlVHlwZV0gfHwgJ+CmruCmvuCmsOCnjeCmleCnh+CmnycpCiAgICA6' +
    'IGFjdGl2ZVR5cGUgPyBUWVBFX0xBQkVMU1thY3RpdmVUeXBlXSArICcg4oCUIOCmuOCmrCDgpqrgp4vgprjgp43gpp8nIDogJ+Cm' +
    'uOCmrCDgprLgpr/gprjgp43gpp/gpr/gpoInOwogICQoJyNyZXN1bHRJbmZvJykudGV4dENvbnRlbnQgPSBzaG93bi5sZW5ndGgK' +
    'ICAgID8gYCR7dG9CbihmYXZPbmx5ID8gc2hvd24ubGVuZ3RoIDogKHRvdGFsICE9IG51bGwgPyB0b3RhbCA6IHNob3duLmxlbmd0' +
    'aCkpfeCmn+CmvyDgpqrgp4vgprjgp43gpp8g4Kaq4Ka+4KaT4Kav4Ka84Ka+IOCml+Cnh+Cmm+Cnh2AgOiAnJzsKICBjb25zdCBl' +
    'bXB0eSA9ICQoJyNlbXB0eScpOwogIGVtcHR5LmhpZGRlbiA9IHNob3duLmxlbmd0aCA+IDA7CiAgaWYgKCFzaG93bi5sZW5ndGgp' +
    'IHsKICAgICQoJyNlbXB0eVRpdGxlJykudGV4dENvbnRlbnQgPSBmYXZPbmx5ID8gJ+CmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqTg' +
    'pr7gprLgpr/gppXgpr4g4KaW4Ka+4Kay4Ka/JwogICAgICA6IGZpbHRlcmluZyA/ICfgppXgpr/gppvgp4Eg4Kaq4Ka+4KaT4Kav' +
    '4Ka84Ka+IOCmr+CmvuCmr+CmvOCmqOCmvycgOiAn4KaP4KaW4Kao4KeLIOCmleCni+CmqOCniyDgpqrgp4vgprjgp43gpp8g4Kao' +
    '4KeH4KaHJzsKICAgICQoJyNlbXB0eVRleHQnKS50ZXh0Q29udGVudCA9IGZhdk9ubHkgPyAn4Kaq4KeL4Ka44KeN4Kaf4KeH4Kaw' +
    'IOCmk+CmquCmsOCnh+CmsCDinaQg4Kas4KeL4Kak4Ka+4Kau4KeHIOCmmuCmvuCmqiDgpqbgpr/gprLgp4cg4KaP4KaW4Ka+4Kao' +
    '4KeHIOCmnOCmruCmviDgprngpqzgp4fgpaQg4Kam4Ka+4KauIOCmleCmruCmsuCnhyDgppbgpqzgprDgpp/gpr4g4KaT4Kav4Ka8' +
    '4KeH4Kas4Ka44Ka+4KaH4Kaf4KeHIOCmj+CmsuCnh+CmhyDgpo/gppbgpr7gpqjgp4cg4Kam4KeH4KaW4Kak4KeHIOCmquCmvuCm' +
    'rOCnh+CmqOClpCcKICAgICAgOiBhY3RpdmVUeXBlID09PSAnYmxvb2QnID8gJ+Cmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4Kaw' +
    '4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+IOCmquCni+CmuOCnjeCmnyDgppXgprDgp4fgpqjgpqjgpr/gpaQg4KaG4Kaq4Kao4Ka/IOCm' +
    'sOCmleCnjeCmpCDgpqbgpr/gpqTgp4cg4Kaa4Ka+4KaH4Kay4KeHIOCmquCnjeCmsOCmpeCmriDgpqrgp4vgprjgp43gpp/gpp/g' +
    'pr4g4KaG4Kaq4Kao4Ka/4KaHIOCmleCmsOCngeCmqCEnCiAgICAgIDogYWN0aXZlVHlwZSA9PT0gJ2xvc3Rmb3VuZCcgPyAn4KaP' +
    '4KaW4Kao4KeLIOCmueCmvuCmsOCmvuCmqOCniy3gpqrgpr7gppPgpq/gprzgpr7gprAg4KaV4KeL4Kao4KeLIOCmquCni+CmuOCn' +
    'jeCmnyDgpqjgp4fgpofgpaQg4KaV4Ka/4Kab4KeBIOCmueCmvuCmsOCmvuCmsuCnhyDgpqzgpr4g4Kaq4KeH4Kay4KeHIOCmj+Cm' +
    'luCmvuCmqOCnhyDgppzgpr7gpqjgpr7gpqjgpaQnCiAgICAgIDogYWN0aXZlVHlwZSA9PT0gJ3dob2xlc2FsZScgPyAn4KaP4KaW' +
    '4Kao4KeLIOCmleCni+CmqOCniyDgpqrgpr7gpofgppXgpr7gprDgpr8g4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmh+ClpCDgpobg' +
    'pqrgpqjgpr8g4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviDgprngprLgp4cg4Kaq4KeN4Kaw' +
    '4Kal4KauIOCmquCni+CmuOCnjeCmn+Cmn+CmviDgpobgpqrgpqjgpr/gpocg4KaV4Kaw4KeB4KaoIScKICAgICAgOiBhY3RpdmVU' +
    'eXBlID09PSAncmVxdWlyZW1lbnQnID8gJ+Cmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4KaV4KeN4Kaw4KeH4Kak4Ka+4KawIOCm' +
    'muCmvuCmueCmv+CmpuCmviDgpqjgp4fgpofgpaQg4KaG4Kaq4Kao4Ka+4KawIOCmruCmvuCmsiDgprLgpr7gppfgprLgp4cg4oCc' +
    '4KaG4Kau4Ka+4KawIOCmruCmvuCmsiDgprLgpr7gppfgpqzgp4figJ0g4Kaa4KeH4Kaq4KeHIOCmquCni+CmuOCnjeCmnyDgppXg' +
    'prDgp4Hgpqgg4oCUIOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmvuCmsOCmviDgpq/gp4vgppfgpr7gpq/gp4vgppcg4KaV4Kaw4Kas' +
    '4KeHIScKICAgICAgOiBhY3RpdmVUeXBlID09PSAnbWlzdHJpJyA/ICfgpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLIOCmruCmv+Cm' +
    'uOCnjeCmpOCnjeCmsOCmvyDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeH4Kao4Kao4Ka/4KWkIOCmhuCmquCmqOCmvyDgpq7gpr/g' +
    'prjgp43gpqTgp43gprDgpr8g4Ka54Kay4KeHIOCmquCnjeCmsOCmpeCmriDgpqrgp4vgprjgp43gpp/gpp/gpr4g4KaG4Kaq4Kao' +
    '4Ka/4KaHIOCmleCmsOCngeCmqCEnCiAgICAgIDogYWN0aXZlVHlwZSA9PT0gJ3R1aXRpb24nID8gJ+Cmj+CmluCmqOCniyDgppXg' +
    'p4vgpqjgp4sg4Ka24Ka/4KaV4KeN4Ka34KaVIOCmquCni+CmuOCnjeCmnyDgppXgprDgp4fgpqjgpqjgpr/gpaQg4KaG4Kaq4Kao' +
    '4Ka/IOCmquCmoeCmvOCmvuCmpOCnhyDgpprgpr7gpofgprLgp4cg4Kaq4KeN4Kaw4Kal4KauIOCmquCni+CmuOCnjeCmn+Cmn+Cm' +
    'viDgpobgpqrgpqjgpr/gpocg4KaV4Kaw4KeB4KaoIScKICAgICAgOiBhY3RpdmVUeXBlID09PSAnY2FycmVudCcgPyAn4KaP4KaW' +
    '4Kao4KeLIOCmreCmvuCmoeCmvOCmvuCmsCDgppfgpr7gpqHgprzgpr/gprAg4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmh+ClpCDg' +
    'pobgpqrgpqjgpr7gprAg4KaX4Ka+4Kah4Ka84Ka/IOCmreCmvuCmoeCmvOCmviDgpqbgpr/gpqTgp4cg4Kaa4Ka+4KaH4Kay4KeH' +
    'IOCmquCnjeCmsOCmpeCmriDgpqrgp4vgprjgp43gpp/gpp/gpr4g4KaG4Kaq4Kao4Ka/4KaHIOCmleCmsOCngeCmqCEnCiAgICAg' +
    'IDogYWN0aXZlVHlwZSA9PT0gJ2FncmknID8gJ+Cmj+CmluCmqOCniyDgppXgp4Pgprfgpr8g4Kas4Ka+4Kac4Ka+4Kaw4KeHIOCm' +
    'leCni+CmqOCniyDgpqvgprjgprLgp4fgprAg4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmh+ClpCDgppXgp4PgprfgppUg4Ka54Kay' +
    '4KeHIOCmquCnjeCmsOCmpeCmriDgpqrgp4vgprjgp43gpp/gpp/gpr4g4KaG4Kaq4Kao4Ka/4KaHIOCmleCmsOCngeCmqCEnCiAg' +
    'ICAgIDogZmlsdGVyaW5nID8gJ+CmheCmqOCnjeCmryDgprbgpqzgp43gpqYg4Kam4Ka/4Kav4Ka84KeHIOCmluCngeCmgeCmnOCn' +
    'geCmqCwg4Kas4Ka+IOCmm+CmvuCmgeCmleCmqOCmvyDgpq7gp4Hgppvgp4cg4KaG4Kas4Ka+4KawIOCmpuCnh+CmluCngeCmqOCl' +
    'pCcKICAgICAgOiAn4Kaq4KeN4Kaw4Kal4KauIOCmquCni+CmuOCnjeCmn+Cmn+CmviDgpobgpqrgpqjgpr/gpocg4KaV4Kaw4KeB' +
    '4KaoISDgpq7gpr7gpqTgp43gprAg4KaP4KaVIOCmruCmv+CmqOCmv+CmnyDgprLgpr7gppfgpqzgp4fgpaQnOwogIH0KICByZW5k' +
    'ZXJUeXBlU2VjdGlvbnMoISFmaWx0ZXJpbmcpOwp9CgpmdW5jdGlvbiByZW5kZXJUeXBlU2VjdGlvbnMoZmlsdGVyaW5nKSB7CiAg' +
    'Y29uc3Qgd3JhcCA9ICQoJyN0eXBlU2VjdGlvbnMnKTsKICBpZiAoIXdyYXApIHJldHVybjsKICBpZiAoZmlsdGVyaW5nKSB7IHdy' +
    'YXAuaW5uZXJIVE1MID0gJyc7IHJldHVybjsgfQogIGNvbnN0IG9yZGVyID0gWydtYXJrZXQnLCAnd2hvbGVzYWxlJywgJ3JlcXVp' +
    'cmVtZW50JywgJ2NhcnJlbnQnLCAnYWdyaScsICdidXNpbmVzcycsICdqb2InLCAnZG9jdG9yJywgJ3JlbnQnLCAnbWlzdHJpJywg' +
    'J3R1aXRpb24nLCAnYmxvb2QnLCAnbG9zdGZvdW5kJ107IC8qIOCmruCmvuCmsOCnjeCmleCnh+CmnyDgpqzgpr/gpq3gpr7gppcs' +
    'IOCmpOCmvuCmsOCmquCmsCDgprjgp4fgpqzgpr4g4Kas4Ka/4Kat4Ka+4KaXICovCiAgd3JhcC5pbm5lckhUTUwgPSBvcmRlci5t' +
    'YXAodCA9PiB7CiAgICBjb25zdCBpdGVtcyA9IGxpc3RpbmdzLmZpbHRlcihsID0+IHR5cGVPZihsKSA9PT0gdCAmJiBsLnN0YXR1' +
    'cyA9PT0gJ2FjdGl2ZScpLnNsaWNlKDAsIDQpOwogICAgY29uc3QgYm9keSA9IGl0ZW1zLmxlbmd0aAogICAgICA/IGA8ZGl2IGNs' +
    'YXNzPSJncmlkIj4ke2l0ZW1zLm1hcChjYXJkSHRtbCkuam9pbignJyl9PC9kaXY+YAogICAgICA6IGA8ZGl2IGNsYXNzPSJ0eXBl' +
    'LWVtcHR5Ij48cD7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLICR7ZXNjKFRZUEVfTEFCRUxTW3RdKX0g4Kaq4KeL4Ka44KeN4Kaf' +
    'IOCmqOCnh+Cmh+ClpCDgpqrgp43gprDgpqXgpq7gpp/gpr4g4KaG4Kaq4Kao4Ka/4KaHIOCmleCmsOCngeCmqCE8L3A+CiAgICAg' +
    'ICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4iIHR5cGU9ImJ1dHRvbiIgZGF0YS1vcGVuLXBvc3QgZGF0YS1wb3N0LXR5' +
    'cGU9IiR7dH0iPisgJHtlc2MoVFlQRV9MQUJFTFNbdF0pfSDgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoIOKAlCDgpqvgp43g' +
    'prDgpr88L2J1dHRvbj48L2Rpdj5gOwogICAgcmV0dXJuIGA8c2VjdGlvbiBjbGFzcz0idHlwZS1zZWN0aW9uIiBhcmlhLWxhYmVs' +
    'PSIke2VzYyhUWVBFX0xBQkVMU1t0XSl9Ij4KICAgICAgPGRpdiBjbGFzcz0iYWRzLWhlYWQiPjxoMj4ke2VzYyhUWVBFX0xBQkVM' +
    'U1t0XSl9JHtpdGVtcy5sZW5ndGggPyAnIDxzcGFuIGNsYXNzPSJ0eXBlLXBpbGwiPicgKyB0b0JuKGl0ZW1zLmxlbmd0aCkgKyAn' +
    '4Kaf4Ka/PC9zcGFuPicgOiAnJ308L2gyPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNlZS1hbGwiIGRhdGEt' +
    'c2VlLXR5cGU9IiR7dH0iPuCmuOCmrCDgpqbgp4fgppbgp4Hgpqgg4oaSPC9idXR0b24+PC9kaXY+JHtib2R5fTwvc2VjdGlvbj5g' +
    'OwogIH0pLmpvaW4oJycpOwogIGJpbmRDYXJkcyh3cmFwKTsKICB3cmFwLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNlZS10eXBl' +
    'XScpLmZvckVhY2goYiA9PgogICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNldFR5cGUoYi5kYXRhc2V0LnNl' +
    'ZVR5cGUsIHRydWUpKSk7Cn0KCmZ1bmN0aW9uIHN5bmNUeXBlVWkoKSB7CiAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnI3Bv' +
    'cHVsYXJUYWJzIGJ1dHRvbicpLmZvckVhY2goYiA9PgogICAgYi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhi' +
    'LmRhdGFzZXQudHlwZSA9PT0gYWN0aXZlVHlwZSkpKTsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuc2VydmljZS10aWxl' +
    'JykuZm9yRWFjaChiID0+IHsKICAgIGNvbnN0IGsgPSBiLmRhdGFzZXQuc2VydmljZTsKICAgIGNvbnN0IG9uID0gayA9PT0gJ2Fs' +
    'bCcgPyAhYWN0aXZlVHlwZSAmJiAhYWN0aXZlQ2F0ZWdvcnkKICAgICAgOiBrID09PSAnY2FyJyA/IGFjdGl2ZVR5cGUgPT09ICdt' +
    'YXJrZXQnICYmIGFjdGl2ZUNhdGVnb3J5ID09PSAn4Kas4Ka+4KaH4KaVL+Cml+CmvuCmoeCmvOCmvycKICAgICAgOiBrID09PSAn' +
    'd2hvbGVzYWxlJyA/IChhY3RpdmVUeXBlID09PSAnd2hvbGVzYWxlJyB8fCBhY3RpdmVUeXBlID09PSAncmVxdWlyZW1lbnQnKSAm' +
    'JiAhYWN0aXZlQ2F0ZWdvcnkKICAgICAgOiBrID09PSBhY3RpdmVUeXBlICYmICFhY3RpdmVDYXRlZ29yeTsKICAgIGIuc2V0QXR0' +
    'cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoISFvbikpOwogIH0pOwogIHJlbmRlcldob2xlc2FsZURpcmVjdG9yeSgpOwog' +
    'IGNvbnN0IGNhdFdyYXAgPSAkKCcjY2F0V3JhcCcpOwogIGlmIChjYXRXcmFwKSBjYXRXcmFwLmhpZGRlbiA9IGZhbHNlOwp9CmZ1' +
    'bmN0aW9uIHNldFR5cGUodHlwZSwgc2Nyb2xsKSB7CiAgYWN0aXZlVHlwZSA9IFRZUEVfTEFCRUxTW3R5cGVdID8gdHlwZSA6ICcn' +
    'OwogIGlmICghYWN0aXZlVHlwZSkgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsKICBmYXZPbmx5ID0gZmFsc2U7CiAgJCgnI2ZhdkJ0bicp' +
    'LnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgJ2ZhbHNlJyk7CiAgcmVuZGVyQ2F0Q2hpcHMoKTsKICBzeW5jVHlwZVVpKCk7' +
    'CiAgbG9hZExpc3RpbmdzKCk7CiAgaWYgKHNjcm9sbCkgJCgnI2FkcycpLnNjcm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9v' +
    'dGgnLCBibG9jazogJ3N0YXJ0JyB9KTsKfQoKLyogLS0tLS0tLS0tLSBtb2RhbCAtLS0tLS0tLS0tICovCmxldCBsYXN0Rm9jdXMg' +
    'PSBudWxsOwpmdW5jdGlvbiBvcGVuTW9kYWwoaWQpIHsKICBsYXN0Rm9jdXMgPSBkb2N1bWVudC5hY3RpdmVFbGVtZW50OwogICQo' +
    'aWQpLmhpZGRlbiA9IGZhbHNlOwogIGRvY3VtZW50LmJvZHkuc3R5bGUub3ZlcmZsb3cgPSAnaGlkZGVuJzsKICBjb25zdCBjbG9z' +
    'ZSA9ICQoaWQpLnF1ZXJ5U2VsZWN0b3IoJy5tb2RhbC1jbG9zZScpOwogIGlmIChjbG9zZSkgY2xvc2UuZm9jdXMoKTsKfQpmdW5j' +
    'dGlvbiBjbG9zZU1vZGFscygpIHsKICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcubW9kYWwnKS5mb3JFYWNoKG0gPT4geyBt' +
    'LmhpZGRlbiA9IHRydWU7IH0pOwogIGRvY3VtZW50LmJvZHkuc3R5bGUub3ZlcmZsb3cgPSAnJzsKICBpZiAobGFzdEZvY3VzICYm' +
    'IGxhc3RGb2N1cy5mb2N1cykgbGFzdEZvY3VzLmZvY3VzKCk7CiAgaWYgKG5ldyBVUkxTZWFyY2hQYXJhbXMobG9jYXRpb24uc2Vh' +
    'cmNoKS5oYXMoJ2FkJykpIHsKICAgIGhpc3RvcnkucmVwbGFjZVN0YXRlKG51bGwsICcnLCBsb2NhdGlvbi5wYXRobmFtZSk7CiAg' +
    'fQp9CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNsb3NlXScpLmZvckVhY2goYiA9PiBiLmFkZEV2ZW50TGlzdGVu' +
    'ZXIoJ2NsaWNrJywgY2xvc2VNb2RhbHMpKTsKZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLm1vZGFsJykuZm9yRWFjaChtID0+' +
    'IG0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBlID0+IHsgaWYgKGUudGFyZ2V0ID09PSBtKSBjbG9zZU1vZGFscygpOyB9KSk7' +
    'CmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBlID0+IHsgaWYgKGUua2V5ID09PSAnRXNjYXBlJykgY2xvc2VN' +
    'b2RhbHMoKTsgfSk7Cgphc3luYyBmdW5jdGlvbiBzaGFyZUFkKGwpIHsKICBjb25zdCB1cmwgPSBsb2NhdGlvbi5vcmlnaW4gKyAn' +
    'Lz9hZD0nICsgZW5jb2RlVVJJQ29tcG9uZW50KGwuaWQpOwogIGNvbnN0IHRleHQgPSBgJHtsLnRpdGxlfSAoJHtsLmFyZWF9LCAk' +
    'e2wuZGlzdHJpY3R9KSB8IEFwbmFyIFNoZWJhYDsKICBpZiAobmF2aWdhdG9yLnNoYXJlKSB7CiAgICB0cnkgeyBhd2FpdCBuYXZp' +
    'Z2F0b3Iuc2hhcmUoeyB0aXRsZTogJ0FwbmFyIFNoZWJhJywgdGV4dCwgdXJsIH0pOyByZXR1cm47IH0gY2F0Y2ggeyAvKiDgpqzg' +
    'pr7gpqTgpr/gprIg4Ka54Kay4KeHIOCmleCmquCmvyAqLyB9CiAgfQogIHRyeSB7CiAgICBhd2FpdCBuYXZpZ2F0b3IuY2xpcGJv' +
    'YXJkLndyaXRlVGV4dCh0ZXh0ICsgJ1xuJyArIHVybCk7CiAgICB0b2FzdCgn4Kay4Ka/4KaC4KaVIOCmleCmquCmvyDgprngpq/g' +
    'przgp4fgppvgp4fgpaQg4Kav4KeH4KaW4Ka+4Kao4KeHIOCmluCngeCmtuCmvyDgpqrgp4fgprjgp43gpp8g4KaV4Kaw4KeHIOCm' +
    'tuCnh+Cmr+CmvOCmvuCmsCDgppXgprDgp4HgpqjgpaQnKTsKICB9IGNhdGNoIHsKICAgIHByb21wdCgn4KaP4KaHIOCmsuCmv+Cm' +
    'guCmleCmn+CmviDgppXgpqrgpr8g4KaV4Kaw4KeHIOCmtuCnh+Cmr+CmvOCmvuCmsCDgppXgprDgp4Hgpqg6JywgdXJsKTsKICB9' +
    'Cn0KCi8qIC0tLS0tLS0tLS0gZGV0YWlsIC0tLS0tLS0tLS0gKi8KYXN5bmMgZnVuY3Rpb24gb3BlbkRldGFpbChpZCkgewogIGxl' +
    'dCBsLCBzZWxsZXJBZHMgPSBbXTsKICB0cnkgewogICAgKHsgbGlzdGluZzogbCwgc2VsbGVyQWRzID0gW10gfSA9IGF3YWl0IGFw' +
    'aSgnL2FwaS9saXN0aW5ncy8nICsgZW5jb2RlVVJJQ29tcG9uZW50KGlkKSkpOwogIH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNz' +
    'YWdlKTsgcmV0dXJuOyB9CiAgaGlzdG9yeS5yZXBsYWNlU3RhdGUobnVsbCwgJycsICcvP2FkPScgKyBlbmNvZGVVUklDb21wb25l' +
    'bnQobC5pZCkpOwogIGNvbnN0IG1vYmlsZSA9IFN0cmluZyhsLm1vYmlsZSB8fCAnJyk7CiAgY29uc3QgaW50bCA9ICcrODgwJyAr' +
    'IG1vYmlsZS5zbGljZSgxKTsKICBjb25zdCB0ID0gdHlwZU9mKGwpOwogIGNvbnN0IHNvbGQgPSBsLnN0YXR1cyA9PT0gJ3NvbGQn' +
    'OwogIGNvbnN0IGV4cGlyZWQgPSBsLnN0YXR1cyA9PT0gJ2V4cGlyZWQnOwogIGNvbnN0IHByaWNlRHJvcHBlZCA9IHQgPT09ICdt' +
    'YXJrZXQnICYmIGwucHJldmlvdXNQcmljZSAmJiBsLnByZXZpb3VzUHJpY2UgPiBsLnByaWNlICYmICFzb2xkICYmICFleHBpcmVk' +
    'OwogIGNvbnN0IHNlbGxlckxhYmVsID0geyBtYXJrZXQ6ICfgpqzgpr/gppXgp43gprDgp4fgpqTgpr4nLCBqb2I6ICfgpqjgpr/g' +
    'pq/gprzgp4vgppfgpqbgpr7gpqTgpr4nLCBkb2N0b3I6ICfgpqHgpr7gppXgp43gpqTgpr7gprAnLCBidXNpbmVzczogJ+CmpuCn' +
    'i+CmleCmvuCmqOCmpuCmvuCmsCcsIHJlbnQ6ICfgpqzgpr7gpqHgprzgpr/gppPgpq/gprzgpr7gprLgpr4nLCBibG9vZDogJ+Cm' +
    'sOCmleCnjeCmpOCmpuCmvuCmpOCmvicsIGxvc3Rmb3VuZDogJ+Cmr+Cni+Cml+CmvuCmr+Cni+CmlycsIHdob2xlc2FsZTogJ+Cm' +
    'quCmvuCmh+CmleCmvuCmsOCmvyDgpqzgpr/gppXgp43gprDgp4fgpqTgpr4nLCByZXF1aXJlbWVudDogJ+CmleCnjeCmsOCnh+Cm' +
    'pOCmvicsIG1pc3RyaTogJ+CmruCmv+CmuOCnjeCmpOCnjeCmsOCmvycsIHR1aXRpb246ICfgprbgpr/gppXgp43gprfgppUnLCBj' +
    'YXJyZW50OiAn4KaX4Ka+4Kah4Ka84Ka/4KawIOCmruCmvuCmsuCmv+CmlScsIGFncmk6ICfgppXgp4PgprfgppUv4Kas4Ka/4KaV' +
    '4KeN4Kaw4KeH4Kak4Ka+JyB9W3RdOwogIGNvbnN0IHNhZmV0eU5vdGUgPSB7CiAgICBtYXJrZXQ6ICfimqDvuI8g4Kac4Ka/4Kao' +
    '4Ka/4Ka4IOCmueCmvuCmpOCnhyDgpqbgp4fgppbgp4cg4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCnhyDgpp/gpr7gppXgpr4g4Kam' +
    '4Ka/4Kao4KWkIOCmhuCml+CnhyDgpp/gpr7gppXgpr4g4Kas4Ka+IE9UUCDgpqrgpr7gpqDgpr7gpqzgp4fgpqgg4Kao4Ka+4KWk' +
    'JywKICAgIGpvYjogJ+KaoO+4jyDgpprgpr7gppXgprDgpr8g4Kaq4KeH4Kak4KeHIOCmhuCml+CnhyDgpp/gpr7gppXgpr4v4Kar' +
    '4Ka/IOCmmuCmvuCmh+CmsuCnhyDgpqbgp4fgpqzgp4fgpqgg4Kao4Ka+4KWkIOCmquCnjeCmsOCmpOCmv+Cmt+CnjeCmoOCmvuCm' +
    'qCDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmpOCmvuCmsOCmquCmsCDgpq/gp4vgppfgpr7gpq/gp4vgppcg4KaV4Kaw4KeB' +
    '4Kao4KWkJywKICAgIGRvY3RvcjogJ+KaoO+4jyDgpprgp4fgpq7gp43gpqzgpr7gprDgp4cg4KaX4Ka/4Kav4Ka84KeHIOCmoeCm' +
    'vuCmleCnjeCmpOCmvuCmsOCnh+CmsCDgpqrgprDgpr/gpprgpq/gprwg4KaTIOCmr+Cni+Cml+CnjeCmr+CmpOCmviDgpq/gpr7g' +
    'pprgpr7gpocg4KaV4Kaw4KeHIOCmqOCmv+CmqOClpCDgppzgprDgp4HgprDgpr8g4KaF4Kas4Ka44KeN4Kal4Ka+4Kav4Ka8IOCm' +
    'ueCmvuCmuOCmquCmvuCmpOCmvuCmsuCnhyDgpq/gpr7gpqjgpaQnLAogICAgYnVzaW5lc3M6ICfimqDvuI8g4Kam4KeL4KaV4Ka+' +
    '4Kao4KeHIOCml+Cmv+Cmr+CmvOCnhyDgppzgpr/gpqjgpr/gprgv4Ka44KeH4Kas4Ka+IOCmr+CmvuCmmuCmvuCmhyDgppXgprDg' +
    'p4cg4Kaf4Ka+4KaV4Ka+IOCmpuCmv+CmqOClpCDgpobgppfgp4cg4Kaf4Ka+4KaV4Ka+IOCmquCmvuCmoOCmvuCmrOCnh+CmqCDg' +
    'pqjgpr7gpaQnLAogICAgcmVudDogJ+KaoO+4jyDgpqzgpr7gprjgpr4g4Kao4Ka/4Kac4KeHIOCmqOCmviDgpqbgp4fgppbgp4cg' +
    '4KaF4KaX4KeN4Kaw4Ka/4KauL+CmrOCngeCmleCmv+CmgiDgpp/gpr7gppXgpr4g4Kaq4Ka+4Kag4Ka+4Kas4KeH4KaoIOCmqOCm' +
    'vuClpCcsCiAgICBibG9vZDogJ+KaoO+4jyDgprDgppXgp43gpqTgp4fgprAg4Kac4Kao4KeN4KavIOCmleCmluCmqOCniyDgpoXg' +
    'ppfgp43gprDgpr/gpq4g4Kaf4Ka+4KaV4Ka+IOCmpuCnh+CmrOCnh+CmqCDgpqjgpr7gpaQg4Ka54Ka+4Ka44Kaq4Ka+4Kak4Ka+' +
    '4Kay4KeHIOCml+Cmv+Cmr+CmvOCnhyDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4KaoLCDgprDgppXgp43gpqQg4Kam4KeH4KaT' +
    '4Kav4Ka84Ka+4KawIOCmhuCml+CnhyDgppfgp43gprDgp4Hgpqog4Kau4Ka/4Kay4Ka/4Kav4Ka84KeHIOCmqOCmv+CmqOClpCcs' +
    'CiAgICBsb3N0Zm91bmQ6ICfimqDvuI8g4Kac4Ka/4Kao4Ka/4Ka4IOCmq+Cnh+CmsOCmpCDgpqbgp4fgppPgpq/gprzgpr7gprAg' +
    '4KaG4KaX4KeHIOCmhuCmuOCmsiDgpq7gpr7gprLgpr/gppUg4KaV4Ka/4Kao4Ka+IOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4Hg' +
    'pqjgpaQg4Kaq4KeB4Kaw4Ka44KeN4KaV4Ka+4Kaw4KeH4KawIOCmqOCmvuCmruCnhyDgpoXgppfgp43gprDgpr/gpq4g4Kaf4Ka+' +
    '4KaV4Ka+IOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQnLAogICAgd2hvbGVzYWxlOiAn4pqg77iPIOCmheCml+CnjeCm' +
    'sOCmv+CmriDgpp/gpr7gppXgpr4g4Kaq4Ka+4Kag4Ka+4Kao4KeL4KawIOCmhuCml+CnhyDgpqzgpr/gppXgp43gprDgp4fgpqTg' +
    'pr4g4KaTIOCmruCmvuCmsiDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeB4Kao4KWkIOCmreCmv+CmoeCmv+CmkyDgppXgprLgp4cg' +
    '4Kau4Ka+4KayIOCmpuCnh+CmluCngeCmqCwg4Ka44Kau4KeN4Kat4KasIOCmueCmsuCnhyDgppXgp4HgprDgpr/gpq/gprzgpr7g' +
    'prDgp4cg4KaV4KeN4Kav4Ka+4Ka2IOCmheCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr/gpqTgp4cg4Kao4Ka/4Kao4KWkIOCm' +
    'heCmmuCnh+CmqOCmviDgpqzgpr/gppXgp43gprDgp4fgpqTgpr7gppXgp4cg4Kaq4KeB4Kaw4KeLIOCmn+CmvuCmleCmviDgpoXg' +
    'ppfgp43gprDgpr/gpq4g4Kaq4Ka+4Kag4Ka+4Kas4KeH4KaoIOCmqOCmviwgVHJ4SUQv4Kaw4Ka44Ka/4KamIOCmsOCnh+CmluCn' +
    'hyDgpqbgpr/gpqjgpaQnLAogICAgcmVxdWlyZW1lbnQ6ICfimqDvuI8g4Kau4Ka+4KayIOCmquCmvuCmoOCmvuCmqOCni+CmsCDg' +
    'pobgppfgp4cg4KaV4KeN4Kaw4KeH4Kak4Ka+IOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4HgpqjgpaQg4KaV4KeN4Kav4Ka+4Ka2' +
    'IOCmheCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8g4Kas4Ka+IOCmqOCmv+CmtuCnjeCmmuCmv+CmpCDgpqrgp4fgpq7gp4fg' +
    'pqjgp43gpp8g4Kab4Ka+4Kah4Ka84Ka+IOCmrOCmoeCmvCDgpprgpr7gprLgpr7gpqgg4Kaq4Ka+4Kag4Ka+4Kas4KeH4KaoIOCm' +
    'qOCmviwg4Kaw4Ka44Ka/4KamIOCmsOCnh+CmluCnhyDgpqbgpr/gpqjgpaQnLAogICAgbWlzdHJpOiAn4pqg77iPIOCmleCmvuCm' +
    'nCDgprbgp4HgprDgp4HgprAg4KaG4KaX4KeHIOCmruCmnOCngeCmsOCmvyDgppMg4KaV4Ka+4Kac4KeH4KawIOCmquCmsOCmv+Cm' +
    'ruCmvuCmoyDgpqDgpr/gppUg4KaV4Kaw4KeHIOCmqOCmv+CmqOClpCDgpoXgpprgp4fgpqjgpr4g4KaV4Ka+4KaJ4KaV4KeHIOCm' +
    'quCngeCmsOCniyDgpp/gpr7gppXgpr4g4KaF4KaX4KeN4Kaw4Ka/4KauIOCmpuCnh+CmrOCnh+CmqCDgpqjgpr7gpaQnLAogICAg' +
    'dHVpdGlvbjogJ+KaoO+4jyDgprbgpr/gppXgp43gprfgppXgp4fgprAg4Kav4KeL4KaX4KeN4Kav4Kak4Ka+IOCmr+CmvuCmmuCm' +
    'vuCmhyDgppXgprDgp4cg4Kao4Ka/4Kao4KWkIOCmquCnjeCmsOCmpeCmruCnhyDgppXgpqXgpr4g4Kas4Kay4KeHLCDgprjgpq7g' +
    'p43gpq3gpqwg4Ka54Kay4KeHIOCmrOCmvuCmuOCmvuCmr+CmvCDgpqbgp4fgppbgpr4g4KaV4Kaw4KeHIOCmpOCmvuCmsOCmquCm' +
    'sCDgpqvgpr8g4Kag4Ka/4KaVIOCmleCmsOCngeCmqOClpCcsCiAgICBjYXJyZW50OiAn4pqg77iPIOCml+CmvuCmoeCmvOCmvyDg' +
    'ppMg4Kah4KeN4Kaw4Ka+4KaH4Kat4Ka+4KawIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4cg4Kat4Ka+4Kah4Ka84Ka+IOCmoOCm' +
    'v+CmlSDgppXgprDgp4HgpqjgpaQg4KaF4KaX4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr7gpqjgp4vgprAg' +
    '4KaG4KaX4KeHIOCml+CmvuCmoeCmvOCmvyDgpqbgp4fgppbgp4cg4Kao4Ka/4Kao4KWkJywKICAgIGFncmk6ICfimqDvuI8g4Kar' +
    '4Ka44KayIOCmpuCnh+CmluCnhyDgppPgppzgpqgv4Kau4Ka+4KaoIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgp4cg4Kaf4Ka+4KaV' +
    '4Ka+IOCmpuCmv+CmqOClpCDgpoXgpprgp4fgpqjgpr4g4KaV4Ka+4KaJ4KaV4KeHIOCmquCngeCmsOCniyDgpp/gpr7gppXgpr4g' +
    '4KaF4KaX4KeN4Kaw4Ka/4KauIOCmquCmvuCmoOCmvuCmrOCnh+CmqCDgpqjgpr7gpaQnCiAgfVt0XTsKICBjb25zdCBwaG90b3Mg' +
    'PSAobC5waG90b3MgfHwgW10pLmxlbmd0aAogICAgPyBgPGRpdiBjbGFzcz0iZGV0YWlsLXBob3RvcyI+PGltZyBjbGFzcz0ibWFp' +
    'biIgaWQ9Im1haW5QaG90byIgc3JjPSIke2VzYyhsLnBob3Rvc1swXSl9IiBhbHQ9IiR7ZXNjKGwudGl0bGUpfSI+CiAgICAgICAk' +
    'e2wucGhvdG9zLmxlbmd0aCA+IDEgPyBgPGRpdiBjbGFzcz0idGh1bWJzIj4ke2wucGhvdG9zLm1hcCgocCwgaSkgPT4KICAgICAg' +
    'ICAgYDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0idGh1bWItYnRuIiBkYXRhLXNyYz0iJHtlc2MocCl9IiBhcmlhLWN1cnJl' +
    'bnQ9IiR7aSA9PT0gMH0iIGFyaWEtbGFiZWw9IiR7dG9CbihpICsgMSl9IOCmqOCmruCnjeCmrOCmsCDgppvgpqzgpr8iPjxpbWcg' +
    'c3JjPSIke2VzYyhwKX0iIGFsdD0iIj48L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj5gIDogJyd9PC9kaXY+YAogICAgOiBgPGRp' +
    'diBjbGFzcz0iZGV0YWlsLW5vLXBob3RvIj4ke25vUGhvdG9Tdmd9PC9kaXY+YDsKICBjb25zdCB3aGVuID0gbmV3IERhdGUobC5j' +
    'cmVhdGVkQXQpLnRvTG9jYWxlRGF0ZVN0cmluZygnYm4tQkQnLCB7IGRheTogJ251bWVyaWMnLCBtb250aDogJ2xvbmcnLCB5ZWFy' +
    'OiAnbnVtZXJpYycgfSk7CiAgY29uc3Qgc2ltaWxhciA9IGxpc3RpbmdzLmZpbHRlcih4ID0+IHguaWQgIT09IGwuaWQgJiYgdHlw' +
    'ZU9mKHgpID09PSB0ICYmICh0ICE9PSAnbWFya2V0JyB8fCB4LmNhdGVnb3J5ID09PSBsLmNhdGVnb3J5KSAmJiB4LnN0YXR1cyA9' +
    'PT0gJ2FjdGl2ZScgJiYKICAgICEoc2VsbGVyQWRzIHx8IFtdKS5zb21lKHNhID0+IHNhLmlkID09PSB4LmlkKSkuc2xpY2UoMCwg' +
    'NCk7CgogICQoJyNkZXRhaWxCb2R5JykuaW5uZXJIVE1MID0gYAogICAgJHtzb2xkID8gYDxwPjxzcGFuIGNsYXNzPSJiYWRnZSBz' +
    'b2xkIiBzdHlsZT0icG9zaXRpb246c3RhdGljIj4ke2VzYyhTT0xEX0xBQkVMU1t0XSl9PC9zcGFuPjwvcD5gIDogJyd9CiAgICAk' +
    'e2V4cGlyZWQgPyAnPHA+PHNwYW4gY2xhc3M9ImJhZGdlIGV4cGlyZWQiIHN0eWxlPSJwb3NpdGlvbjpzdGF0aWMiPuCmruCnh+Cm' +
    'r+CmvOCmvuCmpiDgprbgp4fgprc8L3NwYW4+PC9wPicgOiAnJ30KICAgICR7bC5mZWF0dXJlZCAmJiAhc29sZCAmJiAhZXhwaXJl' +
    'ZCA/ICc8cD48c3BhbiBjbGFzcz0iYmFkZ2UiIHN0eWxlPSJwb3NpdGlvbjpzdGF0aWMiPuKYhSDgprjgp4fgprDgpr4g4Kas4Ka/' +
    '4Kac4KeN4Kae4Ka+4Kaq4KaoPC9zcGFuPjwvcD4nIDogJyd9CiAgICAke3ByaWNlRHJvcHBlZCA/ICc8cD48c3BhbiBjbGFzcz0i' +
    'YmFkZ2UgZHJvcCIgc3R5bGU9InBvc2l0aW9uOnN0YXRpYyI+4oaTIOCmpuCmvuCmriDgppXgpq7gp4fgppvgp4c8L3NwYW4+PC9w' +
    'PicgOiAnJ30KICAgICR7dCA9PT0gJ3dob2xlc2FsZScgJiYgbC52ZXJpZmllZFNlbGxlciA/ICc8cD48c3BhbiBjbGFzcz0iYmFk' +
    'Z2UgdmVyaWZpZWQiIHN0eWxlPSJwb3NpdGlvbjpzdGF0aWMiPuKckyDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4Ka+IOCmrOCmv+Cm' +
    'leCnjeCmsOCnh+CmpOCmvjwvc3Bhbj48L3A+JyA6ICcnfQogICAgJHtwaG90b3N9CiAgICA8aDIgY2xhc3M9ImRldGFpbC10aXRs' +
    'ZSI+JHtlc2MobC50aXRsZSl9PC9oMj4KICAgIDxkaXYgY2xhc3M9ImRldGFpbC1wcmljZSI+JHtwcmljZUxpbmUobCl9JHtwcmlj' +
    'ZURyb3BwZWQgPyBgIDxzIGNsYXNzPSJvbGQtcHJpY2UiPiR7dGFrYShsLnByZXZpb3VzUHJpY2UpfTwvcz5gIDogJyd9JHtsLm5l' +
    'Z290aWFibGUgJiYgdCAhPT0gJ2Jsb29kJyAmJiB0ICE9PSAnbG9zdGZvdW5kJyAmJiB0ICE9PSAncmVxdWlyZW1lbnQnID8gJyA8' +
    'c3BhbiBjbGFzcz0icGlsbCBwaWxsLW5lZyI+4Kam4Ka+4KauIOCmhuCmsuCni+CmmuCmqOCmviDgppXgprDgpr4g4Kav4Ka+4Kas' +
    '4KeHPC9zcGFuPicgOiAnJ308L2Rpdj4KICAgIDxkaXYgY2xhc3M9Im1ldGEiPvCfk40gJHtlc2MobC5hcmVhKX0sICR7ZXNjKGwu' +
    'ZGlzdHJpY3QpfSR7ZGlzdGFuY2VUZXh0KGwpID8gJyDCtyA8c3BhbiBjbGFzcz0iZGlzdCI+JyArIGVzYyhkaXN0YW5jZVRleHQo' +
    'bCkpICsgJzwvc3Bhbj4nIDogJyd9IMK3ICR7dGltZUFnbyhsLnJlbmV3ZWRBdCB8fCBsLmNyZWF0ZWRBdCl9JHtsLnZpZXdzID8g' +
    'JyDCtyAnICsgdG9CbihsLnZpZXdzKSArICcg4Kas4Ka+4KawIOCmpuCnh+CmluCmviDgprngpq/gprzgp4fgppvgp4cnIDogJyd9' +
    'PC9kaXY+CiAgICA8dGFibGUgY2xhc3M9ImRldGFpbC10YWJsZSI+CiAgICAgIDx0cj48dGQ+4Ka44KeH4Kas4Ka+PC90ZD48dGQ+' +
    'JHtlc2MoVFlQRV9MQUJFTFNbdF0pfTwvdGQ+PC90cj4KICAgICAgPHRyPjx0ZD4ke3QgPT09ICdkb2N0b3InID8gJ+CmrOCmv+Cm' +
    'tuCnh+Cmt+CmnOCnjeCmniDgpqzgpr/gprfgpq/gprwnIDogdCA9PT0gJ2pvYicgPyAn4Kaa4Ka+4KaV4Kaw4Ka/4KawIOCmp+Cm' +
    'sOCmqCcgOiB0ID09PSAnYmxvb2QnID8gJ+CmsOCmleCnjeCmpOCnh+CmsCDgppfgp43gprDgp4HgpqonIDogdCA9PT0gJ2xvc3Rm' +
    'b3VuZCcgPyAn4Kan4Kaw4KaoJyA6ICfgppXgp43gpq/gpr7gpp/gpr7gppfgprDgpr8nfTwvdGQ+PHRkPiR7ZXNjKHQgPT09ICdi' +
    'bG9vZCcgPyAobC5ibG9vZEdyb3VwIHx8IGwuY2F0ZWdvcnkpIDogbC5jYXRlZ29yeSl9PC90ZD48L3RyPgogICAgICAke3QgPT09' +
    'ICdibG9vZCcgJiYgbC5sYXN0RG9uYXRpb24gPyBgPHRyPjx0ZD7gprbgp4fgprcg4Kaw4KaV4KeN4KakIOCmpuCmv+Cmr+CmvOCn' +
    'h+Cmm+Cnh+CmqDwvdGQ+PHRkPiR7ZXNjKGwubGFzdERvbmF0aW9uKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAke3QgPT09ICds' +
    'b3N0Zm91bmQnICYmIGwuZXZlbnREYXRlID8gYDx0cj48dGQ+4Kak4Ka+4Kaw4Ka/4KaWPC90ZD48dGQ+JHtlc2MobC5ldmVudERh' +
    'dGUpfTwvdGQ+PC90cj5gIDogJyd9CiAgICAgICR7dCA9PT0gJ3dob2xlc2FsZScgJiYgbC5taW5RdHkgPyBgPHRyPjx0ZD7gppXg' +
    'pq7gpqrgppXgp43gprfgp4cg4Kao4Ka/4Kak4KeHIOCmueCmrOCnhzwvdGQ+PHRkPiR7dG9CbihsLm1pblF0eSl9IOCmquCmv+Cm' +
    'uDwvdGQ+PC90cj5gIDogJyd9CiAgICAgICR7dCA9PT0gJ3dob2xlc2FsZScgJiYgbC5kZWxpdmVyeUluZm8gPyBgPHRyPjx0ZD7g' +
    'pqHgp4fgprLgpr/gpq3gpr7gprDgpr88L3RkPjx0ZD4ke2VzYyhsLmRlbGl2ZXJ5SW5mbyl9PC90ZD48L3RyPmAgOiAnJ30KICAg' +
    'ICAgJHt0ID09PSAncmVxdWlyZW1lbnQnICYmIGwud2FudFF0eSA/IGA8dHI+PHRkPuCmleCmpOCmn+CmviDgprLgpr7gppfgpqzg' +
    'p4c8L3RkPjx0ZD4ke3RvQm4obC53YW50UXR5KX0g4Kaq4Ka/4Ka4PC90ZD48L3RyPmAgOiAnJ30KICAgICAgJHtsLmV4dHJhID8g' +
    'YDx0cj48dGQ+JHt0ID09PSAnbWlzdHJpJyA/ICfgpoXgpq3gpr/gppzgp43gpp7gpqTgpr4nIDogdCA9PT0gJ3R1aXRpb24nID8g' +
    'J+CmtuCnjeCmsOCnh+Cmo+CmvyDgppMg4Kav4KeL4KaX4KeN4Kav4Kak4Ka+JyA6IHQgPT09ICdjYXJyZW50JyA/ICfgpq3gpr7g' +
    'pqHgprzgpr7gprAg4Ka54Ka/4Ka44Ka+4KasJyA6IHQgPT09ICdhZ3JpJyA/ICfgpqrgprDgpr/gpq7gpr7gpqMnIDogJ+CmpOCm' +
    'peCnjeCmryd9PC90ZD48dGQ+JHtlc2MobC5leHRyYSl9PC90ZD48L3RyPmAgOiAnJ30KICAgICAgJHtsLnBheW1lbnRUZXJtcyA/' +
    'IGA8dHI+PHRkPuCmquCnh+CmruCnh+CmqOCnjeCmn+Cnh+CmsCDgprbgprDgp43gpqQ8L3RkPjx0ZD7wn5K1ICR7ZXNjKGwucGF5' +
    'bWVudFRlcm1zKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAke3QgPT09ICd3aG9sZXNhbGUnID8gYDx0cj48dGQ+4Kas4Ka/4KaV' +
    '4KeN4Kaw4KeH4Kak4Ka+IOCmr+CmvuCmmuCmvuCmhzwvdGQ+PHRkPiR7bC52ZXJpZmllZFNlbGxlciA/ICfinJMg4Kav4Ka+4Kaa' +
    '4Ka+4KaHIOCmleCmsOCmviDgpqzgpr/gppXgp43gprDgp4fgpqTgpr4nIDogJ+Cmj+CmluCmqOCniyDgpq/gpr7gpprgpr7gpocg' +
    '4KaV4Kaw4Ka+IOCmueCmr+CmvOCmqOCmvyd9PC90ZD48L3RyPmAgOiAnJ30KICAgICAgJHt0ID09PSAnbWFya2V0JyA/IGA8dHI+' +
    'PHRkPuCmheCmrOCmuOCnjeCmpeCmvjwvdGQ+PHRkPiR7ZXNjKGwuY29uZGl0aW9uKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAk' +
    'e2wub3JnID8gYDx0cj48dGQ+JHt0ID09PSAnZG9jdG9yJyA/ICfgpprgp4fgpq7gp43gpqzgpr7gprAnIDogdCA9PT0gJ2pvYicg' +
    'PyAn4Kaq4KeN4Kaw4Kak4Ka/4Ka34KeN4Kag4Ka+4KaoJyA6IHQgPT09ICd3aG9sZXNhbGUnID8gJ+CmpuCni+CmleCmvuCmqC/g' +
    'ppfgp4vgpqHgpr7gpongpqgnIDogdCA9PT0gJ3JlcXVpcmVtZW50JyA/ICfgppXgp43gprDgp4fgpqTgpr7gprAg4Kam4KeL4KaV' +
    '4Ka+4KaoJyA6ICfgpqjgpr7gpq4nfTwvdGQ+PHRkPiR7ZXNjKGwub3JnKX08L3RkPjwvdHI+YCA6ICcnfQogICAgICAke3QgPT09' +
    'ICdkb2N0b3InICYmIGwudmlzaXRpbmdUaW1lID8gYDx0cj48dGQ+4Kaw4KeL4KaX4KeAIOCmpuCnh+CmluCmvuCmsCDgprjgpq7g' +
    'pq/gprw8L3RkPjx0ZD4ke2VzYyhsLnZpc2l0aW5nVGltZSl9PC90ZD48L3RyPmAgOiAnJ30KICAgICAgJHt0ID09PSAncmVudCcg' +
    'JiYgbC5yb29tcyA/IGA8dHI+PHRkPuCmsOCngeCmri/gpqzgpr7gpqXgprDgp4Hgpq48L3RkPjx0ZD4ke2VzYyhsLnJvb21zKX08' +
    'L3RkPjwvdHI+YCA6ICcnfQogICAgICA8dHI+PHRkPiR7dCA9PT0gJ2RvY3RvcicgPyAn4Kaa4KeH4Kau4KeN4Kas4Ka+4Kaw4KeH' +
    '4KawIOCmoOCmv+CmleCmvuCmqOCmvicgOiAn4Kag4Ka/4KaV4Ka+4Kao4Ka+J308L3RkPjx0ZD4ke2VzYyhsLmFyZWEpfSwgJHtl' +
    'c2MobC5kaXN0cmljdCl9PC90ZD48L3RyPgogICAgICA8dHI+PHRkPiR7c2VsbGVyTGFiZWx9PC90ZD48dGQ+JHtlc2MobC5zZWxs' +
    'ZXJOYW1lKX08L3RkPjwvdHI+CiAgICAgIDx0cj48dGQ+4Kau4KeL4Kas4Ka+4KaH4KayPC90ZD48dGQ+PGEgaHJlZj0idGVsOiR7' +
    'ZXNjKGludGwpfSI+JHt0b0JuKG1vYmlsZSl9PC9hPjwvdGQ+PC90cj4KICAgICAgPHRyPjx0ZD7gpqrgp4vgprjgp43gpp/gp4fg' +
    'prAg4Kak4Ka+4Kaw4Ka/4KaWPC90ZD48dGQ+JHtlc2Mod2hlbil9PC90ZD48L3RyPgogICAgPC90YWJsZT4KICAgICR7bC5kZXNj' +
    'cmlwdGlvbiA/IGA8aDM+4Kas4Ka/4Ka44KeN4Kak4Ka+4Kaw4Ka/4KakPC9oMz48cCBjbGFzcz0iZGVzYyI+JHtlc2MobC5kZXNj' +
    'cmlwdGlvbil9PC9wPmAgOiAnJ30KICAgICR7c29sZAogICAgICA/IGA8cCBjbGFzcz0ic29sZC1ub3RlIj7gpo/gpocg4Kaq4KeL' +
    '4Ka44KeN4Kaf4Kaf4Ka/IOCmtuCnh+CmtyAoJHtlc2MoU09MRF9MQUJFTFNbdF0pfSngpaQg4Kao4Ka/4Kaa4KeHIOCmj+CmleCm' +
    'hyDgpqfgprDgpqjgp4fgprAg4KaF4Kao4KeN4KavIOCmquCni+CmuOCnjeCmnyDgpqbgp4fgppbgp4HgpqjgpaQ8L3A+YAogICAg' +
    'ICA6IGV4cGlyZWQKICAgICAgPyAnPHAgY2xhc3M9InNvbGQtbm90ZSI+4KaP4KaHIOCmquCni+CmuOCnjeCmn+Cnh+CmsCDgp6ng' +
    'p6Yg4Kam4Ka/4Kao4KeH4KawIOCmruCnh+Cmr+CmvOCmvuCmpiDgprbgp4fgprfgpaQg4Kaq4KeL4Ka44KeN4Kaf4Kam4Ka+4Kak' +
    '4Ka+IOCmueCmsuCnhyDgpqjgpr/gpprgp4cg4KaX4KeL4Kaq4KaoIOCmleCni+CmoSDgpqbgpr/gpq/gprzgp4cg4oCc4KaG4Kas' +
    '4Ka+4KawIOCmmuCmvuCmsuCngSDgppXgprDgp4HgpqjigJ0g4Kaa4Ka+4Kaq4KeB4KaoIOKAlCDgpobgpqzgpr7gprAg4Kep4Kem' +
    'IOCmpuCmv+CmqCDgpprgpr7gprLgp4Eg4Ka54Kas4KeH4KWkPC9wPicKICAgICAgOiBgPGRpdiBjbGFzcz0iY29udGFjdC1yb3ci' +
    'PgogICAgICAgICAgIDxhIGNsYXNzPSJidG4gYnRuLWdyZWVuIiBocmVmPSJ0ZWw6JHtlc2MoaW50bCl9Ij7wn5OeIOCmleCmsiDg' +
    'ppXgprDgp4Hgpqg8L2E+CiAgICAgICAgICAgPGEgY2xhc3M9ImJ0biBidG4td2EiIHRhcmdldD0iX2JsYW5rIiByZWw9Im5vb3Bl' +
    'bmVyIiBocmVmPSJodHRwczovL3dhLm1lLyR7ZXNjKGludGwuc2xpY2UoMSkpfT90ZXh0PSR7ZW5jb2RlVVJJQ29tcG9uZW50KHQg' +
    'PT09ICd3aG9sZXNhbGUnID8gJ+CmhuCmuOCmuOCmvuCmsuCmvuCmruCngSDgpobgprLgpr7gpofgppXgp4Hgpq4sIOCmj+CmhyDg' +
    'pqrgpr7gpofgppXgpr7gprDgpr8g4Kau4Ka+4Kay4KeH4KawIOCmpuCmvuCmriDgppzgpr7gpqjgpqTgp4cg4Kaa4Ka+4KaH4KWk' +
    'IOCmruCmvuCmsuCmn+Cmvjog4oCYJyArIGwudGl0bGUgKyAn4oCZJyArIChsLm1pblF0eSA/ICfgpaQg4KaV4Kau4Kaq4KaV4KeN' +
    '4Ka34KeHICcgKyB0b0JuKGwubWluUXR5KSArICcg4Kaq4Ka/4Ka4IOCmqOCmv+CmsuCnhyDgpqrgp43gprDgpqTgpr8g4Kaq4Ka/' +
    '4Ka44KeH4KawIOCmpuCmvuCmriDgppXgpqQg4Kaq4Kah4Ka84Kas4KeHPyDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8g4KaV4KeA' +
    '4Kat4Ka+4Kas4KeHIOCmueCmrOCnhyDgppzgpr7gpqjgpr7gpqzgp4fgpqjgpaQnIDogJ+ClpCDgppXgpqQg4Kaq4Ka/4Ka4IOCm' +
    'qOCmv+CmsuCnhyDgpqbgpr7gpq4g4KaV4KakIOCmquCmoeCmvOCmrOCnhyDgppzgpr7gpqjgpr7gpqzgp4fgpqjgpaQnKSA6IHQg' +
    'PT09ICdyZXF1aXJlbWVudCcgPyAn4KaG4Ka44Ka44Ka+4Kay4Ka+4Kau4KeBIOCmhuCmsuCmvuCmh+CmleCngeCmriwgQXBuYXIg' +
    'U2hlYmEt4Kak4KeHIOCmpuCnh+CmluCmsuCmvuCmriDgpobgpqrgpqjgpr7gprAg4oCYJyArIGwudGl0bGUgKyAn4oCZIOCmsuCm' +
    'vuCml+CmrOCnhycgKyAobC53YW50UXR5ID8gJyAoJyArIHRvQm4obC53YW50UXR5KSArICcg4Kaq4Ka/4Ka4KScgOiAnJykgKyAn' +
    '4KWkIOCmhuCmruCmvyDgpqrgpr7gpofgppXgpr7gprDgpr8g4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+LCDgpobgpq7gpr7gprAg' +
    '4KaV4Ka+4Kab4KeHIOCmj+CmhyDgpq7gpr7gprIg4KaG4Kab4KeH4KWkIOCmpuCmvuCmriDgppMg4Kah4KeH4Kay4Ka/4Kat4Ka+' +
    '4Kaw4Ka/IOCmqOCmv+Cmr+CmvOCnhyDgppXgpqXgpr4g4Kas4Kay4Kak4KeHIOCmmuCmvuCmh+ClpCcgOiAn4KaG4Ka44Ka44Ka+' +
    '4Kay4Ka+4Kau4KeBIOCmhuCmsuCmvuCmh+CmleCngeCmriwgQXBuYXIgU2hlYmEt4Kak4KeHIOCmhuCmquCmqOCmvuCmsCDigJgn' +
    'ICsgbC50aXRsZSArICfigJkg4Kaq4KeL4Ka44KeN4Kaf4Kaf4Ka+IOCmpuCnh+CmluCmsuCmvuCmruClpCDgpo/gpp/gpr4g4KaV' +
    '4Ka/IOCmj+CmluCmqOCniyDgpobgppvgp4c/Jyl9Ij4ke3QgPT09ICd3aG9sZXNhbGUnID8gJ/Cfkqwg4Kam4Ka+4KauIOCmnOCm' +
    'vuCmqOCmpOCnhyDgpprgpr7gpocnIDogdCA9PT0gJ3JlcXVpcmVtZW50JyA/ICfwn5KsIOCmruCmvuCmsiDgpobgppvgp4csIOCm' +
    'leCmpeCmviDgpqzgprLgp4HgpqgnIDogJ/Cfkqwg4Ka54KeL4Kav4Ka84Ka+4Kaf4Ka44KaF4KeN4Kav4Ka+4KaqJ308L2E+CiAg' +
    'ICAgICAgIDwvZGl2PgogICAgICAgICAke3QgPT09ICd3aG9sZXNhbGUnID8gJzxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGlu' +
    'ZSBzaG9wLWRldGFpbC1idG4iIHR5cGU9ImJ1dHRvbiIgaWQ9InNob3BCdG4iPvCfj6og4Kas4Ka/4KaV4KeN4Kaw4KeH4Kak4Ka+' +
    '4KawIOCmuOCmrCDgpq7gpr7gprIg4Kam4KeH4KaW4KeB4KaoJyArIChsLm9yZyA/ICcg4oCUICcgKyBlc2MobC5vcmcpIDogJycp' +
    'ICsgJzwvYnV0dG9uPicgOiAnJ30KICAgICAgICAgPHAgY2xhc3M9ImhpbnQiPiR7c2FmZXR5Tm90ZX08L3A+YH0KICAgIDxkaXYg' +
    'Y2xhc3M9ImRldGFpbC10b29scyI+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBp' +
    'ZD0ic2hhcmVCdG4iPuKGlyDgprbgp4fgpq/gprzgpr7gprAg4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAgIDxidXR0b24gY2xh' +
    'c3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iZGV0YWlsRmF2QnRuIiBhcmlhLXByZXNzZWQ9IiR7aXNGYXYo' +
    'bC5pZCl9Ij4ke2lzRmF2KGwuaWQpID8gJ+KdpCDgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+4Kav4Ka8' +
    'IOCmhuCmm+CnhycgOiAn4pmhIOCmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqTgpr7gprLgpr/gppXgpr7gpq/gprwg4Kaw4Ka+4KaW' +
    '4KeB4KaoJ308L2J1dHRvbj4KICAgIDwvZGl2PgogICAgPGRpdiBjbGFzcz0ic2VsbGVyLWFjdGlvbnMiPgogICAgICA8c3BhbiBj' +
    'bGFzcz0ibWV0YSI+4Kaq4KeL4Ka44KeN4Kaf4Kam4Ka+4Kak4Ka+IOCmueCmsuCnhzo8L3NwYW4+CiAgICAgIDxidXR0b24gY2xh' +
    'c3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0iZWRpdEJ0biI+4Kaq4KeL4Ka44KeN4KafIOCmrOCmpuCmsuCm' +
    'vuCmqDwvYnV0dG9uPgogICAgICAke3NvbGQgfHwgZXhwaXJlZAogICAgICAgID8gJzxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0' +
    'bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0icmVhY3RpdmF0ZUJ0biI+4KaG4Kas4Ka+4KawIOCmmuCmvuCmsuCngSDgppXgprDgp4Hg' +
    'pqg8L2J1dHRvbj4nCiAgICAgICAgOiAodCA9PT0gJ2RvY3RvcicgfHwgdCA9PT0gJ2J1c2luZXNzJykgPyAnJwogICAgICAgIDog' +
    'YDxidXR0b24gY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgdHlwZT0iYnV0dG9uIiBpZD0ic29sZEJ0biI+JHtlc2MoU09MRF9MQUJF' +
    'TFNbdF0pfSDgprLgpr/gppbgp4Hgpqg8L2J1dHRvbj5gfQogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIHR5' +
    'cGU9ImJ1dHRvbiIgaWQ9ImRlbGV0ZUJ0biI+4Kaq4KeL4Ka44KeN4KafIOCmruCngeCmm+CngeCmqDwvYnV0dG9uPgogICAgICAk' +
    'e2FkbWluUGFzc3dvcmQoKSA/IGA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLXJlZCIgdHlwZT0iYnV0dG9uIiBpZD0iZmVhdHVyZUJ0' +
    'biI+JHtsLmZlYXR1cmVkID8gJ+CmuOCnh+CmsOCmviDgpqXgp4fgppXgp4cg4Ka44Kaw4Ka+4KaoJyA6ICfimIUg4Ka44KeH4Kaw' +
    '4Ka+IOCmleCmsOCngeCmqCd9PC9idXR0b24+CiAgICAgICR7dCA9PT0gJ3dob2xlc2FsZScgPyBgPGJ1dHRvbiBjbGFzcz0iYnRu' +
    'IGJ0bi1yZWQiIHR5cGU9ImJ1dHRvbiIgaWQ9InZlcmlmeUJ0biI+JHtsLnZlcmlmaWVkU2VsbGVyID8gJ+KckyDgpq/gpr7gpprg' +
    'pr7gpocg4Kak4KeB4Kay4KeHIOCmqOCmv+CmqCcgOiAn4pyTIOCmr+CmvuCmmuCmvuCmhyDgppXgprDgpr4g4Kas4Ka/4KaV4KeN' +
    '4Kaw4KeH4Kak4Ka+IOCmleCmsOCngeCmqCd9PC9idXR0b24+YCA6ICcnfQogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gYnRuLXJl' +
    'ZCIgdHlwZT0iYnV0dG9uIiBpZD0iaGlkZUJ0biI+JHtsLnN0YXR1cyA9PT0gJ2hpZGRlbicgPyAn4KaG4Kas4Ka+4KawIOCmpuCn' +
    'h+CmluCmvuCmqCcgOiAn4Kay4KeB4KaV4Ka/4Kav4Ka84KeHIOCmq+Cnh+CmsuCngeCmqCd9PC9idXR0b24+YCA6ICcnfQogICAg' +
    'ICA8YnV0dG9uIGNsYXNzPSJyZXBvcnQtbGluayIgdHlwZT0iYnV0dG9uIiBpZD0icmVwb3J0QnRuIj7gprDgpr/gpqrgp4vgprDg' +
    'p43gpp8g4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICA8L2Rpdj4KICAgICR7KHNlbGxlckFkcyB8fCBbXSkubGVuZ3RoID8gYDxk' +
    'aXYgY2xhc3M9InNpbWlsYXIiPjxoMz7gpo/gpocg4Kao4Kau4KeN4Kas4Kaw4KeH4KawIOCmheCmqOCnjeCmryDgpqrgp4vgprjg' +
    'p43gpp88L2gzPjxkaXYgY2xhc3M9InNpbWlsYXItZ3JpZCIgaWQ9InNlbGxlckdyaWQiPiR7c2VsbGVyQWRzLm1hcChjYXJkSHRt' +
    'bCkuam9pbignJyl9PC9kaXY+PC9kaXY+YCA6ICcnfQogICAgJHtzaW1pbGFyLmxlbmd0aCA/IGA8ZGl2IGNsYXNzPSJzaW1pbGFy' +
    'Ij48aDM+4KaP4KaV4KaHIOCmp+CmsOCmqOCnh+CmsCDgpobgprDgppMg4Kaq4KeL4Ka44KeN4KafPC9oMz48ZGl2IGNsYXNzPSJz' +
    'aW1pbGFyLWdyaWQiIGlkPSJzaW1pbGFyR3JpZCI+JHtzaW1pbGFyLm1hcChjYXJkSHRtbCkuam9pbignJyl9PC9kaXY+PC9kaXY+' +
    'YCA6ICcnfWA7CiAgb3Blbk1vZGFsKCcjZGV0YWlsTW9kYWwnKTsKICAkKCcjZGV0YWlsTW9kYWwnKS5zY3JvbGxUb3AgPSAwOwoK' +
    'ICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudGh1bWItYnRuJykuZm9yRWFjaCh0ID0+IHQuYWRkRXZlbnRMaXN0ZW5lcign' +
    'Y2xpY2snLCAoKSA9PiB7CiAgICAkKCcjbWFpblBob3RvJykuc3JjID0gdC5kYXRhc2V0LnNyYzsKICAgIGRvY3VtZW50LnF1ZXJ5' +
    'U2VsZWN0b3JBbGwoJy50aHVtYi1idG4nKS5mb3JFYWNoKHggPT4geC5zZXRBdHRyaWJ1dGUoJ2FyaWEtY3VycmVudCcsIFN0cmlu' +
    'Zyh4ID09PSB0KSkpOwogIH0pKTsKICBjb25zdCBzaW0gPSAkKCcjc2ltaWxhckdyaWQnKTsKICBpZiAoc2ltKSBiaW5kQ2FyZHMo' +
    'c2ltKTsKICBjb25zdCBzZWxsZXJHcmlkID0gJCgnI3NlbGxlckdyaWQnKTsKICBpZiAoc2VsbGVyR3JpZCkgYmluZENhcmRzKHNl' +
    'bGxlckdyaWQpOwoKICBjb25zdCBzaG9wQnRuID0gJCgnI3Nob3BCdG4nKTsKICBpZiAoc2hvcEJ0bikgc2hvcEJ0bi5hZGRFdmVu' +
    'dExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5TaG9wKHsgZnJvbTogbC5pZCB9KSk7CiAgJCgnI3NoYXJlQnRuJykuYWRkRXZl' +
    'bnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzaGFyZUFkKGwpKTsKICAkKCcjZGV0YWlsRmF2QnRuJykuYWRkRXZlbnRMaXN0ZW5l' +
    'cignY2xpY2snLCBlID0+IHsKICAgIGNvbnN0IGFkZGVkID0gdG9nZ2xlRmF2KGwuaWQsIGwucHJpY2UpOwogICAgZS5jdXJyZW50' +
    'VGFyZ2V0LnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKGFkZGVkKSk7CiAgICBlLmN1cnJlbnRUYXJnZXQudGV4' +
    'dENvbnRlbnQgPSBhZGRlZCA/ICfinaQg4Kaq4Kab4Kao4KeN4Kam4KeH4KawIOCmpOCmvuCmsuCmv+CmleCmvuCmr+CmvCDgpobg' +
    'ppvgp4cnIDogJ+KZoSDgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+4Kav4Ka8IOCmsOCmvuCmluCngeCm' +
    'qCc7CiAgICB0b2FzdChhZGRlZCA/ICfgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+4Kav4Ka8IOCmsOCm' +
    'vuCmluCmviDgprngpq/gprzgp4fgppvgp4cg4p2kJyA6ICfgpqrgppvgpqjgp43gpqbgp4fgprAg4Kak4Ka+4Kay4Ka/4KaV4Ka+' +
    'IOCmpeCnh+CmleCnhyDgprjgprDgpr7gpqjgp4sg4Ka54Kav4Ka84KeH4Kab4KeHJyk7CiAgfSk7CgogIGNvbnN0IGNvZGUgPSBh' +
    'ZG1pblBhc3N3b3JkKCkgPyAnJyA6IHRvRW4ocHJvbXB0KCfgpobgpqrgpqjgpr7gprAg4KaX4KeL4Kaq4KaoIOCmleCni+CmoeCm' +
    'n+CmvyDgprLgpr/gppbgp4HgpqggKOCmquCni+CmuOCnjeCmnyDgppXgprDgpr7gprAg4Ka44Kau4Kav4Ka8IOCmquCnh+Cmr+Cm' +
    'vOCnh+Cmm+Cmv+CmsuCnh+CmqCk6JykgfHwgJycpLnRyaW0oKTsKICBjb25zdCBzZWxsZXJBY3Rpb24gPSBhc3luYyAocGF0aCwg' +
    'bWV0aG9kLCBib2R5LCBkb25lTXNnKSA9PiB7CiAgICB0cnkgewogICAgICBhd2FpdCBhcGkocGF0aCwgeyBtZXRob2QsIGJvZHk6' +
    'IEpTT04uc3RyaW5naWZ5KGJvZHkpLCBoZWFkZXJzOiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0gfSk7' +
    'CiAgICAgIGNsb3NlTW9kYWxzKCk7CiAgICAgIGxvYWRMaXN0aW5ncygpOwogICAgICB0b2FzdChkb25lTXNnKTsKICAgIH0gY2F0' +
    'Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlKTsgfQogIH07CiAgY29uc3Qgc29sZEJ0biA9ICQoJyNzb2xkQnRuJyk7CiAgaWYgKHNv' +
    'bGRCdG4pIHNvbGRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICBjb25zdCBjb2RlID0gYXNrQ29kZSgp' +
    'OwogICAgaWYgKCFhZG1pblBhc3N3b3JkKCkgJiYgIWNvZGUpIHJldHVybjsKICAgIHNlbGxlckFjdGlvbihgL2FwaS9saXN0aW5n' +
    'cy8ke2wuaWR9L3NvbGRgLCAnUE9TVCcsIHsgY29kZSB9LCAn4Kan4Kao4KeN4Kav4Kas4Ka+4KamISDgpqrgp4vgprjgp43gpp/g' +
    'p4cg4Ka24KeH4Ka3IOCmrOCmsuCnhyDgprLgp4fgppbgpr4g4Ka54Kav4Ka84KeH4Kab4KeH4KWkJyk7CiAgfSk7CiAgY29uc3Qg' +
    'cmVhY3RCdG4gPSAkKCcjcmVhY3RpdmF0ZUJ0bicpOwogIGlmIChyZWFjdEJ0bikgcmVhY3RCdG4uYWRkRXZlbnRMaXN0ZW5lcign' +
    'Y2xpY2snLCAoKSA9PiB7CiAgICBjb25zdCBjb2RlID0gYXNrQ29kZSgpOwogICAgaWYgKCFhZG1pblBhc3N3b3JkKCkgJiYgIWNv' +
    'ZGUpIHJldHVybjsKICAgIHNlbGxlckFjdGlvbihgL2FwaS9saXN0aW5ncy8ke2wuaWR9L3JlYWN0aXZhdGVgLCAnUE9TVCcsIHsg' +
    'Y29kZSB9LCAn4Kaq4KeL4Ka44KeN4KafIOCmhuCmrOCmvuCmsCDgpprgpr7gprLgp4Eg4KaV4Kaw4Ka+IOCmueCmr+CmvOCnh+Cm' +
    'm+Cnh+ClpCcpOwogIH0pOwogICQoJyNkZWxldGVCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgIGlm' +
    'ICghY29uZmlybSgn4Kaq4KeL4Ka44KeN4Kaf4Kaf4Ka/IOCmuOCmpOCnjeCmr+Cmv+CmhyDgpq7gp4Hgppvgp4cg4Kar4KeH4Kay' +
    '4Kas4KeH4KaoPycpKSByZXR1cm47CiAgICBjb25zdCBjb2RlID0gYXNrQ29kZSgpOwogICAgaWYgKCFhZG1pblBhc3N3b3JkKCkg' +
    'JiYgIWNvZGUpIHJldHVybjsKICAgIHNlbGxlckFjdGlvbihgL2FwaS9saXN0aW5ncy8ke2wuaWR9YCwgJ0RFTEVURScsIHsgY29k' +
    'ZSB9LCAn4Kaq4KeL4Ka44KeN4KafIOCmruCngeCmm+CnhyDgpqvgp4fgprLgpr4g4Ka54Kav4Ka84KeH4Kab4KeH4KWkJyk7CiAg' +
    'fSk7CiAgJCgnI2VkaXRCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgIGNvbnN0IGNvZGUgPSBhc2tD' +
    'b2RlKCk7CiAgICBpZiAoIWFkbWluUGFzc3dvcmQoKSAmJiAhY29kZSkgcmV0dXJuOwogICAgb3BlbkVkaXQobCwgY29kZSk7CiAg' +
    'fSk7CiAgY29uc3QgZmVhdHVyZUJ0biA9ICQoJyNmZWF0dXJlQnRuJyk7CiAgaWYgKGZlYXR1cmVCdG4pIGZlYXR1cmVCdG4uYWRk' +
    'RXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PgogICAgc2VsbGVyQWN0aW9uKGAvYXBpL2xpc3RpbmdzLyR7bC5pZH0vZmVhdHVy' +
    'ZWAsICdQT1NUJywgeyBmZWF0dXJlZDogIWwuZmVhdHVyZWQgfSwgbC5mZWF0dXJlZCA/ICfgprjgp4fgprDgpr4g4Kal4KeH4KaV' +
    '4KeHIOCmuOCmsOCmvuCmqOCniyDgprngpq/gprzgp4fgppvgp4fgpaQnIDogJ+CmuOCnh+CmsOCmviDgpqzgpr/gppzgp43gpp7g' +
    'pr7gpqrgpqgg4KaV4Kaw4Ka+IOCmueCmr+CmvOCnh+Cmm+CnhyDimIUnKSk7CiAgY29uc3QgaGlkZUJ0biA9ICQoJyNoaWRlQnRu' +
    'Jyk7CiAgaWYgKGhpZGVCdG4pIGhpZGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PgogICAgc2VsbGVyQWN0aW9u' +
    'KGAvYXBpL2xpc3RpbmdzLyR7bC5pZH0vaGlkZWAsICdQT1NUJywgeyBoaWRkZW46IGwuc3RhdHVzICE9PSAnaGlkZGVuJyB9LCBs' +
    'LnN0YXR1cyA9PT0gJ2hpZGRlbicgPyAn4Kas4Ka/4Kac4KeN4Kae4Ka+4Kaq4KaoIOCmhuCmrOCmvuCmsCDgpqbgp4fgppbgpr7g' +
    'pqjgp4sg4Ka54Kaa4KeN4Kab4KeH4KWkJyA6ICfgpqzgpr/gppzgp43gpp7gpr7gpqrgpqgg4Kay4KeB4KaV4Ka/4Kav4Ka84KeH' +
    'IOCmq+Cnh+CmsuCmviDgprngpq/gprzgp4fgppvgp4fgpaQnKSk7CiAgY29uc3QgdmVyaWZ5QnRuID0gJCgnI3ZlcmlmeUJ0bicp' +
    'OwogIGlmICh2ZXJpZnlCdG4pIHZlcmlmeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+CiAgICBzZWxsZXJBY3Rp' +
    'b24oYC9hcGkvbGlzdGluZ3MvJHtsLmlkfS92ZXJpZnlgLCAnUE9TVCcsIHsgdmVyaWZpZWQ6ICFsLnZlcmlmaWVkU2VsbGVyIH0s' +
    'IGwudmVyaWZpZWRTZWxsZXIgPyAn4Kav4Ka+4Kaa4Ka+4KaHIOCmpOCngeCmsuCnhyDgpqjgp4fgppPgpq/gprzgpr4g4Ka54Kav' +
    '4Ka84KeH4Kab4KeH4KWkJyA6ICfgpq/gpr7gpprgpr7gpocg4KaV4Kaw4Ka+IOCmrOCmv+CmleCnjeCmsOCnh+CmpOCmviDgppXg' +
    'prDgpr4g4Ka54Kav4Ka84KeH4Kab4KeHIOKckycpKTsKICAkKCcjcmVwb3J0QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2sn' +
    'LCBhc3luYyAoKSA9PiB7CiAgICBjb25zdCByZWFzb24gPSBwcm9tcHQoJ+CmleCnh+CmqCDgprDgpr/gpqrgp4vgprDgp43gpp8g' +
    '4KaV4Kaw4Kab4KeH4KaoPyAo4Kat4KeB4Kav4Ka84Ka+IOCmquCni+CmuOCnjeCmnywg4Kat4KeB4KayIOCmqOCmruCnjeCmrOCm' +
    'sCwg4KaF4KaX4KeN4Kaw4Ka/4KauIOCmn+CmvuCmleCmviDgpprgp4fgpq/gprzgp4fgppvgp4cg4KaH4Kak4KeN4Kav4Ka+4Kam' +
    '4Ka/KScpOwogICAgaWYgKHJlYXNvbiA9PT0gbnVsbCkgcmV0dXJuOwogICAgdHJ5IHsKICAgICAgY29uc3QgciA9IGF3YWl0IGFw' +
    'aShgL2FwaS9saXN0aW5ncy8ke2wuaWR9L3JlcG9ydGAsIHsgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsg' +
    'cmVhc29uIH0pIH0pOwogICAgICB0b2FzdChyLm1lc3NhZ2UpOwogICAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyB9' +
    'CiAgfSk7Cn0KCi8qIC0tLS0tLS0tLS0gcGhvdG9zIC0tLS0tLS0tLS0gKi8KLyog4Kab4Kas4Ka/IOCmhuCmquCmsuCni+CmoeCn' +
    'h+CmsCDgpobgppfgp4fgpocg4Kar4KeL4Kao4KeH4KaHIOCmm+Cni+CmnyDgppXgprDgpr4g4Ka54Kav4Ka8OiDgprjgprDgp43g' +
    'pqzgp4vgpprgp43gppogMTI4MHB4LCBKUEVH4KWkCiAgIOCmp+CngOCmsCDgpofgpqjgp43gpp/gpr7gprDgpqjgp4fgpp/gp4cg' +
    '4Kak4Ka+4Kah4Ka84Ka+4Kak4Ka+4Kah4Ka84Ka/IOCmieCmoOCmrOCnhywgZGF0YWJhc2Ut4KaTIOCmm+Cni+CmnyDgpqXgpr7g' +
    'ppXgpqzgp4fgpaQgKi8KY29uc3QgUEhPVE9fTUFYX1BYID0gMTI4MDsKY29uc3QgUEhPVE9fVEFSR0VUX0NIQVJTID0gNDIwMDAw' +
    'OyAvLyBkYXRhLVVSTCDgpoXgppXgp43gprfgprAg4omIIOCnqeCnp+Cnq0tCIOCmm+CmrOCmvwpmdW5jdGlvbiBwaG90b1NjYWxl' +
    'KHcsIGgsIG1heFB4ID0gUEhPVE9fTUFYX1BYKSB7CiAgcmV0dXJuIE1hdGgubWluKDEsIG1heFB4IC8gTWF0aC5tYXgodyB8fCAx' +
    'LCBoIHx8IDEpKTsKfQphc3luYyBmdW5jdGlvbiBsb2FkUGhvdG9CaXRtYXAoZmlsZSkgewogIGlmICh3aW5kb3cuY3JlYXRlSW1h' +
    'Z2VCaXRtYXApIHsKICAgIHRyeSB7IHJldHVybiBhd2FpdCBjcmVhdGVJbWFnZUJpdG1hcChmaWxlLCB7IGltYWdlT3JpZW50YXRp' +
    'b246ICdmcm9tLWltYWdlJyB9KTsgfSBjYXRjaCB7IC8qIOCmqOCmv+CmmuCnh+CmsCDgpqrgpqUgKi8gfQogIH0KICByZXR1cm4g' +
    'bmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4gewogICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7CiAgICBpbWcub25s' +
    'b2FkID0gKCkgPT4gcmVzb2x2ZShpbWcpOwogICAgaW1nLm9uZXJyb3IgPSByZWplY3Q7CiAgICBpbWcuc3JjID0gVVJMLmNyZWF0' +
    'ZU9iamVjdFVSTChmaWxlKTsKICB9KTsKfQphc3luYyBmdW5jdGlvbiBjb21wcmVzc1Bob3RvKGZpbGUpIHsKICBjb25zdCBzcmMg' +
    'PSBhd2FpdCBsb2FkUGhvdG9CaXRtYXAoZmlsZSk7CiAgY29uc3QgdyA9IHNyYy53aWR0aCB8fCBzcmMubmF0dXJhbFdpZHRoLCBo' +
    'ID0gc3JjLmhlaWdodCB8fCBzcmMubmF0dXJhbEhlaWdodDsKICBpZiAoIXcgfHwgIWgpIHRocm93IG5ldyBFcnJvcignYmFkLWlt' +
    'YWdlJyk7CiAgY29uc3Qgc2NhbGUgPSBwaG90b1NjYWxlKHcsIGgpOwogIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVs' +
    'ZW1lbnQoJ2NhbnZhcycpOwogIGNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQodyAqIHNjYWxlKSk7CiAgY2Fu' +
    'dmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoaCAqIHNjYWxlKSk7CiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENv' +
    'bnRleHQoJzJkJyk7CiAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJzsgLy8g4Ka44KeN4Kas4Kaa4KeN4KabIFBORy3gprAg4Kaq' +
    '4KeH4Kab4Kao4KeHIOCmuOCmvuCmpuCmvgogIGN0eC5maWxsUmVjdCgwLCAwLCBjYW52YXMud2lkdGgsIGNhbnZhcy5oZWlnaHQp' +
    'OwogIGN0eC5kcmF3SW1hZ2Uoc3JjLCAwLCAwLCBjYW52YXMud2lkdGgsIGNhbnZhcy5oZWlnaHQpOwogIGlmIChzcmMuY2xvc2Up' +
    'IHNyYy5jbG9zZSgpOwogIGlmIChzcmMuc3JjICYmIFN0cmluZyhzcmMuc3JjKS5zdGFydHNXaXRoKCdibG9iOicpKSBVUkwucmV2' +
    'b2tlT2JqZWN0VVJMKHNyYy5zcmMpOwogIGxldCBvdXQgPSBjYW52YXMudG9EYXRhVVJMKCdpbWFnZS9qcGVnJywgMC44Mik7CiAg' +
    'Zm9yIChjb25zdCBxIG9mIFswLjcyLCAwLjYyLCAwLjUyXSkgewogICAgaWYgKG91dC5sZW5ndGggPD0gUEhPVE9fVEFSR0VUX0NI' +
    'QVJTKSBicmVhazsKICAgIG91dCA9IGNhbnZhcy50b0RhdGFVUkwoJ2ltYWdlL2pwZWcnLCBxKTsKICB9CiAgcmV0dXJuIG91dDsK' +
    'fQpmdW5jdGlvbiByZW5kZXJQaG90b1ByZXZpZXcoKSB7CiAgJCgnI3Bob3RvUHJldmlldycpLmlubmVySFRNTCA9IGNvbXByZXNz' +
    'ZWRQaG90b3MubWFwKChwLCBpKSA9PgogICAgYDxmaWd1cmU+PGltZyBzcmM9IiR7ZXNjKHApfSIgYWx0PSIke3RvQm4oaSArIDEp' +
    'fSDgpqjgpq7gp43gpqzgprAg4Kab4Kas4Ka/Ij48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InBob3RvLXJlbW92ZSIgZGF0' +
    'YS1ybT0iJHtpfSIgYXJpYS1sYWJlbD0i4Kab4Kas4Ka/IOCmuOCmsOCmvuCmqCI+4pyVPC9idXR0b24+PC9maWd1cmU+YCkuam9p' +
    'bignJyk7CiAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcm1dJykuZm9yRWFjaChiID0+IGIuYWRkRXZlbnRMaXN0' +
    'ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgICBjb21wcmVzc2VkUGhvdG9zLnNwbGljZShOdW1iZXIoYi5kYXRhc2V0LnJtKSwgMSk7' +
    'CiAgICByZW5kZXJQaG90b1ByZXZpZXcoKTsKICB9KSk7Cn0KJCgnI3Bob3RvcycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScs' +
    'IGFzeW5jIGUgPT4gewogIGNvbnN0IGZpbGVzID0gWy4uLmUudGFyZ2V0LmZpbGVzXTsKICBsZXQgYmFkID0gMDsKICBmb3IgKGNv' +
    'bnN0IGYgb2YgZmlsZXMpIHsKICAgIGlmIChjb21wcmVzc2VkUGhvdG9zLmxlbmd0aCA+PSA0KSB7IHRvYXN0KCfgprjgprDgp43g' +
    'pqzgp4vgpprgp43gppog4Keq4Kaf4Ka+IOCmm+CmrOCmvyDgpqbgp4fgppPgpq/gprzgpr4g4Kav4Ka+4Kas4KeH4KWkJyk7IGJy' +
    'ZWFrOyB9CiAgICB0cnkgeyBjb21wcmVzc2VkUGhvdG9zLnB1c2goYXdhaXQgY29tcHJlc3NQaG90byhmKSk7IH0gY2F0Y2ggeyBi' +
    'YWQrKzsgfQogIH0KICBpZiAoYmFkKSB0b2FzdCgn4KaV4Kav4Ka84KeH4KaV4Kaf4Ka+IOCmm+CmrOCmvyDgpqjgp4fgppPgpq/g' +
    'przgpr4g4Kav4Ka+4Kav4Ka84Kao4Ka/4KWkIEpQRyDgpqzgpr4gUE5HIOCmm+CmrOCmvyDgpqbgpr/gpqjgpaQnKTsKICBlLnRh' +
    'cmdldC52YWx1ZSA9ICcnOwogIHJlbmRlclBob3RvUHJldmlldygpOwp9KTsKCi8qIC0tLS0tLS0tLS0gcG9zdCAvIGVkaXQgLS0t' +
    'LS0tLS0tLSAqLwpjb25zdCBUWVBFX0ZPUk0gPSB7CiAgbWFya2V0OiB7IHRpdGxlOiAn4Kac4Ka/4Kao4Ka/4Ka44KeH4KawIOCm' +
    'qOCmvuCmriAqJywgdGl0bGVQaDogJ+Cmr+Cnh+CmruCmqDogU2Ftc3VuZyBHYWxheHkgQTUyIOCmruCni+CmrOCmvuCmh+Cmsics' +
    'IGNhdDogJ+CmleCnjeCmr+CmvuCmn+CmvuCml+CmsOCmvyAqJywKICAgIHByaWNlOiAn4Kam4Ka+4KauICjgpp/gpr7gppXgpr4p' +
    'IConLCBwcmljZVBoOiAn4Kav4KeH4Kau4KaoOiDgp6fgp67gp6bgp6bgp6YnLCBhcmVhOiAn4KaP4Kay4Ka+4KaV4Ka+IC8g4Kag' +
    '4Ka/4KaV4Ka+4Kao4Ka+IConLCBhcmVhUGg6ICfgpq/gp4fgpq7gpqg6IOCmruCmv+CmsOCmquCngeCmsCDgp6fgp6YnLAogICAg' +
    'c2VsbGVyOiAn4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmriAqJywgb3JnOiAnJywgcGhvdG86ICfgppzgpr/gpqjgpr/gprjgp4fg' +
    'prAg4Kab4Kas4Ka/ICjgprjgprDgp43gpqzgp4vgpprgp43gppog4Keq4Kaf4Ka+KScgfSwKICBqb2I6IHsgdGl0bGU6ICfgpprg' +
    'pr7gppXgprDgpr/gprAg4Kao4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiDgprDgp4fgprjgp43gpp/gp4HgprDg' +
    'p4fgpqjgp43gpp/gp4cg4KaT4Kav4Ka84KeH4Kaf4Ka+4KawJywgY2F0OiAn4Kaa4Ka+4KaV4Kaw4Ka/4KawIOCmp+CmsOCmqCAq' +
    'JywKICAgIHByaWNlOiAn4Ka44Kaw4KeN4Kas4Kao4Ka/4Kau4KeN4KaoIOCmrOCnh+CmpOCmqCAo4Kaf4Ka+4KaV4Ka+KScsIHBy' +
    'aWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnp+Cnq+CnpuCnpuCnpicsIGFyZWE6ICfgppXgpr7gppzgp4fgprAg4KaP4Kay4Ka+4KaV' +
    '4Ka+IConLCBhcmVhUGg6ICfgpq/gp4fgpq7gpqg6IOCmieCmpOCnjeCmpOCmsOCmviwg4Kai4Ka+4KaV4Ka+JywKICAgIHNlbGxl' +
    'cjogJ+Cmr+Cni+Cml+CmvuCmr+Cni+Cml+Cnh+CmsCDgpqzgp43gpq/gppXgp43gpqTgpr/gprAg4Kao4Ka+4KauIConLCBvcmc6' +
    'ICfgpqrgp43gprDgpqTgpr/gprfgp43gpqDgpr7gpqjgp4fgprAg4Kao4Ka+4KauJywgcGhvdG86ICfgppvgpqzgpr8gKOCmpeCm' +
    'vuCmleCmsuCnhyDgpqbgpr/gpqgsIOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKScgfSwKICBkb2N0b3I6IHsg' +
    'dGl0bGU6ICfgpqHgpr7gppXgp43gpqTgpr7gprDgp4fgprAg4Kao4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiDg' +
    'pqHgpr4uIOCmruCniy4g4Kaw4Kar4Ka/4KaV4KeB4KayIOCmh+CmuOCmsuCmvuCmricsIGNhdDogJ+CmrOCmv+CmtuCnh+Cmt+Cm' +
    'nOCnjeCmniDgpqzgpr/gprfgpq/gprwgKicsCiAgICBwcmljZTogJ+CmreCmv+CmnOCmv+CmnyDgpqvgpr8gKOCmn+CmvuCmleCm' +
    'viknLCBwcmljZVBoOiAn4Kav4KeH4Kau4KaoOiDgp6vgp6bgp6YgKOCmqOCmviDgprLgpr/gppbgprLgp4fgppMg4Kaa4Kay4Kas' +
    '4KeHKScsIGFyZWE6ICfgpprgp4fgpq7gp43gpqzgpr7gprDgp4fgprAg4Kag4Ka/4KaV4Ka+4Kao4Ka+IConLCBhcmVhUGg6ICfg' +
    'pq/gp4fgpq7gpqg6IOCmquCmquCngeCmsuCmvuCmsCDgpqHgpr7gpq/gprzgpr7gppfgpqjgprjgp43gpp/gpr/gppUsIOCmp+Cm' +
    'vuCmqOCmruCmqOCnjeCmoeCmvycsCiAgICBzZWxsZXI6ICfgpobgpqrgpqjgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICfgpprg' +
    'p4fgpq7gp43gpqzgpr7gprAv4Ka54Ka+4Ka44Kaq4Ka+4Kak4Ka+4Kay4KeH4KawIOCmqOCmvuCmricsIHBob3RvOiAn4Kah4Ka+' +
    '4KaV4KeN4Kak4Ka+4Kaw4KeH4KawIOCmm+CmrOCmvyAo4Kal4Ka+4KaV4Kay4KeHIOCmpuCmv+CmqCknIH0sCiAgYnVzaW5lc3M6' +
    'IHsgdGl0bGU6ICfgpqbgp4vgppXgpr7gpqgv4Kas4KeN4Kav4Kas4Ka44Ka+4KawIOCmqOCmvuCmriAqJywgdGl0bGVQaDogJ+Cm' +
    'r+Cnh+CmruCmqDog4Kaw4Ka54Ka/4KauIOCmruCni+CmrOCmvuCmh+CmsiDgprngpr7gpongprgnLCBjYXQ6ICfgpqzgp43gpq/g' +
    'pqzgprjgpr7gprAg4Kan4Kaw4KaoIConLAogICAgcHJpY2U6ICcnLCBwcmljZVBoOiAnJywgYXJlYTogJ+CmpuCni+CmleCmvuCm' +
    'qOCnh+CmsCDgpqDgpr/gppXgpr7gpqjgpr4gKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4Kao4Ka/4KaJIOCmruCmvuCmsOCn' +
    'jeCmleCnh+Cmnywg4Kaa4Kaf4KeN4Kaf4KaX4KeN4Kaw4Ka+4KauJywKICAgIHNlbGxlcjogJ+CmruCmvuCmsuCmv+CmleCnh+Cm' +
    'sCDgpqjgpr7gpq4gKicsIG9yZzogJycsIHBob3RvOiAn4Kam4KeL4KaV4Ka+4Kao4KeH4KawIOCmm+CmrOCmvyAo4Kal4Ka+4KaV' +
    '4Kay4KeHIOCmpuCmv+CmqCknIH0sCiAgcmVudDogeyB0aXRsZTogJ+CmrOCmvuCmuOCmvuCmsCDgprbgpr/gprDgp4vgpqjgpr7g' +
    'pq4gKicsIHRpdGxlUGg6ICfgpq/gp4fgpq7gpqg6IOCmruCmv+CmsOCmquCngeCmsOCnhyDgp6kg4Kaw4KeB4Kau4KeH4KawIOCm' +
    'q+CnjeCmsuCnjeCmr+CmvuCmnyDgpq3gpr7gpqHgprzgpr4nLCBjYXQ6ICfgpqzgpr7gprjgpr7gprAg4Kan4Kaw4KaoIConLAog' +
    'ICAgcHJpY2U6ICfgpq7gpr7gprjgpr/gppUg4Kat4Ka+4Kah4Ka84Ka+ICjgpp/gpr7gppXgpr4pIConLCBwcmljZVBoOiAn4Kav' +
    '4KeH4Kau4KaoOiDgp6fgp6jgp6bgp6bgp6YnLCBhcmVhOiAn4KaP4Kay4Ka+4KaV4Ka+IC8g4Kag4Ka/4KaV4Ka+4Kao4Ka+ICon' +
    'LCBhcmVhUGg6ICfgpq/gp4fgpq7gpqg6IOCmruCmv+CmsOCmquCngeCmsCDgp6fgp6YsIOCmouCmvuCmleCmvicsCiAgICBzZWxs' +
    'ZXI6ICfgpqzgpr7gpqHgprzgpr/gppPgpq/gprzgpr7gprLgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICcnLCBwaG90bzogJ+Cm' +
    'rOCmvuCmuOCmvuCmsCDgppvgpqzgpr8gKOCmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgp6rgpp/gpr4pJyB9LAogIGJsb29kOiB7' +
    'IHRpdGxlOiAn4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+4KawIOCmqOCmvuCmriAqJywgdGl0bGVQaDogJ+CmhuCmquCmqOCmvuCm' +
    'sCDgpqjgpr7gpq4nLCBjYXQ6ICfgprDgppXgp43gpqTgp4fgprAg4KaX4KeN4Kaw4KeB4KaqIConLAogICAgcHJpY2U6ICcnLCBw' +
    'cmljZVBoOiAnJywgYXJlYTogJ+Cmj+CmsuCmvuCmleCmviAqJywgYXJlYVBoOiAn4Kav4KeH4Kau4KaoOiDgpq7gpr/gprDgpqrg' +
    'p4HgprAg4Ken4KemLCDgpqLgpr7gppXgpr4nLAogICAgc2VsbGVyOiAn4Kaw4KaV4KeN4Kak4Kam4Ka+4Kak4Ka+4KawIOCmqOCm' +
    'vuCmriAqJywgb3JnOiAnJywgcGhvdG86ICfgppvgpqzgpr8gKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKScg' +
    'fSwKICBsb3N0Zm91bmQ6IHsgdGl0bGU6ICfgppXgp4Ag4Ka54Ka+4Kaw4Ka/4Kav4Ka84KeH4Kab4KeHIC8g4Kaq4KeH4Kav4Ka8' +
    '4KeH4Kab4KeH4KaoIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiDgppXgpr7gprLgp4sg4Kau4Ka+4Kao4Ka/4Kas4KeN4Kav' +
    '4Ka+4KaXLCDgppzgpr7gpqTgp4Dgpq/gprwg4Kaq4Kaw4Ka/4Kaa4Kav4Ka84Kaq4Kak4KeN4Kaw4Ka44Ka5JywgY2F0OiAn4Ka5' +
    '4Ka+4Kaw4Ka/4Kav4Ka84KeH4Kab4KeHIOCmqOCmvuCmleCmvyDgpqrgp4fgpq/gprzgp4fgppvgp4fgpqggKicsCiAgICBwcmlj' +
    'ZTogJycsIHByaWNlUGg6ICcnLCBhcmVhOiAn4KaV4KeL4Kal4Ka+4Kav4Ka8IOCmueCmvuCmsOCmv+Cmr+CmvOCnh+Cmm+CnhyAv' +
    'IOCmquCnh+Cmr+CmvOCnh+Cmm+Cnh+CmqCAqJywgYXJlYVBoOiAn4Kav4KeH4Kau4KaoOiDgpq7gpr/gprDgpqrgp4HgprAg4Ken' +
    '4KemIOCmrOCmvuCmuOCmuOCnjeCmn+CnjeCmr+CmvuCmqOCnjeCmoScsCiAgICBzZWxsZXI6ICfgpobgpqrgpqjgpr7gprAg4Kao' +
    '4Ka+4KauIConLCBvcmc6ICcnLCBwaG90bzogJ+CmnOCmv+CmqOCmv+CmuOCnh+CmsCDgppvgpqzgpr8gKOCmpeCmvuCmleCmsuCn' +
    'hyDgpqbgpr/gpqgpJyB9LAogIHJlcXVpcmVtZW50OiB7IHRpdGxlOiAn4KaV4KeAIOCmruCmvuCmsiDgprLgpr7gppfgpqzgp4cg' +
    'KicsIHRpdGxlUGg6ICfgpq/gp4fgpq7gpqg6IOCmquCngeCmsOCngeCmt+CmpuCnh+CmsCDgpp/gpr8t4Ka24Ka+4Kaw4KeN4Kaf' +
    'JywgY2F0OiAn4Kau4Ka+4Kay4KeH4KawIOCmp+CmsOCmqCAqJywKICAgIHByaWNlOiAnJywgcHJpY2VQaDogJycsIGFyZWE6ICfg' +
    'po/gprLgpr7gppXgpr4gKOCmqOCmviDgpqbgpr/gprLgp4fgppMg4Kaa4Kay4Kas4KeHKScsIGFyZWFQaDogJ+Cmr+Cnh+CmruCm' +
    'qDog4Kao4Ka/4KaJIOCmruCmvuCmsOCnjeCmleCnh+Cmnywg4Kai4Ka+4KaV4Ka+JywKICAgIHNlbGxlcjogJ+CmhuCmquCmqOCm' +
    'vuCmsCDgpqjgpr7gpq4gKicsIG9yZzogJ+CmhuCmquCmqOCmvuCmsCDgpqbgp4vgppXgpr7gpqjgp4fgprAg4Kao4Ka+4KauICjg' +
    'pqXgpr7gppXgprLgp4cpJywgcGhvdG86ICfgpq7gpr7gprLgp4fgprAg4Kao4Kau4KeB4Kao4Ka+IOCmm+CmrOCmvyAo4Kal4Ka+' +
    '4KaV4Kay4KeHIOCmpuCmv+CmqCknIH0sCiAgd2hvbGVzYWxlOiB7IHRpdGxlOiAn4Kau4Ka+4Kay4KeH4KawIOCmqOCmvuCmriAq' +
    'JywgdGl0bGVQaDogJ+Cmr+Cnh+CmruCmqDog4Kaq4KeB4Kaw4KeB4Ka34Kam4KeH4KawIOCmn+Cmvy3gprbgpr7gprDgp43gpp8g' +
    'KOCmoeCmnOCmqCDgprngpr/gprjgp4fgpqzgp4cpJywgY2F0OiAn4Kau4Ka+4Kay4KeH4KawIOCmp+CmsOCmqCAqJywKICAgIHBy' +
    'aWNlOiAn4Kaq4Ka+4KaH4KaV4Ka+4Kaw4Ka/IOCmpuCmvuCmriAo4Kaf4Ka+4KaV4Ka+KSAqJywgcHJpY2VQaDogJ+Cmr+Cnh+Cm' +
    'ruCmqDog4Ken4Keo4KemICjgpqrgp43gprDgpqTgpr8g4Kaq4Ka/4Ka4L+CmoeCmnOCmqCDgprLgpr/gppbgp4Hgpqgg4Kas4Ka/' +
    '4Kas4Kaw4Kaj4KeHKScsIGFyZWE6ICfgpqbgp4vgppXgpr7gpqgv4KaX4KeL4Kah4Ka+4KaJ4Kao4KeH4KawIOCmoOCmv+CmleCm' +
    'vuCmqOCmviAqJywgYXJlYVBoOiAn4Kav4KeH4Kau4KaoOiDgpofgprjgprLgpr7gpq7gpqrgp4HgprAsIOCmouCmvuCmleCmvics' +
    'CiAgICBzZWxsZXI6ICfgpqzgpr/gppXgp43gprDgp4fgpqTgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICfgpqbgp4vgppXgpr7g' +
    'pqgv4KaX4KeL4Kah4Ka+4KaJ4Kao4KeH4KawIOCmqOCmvuCmriAqJywgcGhvdG86ICfgpq7gpr7gprLgp4fgprAg4Kab4Kas4Ka/' +
    'ICjgprjgprDgp43gpqzgp4vgpprgp43gppog4Keq4Kaf4Ka+KScgfSwKICBtaXN0cmk6IHsgdGl0bGU6ICfgpobgpqrgpqjgpr7g' +
    'prAg4Kao4Ka+4KauIC8g4KaV4Ka+4Kac4KeH4KawIOCmtuCmv+CmsOCni+CmqOCmvuCmriAqJywgdGl0bGVQaDogJ+Cmr+Cnh+Cm' +
    'ruCmqDog4KaF4Kat4Ka/4Kac4KeN4KaeIOCmh+CmsuCnh+CmleCmn+CnjeCmsOCmv+CmtuCmv+Cmr+CmvOCmvuCmqCDigJQg4Kas' +
    '4Ka+4Ka44Ka+IOCmk+Cmr+CmvOCnjeCmr+CmvuCmsOCmv+CmgicsIGNhdDogJ+CmleCmvuCmnOCnh+CmsCDgpqfgprDgpqggKics' +
    'CiAgICBwcmljZTogJ+CmruCmnOCngeCmsOCmvy/gprDgp4fgpp8gKOCmn+CmvuCmleCmviwg4Kao4Ka+IOCmsuCmv+CmluCmsuCn' +
    'h+CmkyDgpprgprLgpqzgp4cpJywgcHJpY2VQaDogJ+Cmr+Cnh+CmruCmqDog4Ker4Kem4KemICjgpqrgp43gprDgpqTgpr8g4KaV' +
    '4Ka+4Kac4KeHL+CmpuCmv+CmqOCnhyDgpqzgpr/gpqzgprDgpqPgp4cg4Kay4Ka/4KaW4KeB4KaoKScsIGFyZWE6ICfgppXgp4vg' +
    'pqgg4KaP4Kay4Ka+4KaV4Ka+4Kav4Ka8IOCmleCmvuCmnCDgppXgprDgp4fgpqggKicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog' +
    '4Kau4Ka/4Kaw4Kaq4KeB4KawLCDgpqLgpr7gppXgpr4nLAogICAgc2VsbGVyOiAn4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmriAq' +
    'Jywgb3JnOiAnJywgcGhvdG86ICfgpobgpqrgpqjgpr7gprAv4KaV4Ka+4Kac4KeH4KawIOCmm+CmrOCmvyAo4Kal4Ka+4KaV4Kay' +
    '4KeHIOCmpuCmv+CmqCknLCBleHRyYTogJ+CmheCmreCmv+CmnOCnjeCmnuCmpOCmvicsIGV4dHJhUGg6ICfgpq/gp4fgpq7gpqg6' +
    'IOCnp+CnpiDgpqzgppvgprDgp4fgprAg4KaF4Kat4Ka/4Kac4KeN4Kae4Kak4Ka+JyB9LAogIHR1aXRpb246IHsgdGl0bGU6ICfg' +
    'prbgpr/gppXgp43gprfgppXgp4fgprAg4Kao4Ka+4KauIC8g4Ka24Ka/4Kaw4KeL4Kao4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav' +
    '4KeH4Kau4KaoOiDgppfgpqPgpr/gpqQg4Ka24Ka/4KaV4KeN4Ka34KaVIOKAlCBTU0MvSFNDJywgY2F0OiAn4Kas4Ka/4Ka34Kav' +
    '4Ka8IConLAogICAgcHJpY2U6ICfgpq7gpr7gprjgpr/gppUg4Kar4Ka/ICjgpp/gpr7gppXgpr4sIOCmqOCmviDgprLgpr/gppbg' +
    'prLgp4fgppMg4Kaa4Kay4Kas4KeHKScsIHByaWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnqeCnpuCnpuCnpicsIGFyZWE6ICfgppXg' +
    'p4vgpqgg4KaP4Kay4Ka+4KaV4Ka+4Kav4Ka8IOCmquCmoeCmvOCmvuCmqCAqJywgYXJlYVBoOiAn4Kav4KeH4Kau4KaoOiDgpqfg' +
    'pr7gpqjgpq7gpqjgp43gpqHgpr8sIOCmouCmvuCmleCmvicsCiAgICBzZWxsZXI6ICfgprbgpr/gppXgp43gprfgppXgp4fgprAg' +
    '4Kao4Ka+4KauIConLCBvcmc6ICcnLCBwaG90bzogJ+CmtuCmv+CmleCnjeCmt+CmleCnh+CmsCDgppvgpqzgpr8gKOCmpeCmvuCm' +
    'leCmsuCnhyDgpqbgpr/gpqgpJywgZXh0cmE6ICfgprbgp43gprDgp4fgpqPgpr8g4KaTIOCmr+Cni+Cml+CnjeCmr+CmpOCmvics' +
    'IGV4dHJhUGg6ICfgpq/gp4fgpq7gpqg6IOCmqOCmrOCmri3gpqbgprbgpq4g4Ka24KeN4Kaw4KeH4Kaj4Ka/LCDgpqLgpr7gppXg' +
    'pr4g4Kas4Ka/4Ka24KeN4Kas4Kas4Ka/4Kam4KeN4Kav4Ka+4Kay4Kav4Ka8IOCmpeCnh+CmleCnhyDgppfgpqPgpr/gpqTgp4cg' +
    '4KaF4Kao4Ka+4Kaw4KeN4Ka4JyB9LAogIGNhcnJlbnQ6IHsgdGl0bGU6ICfgppfgpr7gpqHgprzgpr/gprAg4Kao4Ka+4KauICon' +
    'LCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiBUb3lvdGEgQ29yb2xsYSDigJQg4Kah4KeN4Kaw4Ka+4KaH4Kat4Ka+4Kaw4Ka44Ka5' +
    'IOCmreCmvuCmoeCmvOCmvicsIGNhdDogJ+Cml+CmvuCmoeCmvOCmv+CmsCDgpqfgprDgpqggKicsCiAgICBwcmljZTogJ+CmreCm' +
    'vuCmoeCmvOCmviAo4Kaf4Ka+4KaV4Ka+KSAqJywgcHJpY2VQaDogJ+Cmr+Cnh+CmruCmqDog4Kep4Kem4Kem4KemJywgYXJlYTog' +
    'J+Cml+CmvuCmoeCmvOCmvyDgppXgp4vgpqXgpr4g4Kal4KeH4KaV4KeHIOCmquCmvuCmk+Cmr+CmvOCmviDgpq/gpr7gpqzgp4cg' +
    'KicsIGFyZWFQaDogJ+Cmr+Cnh+CmruCmqDog4KaJ4Kak4KeN4Kak4Kaw4Ka+LCDgpqLgpr7gppXgpr4nLAogICAgc2VsbGVyOiAn' +
    '4Kau4Ka+4Kay4Ka/4KaV4KeH4KawIOCmqOCmvuCmriAqJywgb3JnOiAnJywgcGhvdG86ICfgppfgpr7gpqHgprzgpr/gprAg4Kab' +
    '4Kas4Ka/ICjgprjgprDgp43gpqzgp4vgpprgp43gppog4Keq4Kaf4Ka+KScsIGV4dHJhOiAn4Kat4Ka+4Kah4Ka84Ka+4KawIOCm' +
    'ueCmv+CmuOCmvuCmrCcsIGV4dHJhUGg6ICfgpq/gp4fgpq7gpqg6IOCmquCnjeCmsOCmpOCmv+CmpuCmv+CmqCAvIOCmquCnjeCm' +
    'sOCmpOCmvyDgpp/gp43gprDgpr/gpqogLyDgpqrgp43gprDgpqTgpr8g4KaY4Kaj4KeN4Kaf4Ka+JyB9LAogIGFncmk6IHsgdGl0' +
    'bGU6ICfgpqvgprjgprLgp4fgprAg4Kao4Ka+4KauIConLCB0aXRsZVBoOiAn4Kav4KeH4Kau4KaoOiDgpobgpq7gpqgg4Kan4Ka+' +
    '4KaoIOCmrOCmv+CmleCnjeCmsOCmvyDgprngpqzgp4cnLCBjYXQ6ICfgpqvgprjgprLgp4fgprAg4Kan4Kaw4KaoIConLAogICAg' +
    'cHJpY2U6ICfgpqbgpr7gpq4gKOCmn+CmvuCmleCmvikgKicsIHByaWNlUGg6ICfgpq/gp4fgpq7gpqg6IOCnp+CnqOCnpuCnpiAo' +
    '4Kaq4KeN4Kaw4Kak4Ka/IOCmruCmoy/gppXgp4fgppzgpr8g4Kas4Ka/4Kas4Kaw4Kaj4KeHIOCmsuCmv+CmluCngeCmqCknLCBh' +
    'cmVhOiAn4KaP4Kay4Ka+4KaV4Ka+IC8g4KaX4KeN4Kaw4Ka+4KauIConLCBhcmVhUGg6ICfgpq/gp4fgpq7gpqg6IOCmmuCmsOCm' +
    'quCmvuCmoeCmvOCmviwg4Kau4Kav4Ka84Kau4Kao4Ka44Ka/4KaC4Ka5JywKICAgIHNlbGxlcjogJ+CmleCng+Cmt+CmlS/gpqzg' +
    'pr/gppXgp43gprDgp4fgpqTgpr7gprAg4Kao4Ka+4KauIConLCBvcmc6ICcnLCBwaG90bzogJ+Cmq+CmuOCmsuCnh+CmsCDgppvg' +
    'pqzgpr8gKOCmuOCmsOCnjeCmrOCni+CmmuCnjeCmmiDgp6rgpp/gpr4pJywgZXh0cmE6ICfgpqrgprDgpr/gpq7gpr7gpqMnLCBl' +
    'eHRyYVBoOiAn4Kav4KeH4Kau4KaoOiDgp6vgp6Yg4Kau4KajJyB9Cn07CmZ1bmN0aW9uIHJlbmRlclR5cGVHcmlkKCkgewogIGNv' +
    'bnN0IGdyaWQgPSAkKCcjdHlwZUdyaWQnKTsKICBpZiAoIWdyaWQpIHJldHVybjsKICBncmlkLmlubmVySFRNTCA9IE9iamVjdC5r' +
    'ZXlzKFRZUEVfTEFCRUxTKS5tYXAodCA9PgogICAgYDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXBvc3QtdHlwZS1idG49IiR7' +
    'dH0iIGFyaWEtcHJlc3NlZD0iJHtwb3N0VHlwZSA9PT0gdH0iICR7ZWRpdGluZyA/ICdkaXNhYmxlZCcgOiAnJ30+JHtlc2MoVFlQ' +
    'RV9MQUJFTFNbdF0pfTwvYnV0dG9uPmApLmpvaW4oJycpOwogIGdyaWQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcG9zdC10eXBl' +
    'LWJ0bl0nKS5mb3JFYWNoKGIgPT4KICAgIGIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhcHBseVBvc3RUeXBlKGIu' +
    'ZGF0YXNldC5wb3N0VHlwZUJ0bikpKTsKfQpmdW5jdGlvbiBhcHBseVBvc3RUeXBlKHR5cGUpIHsKICBwb3N0VHlwZSA9IFRZUEVf' +
    'TEFCRUxTW3R5cGVdID8gdHlwZSA6ICdtYXJrZXQnOwogIGNvbnN0IGNmZyA9IFRZUEVfRk9STVtwb3N0VHlwZV07CiAgY29uc3Qg' +
    'ZiA9ICQoJyNwb3N0Rm9ybScpOwogICQoJyN0aXRsZUxhYmVsJykudGV4dENvbnRlbnQgPSBjZmcudGl0bGU7CiAgZi5lbGVtZW50' +
    'cy5uYW1lZEl0ZW0oJ3RpdGxlJykucGxhY2Vob2xkZXIgPSBjZmcudGl0bGVQaDsKICAkKCcjY2F0ZWdvcnlMYWJlbCcpLnRleHRD' +
    'b250ZW50ID0gY2ZnLmNhdDsKICBjb25zdCBjYXRzID0gKG1ldGEudHlwZXMgJiYgbWV0YS50eXBlc1twb3N0VHlwZV0gJiYgbWV0' +
    'YS50eXBlc1twb3N0VHlwZV0uY2F0ZWdvcmllcykgfHwgbWV0YS5jYXRlZ29yaWVzOwogIGNvbnN0IHByZXZDYXQgPSBmLmVsZW1l' +
    'bnRzLm5hbWVkSXRlbSgnY2F0ZWdvcnknKS52YWx1ZTsKICBmaWxsU2VsZWN0KCQoJyNjYXRlZ29yeUlucHV0JyksIGNhdHMsICfg' +
    'pqzgp4fgppvgp4cg4Kao4Ka/4KaoJyk7CiAgaWYgKGNhdHMuaW5jbHVkZXMocHJldkNhdCkpIGYuZWxlbWVudHMubmFtZWRJdGVt' +
    'KCdjYXRlZ29yeScpLnZhbHVlID0gcHJldkNhdDsKICAkKCcjY29uZGl0aW9uRmllbGQnKS5oaWRkZW4gPSBwb3N0VHlwZSAhPT0g' +
    'J21hcmtldCc7CiAgJCgnI29yZ0ZpZWxkJykuaGlkZGVuID0gIWNmZy5vcmc7CiAgaWYgKGNmZy5vcmcpICQoJyNvcmdMYWJlbCcp' +
    'LnRleHRDb250ZW50ID0gY2ZnLm9yZzsKICAkKCcjdmlzaXRpbmdGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAnZG9jdG9y' +
    'JzsKICAkKCcjcm9vbXNGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAncmVudCc7CiAgJCgnI2xhc3REb25hdGlvbkZpZWxk' +
    'JykuaGlkZGVuID0gcG9zdFR5cGUgIT09ICdibG9vZCc7CiAgJCgnI2V2ZW50RGF0ZUZpZWxkJykuaGlkZGVuID0gcG9zdFR5cGUg' +
    'IT09ICdsb3N0Zm91bmQnOwogICQoJyNtaW5RdHlGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAnd2hvbGVzYWxlJzsKICAk' +
    'KCcjZGVsaXZlcnlGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAnd2hvbGVzYWxlJzsKICAkKCcjd2FudFF0eUZpZWxkJyku' +
    'aGlkZGVuID0gcG9zdFR5cGUgIT09ICdyZXF1aXJlbWVudCc7CiAgJCgnI3BheW1lbnRUZXJtc0ZpZWxkJykuaGlkZGVuID0gIShw' +
    'b3N0VHlwZSA9PT0gJ3dob2xlc2FsZScgfHwgcG9zdFR5cGUgPT09ICdyZXF1aXJlbWVudCcpOwogICQoJyNleHRyYUZpZWxkJyku' +
    'aGlkZGVuID0gIWNmZy5leHRyYTsKICBpZiAoY2ZnLmV4dHJhKSB7ICQoJyNleHRyYUxhYmVsJykudGV4dENvbnRlbnQgPSBjZmcu' +
    'ZXh0cmE7IGYuZWxlbWVudHMubmFtZWRJdGVtKCdleHRyYScpLnBsYWNlaG9sZGVyID0gY2ZnLmV4dHJhUGggfHwgJyc7IH0KICAk' +
    'KCcjdGl0bGVGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlID09PSAnYmxvb2QnOwogICQoJyNwcmljZUZpZWxkJykuaGlkZGVuID0g' +
    'WydidXNpbmVzcycsICdibG9vZCcsICdsb3N0Zm91bmQnLCAncmVxdWlyZW1lbnQnXS5pbmNsdWRlcyhwb3N0VHlwZSk7CiAgJCgn' +
    'I3ByaWNlTGFiZWwnKS50ZXh0Q29udGVudCA9IGNmZy5wcmljZTsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgncHJpY2UnKS5wbGFj' +
    'ZWhvbGRlciA9IGNmZy5wcmljZVBoOwogICQoJyNzYWxhcnlNYXhGaWVsZCcpLmhpZGRlbiA9IHBvc3RUeXBlICE9PSAnam9iJzsK' +
    'ICAkKCcjbmVnb3RpYWJsZUZpZWxkJykuaGlkZGVuID0gWydidXNpbmVzcycsICdibG9vZCcsICdsb3N0Zm91bmQnLCAncmVxdWly' +
    'ZW1lbnQnLCAnam9iJywgJ2RvY3RvciddLmluY2x1ZGVzKHBvc3RUeXBlKTsKICAkKCcjbmVnb3RpYWJsZUxhYmVsJykudGV4dENv' +
    'bnRlbnQgPSBwb3N0VHlwZSA9PT0gJ3JlbnQnID8gJ+CmreCmvuCmoeCmvOCmviDgpobgprLgp4vgpprgpqjgpr4g4KaV4Kaw4Ka+' +
    'IOCmr+CmvuCmrOCnhycgOiAn4Kam4Ka+4KauIOCmhuCmsuCni+CmmuCmqOCmviDgppXgprDgpr4g4Kav4Ka+4Kas4KeHJzsKICAk' +
    'KCcjYXJlYUxhYmVsJykudGV4dENvbnRlbnQgPSBjZmcuYXJlYTsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnYXJlYScpLnBsYWNl' +
    'aG9sZGVyID0gY2ZnLmFyZWFQaDsKICAkKCcjc2VsbGVyTGFiZWwnKS50ZXh0Q29udGVudCA9IGNmZy5zZWxsZXI7CiAgJCgnI3Bo' +
    'b3RvTGFiZWwnKS50ZXh0Q29udGVudCA9IGNmZy5waG90bzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnZGVzY3JpcHRpb24nKS5w' +
    'bGFjZWhvbGRlciA9IHBvc3RUeXBlID09PSAnYmxvb2QnCiAgICA/ICfgppXgppbgpqgg4Kaw4KaV4KeN4KakIOCmpuCmv+CmpOCn' +
    'hyDgpqrgpr7gprDgpqzgp4fgpqgg4Kay4Ka/4KaW4KeB4KaoIOKAlCDgpq/gp4fgpq7gpqg6IOCmr+Cnh+CmleCni+CmqOCniyDg' +
    'prjgpq7gpq/gprwg4KaV4KayIOCmleCmsOCngeCmqCwg4Kai4Ka+4KaV4Ka+4KawIOCmreCnh+CmpOCmsOCnhyDgpq/gp4fgpqTg' +
    'p4cg4Kaq4Ka+4Kaw4Kas4KWkJwogICAgOiBwb3N0VHlwZSA9PT0gJ2xvc3Rmb3VuZCcKICAgID8gJ+CmrOCmv+CmuOCnjeCmpOCm' +
    'vuCmsOCmv+CmpCDgprLgpr/gppbgp4Hgpqgg4oCUIOCmsOCmgiwg4Kaa4Ka/4Ka54KeN4KaoLCDgpq3gp4fgpqTgprDgp4cg4KaV' +
    '4KeAIOCmm+Cmv+CmsuClpCDgpqTgpqzgp4cg4Ka44KasIOCmpOCmpeCnjeCmryDgpqbgp4fgpqzgp4fgpqgg4Kao4Ka+LCDgpq/g' +
    'pr7gpprgpr7gpofgpq/gprzgp4fgprAg4Kac4Kao4KeN4KavIOCmleCmv+Cmm+CngSDgprDgp4fgppbgp4cg4Kam4Ka/4Kao4KWk' +
    'JwogICAgOiBwb3N0VHlwZSA9PT0gJ3dob2xlc2FsZScKICAgID8gJ+CmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgprLgpr/g' +
    'ppbgp4Hgpqgg4oCUIOCmpuCmvuCmriDgpqrgp43gprDgpqTgpr8g4Kaq4Ka/4Ka4IOCmqOCmvuCmleCmvyDgpqHgppzgpqgsIOCm' +
    'uOCmvuCmh+CmnC/gprDgpoIsIOCmruCmvuCmsuCnhyDgppXgp4Ag4KaV4KeAIOCmhuCmm+Cnh+ClpCcKICAgIDogcG9zdFR5cGUg' +
    'PT09ICdyZXF1aXJlbWVudCcKICAgID8gJ+CmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgprLgpr/gppbgp4Hgpqgg4oCUIOCm' +
    'uOCmvuCmh+CmnC/gprDgpoIsIOCmleCnh+CmruCmqCDgpq7gpr7gpqjgp4fgprAg4Kau4Ka+4KayLCDgppXgpqzgp4cg4Kay4Ka+' +
    '4KaX4Kas4KeHLCDgppXgp4vgpqgg4Kac4KeH4Kay4Ka+4Kav4Ka8IOCmoeCnh+CmsuCmv+CmreCmvuCmsOCmvyDgprLgpr7gppfg' +
    'pqzgp4fgpaQnCiAgICA6IHBvc3RUeXBlID09PSAnbWlzdHJpJyA/ICfgpqzgpr/gprjgp43gpqTgpr7gprDgpr/gpqQg4Kay4Ka/' +
    '4KaW4KeB4KaoIOKAlCDgppXgp4Ag4KaV4KeAIOCmleCmvuCmnCDgpqrgpr7gprDgp4fgpqgsIOCmleCni+CmqCDgpo/gprLgpr7g' +
    'ppXgpr7gpq/gprwg4Kav4Ka+4KaoLCDgppXgppbgpqgg4Kar4KeL4KaoIOCmleCmsOCmsuCnhyDgpqrgpr7gppPgpq/gprzgpr4g' +
    '4Kav4Ka+4Kas4KeH4KWkJwogICAgOiBwb3N0VHlwZSA9PT0gJ3R1aXRpb24nID8gJ+CmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+Cm' +
    'pCDgprLgpr/gppbgp4Hgpqgg4oCUIOCmleCni+CmqCDgprbgp43gprDgp4fgpqPgpr8sIOCmrOCmvuCmuOCmvuCmr+CmvCDgppfg' +
    'pr/gpq/gprzgp4cg4Kao4Ka+4KaV4Ka/IOCmheCmqOCmsuCmvuCmh+CmqOCnhyDgpqrgpqHgprzgpr7gpqgsIOCmuOCmquCnjeCm' +
    'pOCmvuCmueCnhyDgppXgpq/gprzgpqbgpr/gpqjgpaQnCiAgICA6IHBvc3RUeXBlID09PSAnY2FycmVudCcgPyAn4Kas4Ka/4Ka4' +
    '4KeN4Kak4Ka+4Kaw4Ka/4KakIOCmsuCmv+CmluCngeCmqCDigJQg4Kah4KeN4Kaw4Ka+4KaH4Kat4Ka+4Kaw4Ka44Ka5IOCmqOCm' +
    'vuCmleCmvyDgppvgpr7gpqHgprzgpr4sIOCmpOCnh+CmsiDgppXgpr7gprAsIOCmleCmpOCmnOCmqCDgpqzgprjgpqTgp4cg4Kaq' +
    '4Ka+4Kaw4Kas4KeHLCDgpqzgpr/gpq/gprzgp4cv4KaY4KeL4Kaw4Ka+4KawIOCmnOCmqOCnjeCmryDgpq/gpr7gppPgpq/gprzg' +
    'pr4g4Kav4Ka+4Kas4KeHIOCmleCmvyDgpqjgpr7gpaQnCiAgICA6IHBvc3RUeXBlID09PSAnYWdyaScgPyAn4Kas4Ka/4Ka44KeN' +
    '4Kak4Ka+4Kaw4Ka/4KakIOCmsuCmv+CmluCngeCmqCDigJQg4Kam4Ka+4KauIOCmquCnjeCmsOCmpOCmvyDgpq7gpqMv4KaV4KeH' +
    '4Kac4Ka/IOCmqOCmvuCmleCmvyDgpqrgp4HgprDgp4vgpp/gpr4sIOCmq+CmuOCmsuCnh+CmsCDgpq7gpr7gpqgsIOCmleCni+Cm' +
    'peCmviDgpqXgp4fgppXgp4cg4Kao4Ka/4Kak4KeHIOCmueCmrOCnh+ClpCcKICAgIDogJ+CmrOCmv+CmuOCnjeCmpOCmvuCmsOCm' +
    'v+CmpCDgprLgpr/gppbgp4Hgpqgg4oCUIOCmruCmvuCmqOCngeCmtyDgpq/gpqQg4Kac4Ka+4Kao4Kas4KeHLCDgpqTgpqQg4KaG' +
    '4KaX4KeN4Kaw4Ka54KeAIOCmueCmrOCnh+ClpCc7CiAgcmVuZGVyVHlwZUdyaWQoKTsKfQpmdW5jdGlvbiBzeW5jUG9zdExvY1Vp' +
    'KCkgewogIGNvbnN0IGJ0biA9ICQoJyNwb3N0TG9jQnRuJyksIHN0ID0gJCgnI3Bvc3RMb2NTdGF0dXMnKTsKICBpZiAoIWJ0bikg' +
    'cmV0dXJuOwogIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyghIXBvc3RMb2MpKTsKICBidG4udGV4dENv' +
    'bnRlbnQgPSBwb3N0TG9jID8gJ/Cfk40g4KaF4Kas4Ka44KeN4Kal4Ka+4KaoIOCmr+Cni+CmlyDgprngpq/gprzgp4fgppvgp4cg' +
    '4pyTICjgprjgprDgpr7gpqTgp4cg4Kaf4KeN4Kav4Ka+4KaqIOCmleCmsOCngeCmqCknIDogJ/Cfk40g4KaG4Kau4Ka+4KawIOCm' +
    'heCmrOCmuOCnjeCmpeCmvuCmqCDgpq/gp4vgppcg4KaV4Kaw4KeB4KaoJzsKICBpZiAoc3QpIHN0LnRleHRDb250ZW50ID0gcG9z' +
    'dExvYwogICAgPyAn4Kau4Ka+4Kao4KeB4Ka3IOCmhuCmquCmqOCmvuCmsCDgpqrgp4vgprjgp43gpp/gp4fgprAg4Kam4KeC4Kaw' +
    '4Kak4KeN4KasIOCmpuCnh+CmluCmpOCnhyDgpqrgpr7gpqzgp4fgpaQg4Ka44Kag4Ka/4KaVIOCmrOCmvuCmoeCmvOCmv+CmsCDg' +
    'pqDgpr/gppXgpr7gpqjgpr4g4Kam4KeH4KaW4Ka+4Kao4KeLIOCmueCmrOCnhyDgpqjgpr7gpaQnCiAgICA6ICcnOwp9CmZ1bmN0' +
    'aW9uIG9wZW5Qb3N0KHR5cGUpIHsKICBlZGl0aW5nID0gbnVsbDsKICBwb3N0TG9jID0gbnVsbDsKICBzeW5jUG9zdExvY1VpKCk7' +
    'CiAgJCgnI3Bvc3RGb3JtJykucmVzZXQoKTsKICBjb21wcmVzc2VkUGhvdG9zID0gW107CiAgcmVuZGVyUGhvdG9QcmV2aWV3KCk7' +
    'CiAgYXBwbHlQb3N0VHlwZShUWVBFX0xBQkVMU1t0eXBlXSA/IHR5cGUgOiAoVFlQRV9MQUJFTFNbYWN0aXZlVHlwZV0gPyBhY3Rp' +
    'dmVUeXBlIDogJ21hcmtldCcpKTsKICAkKCcjcG9zdFRpdGxlJykudGV4dENvbnRlbnQgPSAn4Kaq4KeL4Ka44KeN4KafIOCmleCm' +
    'sOCngeCmqCDigJQgJyArIFRZUEVfTEFCRUxTW3Bvc3RUeXBlXTsKICAkKCcjcG9zdFN1YicpLnRleHRDb250ZW50ID0gY3VycmVu' +
    'dFVzZXIKICAgID8gJ+CmuOCmruCnjeCmquCnguCmsOCnjeCmoyDgpqvgp43gprDgpr/gpaQg4KaG4Kaq4Kao4Ka/IOCmsuCml+Cm' +
    'h+CmqCDgppXgprDgpr4g4KaG4Kab4KeH4KaoLCDgpqrgp4vgprjgp43gpp/gpp/gpr4g4oCcTXkgUG9zdHPigJ0t4KaPIOCmpeCm' +
    'vuCmleCmrOCnh+ClpCcKICAgIDogJ+CmuOCmruCnjeCmquCnguCmsOCnjeCmoyDgpqvgp43gprDgpr/gpaQg4KaF4KeN4Kav4Ka+' +
    '4KaV4Ka+4KaJ4Kao4KeN4KafIOCmsuCmvuCml+CmrOCnhyDgpqjgpr7gpaQnOwogIGlmIChjdXJyZW50VXNlcikgewogICAgY29u' +
    'c3QgZiA9ICQoJyNwb3N0Rm9ybScpOwogICAgaWYgKGN1cnJlbnRVc2VyLm5hbWUpIGYuZWxlbWVudHMubmFtZWRJdGVtKCdzZWxs' +
    'ZXJOYW1lJykudmFsdWUgPSBjdXJyZW50VXNlci5uYW1lOwogICAgaWYgKGN1cnJlbnRVc2VyLnBob25lKSBmLmVsZW1lbnRzLm5h' +
    'bWVkSXRlbSgnbW9iaWxlJykudmFsdWUgPSBjdXJyZW50VXNlci5waG9uZTsKICB9CiAgJCgnI3Bvc3RTdWJtaXQnKS50ZXh0Q29u' +
    'dGVudCA9ICfgpqrgp4vgprjgp43gpp8g4KaV4Kaw4KeB4KaoJzsKICAkKCcjcG9zdEZvcm0nKS5oaWRkZW4gPSBmYWxzZTsKICAk' +
    'KCcjcG9zdFN1Y2Nlc3MnKS5oaWRkZW4gPSB0cnVlOwogICQoJyNwb3N0RXJyb3InKS5oaWRkZW4gPSB0cnVlOwogIG9wZW5Nb2Rh' +
    'bCgnI3Bvc3RNb2RhbCcpOwp9CmZ1bmN0aW9uIG9wZW5FZGl0KGwsIGNvZGUpIHsKICBlZGl0aW5nID0geyBpZDogbC5pZCwgY29k' +
    'ZSB9OwogIHBvc3RMb2MgPSBoYXNMb2MobCkgPyB7IGxhdDogbC5sYXQsIGxuZzogbC5sbmcgfSA6IG51bGw7CiAgc3luY1Bvc3RM' +
    'b2NVaSgpOwogIGNvbnN0IGYgPSAkKCcjcG9zdEZvcm0nKTsKICBmLnJlc2V0KCk7CiAgYXBwbHlQb3N0VHlwZSh0eXBlT2YobCkp' +
    'OwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCd0aXRsZScpLnZhbHVlID0gbC50aXRsZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVk' +
    'SXRlbSgnb3JnJykudmFsdWUgPSBsLm9yZyB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgndmlzaXRpbmdUaW1lJykudmFs' +
    'dWUgPSBsLnZpc2l0aW5nVGltZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgncm9vbXMnKS52YWx1ZSA9IGwucm9vbXMg' +
    'fHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2xhc3REb25hdGlvbicpLnZhbHVlID0gbC5sYXN0RG9uYXRpb24gfHwgJyc7' +
    'CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2V2ZW50RGF0ZScpLnZhbHVlID0gbC5ldmVudERhdGUgfHwgJyc7CiAgZi5lbGVtZW50' +
    'cy5uYW1lZEl0ZW0oJ21pblF0eScpLnZhbHVlID0gbC5taW5RdHkgfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ2RlbGl2' +
    'ZXJ5SW5mbycpLnZhbHVlID0gbC5kZWxpdmVyeUluZm8gfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ3dhbnRRdHknKS52' +
    'YWx1ZSA9IGwud2FudFF0eSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgncGF5bWVudFRlcm1zJykudmFsdWUgPSBsLnBh' +
    'eW1lbnRUZXJtcyB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnZXh0cmEnKS52YWx1ZSA9IGwuZXh0cmEgfHwgJyc7CiAg' +
    'Zi5lbGVtZW50cy5uYW1lZEl0ZW0oJ3NhbGFyeU1heCcpLnZhbHVlID0gbC5zYWxhcnlNYXggfHwgJyc7CiAgZi5lbGVtZW50cy5u' +
    'YW1lZEl0ZW0oJ2NhdGVnb3J5JykudmFsdWUgPSBsLmNhdGVnb3J5IHx8ICcnOwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCdjb25k' +
    'aXRpb24nKS52YWx1ZSA9IGwuY29uZGl0aW9uIHx8ICcnOwogIGYuZWxlbWVudHMubmFtZWRJdGVtKCdwcmljZScpLnZhbHVlID0g' +
    'bC5wcmljZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnbmVnb3RpYWJsZScpLmNoZWNrZWQgPSAhIWwubmVnb3RpYWJs' +
    'ZTsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnZGVzY3JpcHRpb24nKS52YWx1ZSA9IGwuZGVzY3JpcHRpb24gfHwgJyc7CiAgZi5l' +
    'bGVtZW50cy5uYW1lZEl0ZW0oJ2Rpc3RyaWN0JykudmFsdWUgPSBsLmRpc3RyaWN0IHx8ICcnOwogIGYuZWxlbWVudHMubmFtZWRJ' +
    'dGVtKCdhcmVhJykudmFsdWUgPSBsLmFyZWEgfHwgJyc7CiAgZi5lbGVtZW50cy5uYW1lZEl0ZW0oJ3NlbGxlck5hbWUnKS52YWx1' +
    'ZSA9IGwuc2VsbGVyTmFtZSB8fCAnJzsKICBmLmVsZW1lbnRzLm5hbWVkSXRlbSgnbW9iaWxlJykudmFsdWUgPSBsLm1vYmlsZSB8' +
    'fCAnJzsKICBjb21wcmVzc2VkUGhvdG9zID0gWy4uLihsLnBob3RvcyB8fCBbXSldOwogIHJlbmRlclBob3RvUHJldmlldygpOwog' +
    'ICQoJyNwb3N0VGl0bGUnKS50ZXh0Q29udGVudCA9ICfgpqrgp4vgprjgp43gpp8g4Kas4Kam4Kay4Ka+4KaoIOKAlCAnICsgVFlQ' +
    'RV9MQUJFTFNbcG9zdFR5cGVdOwogICQoJyNwb3N0U3ViJykudGV4dENvbnRlbnQgPSAn4Kas4Kam4Kay4KeHIOKAnOCmuOCnh+Cm' +
    'rSDgppXgprDgp4HgpqjigJ0g4Kaa4Ka+4Kaq4KeB4Kao4KWkIOCml+Cni+CmquCmqCDgppXgp4vgpqEg4KaP4KaV4KaHIOCmpeCm' +
    'vuCmleCmrOCnh+ClpCc7CiAgJCgnI3Bvc3RTdWJtaXQnKS50ZXh0Q29udGVudCA9ICfgprjgp4fgpq0g4KaV4Kaw4KeB4KaoJzsK' +
    'ICAkKCcjcG9zdEZvcm0nKS5oaWRkZW4gPSBmYWxzZTsKICAkKCcjcG9zdFN1Y2Nlc3MnKS5oaWRkZW4gPSB0cnVlOwogICQoJyNw' +
    'b3N0RXJyb3InKS5oaWRkZW4gPSB0cnVlOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5tb2RhbCcpLmZvckVhY2gobSA9' +
    'PiB7IG0uaGlkZGVuID0gdHJ1ZTsgfSk7CiAgb3Blbk1vZGFsKCcjcG9zdE1vZGFsJyk7Cn0KY29uc3QgcG9zdExvY0J0biA9ICQo' +
    'JyNwb3N0TG9jQnRuJyk7CmlmIChwb3N0TG9jQnRuKSBwb3N0TG9jQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMg' +
    'KCkgPT4gewogIGlmIChwb3N0TG9jKSB7IHBvc3RMb2MgPSBudWxsOyBzeW5jUG9zdExvY1VpKCk7IHJldHVybjsgfQogIGNvbnN0' +
    'IHN0ID0gJCgnI3Bvc3RMb2NTdGF0dXMnKTsKICBpZiAoc3QpIHN0LnRleHRDb250ZW50ID0gJ+CmheCmrOCmuOCnjeCmpeCmvuCm' +
    'qCDgpqjgp4fgppPgpq/gprzgpr4g4Ka54Kaa4KeN4Kab4KeH4oCmIOCmheCmqOCngeCmruCmpOCmvyDgpprgpr7gpofgprLgp4cg' +
    '4oCcQWxsb3figJ0g4Kaa4Ka+4Kaq4KeB4Kao4KWkJzsKICB0cnkgewogICAgcG9zdExvYyA9IG15TG9jIHx8IGF3YWl0IGdldE15' +
    'TG9jYXRpb24oKTsKICAgIGlmICghbXlMb2MpIG15TG9jID0gcG9zdExvYzsKICAgIHN5bmNQb3N0TG9jVWkoKTsKICB9IGNhdGNo' +
    'IHsKICAgIHBvc3RMb2MgPSBudWxsOwogICAgc3luY1Bvc3RMb2NVaSgpOwogICAgaWYgKHN0KSBzdC50ZXh0Q29udGVudCA9ICfg' +
    'poXgpqzgprjgp43gpqXgpr7gpqjgp4fgprAg4KaF4Kao4KeB4Kau4Kak4Ka/IOCmquCmvuCmk+Cmr+CmvOCmviDgpq/gpr7gpq/g' +
    'przgpqjgpr8g4oCUIOCmuOCmruCmuOCnjeCmr+CmviDgpqjgp4fgpocsIOCmheCmrOCmuOCnjeCmpeCmvuCmqCDgppvgpr7gpqHg' +
    'przgpr7gpocg4Kaq4KeL4Ka44KeN4KafIOCmueCmrOCnh+ClpCc7CiAgfQp9KTsKJCgnI3Bvc3RCdG4nKS5hZGRFdmVudExpc3Rl' +
    'bmVyKCdjbGljaycsICgpID0+IG9wZW5Qb3N0KCkpOwpkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGUgPT4gewog' +
    'IGNvbnN0IGIgPSBlLnRhcmdldC5jbG9zZXN0KCdbZGF0YS1vcGVuLXBvc3RdJyk7CiAgaWYgKGIpIG9wZW5Qb3N0KGIuZGF0YXNl' +
    'dC5wb3N0VHlwZSB8fCAnJyk7Cn0pOwoKJCgnI3Bvc3RGb3JtJykuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgYXN5bmMgZSA9' +
    'PiB7CiAgZS5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0IGYgPSBuZXcgRm9ybURhdGEoZS50YXJnZXQpOwogIGNvbnN0IGVyckJv' +
    'eCA9ICQoJyNwb3N0RXJyb3InKTsKICBlcnJCb3guaGlkZGVuID0gdHJ1ZTsKICBjb25zdCBwYXlsb2FkID0gewogICAgdHlwZTog' +
    'cG9zdFR5cGUsCiAgICB0aXRsZTogU3RyaW5nKGYuZ2V0KCd0aXRsZScpIHx8ICcnKS50cmltKCksCiAgICBvcmc6IFN0cmluZyhm' +
    'LmdldCgnb3JnJykgfHwgJycpLnRyaW0oKSwKICAgIHZpc2l0aW5nVGltZTogU3RyaW5nKGYuZ2V0KCd2aXNpdGluZ1RpbWUnKSB8' +
    'fCAnJykudHJpbSgpLAogICAgcm9vbXM6IFN0cmluZyhmLmdldCgncm9vbXMnKSB8fCAnJykudHJpbSgpLAogICAgYmxvb2RHcm91' +
    'cDogcG9zdFR5cGUgPT09ICdibG9vZCcgPyBTdHJpbmcoZi5nZXQoJ2NhdGVnb3J5JykgfHwgJycpIDogJycsCiAgICBsYXN0RG9u' +
    'YXRpb246IFN0cmluZyhmLmdldCgnbGFzdERvbmF0aW9uJykgfHwgJycpLAogICAgZXZlbnREYXRlOiBTdHJpbmcoZi5nZXQoJ2V2' +
    'ZW50RGF0ZScpIHx8ICcnKSwKICAgIG1pblF0eTogdG9FbihmLmdldCgnbWluUXR5JykpLnJlcGxhY2UoL1teXGRdL2csICcnKSwK' +
    'ICAgIGRlbGl2ZXJ5SW5mbzogU3RyaW5nKGYuZ2V0KCdkZWxpdmVyeUluZm8nKSB8fCAnJykudHJpbSgpLAogICAgd2FudFF0eTog' +
    'dG9FbihmLmdldCgnd2FudFF0eScpKS5yZXBsYWNlKC9bXlxkXS9nLCAnJyksCiAgICBwYXltZW50VGVybXM6IFN0cmluZyhmLmdl' +
    'dCgncGF5bWVudFRlcm1zJykgfHwgJycpLAogICAgZXh0cmE6IFN0cmluZyhmLmdldCgnZXh0cmEnKSB8fCAnJykudHJpbSgpLAog' +
    'ICAgc2FsYXJ5TWF4OiB0b0VuKGYuZ2V0KCdzYWxhcnlNYXgnKSkucmVwbGFjZSgvW15cZF0vZywgJycpLAogICAgY2F0ZWdvcnk6' +
    'IGYuZ2V0KCdjYXRlZ29yeScpLCBjb25kaXRpb246IGYuZ2V0KCdjb25kaXRpb24nKSwKICAgIHByaWNlOiB0b0VuKGYuZ2V0KCdw' +
    'cmljZScpKS5yZXBsYWNlKC9bXlxkXS9nLCAnJyksCiAgICBuZWdvdGlhYmxlOiAhIWYuZ2V0KCduZWdvdGlhYmxlJyksCiAgICBk' +
    'ZXNjcmlwdGlvbjogZi5nZXQoJ2Rlc2NyaXB0aW9uJyksIGRpc3RyaWN0OiBmLmdldCgnZGlzdHJpY3QnKSwKICAgIGFyZWE6IFN0' +
    'cmluZyhmLmdldCgnYXJlYScpIHx8ICcnKS50cmltKCksCiAgICBzZWxsZXJOYW1lOiBTdHJpbmcoZi5nZXQoJ3NlbGxlck5hbWUn' +
    'KSB8fCAnJykudHJpbSgpLAogICAgbW9iaWxlOiB0b0VuKGYuZ2V0KCdtb2JpbGUnKSkucmVwbGFjZSgvW1xzXC0oKV0vZywgJycp' +
    'LAogICAgd2Vic2l0ZTogZi5nZXQoJ3dlYnNpdGUnKSwgcGhvdG9zOiBjb21wcmVzc2VkUGhvdG9zLAogICAgbGF0OiBwb3N0TG9j' +
    'ID8gTWF0aC5yb3VuZChwb3N0TG9jLmxhdCAqIDEwMDApIC8gMTAwMCA6IG51bGwsCiAgICBsbmc6IHBvc3RMb2MgPyBNYXRoLnJv' +
    'dW5kKHBvc3RMb2MubG5nICogMTAwMCkgLyAxMDAwIDogbnVsbAogIH07CiAgaWYgKHBvc3RUeXBlID09PSAnYmxvb2QnICYmICFw' +
    'YXlsb2FkLnRpdGxlICYmIHBheWxvYWQuc2VsbGVyTmFtZSkKICAgIHBheWxvYWQudGl0bGUgPSBwYXlsb2FkLnNlbGxlck5hbWUg' +
    'KyAnICgnICsgKHBheWxvYWQuYmxvb2RHcm91cCB8fCAnJykgKyAnIOCmsOCmleCnjeCmpOCmpuCmvuCmpOCmviknOwogIGNvbnN0' +
    'IGZhaWwgPSBtc2cgPT4geyBlcnJCb3gudGV4dENvbnRlbnQgPSBtc2c7IGVyckJveC5oaWRkZW4gPSBmYWxzZTsgZXJyQm94LnNj' +
    'cm9sbEludG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ2NlbnRlcicgfSk7IH07CiAgaWYgKCFwYXlsb2FkLnRp' +
    'dGxlKSByZXR1cm4gZmFpbChUWVBFX0ZPUk1bcG9zdFR5cGVdLnRpdGxlLnJlcGxhY2UoJyAqJywgJycpICsgJyDgprLgpr/gppbg' +
    'p4HgpqjgpaQnKTsKICBpZiAoIXBheWxvYWQuY2F0ZWdvcnkpIHJldHVybiBmYWlsKCfgppXgp43gpq/gpr7gpp/gpr7gppfgprDg' +
    'pr8g4Kas4KeH4Kab4KeHIOCmqOCmv+CmqOClpCcpOwogIGlmIChbJ21hcmtldCcsICdyZW50JywgJ3dob2xlc2FsZScsICdjYXJy' +
    'ZW50JywgJ2FncmknXS5pbmNsdWRlcyhwb3N0VHlwZSkgJiYgKCFwYXlsb2FkLnByaWNlIHx8IE51bWJlcihwYXlsb2FkLnByaWNl' +
    'KSA8IDEpKQogICAgcmV0dXJuIGZhaWwocG9zdFR5cGUgPT09ICdyZW50JyA/ICfgprjgpqDgpr/gppUg4Kau4Ka+4Ka44Ka/4KaV' +
    'IOCmreCmvuCmoeCmvOCmviDgprLgpr/gppbgp4HgpqjgpaQnIDogcG9zdFR5cGUgPT09ICd3aG9sZXNhbGUnID8gJ+CmuOCmoOCm' +
    'v+CmlSDgpqrgpr7gpofgppXgpr7gprDgpr8g4Kam4Ka+4KauIOCmsuCmv+CmluCngeCmqOClpCcgOiBwb3N0VHlwZSA9PT0gJ2Nh' +
    'cnJlbnQnID8gJ+CmuOCmoOCmv+CmlSDgpq3gpr7gpqHgprzgpr4g4Kay4Ka/4KaW4KeB4Kao4KWkJyA6ICfgprjgpqDgpr/gppUg' +
    '4Kam4Ka+4KauIOCmsuCmv+CmluCngeCmqOClpCcpOwogIGlmIChwb3N0VHlwZSA9PT0gJ3dob2xlc2FsZScgJiYgIXBheWxvYWQu' +
    'b3JnKSByZXR1cm4gZmFpbCgn4Kam4KeL4KaV4Ka+4KaoL+Cml+Cni+CmoeCmvuCmieCmqOCnh+CmsCDgpqjgpr7gpq4g4Kay4Ka/' +
    '4KaW4KeB4Kao4KWkJyk7CiAgaWYgKHBvc3RUeXBlID09PSAnd2hvbGVzYWxlJyAmJiAoIXBheWxvYWQubWluUXR5IHx8IE51bWJl' +
    'cihwYXlsb2FkLm1pblF0eSkgPCAxKSkKICAgIHJldHVybiBmYWlsKCfgppXgpq7gpqrgppXgp43gprfgp4cg4KaV4KakIOCmquCm' +
    'v+CmuCDgpqjgpr/gpqTgp4cg4Ka54Kas4KeHLCDgpqDgpr/gppUg4KaV4Kaw4KeHIOCmsuCmv+CmluCngeCmqOClpCcpOwogIGlm' +
    'IChwb3N0VHlwZSA9PT0gJ3JlcXVpcmVtZW50JyAmJiAoIXBheWxvYWQud2FudFF0eSB8fCBOdW1iZXIocGF5bG9hZC53YW50UXR5' +
    'KSA8IDEpKQogICAgcmV0dXJuIGZhaWwoJ+CmleCmpCDgpqrgpr/gprgv4Kaq4Kaw4Ka/4Kau4Ka+4KajIOCmruCmvuCmsiDgprLg' +
    'pr7gppfgpqzgp4csIOCmoOCmv+CmlSDgppXgprDgp4cg4Kay4Ka/4KaW4KeB4Kao4KWkJyk7CiAgaWYgKHBvc3RUeXBlID09PSAn' +
    'am9iJyAmJiBwYXlsb2FkLnByaWNlICYmIHBheWxvYWQuc2FsYXJ5TWF4ICYmIE51bWJlcihwYXlsb2FkLnNhbGFyeU1heCkgPCBO' +
    'dW1iZXIocGF5bG9hZC5wcmljZSkpCiAgICByZXR1cm4gZmFpbCgn4Ka44Kaw4KeN4Kas4KeL4Kaa4KeN4KaaIOCmrOCnh+CmpOCm' +
    'qCDgprjgprDgp43gpqzgpqjgpr/gpq7gp43gpqgg4Kas4KeH4Kak4Kao4KeH4KawIOCmmuCnh+Cmr+CmvOCnhyDgppXgpq4g4Ka5' +
    '4Kak4KeHIOCmquCmvuCmsOCnhyDgpqjgpr7gpaQnKTsKICBpZiAocG9zdFR5cGUgPT09ICdtYXJrZXQnICYmICFwYXlsb2FkLmNv' +
    'bmRpdGlvbikgcmV0dXJuIGZhaWwoJ+CmnOCmv+CmqOCmv+CmuOCnh+CmsCDgpoXgpqzgprjgp43gpqXgpr4g4Kas4KeH4Kab4KeH' +
    'IOCmqOCmv+CmqOClpCcpOwogIGlmICghcGF5bG9hZC5kaXN0cmljdCkgcmV0dXJuIGZhaWwoJ+CmnOCnh+CmsuCmviDgpqzgp4fg' +
    'ppvgp4cg4Kao4Ka/4Kao4KWkJyk7CiAgaWYgKCFwYXlsb2FkLmFyZWEgJiYgcG9zdFR5cGUgIT09ICdyZXF1aXJlbWVudCcpIHJl' +
    'dHVybiBmYWlsKCfgpo/gprLgpr7gppXgpr4v4Kag4Ka/4KaV4Ka+4Kao4Ka+IOCmsuCmv+CmluCngeCmqOClpCcpOwogIGlmICgh' +
    'cGF5bG9hZC5zZWxsZXJOYW1lKSByZXR1cm4gZmFpbCgn4KaG4Kaq4Kao4Ka+4KawIOCmqOCmvuCmriDgprLgpr/gppbgp4Hgpqjg' +
    'paQnKTsKICBjb25zdCBtb2IgPSBwYXlsb2FkLm1vYmlsZS5zdGFydHNXaXRoKCcrODgwJykgPyAnMCcgKyBwYXlsb2FkLm1vYmls' +
    'ZS5zbGljZSg0KQogICAgOiBwYXlsb2FkLm1vYmlsZS5zdGFydHNXaXRoKCc4ODAnKSA/ICcwJyArIHBheWxvYWQubW9iaWxlLnNs' +
    'aWNlKDMpIDogcGF5bG9hZC5tb2JpbGU7CiAgaWYgKCEvXjAxWzMtOV1cZHs4fSQvLnRlc3QobW9iKSkgcmV0dXJuIGZhaWwoJ+Cm' +
    'uOCmoOCmv+CmlSDgpqzgpr7gpoLgprLgpr7gpqbgp4fgprbgpr8g4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsCDg' +
    'prLgpr/gppbgp4HgpqggKOCmr+Cnh+CmruCmqCAwMTcxMjM0NTY3OCngpaQnKTsKCiAgY29uc3QgYnRuID0gJCgnI3Bvc3RTdWJt' +
    'aXQnKTsKICBidG4uZGlzYWJsZWQgPSB0cnVlOwogIGJ0bi50ZXh0Q29udGVudCA9IGVkaXRpbmcgPyAn4Ka44KeH4KatIOCmueCm' +
    'muCnjeCmm+Cnh+KApicgOiAn4Kaq4KeL4Ka44KeN4KafIOCmueCmmuCnjeCmm+Cnh+KApic7CiAgdHJ5IHsKICAgIGlmIChlZGl0' +
    'aW5nKSB7CiAgICAgIGF3YWl0IGFwaSgnL2FwaS9saXN0aW5ncy8nICsgZWRpdGluZy5pZCwgewogICAgICAgIG1ldGhvZDogJ1BB' +
    'VENIJywKICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IC4uLnBheWxvYWQsIGNvZGU6IGVkaXRpbmcuY29kZSB9KSwKICAg' +
    'ICAgICBoZWFkZXJzOiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgICAgfSk7CiAgICAgIGNvbnN0' +
    'IGlkID0gZWRpdGluZy5pZDsKICAgICAgZWRpdGluZyA9IG51bGw7CiAgICAgIGNsb3NlTW9kYWxzKCk7CiAgICAgIGxvYWRMaXN0' +
    'aW5ncygpOwogICAgICB0b2FzdCgn4Kaq4KeL4Ka44KeN4KafIOCmrOCmpuCmsuCmvuCmqOCniyDgprngpq/gprzgp4fgppvgp4cg' +
    '4pyTJyk7CiAgICAgIG9wZW5EZXRhaWwoaWQpOwogICAgfSBlbHNlIHsKICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGFwaSgnL2Fw' +
    'aS9saXN0aW5ncycsIHsgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3RyaW5naWZ5KHBheWxvYWQpIH0pOwogICAgICBteUFk' +
    'SWQgPSBkYXRhLmxpc3RpbmcuaWQ7CiAgICAgICQoJyNzZWNyZXRDb2RlJykudGV4dENvbnRlbnQgPSB0b0JuKGRhdGEuc2VjcmV0' +
    'Q29kZSk7CiAgICAgICQoJyNwb3N0Rm9ybScpLmhpZGRlbiA9IHRydWU7CiAgICAgICQoJyNwb3N0U3VjY2VzcycpLmhpZGRlbiA9' +
    'IGZhbHNlOwogICAgICBlLnRhcmdldC5yZXNldCgpOwogICAgICBwb3N0TG9jID0gbnVsbDsKICAgICAgc3luY1Bvc3RMb2NVaSgp' +
    'OwogICAgICBjb21wcmVzc2VkUGhvdG9zID0gW107CiAgICAgIHJlbmRlclBob3RvUHJldmlldygpOwogICAgICBsb2FkTGlzdGlu' +
    'Z3MoKTsKICAgIH0KICB9IGNhdGNoIChlcnIpIHsKICAgIGZhaWwoZXJyLm1lc3NhZ2UpOwogIH0gZmluYWxseSB7CiAgICBidG4u' +
    'ZGlzYWJsZWQgPSBmYWxzZTsKICAgIGJ0bi50ZXh0Q29udGVudCA9IGVkaXRpbmcgPyAn4Ka44KeH4KatIOCmleCmsOCngeCmqCcg' +
    'OiAn4Kaq4KeL4Ka44KeN4KafIOCmleCmsOCngeCmqCc7CiAgfQp9KTsKJCgnI2NvcHlDb2RlQnRuJykuYWRkRXZlbnRMaXN0ZW5l' +
    'cignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgY29uc3QgY29kZSA9IHRvRW4oJCgnI3NlY3JldENvZGUnKS50ZXh0Q29udGVudCk7' +
    'CiAgdHJ5IHsgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQoY29kZSk7IHRvYXN0KCfgppfgp4vgpqrgpqgg4KaV' +
    '4KeL4KahIOCmleCmquCmvyDgprngpq/gprzgp4fgppvgp4fgpaQg4Kao4Ka/4Kaw4Ka+4Kaq4KamIOCmnOCmvuCmr+CmvOCml+Cm' +
    'vuCmr+CmvCDgprDgpr7gppbgp4HgpqjgpaQnKTsgfQogIGNhdGNoIHsgcHJvbXB0KCfgppXgp4vgpqHgpp/gpr4g4KaV4Kaq4Ka/' +
    'IOCmleCmsOCnhyDgprDgpr7gppbgp4Hgpqg6JywgY29kZSk7IH0KfSk7CiQoJyN2aWV3TXlBZEJ0bicpLmFkZEV2ZW50TGlzdGVu' +
    'ZXIoJ2NsaWNrJywgKCkgPT4geyBjbG9zZU1vZGFscygpOyBpZiAobXlBZElkKSBvcGVuRGV0YWlsKG15QWRJZCk7IH0pOwokKCcj' +
    'c2hhcmVNeUFkQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgY29uc3QgbCA9IGxpc3RpbmdzLmZpbmQo' +
    'eCA9PiB4LmlkID09PSBteUFkSWQpIHx8IHsgaWQ6IG15QWRJZCwgdGl0bGU6ICfgpobgpq7gpr7gprAg4Kaq4KeL4Ka44KeN4Kaf' +
    'JywgcHJpY2U6IDAsIGFyZWE6ICcnLCBkaXN0cmljdDogJycgfTsKICBzaGFyZUFkKGwpOwp9KTsKCi8qIC0tLS0tLS0tLS0gZmls' +
    'dGVycyAvIHNlYXJjaCAtLS0tLS0tLS0tICovCmxldCBzZWFyY2hUaW1lcjsKY29uc3QgcXVldWVMb2FkID0gKCkgPT4geyBjbGVh' +
    'clRpbWVvdXQoc2VhcmNoVGltZXIpOyBzZWFyY2hUaW1lciA9IHNldFRpbWVvdXQobG9hZExpc3RpbmdzLCAzMjApOyB9OwokKCcj' +
    'cScpLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgcXVldWVMb2FkKTsKWydwcmljZU1pbicsICdwcmljZU1heCddLmZvckVhY2go' +
    'aWQgPT4gJCgnIycgKyBpZCkuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCBxdWV1ZUxvYWQpKTsKJCgnI2Rpc3RyaWN0RmlsdGVy' +
    'JykuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgbG9hZExpc3RpbmdzKTsKJCgnI3NvcnRGaWx0ZXInKS5hZGRFdmVudExpc3Rl' +
    'bmVyKCdjaGFuZ2UnLCBhc3luYyAoKSA9PiB7CiAgaWYgKCQoJyNzb3J0RmlsdGVyJykudmFsdWUgPT09ICduZWFyJykgewogICAg' +
    'aWYgKCFuZWFyYnlNb2RlKSBhd2FpdCB0b2dnbGVOZWFyYnkoZmFsc2UpOwogICAgaWYgKCFuZWFyYnlNb2RlKSAkKCcjc29ydEZp' +
    'bHRlcicpLnZhbHVlID0gJ25ldyc7IC8vIOCmheCmqOCngeCmruCmpOCmvyDgpqjgpr4g4Kaq4KeH4Kay4KeHIOCmhuCml+Cnh+Cm' +
    'sCDgprjgpr7gppzgpr7gpqjgp4sKICB9IGVsc2UgaWYgKG5lYXJieU1vZGUpIHsKICAgIG5lYXJieU1vZGUgPSBmYWxzZTsKICAg' +
    'IHN5bmNOZWFyYnlVaSgpOwogIH0KICBsb2FkTGlzdGluZ3MoKTsKfSk7CiQoJyNoZXJvU2VhcmNoJykuYWRkRXZlbnRMaXN0ZW5l' +
    'cignc3VibWl0JywgZSA9PiB7CiAgZS5wcmV2ZW50RGVmYXVsdCgpOwogIGxvYWRMaXN0aW5ncygpOwogICQoJyNhZHMnKS5zY3Jv' +
    'bGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJyB9KTsKfSk7CiQoJyNjbGVhckZpbHRlcnMnKS5hZGRFdmVudExpc3RlbmVy' +
    'KCdjbGljaycsICgpID0+IHsKICAkKCcjcScpLnZhbHVlID0gJyc7ICQoJyNkaXN0cmljdEZpbHRlcicpLnZhbHVlID0gJyc7ICQo' +
    'JyNzb3J0RmlsdGVyJykudmFsdWUgPSAnbmV3JzsKICAkKCcjcHJpY2VNaW4nKS52YWx1ZSA9ICcnOyAkKCcjcHJpY2VNYXgnKS52' +
    'YWx1ZSA9ICcnOwogIGFjdGl2ZUNhdGVnb3J5ID0gJyc7IGFjdGl2ZVR5cGUgPSAnJzsgZmF2T25seSA9IGZhbHNlOwogIG5lYXJi' +
    'eU1vZGUgPSBmYWxzZTsgc3luY05lYXJieVVpKCk7CiAgJCgnI2ZhdkJ0bicpLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywg' +
    'J2ZhbHNlJyk7CiAgcmVuZGVyQ2F0Q2hpcHMoKTsKICBzeW5jVHlwZVVpKCk7CiAgbG9hZExpc3RpbmdzKCk7Cn0pOwokKCcjZmF2' +
    'QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7CiAgZmF2T25seSA9ICFmYXZPbmx5OwogICQoJyNmYXZCdG4n' +
    'KS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhmYXZPbmx5KSk7CiAgaWYgKGZhdk9ubHkpIHsKICAgIGFjdGl2' +
    'ZVR5cGUgPSAnJzsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgcmVuZGVyQ2F0Q2hpcHMoKTsgc3luY1R5cGVVaSgpOwogICAgbG9hZExp' +
    'c3RpbmdzKCk7CiAgICAkKCcjYWRzJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcgfSk7CiAgICB0b2FzdCgn' +
    '4KaG4Kau4Ka+4KawIOCmquCmm+CmqOCnjeCmpuCnh+CmsCDgpqrgp4vgprjgp43gpp8g4p2kIOCmpuCmvuCmriDgppXgpq7gprLg' +
    'p4cg4KaW4Kas4Kaw4Kaf4Ka+IOCmk+Cmr+CmvOCnh+CmrOCmuOCmvuCmh+Cmn+CnhyDgpo/gprLgp4fgpocg4KaP4KaW4Ka+4Kao' +
    '4KeHIOCmpuCnh+CmluCmpOCnhyDgpqrgpr7gpqzgp4fgpqjgpaQnKTsKICB9IGVsc2UgcmVuZGVyR3JpZChsaXN0aW5ncy5sZW5n' +
    'dGgpOwp9KTsKJCgnI3JldHJ5QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgdHJ5IHsgaWYg' +
    'KCFtZXRhLmNhdGVnb3JpZXMubGVuZ3RoKSBhd2FpdCBsb2FkTWV0YSgpOyB9IGNhdGNoIHsgLyogbG9hZExpc3RpbmdzIOCmj+Cm' +
    'sOCmsCDgpqbgp4fgppbgpr7gpqzgp4cgKi8gfQogIGxvYWRMaXN0aW5ncygpOwp9KTsKCi8qIC0tLS0tLS0tLS0g4Ka44KeH4Kas' +
    '4Ka+IOCmn+CmvuCmh+CmsiAvIOCmnOCmqOCmquCnjeCmsOCmv+Cmr+CmvCDgpp/gp43gpq/gpr7gpqwgLyDgpqjgpr/gpprgp4fg' +
    'prAg4Kau4KeH4Kao4KeBIC0tLS0tLS0tLS0gKi8KZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLnNlcnZpY2UtdGlsZScpLmZv' +
    'ckVhY2goYiA9PiBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogIGNvbnN0IGsgPSBiLmRhdGFzZXQuc2Vydmlj' +
    'ZTsKICBpZiAoayA9PT0gJ3FhJykgeyAkKCcjcWFTZWN0aW9uJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcg' +
    'fSk7IHJldHVybjsgfQogIGlmIChrID09PSAnZW1lcmdlbmN5JykgeyAkKCcjZW1lcmdlbmN5U2VjdGlvbicpLnNjcm9sbEludG9W' +
    'aWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnIH0pOyByZXR1cm47IH0KICBpZiAoayA9PT0gJ2FsbCcpIHsgYWN0aXZlQ2F0ZWdvcnkg' +
    'PSAnJzsgc2V0VHlwZSgnJywgdHJ1ZSk7IHJldHVybjsgfQogIGlmIChrID09PSAnY2FyJykgewogICAgYWN0aXZlVHlwZSA9ICdt' +
    'YXJrZXQnOyBhY3RpdmVDYXRlZ29yeSA9ICfgpqzgpr7gpofgppUv4KaX4Ka+4Kah4Ka84Ka/JzsKICAgIGZhdk9ubHkgPSBmYWxz' +
    'ZTsgcmVuZGVyQ2F0Q2hpcHMoKTsgc3luY1R5cGVVaSgpOyBsb2FkTGlzdGluZ3MoKTsKICAgICQoJyNhZHMnKS5zY3JvbGxJbnRv' +
    'Vmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJyB9KTsKICAgIHJldHVybjsKICB9CiAgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsKICBzZXRU' +
    'eXBlKGssIHRydWUpOwp9KSk7CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNwb3B1bGFyVGFicyBidXR0b24nKS5mb3JFYWNo' +
    'KGIgPT4KICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4geyBhY3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBlKGIu' +
    'ZGF0YXNldC50eXBlLCB0cnVlKTsgfSkpOwpjb25zdCBuZWFyYnlCdG4gPSAkKCcjbmVhcmJ5QnRuJyk7CmlmIChuZWFyYnlCdG4p' +
    'IG5lYXJieUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRvZ2dsZU5lYXJieSh0cnVlKSk7CmNvbnN0IG5lYXJi' +
    'eUhlcm9CdG4gPSAkKCcjbmVhcmJ5SGVyb0J0bicpOwppZiAobmVhcmJ5SGVyb0J0bikgbmVhcmJ5SGVyb0J0bi5hZGRFdmVudExp' +
    'c3RlbmVyKCdjbGljaycsICgpID0+IHRvZ2dsZU5lYXJieSh0cnVlKSk7CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5ib3R0' +
    'b20tbmF2IFtkYXRhLW5hdl0nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICBjb25z' +
    'dCBrID0gYi5kYXRhc2V0Lm5hdjsKICBpZiAoayA9PT0gJ2hvbWUnKSB7IGFjdGl2ZUNhdGVnb3J5ID0gJyc7IHNldFR5cGUoJycs' +
    'IGZhbHNlKTsgd2luZG93LnNjcm9sbFRvKHsgdG9wOiAwLCBiZWhhdmlvcjogJ3Ntb290aCcgfSk7IH0KICBlbHNlIGlmIChrID09' +
    'PSAnbWFya2V0JykgJCgnI21hcmtldERpdmlzaW9uJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcsIGJsb2Nr' +
    'OiAnc3RhcnQnIH0pOwogIGVsc2UgaWYgKGsgPT09ICdzZXJ2aWNlJykgJCgnI3NlcnZpY2VEaXZpc2lvbicpLnNjcm9sbEludG9W' +
    'aWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnLCBibG9jazogJ3N0YXJ0JyB9KTsKICBlbHNlIGlmIChrID09PSAnbW9yZScpIG9wZW5N' +
    'b2RhbCgnI21vcmVNb2RhbCcpOwp9KSk7CgoKLyogLS0tLS0tLS0tLSDgpobgprDgp4sg4Kau4KeH4Kao4KeBIC0tLS0tLS0tLS0g' +
    'Ki8KY29uc3QgbW9yZUdvID0gKGZuKSA9PiAoKSA9PiB7IGNsb3NlTW9kYWxzKCk7IGZuKCk7IH07CiQoJyNtb3JlRW1lcmdlbmN5' +
    'JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBtb3JlR28oKCkgPT4KICAkKCcjZW1lcmdlbmN5U2VjdGlvbicpLnNjcm9sbElu' +
    'dG9WaWV3KHsgYmVoYXZpb3I6ICdzbW9vdGgnIH0pKSk7CiQoJyNtb3JlQmxvb2QnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycs' +
    'IG1vcmVHbygoKSA9PiB7IGFjdGl2ZUNhdGVnb3J5ID0gJyc7IHNldFR5cGUoJ2Jsb29kJywgdHJ1ZSk7IH0pKTsKJCgnI21vcmVM' +
    'b3N0JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBtb3JlR28oKCkgPT4geyBhY3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBl' +
    'KCdsb3N0Zm91bmQnLCB0cnVlKTsgfSkpOwokKCcjbW9yZU1hcmtldCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdv' +
    'KCgpID0+IHsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgc2V0VHlwZSgnbWFya2V0JywgdHJ1ZSk7IH0pKTsKJCgnI21vcmVXaG9sZXNh' +
    'bGUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG1vcmVHbygoKSA9PiB7IGFjdGl2ZUNhdGVnb3J5ID0gJyc7IHNldFR5cGUo' +
    'J3dob2xlc2FsZScsIHRydWUpOyB9KSk7CiQoJyNtb3JlQnVzaW5lc3MnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG1vcmVH' +
    'bygoKSA9PiB7IGFjdGl2ZUNhdGVnb3J5ID0gJyc7IHNldFR5cGUoJ2J1c2luZXNzJywgdHJ1ZSk7IH0pKTsKJCgnI21vcmVRYScp' +
    'LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+CiAgJCgnI3FhU2VjdGlvbicpLnNjcm9sbEludG9WaWV3KHsg' +
    'YmVoYXZpb3I6ICdzbW9vdGgnIH0pKSk7CiQoJyNtb3JlQ2FycmVudCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdv' +
    'KCgpID0+IHsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgc2V0VHlwZSgnY2FycmVudCcsIHRydWUpOyB9KSk7CiQoJyNtb3JlQWdyaScp' +
    'LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+IHsgYWN0aXZlQ2F0ZWdvcnkgPSAnJzsgc2V0VHlwZSgnYWdy' +
    'aScsIHRydWUpOyB9KSk7CiQoJyNtb3JlTWlzdHJpJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBtb3JlR28oKCkgPT4geyBh' +
    'Y3RpdmVDYXRlZ29yeSA9ICcnOyBzZXRUeXBlKCdtaXN0cmknLCB0cnVlKTsgfSkpOwokKCcjbW9yZVR1aXRpb24nKS5hZGRFdmVu' +
    'dExpc3RlbmVyKCdjbGljaycsIG1vcmVHbygoKSA9PiB7IGFjdGl2ZUNhdGVnb3J5ID0gJyc7IHNldFR5cGUoJ3R1aXRpb24nLCB0' +
    'cnVlKTsgfSkpOwokKCcjbW9yZUZhdicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgbW9yZUdvKCgpID0+IHsgaWYgKCFmYXZP' +
    'bmx5KSAkKCcjZmF2QnRuJykuY2xpY2soKTsgZWxzZSAkKCcjYWRzJykuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290' +
    'aCcgfSk7IH0pKTsKJCgnI21vcmVBY2NvdW50JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBtb3JlR28oKCkgPT4gb3BlbkF1' +
    'dGgoKSkpOwoKLyogLS0tLS0tLS0tLSDgpqrgp43gprDgprbgp43gpqjgp4vgpqTgp43gpqTgprAgLS0tLS0tLS0tLSAqLwpsZXQg' +
    'cXVlc3Rpb25zID0gW107CmxldCBxYUxpbWl0ID0gMTA7CmxldCBteVF1ZXN0aW9uSWQgPSAnJzsKZnVuY3Rpb24gcWFDYXJkSHRt' +
    'bChxKSB7CiAgcmV0dXJuIGA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InFhLWNhcmQiIGRhdGEtcWE9IiR7ZXNjKHEuaWQp' +
    'fSI+CiAgICA8c3BhbiBjbGFzcz0icWEtY2FyZC10b3AiPjxzcGFuIGNsYXNzPSJ0eXBlLXBpbGwiPiR7ZXNjKHEudG9waWMpfTwv' +
    'c3Bhbj4KICAgICR7cS5oYXNUZWFtQW5zd2VyID8gJzxzcGFuIGNsYXNzPSJxYS10ZWFtLWJhZGdlIj7inJMg4Kaf4Ka/4Kau4KeH' +
    '4KawIOCmieCmpOCnjeCmpOCmsCDgpobgppvgp4c8L3NwYW4+JyA6ICcnfQogICAgJHtxLnN0YXR1cyA9PT0gJ2hpZGRlbicgPyAn' +
    'PHNwYW4gY2xhc3M9ImJhZGdlIHNvbGQiPuCmsuCngeCmleCmvuCmqOCnizwvc3Bhbj4nIDogJyd9PC9zcGFuPgogICAgPHN0cm9u' +
    'Zz4ke2VzYyhxLnRpdGxlKX08L3N0cm9uZz4KICAgIDxzcGFuIGNsYXNzPSJtZXRhIj4ke2VzYyhxLmFza2VyTmFtZSl9JHtxLmRp' +
    'c3RyaWN0ID8gJyDCtyDwn5ONICcgKyBlc2MocS5kaXN0cmljdCkgOiAnJ30gwrcgJHt0aW1lQWdvKHEuY3JlYXRlZEF0KX0gwrcg' +
    '8J+SrCAke3RvQm4ocS5hbnN3ZXJDb3VudCl94Kaf4Ka/IOCmieCmpOCnjeCmpOCmsDwvc3Bhbj4KICA8L2J1dHRvbj5gOwp9CmFz' +
    'eW5jIGZ1bmN0aW9uIGxvYWRRdWVzdGlvbnMoKSB7CiAgY29uc3QgcGFyYW1zID0gbmV3IFVSTFNlYXJjaFBhcmFtcyh7CiAgICBx' +
    'OiAkKCcjcWFRJykudmFsdWUudHJpbSgpLCB0b3BpYzogJCgnI3FhVG9waWNGaWx0ZXInKS52YWx1ZSwgbGltaXQ6IFN0cmluZyhx' +
    'YUxpbWl0KQogIH0pOwogIHRyeSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucz8nICsgcGFyYW1z' +
    'LCB7CiAgICAgIGhlYWRlcnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1pblBhc3N3b3JkKCkgfQogICAgfSk7CiAgICBxdWVz' +
    'dGlvbnMgPSBkYXRhLnF1ZXN0aW9uczsKICAgICQoJyNxYUxpc3QnKS5pbm5lckhUTUwgPSBxdWVzdGlvbnMubWFwKHFhQ2FyZEh0' +
    'bWwpLmpvaW4oJycpOwogICAgJCgnI3FhRW1wdHknKS5oaWRkZW4gPSBxdWVzdGlvbnMubGVuZ3RoID4gMDsKICAgICQoJyNxYU1v' +
    'cmVCdG4nKS5oaWRkZW4gPSBkYXRhLnRvdGFsIDw9IHF1ZXN0aW9ucy5sZW5ndGg7CiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9y' +
    'QWxsKCdbZGF0YS1xYV0nKS5mb3JFYWNoKGIgPT4KICAgICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IG9wZW5R' +
    'dWVzdGlvbihiLmRhdGFzZXQucWEpKSk7CiAgfSBjYXRjaCB7CiAgICAkKCcjcWFMaXN0JykuaW5uZXJIVE1MID0gJyc7CiAgICAk' +
    'KCcjcWFFbXB0eScpLmhpZGRlbiA9IGZhbHNlOwogIH0KfQpmdW5jdGlvbiBvcGVuQXNrKCkgewogIGlmIChjdXJyZW50VXNlciAm' +
    'JiBjdXJyZW50VXNlci5uYW1lKSB7CiAgICBjb25zdCBlbCA9ICQoJyNhc2tGb3JtJykuZWxlbWVudHMubmFtZWRJdGVtKCdhc2tl' +
    'ck5hbWUnKTsKICAgIGlmIChlbCAmJiAhZWwudmFsdWUpIGVsLnZhbHVlID0gY3VycmVudFVzZXIubmFtZTsKICB9CiAgJCgnI2Fz' +
    'a0Zvcm0nKS5oaWRkZW4gPSBmYWxzZTsKICAkKCcjYXNrU3VjY2VzcycpLmhpZGRlbiA9IHRydWU7CiAgJCgnI2Fza0Vycm9yJyku' +
    'aGlkZGVuID0gdHJ1ZTsKICBvcGVuTW9kYWwoJyNhc2tNb2RhbCcpOwp9CiQoJyNhc2tCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdj' +
    'bGljaycsIG9wZW5Bc2spOwokKCcjYXNrQnRuRW1wdHknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9wZW5Bc2spOwokKCcj' +
    'cWFNb3JlQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7IHFhTGltaXQgKz0gMjA7IGxvYWRRdWVzdGlvbnMo' +
    'KTsgfSk7CmxldCBxYVNlYXJjaFRpbWVyOwokKCcjcWFRJykuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7CiAgY2xl' +
    'YXJUaW1lb3V0KHFhU2VhcmNoVGltZXIpOwogIHFhU2VhcmNoVGltZXIgPSBzZXRUaW1lb3V0KGxvYWRRdWVzdGlvbnMsIDMyMCk7' +
    'Cn0pOwokKCcjcWFUb3BpY0ZpbHRlcicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIGxvYWRRdWVzdGlvbnMpOwokKCcjcWFT' +
    'ZWFyY2gnKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCBlID0+IHsgZS5wcmV2ZW50RGVmYXVsdCgpOyBsb2FkUXVlc3Rpb25z' +
    'KCk7IH0pOwoKJCgnI2Fza0Zvcm0nKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCBhc3luYyBlID0+IHsKICBlLnByZXZlbnRE' +
    'ZWZhdWx0KCk7CiAgY29uc3QgZiA9IG5ldyBGb3JtRGF0YShlLnRhcmdldCk7CiAgY29uc3QgZXJyQm94ID0gJCgnI2Fza0Vycm9y' +
    'Jyk7CiAgZXJyQm94LmhpZGRlbiA9IHRydWU7CiAgY29uc3QgcGF5bG9hZCA9IHsKICAgIHRpdGxlOiBTdHJpbmcoZi5nZXQoJ3Rp' +
    'dGxlJykgfHwgJycpLnRyaW0oKSwKICAgIGRldGFpbHM6IFN0cmluZyhmLmdldCgnZGV0YWlscycpIHx8ICcnKS50cmltKCksCiAg' +
    'ICB0b3BpYzogZi5nZXQoJ3RvcGljJyksIGRpc3RyaWN0OiBmLmdldCgnZGlzdHJpY3QnKSB8fCAnJywKICAgIGFza2VyTmFtZTog' +
    'U3RyaW5nKGYuZ2V0KCdhc2tlck5hbWUnKSB8fCAnJykudHJpbSgpLAogICAgd2Vic2l0ZTogZi5nZXQoJ3dlYnNpdGUnKQogIH07' +
    'CiAgY29uc3QgZmFpbCA9IG1zZyA9PiB7IGVyckJveC50ZXh0Q29udGVudCA9IG1zZzsgZXJyQm94LmhpZGRlbiA9IGZhbHNlOyB9' +
    'OwogIGlmIChwYXlsb2FkLnRpdGxlLmxlbmd0aCA8IDgpIHJldHVybiBmYWlsKCfgpqrgp43gprDgprbgp43gpqjgpp/gpr4g4KaP' +
    '4KaV4Kaf4KeBIOCmrOCmv+CmuOCnjeCmpOCmvuCmsOCmv+CmpCDgprLgpr/gppbgp4HgpqggKOCmleCmruCmquCmleCnjeCmt+Cn' +
    'hyDgp64g4KaF4KaV4KeN4Ka34KawKeClpCcpOwogIGlmICghcGF5bG9hZC50b3BpYykgcmV0dXJuIGZhaWwoJ+CmquCnjeCmsOCm' +
    'tuCnjeCmqOCnh+CmsCDgpqzgpr/gprfgpq/gprwg4Kas4KeH4Kab4KeHIOCmqOCmv+CmqOClpCcpOwogIGNvbnN0IGJ0biA9ICQo' +
    'JyNhc2tTdWJtaXQnKTsKICBidG4uZGlzYWJsZWQgPSB0cnVlOyBidG4udGV4dENvbnRlbnQgPSAn4Kaq4Ka+4Kag4Ka+4Kao4KeL' +
    'IOCmueCmmuCnjeCmm+Cnh+KApic7CiAgdHJ5IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zJywg' +
    'eyBtZXRob2Q6ICdQT1NUJywgYm9keTogSlNPTi5zdHJpbmdpZnkocGF5bG9hZCkgfSk7CiAgICBteVF1ZXN0aW9uSWQgPSBkYXRh' +
    'LnF1ZXN0aW9uLmlkOwogICAgJCgnI3FhU2VjcmV0Q29kZScpLnRleHRDb250ZW50ID0gdG9CbihkYXRhLnNlY3JldENvZGUpOwog' +
    'ICAgJCgnI2Fza0Zvcm0nKS5oaWRkZW4gPSB0cnVlOwogICAgJCgnI2Fza1N1Y2Nlc3MnKS5oaWRkZW4gPSBmYWxzZTsKICAgIGUu' +
    'dGFyZ2V0LnJlc2V0KCk7CiAgICBsb2FkUXVlc3Rpb25zKCk7CiAgfSBjYXRjaCAoZXJyKSB7IGZhaWwoZXJyLm1lc3NhZ2UpOyB9' +
    'CiAgZmluYWxseSB7IGJ0bi5kaXNhYmxlZCA9IGZhbHNlOyBidG4udGV4dENvbnRlbnQgPSAn4Kaq4KeN4Kaw4Ka24KeN4KaoIOCm' +
    'quCmvuCmoOCmvuCmqCc7IH0KfSk7CiQoJyNjb3B5UWFDb2RlQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAo' +
    'KSA9PiB7CiAgY29uc3QgY29kZSA9IHRvRW4oJCgnI3FhU2VjcmV0Q29kZScpLnRleHRDb250ZW50KTsKICB0cnkgeyBhd2FpdCBu' +
    'YXZpZ2F0b3IuY2xpcGJvYXJkLndyaXRlVGV4dChjb2RlKTsgdG9hc3QoJ+Cml+Cni+CmquCmqCDgppXgp4vgpqEg4KaV4Kaq4Ka/' +
    'IOCmueCmr+CmvOCnh+Cmm+Cnh+ClpCDgpqjgpr/gprDgpr7gpqrgpqYg4Kac4Ka+4Kav4Ka84KaX4Ka+4Kav4Ka8IOCmsOCmvuCm' +
    'luCngeCmqOClpCcpOyB9CiAgY2F0Y2ggeyBwcm9tcHQoJ+CmleCni+CmoeCmn+CmviDgppXgpqrgpr8g4KaV4Kaw4KeHIOCmsOCm' +
    'vuCmluCngeCmqDonLCBjb2RlKTsgfQp9KTsKJCgnI3ZpZXdNeVF1ZXN0aW9uQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2sn' +
    'LCAoKSA9PiB7CiAgY2xvc2VNb2RhbHMoKTsKICBpZiAobXlRdWVzdGlvbklkKSBvcGVuUXVlc3Rpb24obXlRdWVzdGlvbklkKTsK' +
    'fSk7Cgphc3luYyBmdW5jdGlvbiBvcGVuUXVlc3Rpb24oaWQpIHsKICAkKCcjcXVlc3Rpb25Cb2R5JykuaW5uZXJIVE1MID0gJzxw' +
    'IGNsYXNzPSJoaW50Ij7gprLgp4vgpqEg4Ka54Kaa4KeN4Kab4KeH4oCmPC9wPic7CiAgb3Blbk1vZGFsKCcjcXVlc3Rpb25Nb2Rh' +
    'bCcpOwogIHRyeSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1ZXN0aW9ucy8nICsgZW5jb2RlVVJJQ29tcG9u' +
    'ZW50KGlkKSwgewogICAgICBoZWFkZXJzOiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgIH0pOwog' +
    'ICAgcmVuZGVyUXVlc3Rpb24oZGF0YS5xdWVzdGlvbik7CiAgfSBjYXRjaCAoZSkgewogICAgJCgnI3F1ZXN0aW9uQm9keScpLmlu' +
    'bmVySFRNTCA9IGA8aDI+4Kaq4KeN4Kaw4Ka24KeN4Kao4Kaf4Ka/IOCmquCmvuCmk+Cmr+CmvOCmviDgpq/gpr7gpq/gprzgpqjg' +
    'pr88L2gyPjxwPiR7ZXNjKGUubWVzc2FnZSl9PC9wPmA7CiAgfQp9CmZ1bmN0aW9uIHJlbmRlclF1ZXN0aW9uKHEpIHsKICBjb25z' +
    'dCBhZG1pbiA9ICEhYWRtaW5QYXNzd29yZCgpOwogIGNvbnN0IGFuc3dlcnMgPSBxLmFuc3dlcnMubGVuZ3RoID8gcS5hbnN3ZXJz' +
    'Lm1hcChhID0+IGAKICAgIDxhcnRpY2xlIGNsYXNzPSJxYS1hbnN3ZXIgJHthLmlzVGVhbSA/ICdxYS1hbnN3ZXItdGVhbScgOiAn' +
    'J30iPgogICAgICA8ZGl2IGNsYXNzPSJxYS1hbnN3ZXItaGVhZCI+CiAgICAgICAgPHN0cm9uZz4ke2EuaXNUZWFtID8gJ+KckyAn' +
    'IDogJyd9JHtlc2MoYS5uYW1lKX08L3N0cm9uZz4KICAgICAgICAke2EuaXNUZWFtID8gJzxzcGFuIGNsYXNzPSJxYS10ZWFtLWJh' +
    'ZGdlIj5BcG5hciBTaGViYSDgpp/gpr/gpq48L3NwYW4+JyA6ICcnfQogICAgICAgICR7YS5zdGF0dXMgPT09ICdoaWRkZW4nID8g' +
    'JzxzcGFuIGNsYXNzPSJiYWRnZSBzb2xkIj7gprLgp4HgppXgpr7gpqjgp4s8L3NwYW4+JyA6ICcnfQogICAgICAgIDxzcGFuIGNs' +
    'YXNzPSJtZXRhIj4ke3RpbWVBZ28oYS5jcmVhdGVkQXQpfTwvc3Bhbj4KICAgICAgPC9kaXY+CiAgICAgIDxwIGNsYXNzPSJkZXNj' +
    'Ij4ke2VzYyhhLnRleHQpfTwvcD4KICAgICAgPGRpdiBjbGFzcz0icWEtYWN0aW9ucyI+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJi' +
    'dXR0b24iIGNsYXNzPSJidG4gYnRuLWdob3N0LWRhcmsiIGRhdGEtcmVwb3J0LWFuc3dlcj0iJHtlc2MoYS5pZCl9Ij7gprDgpr/g' +
    'pqrgp4vgprDgp43gpp8g4KaV4Kaw4KeB4KaoPC9idXR0b24+CiAgICAgICAgJHthZG1pbiA/IGA8YnV0dG9uIHR5cGU9ImJ1dHRv' +
    'biIgY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgZGF0YS1oaWRlLWFuc3dlcj0iJHtlc2MoYS5pZCl9IiBkYXRhLWhpZGRlbj0iJHth' +
    'LnN0YXR1cyA9PT0gJ2hpZGRlbid9Ij4ke2Euc3RhdHVzID09PSAnaGlkZGVuJyA/ICfgpobgpqzgpr7gprAg4Kam4KeH4KaW4Ka+' +
    '4KaoJyA6ICfgpongpqTgp43gpqTgprAg4Kay4KeB4KaV4Ka+4KaoJ308L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1' +
    'dHRvbiIgY2xhc3M9ImJ0biBidG4tcmVkIiBkYXRhLWRlbGV0ZS1hbnN3ZXI9IiR7ZXNjKGEuaWQpfSI+4KaJ4Kak4KeN4Kak4Kaw' +
    'IOCmruCngeCmm+CngeCmqDwvYnV0dG9uPmAgOiAnJ30KICAgICAgPC9kaXY+CiAgICA8L2FydGljbGU+YCkuam9pbignJykKICAg' +
    'IDogJzxwIGNsYXNzPSJoaW50Ij7gpo/gppbgpqjgp4sg4KaV4KeH4KaJIOCmieCmpOCnjeCmpOCmsCDgpqbgp4fgpq/gprzgpqjg' +
    'pr/gpaQg4Kaq4KeN4Kaw4Kal4KauIOCmieCmpOCnjeCmpOCmsOCmn+CmviDgpobgpqrgpqjgpr/gpocg4Kam4Ka/4KaoITwvcD4n' +
    'OwogICQoJyNxdWVzdGlvbkJvZHknKS5pbm5lckhUTUwgPSBgCiAgICA8c3BhbiBjbGFzcz0idHlwZS1waWxsIj4ke2VzYyhxLnRv' +
    'cGljKX08L3NwYW4+CiAgICAke3Euc3RhdHVzID09PSAnaGlkZGVuJyA/ICc8c3BhbiBjbGFzcz0iYmFkZ2Ugc29sZCI+4Kay4KeB' +
    '4KaV4Ka+4Kao4KeLPC9zcGFuPicgOiAnJ30KICAgIDxoMiBjbGFzcz0iZGV0YWlsLXRpdGxlIj4ke2VzYyhxLnRpdGxlKX08L2gy' +
    'PgogICAgPGRpdiBjbGFzcz0ibWV0YSI+JHtlc2MocS5hc2tlck5hbWUpfSR7cS5kaXN0cmljdCA/ICcgwrcg8J+TjSAnICsgZXNj' +
    'KHEuZGlzdHJpY3QpIDogJyd9IMK3ICR7dGltZUFnbyhxLmNyZWF0ZWRBdCl9IMK3ICR7dG9CbihxLnZpZXdzIHx8IDApfSDgpqzg' +
    'pr7gprAg4Kam4KeH4KaW4Ka+IOCmueCmr+CmvOCnh+Cmm+CnhzwvZGl2PgogICAgJHtxLmRldGFpbHMgPyBgPHAgY2xhc3M9ImRl' +
    'c2MiPiR7ZXNjKHEuZGV0YWlscyl9PC9wPmAgOiAnJ30KICAgIDxkaXYgY2xhc3M9InFhLWFjdGlvbnMiPgogICAgICA8YnV0dG9u' +
    'IHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgaWQ9InNoYXJlUXVlc3Rpb25CdG4iPuCmtuCnh+Cmr+CmvOCm' +
    'vuCmsCDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLWdob3N0' +
    'LWRhcmsiIGlkPSJyZXBvcnRRdWVzdGlvbkJ0biI+4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmleCmsOCngeCmqDwvYnV0dG9uPgog' +
    'ICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBidG4tZ2hvc3QtZGFyayIgaWQ9ImRlbGV0ZVF1ZXN0aW9uQnRu' +
    'Ij7gpqrgp43gprDgprbgp43gpqgg4Kau4KeB4Kab4KeB4KaoPC9idXR0b24+CiAgICAgICR7YWRtaW4gPyBgPGJ1dHRvbiB0eXBl' +
    'PSJidXR0b24iIGNsYXNzPSJidG4gYnRuLXJlZCIgaWQ9ImhpZGVRdWVzdGlvbkJ0biI+JHtxLnN0YXR1cyA9PT0gJ2hpZGRlbicg' +
    'PyAn4KaG4Kas4Ka+4KawIOCmpuCnh+CmluCmvuCmqCcgOiAn4Kaq4KeN4Kaw4Ka24KeN4KaoIOCmsuCngeCmleCmvuCmqCd9PC9i' +
    'dXR0b24+YCA6ICcnfQogICAgPC9kaXY+CiAgICA8aDM+4KaJ4Kak4KeN4Kak4KawICgke3RvQm4ocS5hbnN3ZXJzLmZpbHRlcihh' +
    'ID0+IGEuc3RhdHVzICE9PSAnaGlkZGVuJykubGVuZ3RoKX3gpp/gpr8pPC9oMz4KICAgIDxkaXYgY2xhc3M9InFhLWFuc3dlcnMi' +
    'PiR7YW5zd2Vyc308L2Rpdj4KICAgIDxmb3JtIGlkPSJhbnN3ZXJGb3JtIiBjbGFzcz0icWEtYW5zd2VyLWZvcm0iPgogICAgICA8' +
    'aDM+JHthZG1pbiA/ICfgpp/gpr/gpq7gp4fgprAg4KaJ4Kak4KeN4Kak4KawIOCmsuCmv+CmluCngeCmqCcgOiAn4KaG4Kaq4Kao' +
    '4Ka+4KawIOCmieCmpOCnjeCmpOCmsCDgprLgpr/gppbgp4HgpqgnfTwvaDM+CiAgICAgICR7YWRtaW4gPyAnPHAgY2xhc3M9Imhp' +
    'bnQiPuCmheCnjeCmr+CmvuCmoeCmruCmv+CmqCDgpq7gp4vgpqHgp4cg4KaJ4Kak4KeN4Kak4KawIOKAnEFwbmFyIFNoZWJhIOCm' +
    'n+Cmv+CmruKAnSDgpqjgpr7gpq7gp4cg4Kav4Ka+4Kas4KeH4KWkPC9wPicKICAgICAgICA6ICc8bGFiZWw+4KaG4Kaq4Kao4Ka+' +
    '4KawIOCmqOCmvuCmriAvIOCmoeCmvuCmleCmqOCmvuCmriAo4Kao4Ka+IOCmpuCmv+CmsuCnh+CmkyDgpprgprLgpqzgp4cpPGlu' +
    'cHV0IG5hbWU9Im5hbWUiIG1heGxlbmd0aD0iNjAiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IOCmsOCmueCmv+CmriIgYXV0' +
    'b2NvbXBsZXRlPSJvZmYiPjwvbGFiZWw+J30KICAgICAgPGxhYmVsPuCmieCmpOCnjeCmpOCmsCAqCiAgICAgICAgPHRleHRhcmVh' +
    'IG5hbWU9InRleHQiIHJvd3M9IjQiIG1heGxlbmd0aD0iMzAwMCIgcmVxdWlyZWQgcGxhY2Vob2xkZXI9IuCmuOCmueCmnCDgppXg' +
    'prDgp4cg4Kas4KeB4Kad4Ka/4Kav4Ka84KeHIOCmsuCmv+CmluCngeCmqOClpCI+PC90ZXh0YXJlYT4KICAgICAgPC9sYWJlbD4K' +
    'ICAgICAgPGlucHV0IG5hbWU9IndlYnNpdGUiIHR5cGU9InRleHQiIHRhYmluZGV4PSItMSIgYXV0b2NvbXBsZXRlPSJvZmYiIGNs' +
    'YXNzPSJob25leXBvdCIgYXJpYS1oaWRkZW49InRydWUiPgogICAgICA8cCBpZD0iYW5zd2VyRXJyb3IiIGNsYXNzPSJlcnJvciIg' +
    'cm9sZT0iYWxlcnQiIGhpZGRlbj48L3A+CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBidG4tZ3JlZW4gYnRuLWJpZyIgdHlwZT0i' +
    'c3VibWl0Ij7gpongpqTgp43gpqTgprAg4Kaq4Ka+4Kag4Ka+4KaoPC9idXR0b24+CiAgICA8L2Zvcm0+YDsKICAkKCcjYW5zd2Vy' +
    'Rm9ybScpLmFkZEV2ZW50TGlzdGVuZXIoJ3N1Ym1pdCcsIGFzeW5jIGUgPT4gewogICAgZS5wcmV2ZW50RGVmYXVsdCgpOwogICAg' +
    'Y29uc3QgZiA9IG5ldyBGb3JtRGF0YShlLnRhcmdldCk7CiAgICBjb25zdCBlcnJCb3ggPSAkKCcjYW5zd2VyRXJyb3InKTsKICAg' +
    'IHRyeSB7CiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBxLmlkICsgJy9hbnN3ZXJzJywg' +
    'ewogICAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgbmFtZTogZi5nZXQoJ25hbWUn' +
    'KSB8fCAnJywgdGV4dDogZi5nZXQoJ3RleHQnKSwgd2Vic2l0ZTogZi5nZXQoJ3dlYnNpdGUnKSB9KSwKICAgICAgICBoZWFkZXJz' +
    'OiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgICAgfSk7CiAgICAgIHJlbmRlclF1ZXN0aW9uKGRh' +
    'dGEucXVlc3Rpb24pOwogICAgICBsb2FkUXVlc3Rpb25zKCk7CiAgICAgIHRvYXN0KCfgpongpqTgp43gpqTgprAg4Kaq4Ka+4Kag' +
    '4Ka+4Kao4KeLIOCmueCmr+CmvOCnh+Cmm+CnhyDinJMnKTsKICAgIH0gY2F0Y2ggKGVycikgeyBlcnJCb3gudGV4dENvbnRlbnQg' +
    'PSBlcnIubWVzc2FnZTsgZXJyQm94LmhpZGRlbiA9IGZhbHNlOyB9CiAgfSk7CiAgJCgnI3NoYXJlUXVlc3Rpb25CdG4nKS5hZGRF' +
    'dmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgIGNvbnN0IHVybCA9IGxvY2F0aW9uLm9yaWdpbiArICcvP3Fh' +
    'PScgKyBxLmlkOwogICAgY29uc3QgdGV4dCA9IHEudGl0bGUgKyAnIOKAlCBBcG5hciBTaGViYSDgpqrgp43gprDgprbgp43gpqjg' +
    'p4vgpqTgp43gpqTgprBcbicgKyB1cmw7CiAgICBpZiAobmF2aWdhdG9yLnNoYXJlKSB7IHRyeSB7IGF3YWl0IG5hdmlnYXRvci5z' +
    'aGFyZSh7IHRpdGxlOiBxLnRpdGxlLCB0ZXh0LCB1cmwgfSk7IHJldHVybjsgfSBjYXRjaCB7fSB9CiAgICB0cnkgeyBhd2FpdCBu' +
    'YXZpZ2F0b3IuY2xpcGJvYXJkLndyaXRlVGV4dCh0ZXh0KTsgdG9hc3QoJ+CmsuCmv+CmguCmlSDgppXgpqrgpr8g4Ka54Kav4Ka8' +
    '4KeH4Kab4KeH4KWkJyk7IH0KICAgIGNhdGNoIHsgcHJvbXB0KCfgprLgpr/gpoLgppXgpp/gpr4g4KaV4Kaq4Ka/IOCmleCmsOCn' +
    'geCmqDonLCB1cmwpOyB9CiAgfSk7CiAgJCgnI3JlcG9ydFF1ZXN0aW9uQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBh' +
    'c3luYyAoKSA9PiB7CiAgICBjb25zdCByZWFzb24gPSBwcm9tcHQoJ+CmleCnh+CmqCDgprDgpr/gpqrgp4vgprDgp43gpp8g4KaV' +
    '4Kaw4Kab4KeH4KaoPyAo4Kat4KeB4Kav4Ka84Ka+L+CmluCmvuCmsOCmvuCmqiDgppXgpqXgpr4v4KaF4Kao4KeN4KavIOCmleCm' +
    'vuCmsOCmoyknKTsKICAgIGlmIChyZWFzb24gPT09IG51bGwpIHJldHVybjsKICAgIHRyeSB7CiAgICAgIGNvbnN0IGRhdGEgPSBh' +
    'd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBxLmlkICsgJy9yZXBvcnQnLCB7CiAgICAgICAgbWV0aG9kOiAnUE9TVCcsIGJv' +
    'ZHk6IEpTT04uc3RyaW5naWZ5KHsgcmVhc29uIH0pCiAgICAgIH0pOwogICAgICB0b2FzdChkYXRhLm1lc3NhZ2UgfHwgJ+Cmp+Cm' +
    'qOCnjeCmr+CmrOCmvuCmpuClpCcpOwogICAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyB9CiAgfSk7CiAgZG9jdW1l' +
    'bnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcmVwb3J0LWFuc3dlcl0nKS5mb3JFYWNoKGIgPT4KICAgIGIuYWRkRXZlbnRMaXN0' +
    'ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgICAgIGNvbnN0IHJlYXNvbiA9IHByb21wdCgn4KaV4KeH4KaoIOCmsOCmv+Cm' +
    'quCni+CmsOCnjeCmnyDgppXgprDgppvgp4fgpqg/ICjgpq3gp4HgprIg4Kak4Kal4KeN4KavL+CmluCmvuCmsOCmvuCmqiDgppXg' +
    'pqXgpr4v4KaF4Kao4KeN4KavIOCmleCmvuCmsOCmoyknKTsKICAgICAgaWYgKHJlYXNvbiA9PT0gbnVsbCkgcmV0dXJuOwogICAg' +
    'ICB0cnkgewogICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBxLmlkICsgJy9hbnN3ZXJz' +
    'LycgKyBiLmRhdGFzZXQucmVwb3J0QW5zd2VyICsgJy9yZXBvcnQnLCB7CiAgICAgICAgICBtZXRob2Q6ICdQT1NUJywgYm9keTog' +
    'SlNPTi5zdHJpbmdpZnkoeyByZWFzb24gfSkKICAgICAgICB9KTsKICAgICAgICB0b2FzdChkYXRhLm1lc3NhZ2UgfHwgJ+Cmp+Cm' +
    'qOCnjeCmr+CmrOCmvuCmpuClpCcpOwogICAgICB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSk7IH0KICAgIH0pKTsKICAk' +
    'KCcjZGVsZXRlUXVlc3Rpb25CdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgIGlmICghY29u' +
    'ZmlybSgn4Kaq4KeN4Kaw4Ka24KeN4Kao4Kaf4Ka+IOCmuOCmpOCnjeCmr+Cmv+CmhyDgpq7gp4Hgppvgp4cg4Kar4KeH4Kay4Kas' +
    '4KeH4KaoPycpKSByZXR1cm47CiAgICBjb25zdCBjb2RlID0gYWRtaW4gPyAnJyA6IHRvRW4ocHJvbXB0KCfgpobgpqrgpqjgpr7g' +
    'prAg4KaX4KeL4Kaq4KaoIOCmleCni+CmoeCmn+CmvyDgprLgpr/gppbgp4HgpqggKOCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDg' +
    'pr7gprAg4Ka44Kau4Kav4Ka8IOCmquCnh+Cmr+CmvOCnh+Cmm+Cmv+CmsuCnh+CmqCk6JykgfHwgJycpLnRyaW0oKTsKICAgIGlm' +
    'ICghYWRtaW4gJiYgIWNvZGUpIHJldHVybjsKICAgIHRyeSB7CiAgICAgIGF3YWl0IGFwaSgnL2FwaS9xdWVzdGlvbnMvJyArIHEu' +
    'aWQsIHsKICAgICAgICBtZXRob2Q6ICdERUxFVEUnLCBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGNvZGUgfSksCiAgICAgICAgaGVh' +
    'ZGVyczogeyAneC1hZG1pbi1wYXNzd29yZCc6IGFkbWluUGFzc3dvcmQoKSB9CiAgICAgIH0pOwogICAgICBjbG9zZU1vZGFscygp' +
    'OyBsb2FkUXVlc3Rpb25zKCk7IHRvYXN0KCfgpqrgp43gprDgprbgp43gpqgg4Kau4KeL4Kab4Ka+IOCmueCmr+CmvOCnh+Cmm+Cn' +
    'h+ClpCcpOwogICAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyB9CiAgfSk7CiAgY29uc3QgaGlkZUJ0biA9ICQoJyNo' +
    'aWRlUXVlc3Rpb25CdG4nKTsKICBpZiAoaGlkZUJ0bikgaGlkZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgp' +
    'ID0+IHsKICAgIHRyeSB7CiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvcXVlc3Rpb25zLycgKyBxLmlkICsgJy9o' +
    'aWRlJywgewogICAgICAgIG1ldGhvZDogJ1BPU1QnLCBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGhpZGRlbjogcS5zdGF0dXMgIT09' +
    'ICdoaWRkZW4nIH0pLAogICAgICAgIGhlYWRlcnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1pblBhc3N3b3JkKCkgfQogICAg' +
    'ICB9KTsKICAgICAgcmVuZGVyUXVlc3Rpb24oZGF0YS5xdWVzdGlvbik7IGxvYWRRdWVzdGlvbnMoKTsKICAgICAgdG9hc3QoZGF0' +
    'YS5xdWVzdGlvbi5zdGF0dXMgPT09ICdoaWRkZW4nID8gJ+CmquCnjeCmsOCmtuCnjeCmqCDgprLgp4HgppXgpr7gpqjgp4sg4Ka5' +
    '4Kav4Ka84KeH4Kab4KeH4KWkJyA6ICfgpqrgp43gprDgprbgp43gpqgg4KaG4Kas4Ka+4KawIOCmpuCnh+CmluCmvuCmqOCniyDg' +
    'prngpprgp43gppvgp4fgpaQnKTsKICAgIH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlKTsgfQogIH0pOwogIGRvY3VtZW50' +
    'LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWhpZGUtYW5zd2VyXScpLmZvckVhY2goYiA9PgogICAgYi5hZGRFdmVudExpc3RlbmVy' +
    'KCdjbGljaycsIGFzeW5jICgpID0+IHsKICAgICAgdHJ5IHsKICAgICAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL3F1' +
    'ZXN0aW9ucy8nICsgcS5pZCArICcvYW5zd2Vycy8nICsgYi5kYXRhc2V0LmhpZGVBbnN3ZXIgKyAnL2hpZGUnLCB7CiAgICAgICAg' +
    'ICBtZXRob2Q6ICdQT1NUJywgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBoaWRkZW46IGIuZGF0YXNldC5oaWRkZW4gIT09ICd0cnVl' +
    'JyB9KSwKICAgICAgICAgIGhlYWRlcnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1pblBhc3N3b3JkKCkgfQogICAgICAgIH0p' +
    'OwogICAgICAgIHJlbmRlclF1ZXN0aW9uKGRhdGEucXVlc3Rpb24pOyBsb2FkUXVlc3Rpb25zKCk7CiAgICAgIH0gY2F0Y2ggKGUp' +
    'IHsgdG9hc3QoZS5tZXNzYWdlKTsgfQogICAgfSkpOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWRlbGV0ZS1h' +
    'bnN3ZXJdJykuZm9yRWFjaChiID0+CiAgICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogICAgICBp' +
    'ZiAoIWNvbmZpcm0oJ+CmieCmpOCnjeCmpOCmsOCmn+CmviDgprjgpqTgp43gpq/gpr/gpocg4Kau4KeB4Kab4KeHIOCmq+Cnh+Cm' +
    'suCmrOCnh+CmqD8nKSkgcmV0dXJuOwogICAgICB0cnkgewogICAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvcXVl' +
    'c3Rpb25zLycgKyBxLmlkICsgJy9hbnN3ZXJzLycgKyBiLmRhdGFzZXQuZGVsZXRlQW5zd2VyLCB7CiAgICAgICAgICBtZXRob2Q6' +
    'ICdERUxFVEUnLCBoZWFkZXJzOiB7ICd4LWFkbWluLXBhc3N3b3JkJzogYWRtaW5QYXNzd29yZCgpIH0KICAgICAgICB9KTsKICAg' +
    'ICAgICByZW5kZXJRdWVzdGlvbihkYXRhLnF1ZXN0aW9uKTsgbG9hZFF1ZXN0aW9ucygpOyB0b2FzdCgn4KaJ4Kak4KeN4Kak4Kaw' +
    'IOCmruCni+Cmm+CmviDgprngpq/gprzgp4fgppvgp4fgpaQnKTsKICAgICAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2Up' +
    'OyB9CiAgICB9KSk7Cn0KCi8qIC0tLS0tLS0tLS0gYWRtaW46ID9hZG1pbiDgpqbgpr/gpq/gprzgp4cg4Kai4KeB4KaV4KeB4Kao' +
    'LCDgpqrgpr7gprjgppPgpq/gprzgpr7gprDgp43gpqEg4Kav4Ka+4Kaa4Ka+4KaHIOCmueCmr+CmvCAtLS0tLS0tLS0tICovCmFz' +
    'eW5jIGZ1bmN0aW9uIGluaXRBZG1pbigpIHsKICBjb25zdCBwYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKGxvY2F0aW9uLnNl' +
    'YXJjaCk7CiAgaWYgKHBhcmFtcy5oYXMoJ2FkbWluJykpIHsKICAgIGhpc3RvcnkucmVwbGFjZVN0YXRlKG51bGwsICcnLCBsb2Nh' +
    'dGlvbi5wYXRobmFtZSk7CiAgICBpZiAoIWFkbWluUGFzc3dvcmQoKSkgewogICAgICBjb25zdCBwdyA9IHByb21wdCgn4KaF4KeN' +
    '4Kav4Ka+4Kah4Kau4Ka/4KaoIOCmquCmvuCmuOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSDgprLgpr/gppbgp4Hgpqg6Jyk7CiAgICAg' +
    'IGlmIChwdykgc2Vzc2lvblN0b3JhZ2Uuc2V0SXRlbSgncGItYWRtaW4nLCBwdyk7CiAgICB9CiAgfQogIGlmICghYWRtaW5QYXNz' +
    'd29yZCgpKSByZXR1cm47CiAgdHJ5IHsKICAgIGNvbnN0IHIgPSBhd2FpdCBhcGkoJy9hcGkvYWRtaW4vY2hlY2snLCB7IGhlYWRl' +
    'cnM6IHsgJ3gtYWRtaW4tcGFzc3dvcmQnOiBhZG1pblBhc3N3b3JkKCkgfSB9KTsKICAgIGlmICghci5vaykgdGhyb3cgbmV3IEVy' +
    'cm9yKCdiYWQnKTsKICAgIGNvbnN0IGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpOwogICAgYmFyLmNsYXNzTmFt' +
    'ZSA9ICdhZG1pbi1iYXInOwogICAgYmFyLmlubmVySFRNTCA9ICfgpoXgp43gpq/gpr7gpqHgpq7gpr/gpqgg4Kau4KeL4KahIOCm' +
    'muCmvuCmsuCngSDgpobgppvgp4cg4oCUIOCmquCni+CmuOCnjeCmn+CnhyDgpqLgp4HgppXgp4cg4Ka44KeH4Kaw4Ka+L+CmsuCn' +
    'geCmleCmvuCmqOCniy/gpq7gp4vgppvgpr4g4Kav4Ka+4Kas4KeH4KWkJyArCiAgICAgICc8YnV0dG9uIHR5cGU9ImJ1dHRvbiIg' +
    'Y2xhc3M9ImJ0biBidG4tb3V0bGluZSIgaWQ9ImFkbWluUmVwb3J0c0J0biI+4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmpuCnh+Cm' +
    'luCngeCmqDwvYnV0dG9uPicgKwogICAgICAnPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4gYnRuLW91dGxpbmUiIGlk' +
    'PSJhZG1pbkxvZ291dEJ0biI+4Kas4KeH4KawIOCmueCni+CmqDwvYnV0dG9uPic7CiAgICBkb2N1bWVudC5ib2R5LnByZXBlbmQo' +
    'YmFyKTsKICAgICQoJyNhZG1pbkxvZ291dEJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogICAgICBzZXNz' +
    'aW9uU3RvcmFnZS5yZW1vdmVJdGVtKCdwYi1hZG1pbicpOwogICAgICBsb2NhdGlvbi5yZWxvYWQoKTsKICAgIH0pOwogICAgJCgn' +
    'I2FkbWluUmVwb3J0c0J0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogICAgICB0cnkgewogICAg' +
    'ICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9hcGkvYWRtaW4vcmVwb3J0cycsIHsgaGVhZGVyczogeyAneC1hZG1pbi1wYXNz' +
    'd29yZCc6IGFkbWluUGFzc3dvcmQoKSB9IH0pOwogICAgICAgIGNvbnN0IGxpbmVzID0gZGF0YS5yZXBvcnRzLm1hcChyID0+CiAg' +
    'ICAgICAgICBg4oCiIOCmquCni+CmuOCnjeCmnzogJHtyLnRpdGxlfSAoJHtyLmRpc3RyaWN0fSkg4oCUICR7ci5jb3VudH3gpp/g' +
    'pr8g4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafXG4gIOCmtuCnh+CmtyDgppXgpr7gprDgpqM6ICR7ci5sYXN0UmVhc29uIHx8ICfigJQn' +
    'fWApCiAgICAgICAgICAuY29uY2F0KChkYXRhLnF1ZXN0aW9uUmVwb3J0cyB8fCBbXSkubWFwKHIgPT4KICAgICAgICAgICAgYOKA' +
    'oiAke3Iua2luZCA9PT0gJ2Fuc3dlcicgPyAn4KaJ4Kak4KeN4Kak4KawJyA6ICfgpqrgp43gprDgprbgp43gpqgnfTogJHtyLnRp' +
    'dGxlfSDigJQgJHtyLmNvdW50feCmn+CmvyDgprDgpr/gpqrgp4vgprDgp43gpp9cbiAg4Ka24KeH4Ka3IOCmleCmvuCmsOCmozog' +
    'JHtyLmxhc3RSZWFzb24gfHwgJ+KAlCd9YCkpOwogICAgICAgIGlmICghbGluZXMubGVuZ3RoKSB7IHRvYXN0KCfgppXgp4vgpqjg' +
    'p4sg4Kaw4Ka/4Kaq4KeL4Kaw4KeN4KafIOCmqOCnh+Cmh+ClpCcpOyByZXR1cm47IH0KICAgICAgICBhbGVydChsaW5lcy5qb2lu' +
    'KCdcbicpKTsKICAgICAgfSBjYXRjaCAoZSkgeyB0b2FzdChlLm1lc3NhZ2UpOyB9CiAgICB9KTsKICB9IGNhdGNoIHsKICAgIHNl' +
    'c3Npb25TdG9yYWdlLnJlbW92ZUl0ZW0oJ3BiLWFkbWluJyk7CiAgICB0b2FzdCgn4KaF4KeN4Kav4Ka+4Kah4Kau4Ka/4KaoIOCm' +
    'quCmvuCmuOCmk+Cmr+CmvOCmvuCmsOCnjeCmoSDgpqDgpr/gppUg4Kao4KeH4KaH4KWkJyk7CiAgfQp9CgoKLyogLS0tLS0tLS0t' +
    'LSBsb2dpbjog4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsCArIEdvb2dsZSAodjcpIC0tLS0tLS0tLS0gKi8KbGV0' +
    'IGN1cnJlbnRVc2VyID0gbnVsbDsKbGV0IGdvb2dsZUNsaWVudElkID0gbnVsbDsKbGV0IGdvb2dsZVNjcmlwdExvYWRpbmcgPSBm' +
    'YWxzZTsKCmZ1bmN0aW9uIHVwZGF0ZUF1dGhVaSgpIHsKICBjb25zdCBidG4gPSAkKCcjYXV0aEJ0bicpOwogIGJ0bi50ZXh0Q29u' +
    'dGVudCA9IGN1cnJlbnRVc2VyID8gKCfwn5GkICcgKyAoY3VycmVudFVzZXIubmFtZSB8fCAnTXkgQWNjb3VudCcpKSA6ICdMb2dp' +
    'bic7CiAgYnRuLnRpdGxlID0gY3VycmVudFVzZXIgPyAnTXkgQWNjb3VudCcgOiAnTG9naW4nOwp9CmFzeW5jIGZ1bmN0aW9uIGxv' +
    'YWRBdXRoKCkgewogIHRyeSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL2F1dGgvbWUnKTsKICAgIGN1cnJlbnRV' +
    'c2VyID0gZGF0YS51c2VyIHx8IG51bGw7CiAgICBnb29nbGVDbGllbnRJZCA9IGRhdGEuZ29vZ2xlQ2xpZW50SWQgfHwgbnVsbDsK' +
    'ICB9IGNhdGNoIHsgY3VycmVudFVzZXIgPSBudWxsOyB9CiAgdXBkYXRlQXV0aFVpKCk7CiAgaWYgKGN1cnJlbnRVc2VyKSBtZXJn' +
    'ZUZhdnNGcm9tU2VydmVyKCk7Cn0KZnVuY3Rpb24gc2hvd0F1dGhGb3JtKHdoaWNoKSB7CiAgY29uc3QgcmVnaXN0ZXIgPSB3aGlj' +
    'aCA9PT0gJ3JlZ2lzdGVyJzsKICAkKCcjbG9naW5Gb3JtJykuaGlkZGVuID0gcmVnaXN0ZXI7CiAgJCgnI3JlZ2lzdGVyRm9ybScp' +
    'LmhpZGRlbiA9ICFyZWdpc3RlcjsKICAkKCcjdG9SZWdpc3RlclJvdycpLmhpZGRlbiA9IHJlZ2lzdGVyOwogICQoJyN0b0xvZ2lu' +
    'Um93JykuaGlkZGVuID0gIXJlZ2lzdGVyOwogICQoJyNhdXRoVGl0bGUnKS50ZXh0Q29udGVudCA9IHJlZ2lzdGVyID8gJ1JlZ2lz' +
    'dGVyJyA6ICdMb2dpbic7CiAgJCgnI2xvZ2luRXJyb3InKS5oaWRkZW4gPSB0cnVlOwogICQoJyNyZWdpc3RlckVycm9yJykuaGlk' +
    'ZGVuID0gdHJ1ZTsKfQpmdW5jdGlvbiBvcGVuQXV0aCgpIHsKICAkKCcjYXV0aEd1ZXN0JykuaGlkZGVuID0gISFjdXJyZW50VXNl' +
    'cjsKICAkKCcjYXV0aEFjY291bnQnKS5oaWRkZW4gPSAhY3VycmVudFVzZXI7CiAgaWYgKGN1cnJlbnRVc2VyKSB7CiAgICBjb25z' +
    'dCBiaXRzID0gW2N1cnJlbnRVc2VyLm5hbWUsIGN1cnJlbnRVc2VyLnBob25lLCBjdXJyZW50VXNlci5lbWFpbF0uZmlsdGVyKEJv' +
    'b2xlYW4pOwogICAgJCgnI2FjY291bnRJbmZvJykudGV4dENvbnRlbnQgPSBiaXRzLmpvaW4oJyDCtyAnKTsKICAgIGxvYWRNeVBv' +
    'c3RzKCk7CiAgfSBlbHNlIHsKICAgIHNob3dBdXRoRm9ybSgnbG9naW4nKTsKICAgIHNldHVwR29vZ2xlQnV0dG9uKCk7CiAgfQog' +
    'IG9wZW5Nb2RhbCgnI2F1dGhNb2RhbCcpOwp9CiQoJyNhdXRoQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvcGVuQXV0' +
    'aCk7CiQoJyNzaG93UmVnaXN0ZXJCdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNob3dBdXRoRm9ybSgncmVn' +
    'aXN0ZXInKSk7CiQoJyNzaG93TG9naW5CdG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNob3dBdXRoRm9ybSgn' +
    'bG9naW4nKSk7CgpmdW5jdGlvbiBhdXRoRmFpbChpZCwgbXNnKSB7CiAgY29uc3QgYm94ID0gJChpZCk7CiAgYm94LnRleHRDb250' +
    'ZW50ID0gbXNnOwogIGJveC5oaWRkZW4gPSBmYWxzZTsKfQphc3luYyBmdW5jdGlvbiBhZnRlckxvZ2luKHVzZXIpIHsKICBjdXJy' +
    'ZW50VXNlciA9IHVzZXI7CiAgdXBkYXRlQXV0aFVpKCk7CiAgbWVyZ2VGYXZzRnJvbVNlcnZlcigpOwogIHRvYXN0KCfgprjgp43g' +
    'pqzgpr7gppfgpqTgpq4sICcgKyAodXNlci5uYW1lIHx8ICcnKSArICcg4pyTJyk7CiAgb3BlbkF1dGgoKTsKfQokKCcjbG9naW5G' +
    'b3JtJykuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgYXN5bmMgZSA9PiB7CiAgZS5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0' +
    'IGYgPSBuZXcgRm9ybURhdGEoZS50YXJnZXQpOwogIGNvbnN0IGJ0biA9ICQoJyNsb2dpblN1Ym1pdCcpOwogIGJ0bi5kaXNhYmxl' +
    'ZCA9IHRydWU7IGJ0bi50ZXh0Q29udGVudCA9ICdMb2dnaW5nIGlu4oCmJzsKICB0cnkgewogICAgY29uc3QgZGF0YSA9IGF3YWl0' +
    'IGFwaSgnL2FwaS9hdXRoL2xvZ2luJywgewogICAgICBtZXRob2Q6ICdQT1NUJywKICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnko' +
    'eyBwaG9uZTogdG9FbihmLmdldCgncGhvbmUnKSksIHBhc3N3b3JkOiBTdHJpbmcoZi5nZXQoJ3Bhc3N3b3JkJykgfHwgJycpIH0p' +
    'CiAgICB9KTsKICAgIGUudGFyZ2V0LnJlc2V0KCk7CiAgICBhd2FpdCBhZnRlckxvZ2luKGRhdGEudXNlcik7CiAgfSBjYXRjaCAo' +
    'ZXJyKSB7IGF1dGhGYWlsKCcjbG9naW5FcnJvcicsIGVyci5tZXNzYWdlKTsgfQogIGZpbmFsbHkgeyBidG4uZGlzYWJsZWQgPSBm' +
    'YWxzZTsgYnRuLnRleHRDb250ZW50ID0gJ0xvZ2luJzsgfQp9KTsKJCgnI3JlZ2lzdGVyRm9ybScpLmFkZEV2ZW50TGlzdGVuZXIo' +
    'J3N1Ym1pdCcsIGFzeW5jIGUgPT4gewogIGUucHJldmVudERlZmF1bHQoKTsKICBjb25zdCBmID0gbmV3IEZvcm1EYXRhKGUudGFy' +
    'Z2V0KTsKICBjb25zdCBidG4gPSAkKCcjcmVnaXN0ZXJTdWJtaXQnKTsKICBidG4uZGlzYWJsZWQgPSB0cnVlOyBidG4udGV4dENv' +
    'bnRlbnQgPSAnUmVnaXN0ZXJpbmfigKYnOwogIHRyeSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYXBpKCcvYXBpL2F1dGgvcmVn' +
    'aXN0ZXInLCB7CiAgICAgIG1ldGhvZDogJ1BPU1QnLAogICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7CiAgICAgICAgbmFtZTog' +
    'U3RyaW5nKGYuZ2V0KCduYW1lJykgfHwgJycpLnRyaW0oKSwKICAgICAgICBwaG9uZTogdG9FbihmLmdldCgncGhvbmUnKSksCiAg' +
    'ICAgICAgcGFzc3dvcmQ6IFN0cmluZyhmLmdldCgncGFzc3dvcmQnKSB8fCAnJykKICAgICAgfSkKICAgIH0pOwogICAgZS50YXJn' +
    'ZXQucmVzZXQoKTsKICAgIGF3YWl0IGFmdGVyTG9naW4oZGF0YS51c2VyKTsKICB9IGNhdGNoIChlcnIpIHsgYXV0aEZhaWwoJyNy' +
    'ZWdpc3RlckVycm9yJywgZXJyLm1lc3NhZ2UpOyB9CiAgZmluYWxseSB7IGJ0bi5kaXNhYmxlZCA9IGZhbHNlOyBidG4udGV4dENv' +
    'bnRlbnQgPSAnUmVnaXN0ZXInOyB9Cn0pOwokKCcjbG9nb3V0QnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAo' +
    'KSA9PiB7CiAgdHJ5IHsgYXdhaXQgYXBpKCcvYXBpL2F1dGgvbG9nb3V0JywgeyBtZXRob2Q6ICdQT1NUJywgYm9keTogJ3t9JyB9' +
    'KTsgfSBjYXRjaCB7IC8qIOCmpOCmrOCngSDgpqzgp4fgprAg4Ka54KeL4KaoICovIH0KICBjdXJyZW50VXNlciA9IG51bGw7CiAg' +
    'dXBkYXRlQXV0aFVpKCk7CiAgY2xvc2VNb2RhbHMoKTsKICB0b2FzdCgn4Kay4KaX4KaG4KaJ4KafIOCmueCmr+CmvOCnh+Cmm+Cn' +
    'h+ClpCDgpobgpqzgpr7gprAg4KaG4Ka44Kas4KeH4KaoIOKckycpOwp9KTsKCi8qIEdvb2dsZSBJZGVudGl0eSBTZXJ2aWNlczog' +
    'Q2xpZW50IElEIOCmqOCmviDgpqXgpr7gppXgprLgp4cg4Kas4KeL4Kak4Ka+4Kau4KaHIOCmpuCnh+CmluCmvuCmqOCniyDgprng' +
    'pq/gprwg4Kao4Ka+4KWkICovCmFzeW5jIGZ1bmN0aW9uIHNldHVwR29vZ2xlQnV0dG9uKCkgewogIGNvbnN0IHdyYXAgPSAkKCcj' +
    'Z29vZ2xlV3JhcCcpOwogIGNvbnN0IG5vdGUgPSAkKCcjZ29vZ2xlTm90ZScpOwogIGlmICghZ29vZ2xlQ2xpZW50SWQpIHsKICAg' +
    'IC8vIGNvbmZpZyDgpo/gppbgpqjgp4sgbG9hZCDgpqjgpr4g4Ka54Kay4KeHIOCmhuCml+CnhyDgpq/gpr7gpprgpr7gpocg4KaV' +
    '4Kaw4KeLIOKAlCDgpqjgpofgprLgp4cg4Kaa4Ka+4Kay4KeBIOCmpeCmvuCmleCmsuCnh+CmkwogICAgLy8g4Kat4KeB4KayIOCm' +
    'leCmsOCnhyAi4Kaq4Ka+4KaT4Kav4Ka84Ka+IOCmr+CmvuCmmuCnjeCmm+CnhyDgpqjgpr4iIG5vdGUg4Kam4KeH4KaW4Ka/4Kav' +
    '4Ka84KeHIOCmpuCnh+CmrOCnh+ClpAogICAgdHJ5IHsKICAgICAgY29uc3QgY2ZnID0gYXdhaXQgYXBpKCcvYXBpL2F1dGgvY29u' +
    'ZmlnJyk7CiAgICAgIGdvb2dsZUNsaWVudElkID0gY2ZnLmdvb2dsZUNsaWVudElkIHx8IG51bGw7CiAgICB9IGNhdGNoIHsgLyog' +
    '4Kao4Ka/4Kaa4KeHIG5vdGUg4Kam4KeH4KaW4Ka+4Kas4KeHICovIH0KICB9CiAgaWYgKCFnb29nbGVDbGllbnRJZCkgeyB3cmFw' +
    'LmhpZGRlbiA9IHRydWU7IG5vdGUuaGlkZGVuID0gZmFsc2U7IHJldHVybjsgfQogIG5vdGUuaGlkZGVuID0gdHJ1ZTsKICB3cmFw' +
    'LmhpZGRlbiA9IGZhbHNlOwogIGNvbnN0IHJlbmRlciA9ICgpID0+IHsKICAgIGlmICghd2luZG93Lmdvb2dsZSB8fCAhZ29vZ2xl' +
    'LmFjY291bnRzIHx8ICFnb29nbGUuYWNjb3VudHMuaWQpIHJldHVybjsKICAgIGdvb2dsZS5hY2NvdW50cy5pZC5pbml0aWFsaXpl' +
    'KHsKICAgICAgY2xpZW50X2lkOiBnb29nbGVDbGllbnRJZCwKICAgICAgY2FsbGJhY2s6IGFzeW5jIHJlc3BvbnNlID0+IHsKICAg' +
    'ICAgICB0cnkgewogICAgICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGFwaSgnL2FwaS9hdXRoL2dvb2dsZScsIHsKICAgICAgICAg' +
    'ICAgbWV0aG9kOiAnUE9TVCcsCiAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgY3JlZGVudGlhbDogcmVzcG9uc2Uu' +
    'Y3JlZGVudGlhbCB9KQogICAgICAgICAgfSk7CiAgICAgICAgICBhd2FpdCBhZnRlckxvZ2luKGRhdGEudXNlcik7CiAgICAgICAg' +
    'fSBjYXRjaCAoZXJyKSB7IGF1dGhGYWlsKCcjbG9naW5FcnJvcicsIGVyci5tZXNzYWdlKTsgfQogICAgICB9CiAgICB9KTsKICAg' +
    'ICQoJyNnb29nbGVCdG4nKS5pbm5lckhUTUwgPSAnJzsKICAgIGdvb2dsZS5hY2NvdW50cy5pZC5yZW5kZXJCdXR0b24oJCgnI2dv' +
    'b2dsZUJ0bicpLCB7CiAgICAgIHR5cGU6ICdzdGFuZGFyZCcsIHRoZW1lOiAnb3V0bGluZScsIHNpemU6ICdsYXJnZScsCiAgICAg' +
    'IHRleHQ6ICdjb250aW51ZV93aXRoJywgc2hhcGU6ICdwaWxsJywgbG9jYWxlOiAnYm4nLCB3aWR0aDogMzIwCiAgICB9KTsKICB9' +
    'OwogIGlmICh3aW5kb3cuZ29vZ2xlICYmIGdvb2dsZS5hY2NvdW50cykgeyByZW5kZXIoKTsgcmV0dXJuOyB9CiAgaWYgKGdvb2ds' +
    'ZVNjcmlwdExvYWRpbmcpIHJldHVybjsKICBnb29nbGVTY3JpcHRMb2FkaW5nID0gdHJ1ZTsKICBjb25zdCBzY3JpcHQgPSBkb2N1' +
    'bWVudC5jcmVhdGVFbGVtZW50KCdzY3JpcHQnKTsKICBzY3JpcHQuc3JjID0gJ2h0dHBzOi8vYWNjb3VudHMuZ29vZ2xlLmNvbS9n' +
    'c2kvY2xpZW50JzsKICBzY3JpcHQuYXN5bmMgPSB0cnVlOwogIHNjcmlwdC5vbmxvYWQgPSByZW5kZXI7CiAgc2NyaXB0Lm9uZXJy' +
    'b3IgPSAoKSA9PiB7IHdyYXAuaGlkZGVuID0gdHJ1ZTsgbm90ZS5oaWRkZW4gPSBmYWxzZTsgfTsKICBkb2N1bWVudC5oZWFkLmFw' +
    'cGVuZENoaWxkKHNjcmlwdCk7Cn0KCmNvbnN0IE1ZX1NUQVRVUyA9IHsgYWN0aXZlOiAn4Kaa4Ka+4Kay4KeBIOCmhuCmm+Cnhycs' +
    'IHNvbGQ6ICfgprbgp4fgprcv4Kas4Ka/4KaV4KeN4Kaw4Ka/IOCmueCmr+CmvOCnhyDgppfgp4fgppvgp4cnLCBoaWRkZW46ICfg' +
    'prLgp4HgppXgpr7gpqjgp4snLCBleHBpcmVkOiAn4Kau4KeH4Kav4Ka84Ka+4KamIOCmtuCnh+CmtycgfTsKYXN5bmMgZnVuY3Rp' +
    'b24gbG9hZE15UG9zdHMoKSB7CiAgY29uc3QgcG9zdHNFbCA9ICQoJyNteVBvc3RzJyk7CiAgY29uc3QgcWFFbCA9ICQoJyNteVF1' +
    'ZXN0aW9ucycpOwogIHBvc3RzRWwuaW5uZXJIVE1MID0gJzxwIGNsYXNzPSJteS1lbXB0eSI+4Kay4KeL4KahIOCmueCmmuCnjeCm' +
    'm+Cnh+KApjwvcD4nOwogIHFhRWwuaW5uZXJIVE1MID0gJyc7CiAgdHJ5IHsKICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBhcGkoJy9h' +
    'cGkvYXV0aC9teS1wb3N0cycpOwogICAgcG9zdHNFbC5pbm5lckhUTUwgPSBkYXRhLmxpc3RpbmdzLmxlbmd0aCA/IGRhdGEubGlz' +
    'dGluZ3MubWFwKGwgPT4gYAogICAgICA8ZGl2IGNsYXNzPSJteS1yb3ciPgogICAgICAgIDxkaXYgY2xhc3M9Im15LXJvdy1tYWlu' +
    'Ij4KICAgICAgICAgIDxzdHJvbmc+JHtlc2MobC50aXRsZSl9PC9zdHJvbmc+CiAgICAgICAgICA8c3BhbiBjbGFzcz0ibWV0YSI+' +
    'JHtlc2MoVFlQRV9MQUJFTFNbdHlwZU9mKGwpXSl9IMK3ICR7ZXNjKE1ZX1NUQVRVU1tsLnN0YXR1c10gfHwgbC5zdGF0dXMpfSDC' +
    'tyAke3RpbWVBZ28obC5jcmVhdGVkQXQpfTwvc3Bhbj4KICAgICAgICA8L2Rpdj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRv' +
    'biIgY2xhc3M9ImJ0biBidG4tb3V0bGluZSIgZGF0YS1teS12aWV3PSIke2VzYyhsLmlkKX0iPuCmpuCnh+CmluCngeCmqDwvYnV0' +
    'dG9uPgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1yZWQiIGRhdGEtbXktZGVsZXRlPSIke2Vz' +
    'YyhsLmlkKX0iPuCmruCngeCmm+CngeCmqDwvYnV0dG9uPgogICAgICA8L2Rpdj5gKS5qb2luKCcnKQogICAgICA6ICc8cCBjbGFz' +
    'cz0ibXktZW1wdHkiPuCmj+CmluCmqOCniyDgppXgp4vgpqjgp4sg4Kaq4KeL4Ka44KeN4KafIOCmqOCnh+Cmh+ClpCDigJwrIOCm' +
    'quCni+CmuOCnjeCmnyDgppXgprDgp4HgpqjigJ0g4Kaa4KeH4Kaq4KeHIOCmquCnjeCmsOCmpeCmriDgpqrgp4vgprjgp43gpp8g' +
    '4Kam4Ka/4Kao4KWkPC9wPic7CiAgICBxYUVsLmlubmVySFRNTCA9IGRhdGEucXVlc3Rpb25zLmxlbmd0aCA/IGRhdGEucXVlc3Rp' +
    'b25zLm1hcChxID0+IGAKICAgICAgPGRpdiBjbGFzcz0ibXktcm93Ij4KICAgICAgICA8ZGl2IGNsYXNzPSJteS1yb3ctbWFpbiI+' +
    'CiAgICAgICAgICA8c3Ryb25nPiR7ZXNjKHEudGl0bGUpfTwvc3Ryb25nPgogICAgICAgICAgPHNwYW4gY2xhc3M9Im1ldGEiPiR7' +
    'ZXNjKHEudG9waWMpfSDCtyDwn5KsICR7dG9CbihxLmFuc3dlckNvdW50KX3gpp/gpr8g4KaJ4Kak4KeN4Kak4KawIMK3ICR7dGlt' +
    'ZUFnbyhxLmNyZWF0ZWRBdCl9PC9zcGFuPgogICAgICAgIDwvZGl2PgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFz' +
    'cz0iYnRuIGJ0bi1vdXRsaW5lIiBkYXRhLW15LXF2aWV3PSIke2VzYyhxLmlkKX0iPuCmpuCnh+CmluCngeCmqDwvYnV0dG9uPgog' +
    'ICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIGJ0bi1yZWQiIGRhdGEtbXktcWRlbGV0ZT0iJHtlc2MocS5p' +
    'ZCl9Ij7gpq7gp4Hgppvgp4Hgpqg8L2J1dHRvbj4KICAgICAgPC9kaXY+YCkuam9pbignJykKICAgICAgOiAnPHAgY2xhc3M9Im15' +
    'LWVtcHR5Ij7gpo/gppbgpqjgp4sg4KaV4KeL4Kao4KeLIOCmquCnjeCmsOCmtuCnjeCmqCDgppXgprDgp4fgpqjgpqjgpr/gpaQ8' +
    'L3A+JzsKICAgIHBvc3RzRWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbXktdmlld10nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVu' +
    'dExpc3RlbmVyKCdjbGljaycsICgpID0+IHsKICAgICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLm1vZGFsJykuZm9yRWFj' +
    'aChtID0+IHsgbS5oaWRkZW4gPSB0cnVlOyB9KTsKICAgICAgb3BlbkRldGFpbChiLmRhdGFzZXQubXlWaWV3KTsKICAgIH0pKTsK' +
    'ICAgIHBvc3RzRWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbXktZGVsZXRlXScpLmZvckVhY2goYiA9PiBiLmFkZEV2ZW50TGlz' +
    'dGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogICAgICBpZiAoIWNvbmZpcm0oJ+Cmj+CmhyDgpqrgp4vgprjgp43gpp/gpp/g' +
    'pr4g4Kau4KeB4Kab4KeHIOCmq+Cnh+CmsuCmrOCnh+CmqD8g4Kau4KeB4Kab4Kay4KeHIOCmhuCmsCDgpqvgp4fgprDgpqQg4KaG' +
    '4Ka44Kas4KeHIOCmqOCmvuClpCcpKSByZXR1cm47CiAgICAgIHRyeSB7CiAgICAgICAgYXdhaXQgYXBpKCcvYXBpL2xpc3Rpbmdz' +
    'LycgKyBiLmRhdGFzZXQubXlEZWxldGUsIHsgbWV0aG9kOiAnREVMRVRFJywgYm9keTogJ3t9JyB9KTsKICAgICAgICB0b2FzdCgn' +
    '4Kaq4KeL4Ka44KeN4KafIOCmruCni+Cmm+CmviDgprngpq/gprzgp4fgppvgp4fgpaQnKTsKICAgICAgICBsb2FkTXlQb3N0cygp' +
    'OyBsb2FkTGlzdGluZ3MoKTsKICAgICAgfSBjYXRjaCAoZXJyKSB7IHRvYXN0KGVyci5tZXNzYWdlKTsgfQogICAgfSkpOwogICAg' +
    'cWFFbC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1teS1xdmlld10nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdj' +
    'bGljaycsICgpID0+IHsKICAgICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLm1vZGFsJykuZm9yRWFjaChtID0+IHsgbS5o' +
    'aWRkZW4gPSB0cnVlOyB9KTsKICAgICAgb3BlblF1ZXN0aW9uKGIuZGF0YXNldC5teVF2aWV3KTsKICAgIH0pKTsKICAgIHFhRWwu' +
    'cXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbXktcWRlbGV0ZV0nKS5mb3JFYWNoKGIgPT4gYi5hZGRFdmVudExpc3RlbmVyKCdjbGlj' +
    'aycsIGFzeW5jICgpID0+IHsKICAgICAgaWYgKCFjb25maXJtKCfgpo/gpocg4Kaq4KeN4Kaw4Ka24KeN4Kao4Kaf4Ka+IOCmruCn' +
    'geCmm+CnhyDgpqvgp4fgprLgpqzgp4fgpqg/IOCmruCngeCmm+CmsuCnhyDgpobgprAg4Kar4KeH4Kaw4KakIOCmhuCmuOCmrOCn' +
    'hyDgpqjgpr7gpaQnKSkgcmV0dXJuOwogICAgICB0cnkgewogICAgICAgIGF3YWl0IGFwaSgnL2FwaS9xdWVzdGlvbnMvJyArIGIu' +
    'ZGF0YXNldC5teVFkZWxldGUsIHsgbWV0aG9kOiAnREVMRVRFJywgYm9keTogJ3t9JyB9KTsKICAgICAgICB0b2FzdCgn4Kaq4KeN' +
    '4Kaw4Ka24KeN4KaoIOCmruCni+Cmm+CmviDgprngpq/gprzgp4fgppvgp4fgpaQnKTsKICAgICAgICBsb2FkTXlQb3N0cygpOyBs' +
    'b2FkUXVlc3Rpb25zKCk7CiAgICAgIH0gY2F0Y2ggKGVycikgeyB0b2FzdChlcnIubWVzc2FnZSk7IH0KICAgIH0pKTsKICB9IGNh' +
    'dGNoIChlcnIpIHsKICAgIHBvc3RzRWwuaW5uZXJIVE1MID0gJzxwIGNsYXNzPSJteS1lbXB0eSI+JyArIGVzYyhlcnIubWVzc2Fn' +
    'ZSkgKyAnPC9wPic7CiAgfQp9CgovKiAtLS0tLS0tLS0tIFBXQTog4Ka54KeL4KauIOCmuOCnjeCmleCnjeCmsOCmv+CmqOCnhyDg' +
    'poXgp43gpq/gpr7gpqrgp4fgprAg4Kau4Kak4KeLIOCmhuCmh+CmleCmqCAtLS0tLS0tLS0tICovCmlmICgnc2VydmljZVdvcmtl' +
    'cicgaW4gbmF2aWdhdG9yKSB7CiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWQnLCAoKSA9PiB7CiAgICBuYXZpZ2F0b3Iu' +
    'c2VydmljZVdvcmtlci5yZWdpc3RlcignL3N3LmpzJykuY2F0Y2goKCkgPT4geyAvKiDgpqjgpr4g4Ka54Kay4KeH4KaTIOCmuOCm' +
    'vuCmh+CmnyDgpprgprLgpqzgp4cgKi8gfSk7CiAgfSk7Cn0KCi8qIC0tLS0tLS0tLS0gc3RhcnQgLS0tLS0tLS0tLSAqLwp1cGRh' +
    'dGVGYXZDb3VudCgpOwpsb2FkQXV0aCgpOwpza2VsZXRvbigpOwooYXN5bmMgKCkgPT4gewogIGNvbnN0IHBhcmFtcyA9IG5ldyBV' +
    'UkxTZWFyY2hQYXJhbXMobG9jYXRpb24uc2VhcmNoKTsKICBpZiAocGFyYW1zLmdldCgncScpKSAkKCcjcScpLnZhbHVlID0gcGFy' +
    'YW1zLmdldCgncScpOwogIGZvciAobGV0IGF0dGVtcHQgPSAwOyBhdHRlbXB0IDwgMzsgYXR0ZW1wdCsrKSB7CiAgICB0cnkgewog' +
    'ICAgICBhd2FpdCBsb2FkTWV0YSgpOwogICAgICBhd2FpdCBsb2FkTGlzdGluZ3MoKTsKICAgICAgaWYgKHBhcmFtcy5nZXQoJ2Fk' +
    'JykpIG9wZW5EZXRhaWwocGFyYW1zLmdldCgnYWQnKSk7CiAgICAgIGxvYWRRdWVzdGlvbnMoKTsKICAgICAgaWYgKHBhcmFtcy5n' +
    'ZXQoJ3FhJykpIG9wZW5RdWVzdGlvbihwYXJhbXMuZ2V0KCdxYScpKTsKICAgICAgYnJlYWs7CiAgICB9IGNhdGNoIChlKSB7CiAg' +
    'ICAgIGlmIChhdHRlbXB0ID09PSAyKSB7CiAgICAgICAgJCgnI2dyaWQnKS5pbm5lckhUTUwgPSAnJzsKICAgICAgICAkKCcjZW1w' +
    'dHknKS5oaWRkZW4gPSB0cnVlOwogICAgICAgICQoJyNsb2FkRXJyb3InKS5oaWRkZW4gPSBmYWxzZTsKICAgICAgfSBlbHNlIHsK' +
    'ICAgICAgICBhd2FpdCBuZXcgUHJvbWlzZShyID0+IHNldFRpbWVvdXQociwgMTYwMCkpOyAvLyDgprjgpr7gprDgp43gpq3gpr7g' +
    'prAg4KaY4KeB4KauIOCmpeCnh+CmleCnhyDgpongpqDgprLgp4cg4KaG4Kas4Ka+4KawIOCmmuCnh+Cmt+CnjeCmn+CmvgogICAg' +
    'ICB9CiAgICB9CiAgfQogIGluaXRBZG1pbigpOwp9KSgpOwo=', 'base64') },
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
    '4Ka+4KWkCiAgIC0gL2FwcC5qcz92PTE4LCAvc3R5bGUuY3NzP3Y9MTg6IOCmuOCmguCmuOCnjeCmleCmsOCmo+CmuOCmuSDgpqjg' +
    'pr7gpq4sIOCmpOCmvuCmhyBjYWNoZS1maXJzdCDgpqjgpr/gprDgpr7gpqrgpqbgpaQKICAgLSAvYXBpLzog4KaV4KaW4Kao4KeL' +
    'IGNhY2hlIOCmqOCmr+CmvCwg4Ka44Kas4Ka44Kau4Kav4Ka8IOCmuOCmsOCmvuCmuOCmsOCmvyDgprjgpr7gprDgp43gpq3gpr7g' +
    'prAg4Kal4KeH4KaV4KeH4KWkICovCmNvbnN0IENBQ0hFID0gJ2FwbmFyc2hlYmEtdjE1JzsKY29uc3QgQ09SRSA9IFsnLycsICcv' +
    'YXBwLmpzP3Y9MTgnLCAnL3N0eWxlLmNzcz92PTE4JywgJy9tYW5pZmVzdC53ZWJtYW5pZmVzdCcsICcvaW1nL2xvZ28ucG5nP3Y9' +
    'MTgnLCAnL2ltZy9oZXJvLmpwZycsCiAgJy9pbWcvY2F0LWFsbC5qcGcnLCAnL2ltZy9jYXQtbW9iaWxlLmpwZycsICcvaW1nL2Nh' +
    'dC1lbGVjdHJvbmljcy5qcGcnLCAnL2ltZy9jYXQtZnVybml0dXJlLmpwZycsCiAgJy9pbWcvY2F0LWJpa2UuanBnJywgJy9pbWcv' +
    'Y2F0LWNsb3RoZXMuanBnJywgJy9pbWcvY2F0LWJvb2tzLmpwZycsICcvaW1nL2NhdC1vdGhlci5qcGcnXTsKCnNlbGYuYWRkRXZl' +
    'bnRMaXN0ZW5lcignaW5zdGFsbCcsIGV2ZW50ID0+IHsKICBldmVudC53YWl0VW50aWwoCiAgICBjYWNoZXMub3BlbihDQUNIRSkK' +
    'ICAgICAgLnRoZW4oY2FjaGUgPT4gY2FjaGUuYWRkQWxsKENPUkUpKQogICAgICAudGhlbigoKSA9PiBzZWxmLnNraXBXYWl0aW5n' +
    'KCkpCiAgICAgIC5jYXRjaCgoKSA9PiBzZWxmLnNraXBXYWl0aW5nKCkpCiAgKTsKfSk7CgpzZWxmLmFkZEV2ZW50TGlzdGVuZXIo' +
    'J2FjdGl2YXRlJywgZXZlbnQgPT4gewogIGV2ZW50LndhaXRVbnRpbCgKICAgIGNhY2hlcy5rZXlzKCkKICAgICAgLnRoZW4oa2V5' +
    'cyA9PiBQcm9taXNlLmFsbChrZXlzLmZpbHRlcihrID0+IGsgIT09IENBQ0hFKS5tYXAoayA9PiBjYWNoZXMuZGVsZXRlKGspKSkp' +
    'CiAgICAgIC50aGVuKCgpID0+IHNlbGYuY2xpZW50cy5jbGFpbSgpKQogICk7Cn0pOwoKc2VsZi5hZGRFdmVudExpc3RlbmVyKCdm' +
    'ZXRjaCcsIGV2ZW50ID0+IHsKICBjb25zdCByZXEgPSBldmVudC5yZXF1ZXN0OwogIGlmIChyZXEubWV0aG9kICE9PSAnR0VUJykg' +
    'cmV0dXJuOwogIGNvbnN0IHVybCA9IG5ldyBVUkwocmVxLnVybCk7CiAgaWYgKHVybC5vcmlnaW4gIT09IHNlbGYubG9jYXRpb24u' +
    'b3JpZ2luKSByZXR1cm47CiAgaWYgKHVybC5wYXRobmFtZS5zdGFydHNXaXRoKCcvYXBpLycpKSByZXR1cm47IC8vIOCmquCni+Cm' +
    'uOCnjeCmn+Cnh+CmsCDgpqTgpqXgp43gpq8g4Ka44Kas4Ka44Kau4Kav4Ka8IOCmn+CmvuCmn+CmleCmvgoKICBpZiAocmVxLm1v' +
    'ZGUgPT09ICduYXZpZ2F0ZScpIHsKICAgIGV2ZW50LnJlc3BvbmRXaXRoKAogICAgICBmZXRjaChyZXEpCiAgICAgICAgLnRoZW4o' +
    'cmVzID0+IHsKICAgICAgICAgIGNvbnN0IGNvcHkgPSByZXMuY2xvbmUoKTsKICAgICAgICAgIGNhY2hlcy5vcGVuKENBQ0hFKS50' +
    'aGVuKGNhY2hlID0+IGNhY2hlLnB1dCgnLycsIGNvcHkpKS5jYXRjaCgoKSA9PiB7fSk7CiAgICAgICAgICByZXR1cm4gcmVzOwog' +
    'ICAgICAgIH0pCiAgICAgICAgLmNhdGNoKCgpID0+IGNhY2hlcy5tYXRjaCgnLycpKQogICAgKTsKICAgIHJldHVybjsKICB9Cgog' +
    'IC8vIOCmuOCmguCmuOCnjeCmleCmsOCmoy3gpqbgp4fgppPgpq/gprzgpr4g4Kar4Ka+4KaH4KayIOCmkyDgppvgpqzgpr86IGNh' +
    'Y2hlIOCmpeCnh+CmleCnhyDgpqbgp43gprDgp4HgpqQsIOCmquCnh+Cmm+CmqOCnhyDgpqjgpqTgp4Hgpqjgpp/gpr4g4KaP4Kao' +
    '4KeHIOCmsOCmvuCmluCmvuClpAogIGV2ZW50LnJlc3BvbmRXaXRoKAogICAgY2FjaGVzLm1hdGNoKHJlcSkudGhlbihjYWNoZWQg' +
    'PT4gewogICAgICBjb25zdCBuZXR3b3JrID0gZmV0Y2gocmVxKS50aGVuKHJlcyA9PiB7CiAgICAgICAgaWYgKHJlcyAmJiByZXMu' +
    'b2spIHsKICAgICAgICAgIGNvbnN0IGNvcHkgPSByZXMuY2xvbmUoKTsKICAgICAgICAgIGNhY2hlcy5vcGVuKENBQ0hFKS50aGVu' +
    'KGNhY2hlID0+IGNhY2hlLnB1dChyZXEsIGNvcHkpKS5jYXRjaCgoKSA9PiB7fSk7CiAgICAgICAgfQogICAgICAgIHJldHVybiBy' +
    'ZXM7CiAgICAgIH0pLmNhdGNoKCgpID0+IGNhY2hlZCk7CiAgICAgIHJldHVybiBjYWNoZWQgfHwgbmV0d29yazsKICAgIH0pCiAg' +
    'KTsKfSk7Cg==', 'base64') },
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
// Google Analytics: add GA4 config to homepage (embedded HTML carries GTM snippet)
{
  const idx = EMBEDDED_ASSETS['/index.html'];
  const html = idx.body.toString('utf8');
  if (!html.includes("G-T8MZ7MEHX1")) {
    idx.body = Buffer.from(html.replace("gtag('js', new Date());", "gtag('js', new Date());\n  gtag('config', 'G-T8MZ7MEHX1');"), 'utf8');
  }
}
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
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://*.googleusercontent.com https://www.google-analytics.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.googletagmanager.com; connect-src 'self' https://accounts.google.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com; frame-src https://accounts.google.com; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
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
      qaTopics: QA_TOPICS, paymentTerms: PAYMENT_TERMS,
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
    if (req.method === 'GET' && action === 'favorites' && parts.length === 3) {
      const user = await currentUser(req);
      if (!user) return sendJson(req, res, 401, { error: 'আগে লগইন করুন।' });
      return sendJson(req, res, 200, { favorites: cleanFavorites(user.favorites) });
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

    if (action === 'favorites') {
      const user = await currentUser(req);
      if (!user) return sendJson(req, res, 401, { error: 'আগে লগইন করুন।' });
      user.favorites = cleanFavorites(b.favorites);
      await updateUser(user);
      return sendJson(req, res, 200, { favorites: user.favorites });
    }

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

  // পাইকারি বিক্রেতা তালিকা + ক্যাটাগরির সংখ্যা (শুধু আসল চালু পোস্ট থেকে)।
  if (req.method === 'GET' && url.pathname === '/api/wholesale') {
    const all = await listSummaries();
    const categoryCounts = {};
    for (const c of TYPES.wholesale.categories) categoryCounts[c] = 0;
    let total = 0, requirementTotal = 0;
    for (const l of all) {
      if (effectiveStatus(l) !== 'active') continue;
      if (typeOf(l) === 'requirement') { requirementTotal += 1; continue; }
      if (typeOf(l) !== 'wholesale') continue;
      total += 1;
      if (categoryCounts[l.category] != null) categoryCounts[l.category] += 1;
    }
    const sellers = wholesaleShops(all).map(s => ({
      key: s.key, org: s.org, district: s.district, area: s.area,
      verifiedSeller: s.verifiedSeller, itemCount: s.itemCount, categories: s.categories
    })); // মোবাইল তালিকায় নয়
    return sendJson(req, res, 200, { sellers, categoryCounts, total, requirementTotal });
  }

  // এক বিক্রেতার দোকান: ?key=<key> অথবা ?from=<পোস্টের id>
  if (req.method === 'GET' && url.pathname === '/api/wholesale/shop') {
    let key = cleanText(url.searchParams.get('key') || '', 64);
    const from = cleanText(url.searchParams.get('from') || '', 64);
    const all = await listSummaries();
    if (!key && from) {
      const src = all.find(l => l.id === from);
      if (src) key = wholesaleShopKey(src);
    }
    const shop = key ? wholesaleShops(all).find(s => s.key === key) : null;
    if (!shop) return sendJson(req, res, 404, { error: 'এই বিক্রেতার দোকান পাওয়া যায়নি।' });
    return sendJson(req, res, 200, {
      shop: { key: shop.key, org: shop.org, district: shop.district, area: shop.area,
        mobile: shop.mobile, verifiedSeller: shop.verifiedSeller, itemCount: shop.itemCount },
      listings: shop.listings.map(summaryView)
    });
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
      status: 'active', featured: false, verifiedSeller: false, reports: [], views: 0,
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
    (req.method === 'POST' && ['sold', 'reactivate', 'report', 'feature', 'hide', 'verify'].includes(action));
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

  if (action === 'feature' || action === 'hide' || action === 'verify') {
    if (!admin) {
      if (authBlocked(ip + ':admin')) return sendJson(req, res, 429, { error: 'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।' });
      authFailed(ip + ':admin');
      return sendJson(req, res, 403, { error: 'অ্যাডমিন পাসওয়ার্ড ঠিক নেই।' });
    }
    const updated = await mutateListing(id, l => {
      if (action === 'feature') l.featured = b.featured !== false;
      else if (action === 'verify') l.verifiedSeller = b.verified !== false;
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
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TG3292FD"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-T8MZ7MEHX1');
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Apnar Sheba</title>
<meta name="description" content="Apnar Sheba (আপনার সেবা) — ${title}">
<link rel="icon" type="image/png" href="/img/logo.png?v=18">
<link rel="stylesheet" href="/style.css?v=18">
</head>
<body>
<header class="topbar">
  <a class="brand" href="/" aria-label="Apnar Sheba — হোম">
    <img src="/img/logo.png?v=18" alt="Apnar Sheba লোগো" width="44" height="44">
    <span class="brand-text">Apnar Sheba<small>বাংলাদেশের সব সেবা এক জায়গায়</small></span>
  </a>
</header>
<main style="max-width:760px;margin:0 auto;padding:24px 18px 40px;line-height:1.75">
<h1>${title}</h1>
${bodyHtml}
<p style="margin-top:28px"><a href="/">← Apnar Sheba হোমপেজে ফিরে যান</a></p>
</main>
<footer>
  <img src="/img/logo.png?v=18" alt="" width="54" height="54" class="footer-logo">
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
<li><strong>অবস্থান (ঐচ্ছিক):</strong> পোস্ট করার সময় আপনি নিজে চাইলে “আমার অবস্থান যোগ করুন” দিয়ে মোটামুটি অবস্থান যোগ করতে পারেন, যাতে মানুষ দূরত্ব দেখতে পায়। সঠিক বাড়ির ঠিকানা রাখা হয় না — অবস্থান গোল করে রাখা হয়। অবস্থান না দিলেও পোস্ট হবে। আশেপাশে খোঁজার সময় আপনার নিজের অবস্থান শুধু আপনার ফোন/ব্রাউজারেই থাকে, আমাদের সার্ভারে পাঠানো হয় না।</li>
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
