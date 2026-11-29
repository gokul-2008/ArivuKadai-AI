import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, initDatabase } from '../src/database/db.js';
import { createApp } from '../src/app.js';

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
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arivukadai-mismatch-reg-'));
  tempDbPath = path.join(tempDir, 'reg.sqlite');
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

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDatabase();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Ravi Tamil Balance Enquiry & Confirmation Lifecycle Regression Test', () => {
  it('reproduces exact ledger lifecycle: initial credit 450, payment 550, +300 credit confirmed, unconfirmed 100 payment, then confirmed 100 payment', async () => {
    // 1. Create Ravi
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi', phone: '9876543210' }),
    });
    const raviId = cBody.customer.id;

    // 2. Setup initial state: Credit 450, Payment 250 + Payment 300 = Total Payment 550
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: raviId, type: 'CREDIT', amount: 450, description: 'Rice 5kg & Toor Dal' }),
    });
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: raviId, type: 'PAYMENT', amount: 250, description: 'Cash payment 1' }),
    });
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ customer_id: raviId, type: 'PAYMENT', amount: 300, description: 'Cash payment 2' }),
    });

    // Check Ravi initial state: Credit 450, Payment 550, Outstanding -100
    const initialBal = await apiJson(`/api/customers/${raviId}/balance`);
    assert.equal(initialBal.body.total_credit, 450);
    assert.equal(initialBal.body.total_payment, 550);
    assert.equal(initialBal.body.outstanding_balance, -100);

    // 3. User adds Tamil credit: "ரவி முன்னூறு ரூபாய் கடன்"
    const creditVoice = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி முன்னூறு ரூபாய் கடன்', language: 'ta-IN' }),
    });
    assert.equal(creditVoice.body.intent, 'RECORD_TRANSACTION');
    assert.equal(creditVoice.body.requiresConfirmation, true);
    assert.equal(creditVoice.body.draft.amount, 300);
    assert.equal(creditVoice.body.draft.type, 'CREDIT');

    // Confirm & Save the credit
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: creditVoice.body.draft.customer_id,
        type: creditVoice.body.draft.type,
        amount: creditVoice.body.draft.amount,
        description: creditVoice.body.draft.description,
      }),
    });

    // Balance after confirmed credit: Credit 750, Payment 550, Outstanding 200
    const postCreditBal = await apiJson(`/api/customers/${raviId}/balance`);
    assert.equal(postCreditBal.body.total_credit, 750);
    assert.equal(postCreditBal.body.total_payment, 550);
    assert.equal(postCreditBal.body.outstanding_balance, 200);

    // 4. User parses Tamil payment: "ரவி நூறு ரூபாய் கொடுத்தார்" (WITHOUT confirming yet)
    const paymentVoice = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி நூறு ரூபாய் கொடுத்தார்', language: 'ta-IN' }),
    });
    assert.equal(paymentVoice.body.intent, 'RECORD_TRANSACTION');
    assert.equal(paymentVoice.body.requiresConfirmation, true);
    assert.equal(paymentVoice.body.draft.amount, 100);
    assert.equal(paymentVoice.body.draft.type, 'PAYMENT');

    // CRITICAL CHECK: Before confirmation, DB balance MUST NOT reflect the 100 payment!
    const unconfirmedBal = await apiJson(`/api/customers/${raviId}/balance`);
    assert.equal(unconfirmedBal.body.total_credit, 750);
    assert.equal(unconfirmedBal.body.total_payment, 550);
    assert.equal(unconfirmedBal.body.outstanding_balance, 200);

    // 5. User performs Tamil balance enquiry before confirming the 100 payment:
    // "ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?"
    // Exactly matches the observed enquiry output: Total Credit 750, Total Paid 550, Outstanding 200!
    const enquiry1 = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?', language: 'ta-IN' }),
    });
    assert.equal(enquiry1.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(enquiry1.body.enquiry.found, true);
    assert.equal(enquiry1.body.enquiry.total_credit, 750);
    assert.equal(enquiry1.body.enquiry.total_payment, 550);
    assert.equal(enquiry1.body.enquiry.outstanding_balance, 200);
    assert.match(enquiry1.body.enquiry.answer, /200/);

    // 6. User now explicitly confirms & saves the 100 payment:
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: paymentVoice.body.draft.customer_id,
        type: paymentVoice.body.draft.type,
        amount: paymentVoice.body.draft.amount,
        description: paymentVoice.body.draft.description,
      }),
    });

    // 7. Post-confirmation enquiry: Now reflects Total Credit 750, Total Paid 650, Outstanding 100!
    const enquiry2 = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?', language: 'ta-IN' }),
    });
    assert.equal(enquiry2.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(enquiry2.body.enquiry.found, true);
    assert.equal(enquiry2.body.enquiry.total_credit, 750);
    assert.equal(enquiry2.body.enquiry.total_payment, 650);
    assert.equal(enquiry2.body.enquiry.outstanding_balance, 100);
    assert.match(enquiry2.body.enquiry.answer, /100/);
  });
});
