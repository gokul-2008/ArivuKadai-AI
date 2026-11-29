import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, getDatabase, initDatabase } from '../src/database/db.js';
import { createApp } from '../src/app.js';
import {
  extractCleanDescription,
  extractDescription,
  parseCommandLocally,
} from '../src/utils/parserFallback.js';
import { normalizeTamilUnicode } from '../src/utils/tamilNlp.js';

let server;
let baseUrl;
let tempDir;
let tempDbPath;

async function apiJson(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arivukadai-desc-test-'));
  tempDbPath = path.join(tempDir, 'desc_test.sqlite');
  initDatabase(tempDbPath);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

beforeEach(() => {
  const db = getDatabase();
  db.prepare('DELETE FROM transactions').run();
  db.prepare('DELETE FROM customers').run();
});

after(() => {
  if (server) {
    server.close();
  }
  closeDatabase();
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('Tamil & English Transaction Description Accuracy Tests', () => {
  it('1. Tamil Unicode normalization preserves characters and fixes loose combining marks', () => {
    // Normal Tamil text
    const text = 'ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்';
    assert.equal(normalizeTamilUnicode(text), text);

    // Stray zero-width spaces and control characters stripped
    const withZeroWidth = 'ரவி\u200B முன்னூறு\uFEFF ரூபாய்';
    assert.equal(normalizeTamilUnicode(withZeroWidth), 'ரவி முன்னூறு ரூபாய்');

    // Detached combining mark reattached
    const brokenMark = 'ர \u0BBF'; // Ra + space + i vowel mark
    assert.equal(normalizeTamilUnicode(brokenMark), 'ரி');

    // Repeated spaces collapsed without touching Tamil words
    const extraSpaces = 'ரவி   300   ரூபாய்   கடன்';
    assert.equal(normalizeTamilUnicode(extraSpaces), 'ரவி 300 ரூபாய் கடன்');
  });

  it('2. Tamil credit descriptions preserve item names or use safe fallback', () => {
    const existing = [{ id: 1, name: 'Ravi', phone: '9876543210' }];

    // Item specified: மளிகை (groceries)
    const p1 = parseCommandLocally('ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்', existing, 'ta-IN');
    assert.equal(p1.intent, 'RECORD_TRANSACTION');
    assert.equal(p1.type, 'CREDIT');
    assert.equal(p1.customerName, 'Ravi');
    assert.equal(p1.amount, 300);
    assert.equal(p1.description, 'மளிகை');

    // No item specified -> safe fallback 'கடன் பதிவு'
    const p2 = parseCommandLocally('ரவி முன்னூறு ரூபாய் கடன்', existing, 'ta-IN');
    assert.equal(p2.intent, 'RECORD_TRANSACTION');
    assert.equal(p2.type, 'CREDIT');
    assert.equal(p2.description, 'கடன் பதிவு');
  });

  it('3. Tamil payment descriptions use safe fallback "பணம் செலுத்துதல்"', () => {
    const existing = [{ id: 1, name: 'Ravi', phone: '9876543210' }];

    const p1 = parseCommandLocally('ரவி நூறு ரூபாய் கொடுத்தார்', existing, 'ta-IN');
    assert.equal(p1.intent, 'RECORD_TRANSACTION');
    assert.equal(p1.type, 'PAYMENT');
    assert.equal(p1.customerName, 'Ravi');
    assert.equal(p1.amount, 100);
    assert.equal(p1.description, 'பணம் செலுத்துதல்');

    const p2 = parseCommandLocally('ரவி 100 ரூபாய் பாக்கி கட்டினார்', existing, 'ta-IN');
    assert.equal(p2.intent, 'RECORD_TRANSACTION');
    assert.equal(p2.type, 'PAYMENT');
    assert.equal(p2.description, 'பணம் செலுத்துதல்');
  });

  it('4. Tamil product names preserved intact without corruption or translation', () => {
    const existing = [
      { id: 1, name: 'Ravi', phone: '9876543210' },
      { id: 2, name: 'Meena', phone: '9876543211' },
    ];

    // அரிசி பருப்பு (Rice Dal)
    const p1 = parseCommandLocally('ரவி 300 ரூபாய் அரிசி பருப்பு கடன்', existing, 'ta-IN');
    assert.equal(p1.description, 'அரிசி பருப்பு');

    // தேங்காய் எண்ணெய் (Coconut oil)
    const p2 = parseCommandLocally('மீனா 500 ரூபாய் தேங்காய் எண்ணெய் வாங்கினார்', existing, 'ta-IN');
    assert.equal(p2.customerName, 'Meena');
    assert.equal(p2.amount, 500);
    assert.equal(p2.description, 'தேங்காய் எண்ணெய்');

    // பால் பாக்கெட் (Milk packet)
    const p3 = parseCommandLocally('ரவி 50 ரூபாய் பால் பாக்கெட் கடன்', existing, 'ta-IN');
    assert.equal(p3.description, 'பால் பாக்கெட்');
  });

  it('5. Tanglish descriptions preserve spoken item names', () => {
    const existing = [{ id: 1, name: 'Ravi', phone: '9876543210' }];

    const p1 = parseCommandLocally('Ravi 300 rooba provisions credit', existing, 'ta-IN');
    assert.equal(p1.intent, 'RECORD_TRANSACTION');
    assert.equal(p1.customerName, 'Ravi');
    assert.equal(p1.amount, 300);
    assert.equal(p1.description, 'Provisions');

    const p2 = parseCommandLocally('Ravi 100 rooba cash kuduthaar', existing, 'ta-IN');
    assert.equal(p2.intent, 'RECORD_TRANSACTION');
    assert.equal(p2.type, 'PAYMENT');
    assert.equal(p2.description, 'பணம் செலுத்துதல்');
  });

  it('6. English descriptions extract product or default safely', () => {
    const existing = [{ id: 1, name: 'Ravi', phone: '9876543210' }];

    const p1 = parseCommandLocally('Ravi bought groceries worth 300 rupees on credit today', existing, 'en-IN');
    assert.equal(p1.intent, 'RECORD_TRANSACTION');
    assert.equal(p1.type, 'CREDIT');
    assert.equal(p1.description, 'Groceries');

    const p2 = parseCommandLocally('Ravi paid 100 rupees', existing, 'en-IN');
    assert.equal(p2.intent, 'RECORD_TRANSACTION');
    assert.equal(p2.type, 'PAYMENT');
    assert.equal(p2.description, 'Cash payment');
  });

  it('7. End-to-end API parse and save preserves exact Tamil description in SQLite', async () => {
    const db = getDatabase();
    db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run('Ravi', '9876543210');

    // 1. Parse via /api/voice/parse
    const parseRes = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({
        transcript: 'ரவி 450 ரூபாய் அரிசி பருப்பு கடன்',
        language: 'ta-IN',
      }),
    });

    assert.equal(parseRes.status, 200);
    assert.equal(parseRes.body.intent, 'RECORD_TRANSACTION');
    assert.equal(parseRes.body.draft.description, 'அரிசி பருப்பு');

    // 2. Explicit confirmation saves to SQLite
    const saveRes = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: parseRes.body.draft.customer_id,
        type: parseRes.body.draft.type,
        amount: parseRes.body.draft.amount,
        description: parseRes.body.draft.description,
        transaction_date: parseRes.body.draft.transaction_date,
        client_request_id: 'test-req-desc-tamil-1',
      }),
    });

    assert.equal(saveRes.status, 201);
    assert.equal(saveRes.body.transaction.description, 'அரிசி பருப்பு');

    // 3. Verify SQLite stored row directly
    const stored = db.prepare('SELECT * FROM transactions WHERE id = ?').get(saveRes.body.transaction.id);
    assert.equal(stored.description, 'அரிசி பருப்பு');
  });

  it('8. Existing transaction data in database remains readable with valid fields', () => {
    const db = getDatabase();
    db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run('Suresh', '9876543212');
    const cust = db.prepare('SELECT id FROM customers WHERE name = ?').get('Suresh');

    db.prepare(`
      INSERT INTO transactions (customer_id, type, amount, description, transaction_date, client_request_id)
      VALUES (?, 'CREDIT', 250, 'மளிகை பொருட்கள்', '2026-11-29', 'test-req-desc-suresh-1')
    `).run(cust.id);

    const txs = db.prepare('SELECT * FROM transactions WHERE customer_id = ?').all(cust.id);
    assert.equal(txs.length, 1);
    assert.equal(txs[0].description, 'மளிகை பொருட்கள்');
    assert.equal(txs[0].amount, 250);
    assert.equal(txs[0].type, 'CREDIT');
  });
});
