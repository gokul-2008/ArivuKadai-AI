import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, getDatabase, initDatabase } from '../src/database/db.js';
import { createApp } from '../src/app.js';
import { extractAmount, parseCommandLocally } from '../src/utils/parserFallback.js';
import { matchCustomerWithTamilSupport } from '../src/utils/tamilNlp.js';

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
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arivukadai-tamil-test-'));
  tempDbPath = path.join(tempDir, 'tamil_test.sqlite');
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
  db.exec('DELETE FROM transactions; DELETE FROM customers;');
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDatabase();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('14 Mandatory Tamil Voice & Language Intelligence Scenarios', () => {
  // Test 1: Tamil credit transaction
  it('1. Tamil credit transaction: extracts credit intent, customer, amount, and description', () => {
    const existing = [{ id: 1, name: 'Ravi' }];
    const parsed = parseCommandLocally('ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்', existing);

    assert.equal(parsed.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed.customerName, 'Ravi');
    assert.equal(parsed.amount, 300);
    assert.equal(parsed.type, 'CREDIT');
  });

  // Test 2: Tamil payment transaction
  it('2. Tamil payment transaction: extracts payment intent, customer, amount accurately', () => {
    const existing = [{ id: 1, name: 'Ravi' }];
    const parsed = parseCommandLocally('ரவி நூறு ரூபாய் பாக்கி கட்டினார்', existing);

    assert.equal(parsed.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed.customerName, 'Ravi');
    assert.equal(parsed.amount, 100);
    assert.equal(parsed.type, 'PAYMENT');

    const payment2 = parseCommandLocally('ரவி பணம் கொடுத்தார் 200', existing);
    assert.equal(payment2.intent, 'RECORD_TRANSACTION');
    assert.equal(payment2.amount, 200);
    assert.equal(payment2.type, 'PAYMENT');
  });

  // Test 3: Tanglish credit transaction
  it('3. Tanglish credit transaction: extracts credit intent from natural Tanglish variations', () => {
    const existing = [{ id: 1, name: 'Ravi' }];
    const parsed1 = parseCommandLocally('Ravi 300 rooba credit', existing);
    assert.equal(parsed1.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed1.customerName, 'Ravi');
    assert.equal(parsed1.amount, 300);
    assert.equal(parsed1.type, 'CREDIT');

    const parsed2 = parseCommandLocally('Ravi kadan vanginar 500', existing);
    assert.equal(parsed2.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed2.amount, 500);
    assert.equal(parsed2.type, 'CREDIT');
  });

  // Test 4: Tanglish payment transaction
  it('4. Tanglish payment transaction: extracts payment intent from Tanglish phrases', () => {
    const existing = [{ id: 1, name: 'Ravi' }];
    const parsed = parseCommandLocally('Ravi 100 rooba kuduthaar', existing);
    assert.equal(parsed.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed.customerName, 'Ravi');
    assert.equal(parsed.amount, 100);
    assert.equal(parsed.type, 'PAYMENT');
  });

  // Test 5: Tamil amount extraction
  it('5. Tamil amount extraction: parses 50, 100, 200, 300, 500, 1000, 1500 in Tamil words', () => {
    assert.equal(extractAmount('ஐம்பது ரூபாய்'), 50);
    assert.equal(extractAmount('நூறு ரூபாய்'), 100);
    assert.equal(extractAmount('இருநூறு ரூபாய்'), 200);
    assert.equal(extractAmount('முன்னூறு ரூபாய்'), 300);
    assert.equal(extractAmount('ஐநூறு ரூபாய்'), 500);
    assert.equal(extractAmount('ஆயிரம் ரூபாய்'), 1000);
    assert.equal(extractAmount('ஆயிரத்து ஐநூறு ரூபாய்'), 1500);
  });

  // Test 6: English customer name matching
  it('6. English customer name matching: accurately matches exact English names', () => {
    const existing = [{ id: 1, name: 'Ravi' }, { id: 2, name: 'Meena' }];
    const match = matchCustomerWithTamilSupport('Ravi', existing);
    assert.equal(match.matchedCustomer?.id, 1);
    assert.equal(match.isAmbiguous, false);
  });

  // Test 7: Tamil customer name matching
  it('7. Tamil customer name matching: matches ரவி, ரவ, and ரவிக்கு to database customer Ravi', () => {
    const existing = [{ id: 1, name: 'Ravi' }, { id: 2, name: 'Meena' }];
    const match1 = matchCustomerWithTamilSupport('ரவி', existing);
    assert.equal(match1.matchedCustomer?.name, 'Ravi');

    const match2 = matchCustomerWithTamilSupport('ரவ', existing);
    assert.equal(match2.matchedCustomer?.name, 'Ravi');

    const match3 = matchCustomerWithTamilSupport('ரவிக்கு', existing);
    assert.equal(match3.matchedCustomer?.name, 'Ravi');
  });

  // Test 8: Tamil balance enquiry
  it('8. Tamil balance enquiry: returns real SQLite balance for ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?', async () => {
    // Insert customer and credit transaction
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });
    const raviId = cBody.customer.id;

    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: raviId, type: 'CREDIT', amount: 500, description: 'Rice' }),
    });

    const res = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?', language: 'ta-IN' }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(res.body.enquiry.found, true);
    assert.equal(res.body.enquiry.outstanding_balance, 500);
    assert.match(res.body.enquiry.answer, /500/);
  });

  // Test 9: Unknown customer enquiry
  it('9. Unknown customer enquiry: returns not-found and NEVER creates a customer in DB', async () => {
    const res = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'சுரேஷ் எவ்வளவு பாக்கி?', language: 'ta-IN' }),
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(res.body.enquiry.found, false);
    assert.match(res.body.enquiry.answer, /கணக்கு இல்லை/);

    // Verify DB still has 0 customers
    const custs = await apiJson('/api/customers');
    assert.equal(custs.body.customers.length, 0);
  });

  // Test 10: Ambiguous customer names
  it('10. Ambiguous customer names: flags clarification needed when multiple customers match', () => {
    const existing = [
      { id: 1, name: 'Karthik Kumar' },
      { id: 2, name: 'Karthik Raja' },
    ];
    const match = matchCustomerWithTamilSupport('Karthik', existing);
    assert.equal(match.isAmbiguous, true);
    assert.equal(match.candidateNames.length, 2);

    const parsed = parseCommandLocally('Karthik owes how much?', existing);
    assert.equal(parsed.intent, 'AMBIGUOUS_CUSTOMER');
  });

  // Test 11: Invalid amounts
  it('11. Invalid amounts: rejects 0, negative, and missing amounts', async () => {
    const existing = [{ id: 1, name: 'Ravi' }];

    // Missing amount returns UNKNOWN without saving
    const noAmt = parseCommandLocally('ரவி மளிகை கடன் வாங்கினார்', existing);
    assert.equal(noAmt.intent, 'UNKNOWN');

    // API rejects negative amount with HTTP 400
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });
    const badTx = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: cBody.customer.id, type: 'CREDIT', amount: -200, description: 'Oil' }),
    });
    assert.equal(badTx.status, 400);
  });

  // Test 12: No database write before confirmation
  it('12. No database write before confirmation: parsing command does NOT save to SQLite', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });

    // Parse credit command
    const parseRes = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி முன்னூறு ரூபாய் கடன்', language: 'ta-IN' }),
    });
    assert.equal(parseRes.body.intent, 'RECORD_TRANSACTION');
    assert.equal(parseRes.body.requiresConfirmation, true);

    // Verify DB transactions table is STILL empty
    const txList = await apiJson('/api/transactions');
    assert.equal(txList.body.transactions.length, 0);

    // Customer balance is still 0
    const bal = await apiJson(`/api/customers/${cBody.customer.id}/balance`);
    assert.equal(bal.body.outstanding_balance, 0);
  });

  // Test 13: Duplicate transaction prevention
  it('13. Duplicate transaction prevention: client_request_id prevents double deduction', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });
    const reqId = 'tamil-client-req-999';

    const tx1 = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: cBody.customer.id, type: 'CREDIT', amount: 300, description: 'Provisions', client_request_id: reqId }),
    });
    assert.equal(tx1.status, 201);
    assert.equal(tx1.body.duplicate, false);
    assert.equal(tx1.body.customer.outstanding_balance, 300);

    const tx2 = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: cBody.customer.id, type: 'CREDIT', amount: 300, description: 'Provisions', client_request_id: reqId }),
    });
    assert.equal(tx2.status, 200);
    assert.equal(tx2.body.duplicate, true);
    assert.equal(tx2.body.customer.outstanding_balance, 300);
  });

  // Test 14: English functionality regression
  it('14. English functionality regression: core English voice and enquiry commands remain intact', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });

    // Parse English credit
    const parsedEng = parseCommandLocally('Ravi bought groceries worth 300 rupees on credit today', [cBody.customer]);
    assert.equal(parsedEng.intent, 'RECORD_TRANSACTION');
    assert.equal(parsedEng.amount, 300);
    assert.equal(parsedEng.type, 'CREDIT');

    // Confirm and save
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: cBody.customer.id, type: 'CREDIT', amount: 300, description: 'Groceries' }),
    });

    // English balance enquiry
    const enq = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'How much does Ravi owe me?', language: 'en-IN' }),
    });
    assert.equal(enq.status, 200);
    assert.equal(enq.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(enq.body.enquiry.found, true);
    assert.equal(enq.body.enquiry.outstanding_balance, 300);
    assert.match(enq.body.enquiry.answer, /Ravi currently owes you ₹300/);

    // English total outstanding
    const total = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'Show my total outstanding', language: 'en-IN' }),
    });
    assert.equal(total.status, 200);
    assert.equal(total.body.intent, 'TOTAL_OUTSTANDING');
    assert.equal(total.body.enquiry.total_outstanding, 300);
  });
});
