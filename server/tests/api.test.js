import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDatabase, getDatabase, initDatabase } from '../src/database/db.js';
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
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arivukadai-test-'));
  tempDbPath = path.join(tempDir, 'test.sqlite');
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

describe('ArivuKadai AI REST API & SQLite Integration', () => {
  it('returns healthy status from /api/health', async () => {
    const res = await apiJson('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('creates and retrieves customers', async () => {
    const createRes = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi', phone: '9876543210' }),
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.customer.name, 'Ravi');
    assert.equal(createRes.body.customer.outstanding_balance, 0);

    const listRes = await apiJson('/api/customers?search=rav');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.customers.length, 1);
    assert.equal(listRes.body.customers[0].id, createRes.body.customer.id);
  });

  it('records credit and payment transactions and calculates balance accurately', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });
    const raviId = cBody.customer.id;

    // Credit 300
    const credit1 = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: raviId,
        type: 'CREDIT',
        amount: 300,
        description: 'Groceries',
      }),
    });
    assert.equal(credit1.status, 201);
    assert.equal(credit1.body.customer.outstanding_balance, 300);

    // Credit 400
    const credit2 = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: raviId,
        type: 'CREDIT',
        amount: 400,
        description: 'Rice & Oil',
      }),
    });
    assert.equal(credit2.status, 201);
    assert.equal(credit2.body.customer.outstanding_balance, 700);

    // Payment 200
    const payment1 = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: raviId,
        type: 'PAYMENT',
        amount: 200,
        description: 'Cash payment',
      }),
    });
    assert.equal(payment1.status, 201);
    assert.equal(payment1.body.customer.outstanding_balance, 500);

    // Balance endpoint matches 500
    const balRes = await apiJson(`/api/customers/${raviId}/balance`);
    assert.equal(balRes.status, 200);
    assert.equal(balRes.body.total_credit, 700);
    assert.equal(balRes.body.total_payment, 200);
    assert.equal(balRes.body.outstanding_balance, 500);
  });

  it('rejects invalid transactions (negative/zero amount, invalid type, missing description)', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Meena' }),
    });
    const meenaId = cBody.customer.id;

    const negRes = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: meenaId,
        type: 'CREDIT',
        amount: -100,
        description: 'Invalid',
      }),
    });
    assert.equal(negRes.status, 400);

    const zeroRes = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: meenaId,
        type: 'CREDIT',
        amount: 0,
        description: 'Zero',
      }),
    });
    assert.equal(zeroRes.status, 400);

    const badTypeRes = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: meenaId,
        type: 'REFUND',
        amount: 50,
        description: 'Bad type',
      }),
    });
    assert.equal(badTypeRes.status, 400);

    const emptyDescRes = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: meenaId,
        type: 'CREDIT',
        amount: 50,
        description: '   ',
      }),
    });
    assert.equal(emptyDescRes.status, 400);
  });

  it('handles unknown customers properly in API and voice enquiries', async () => {
    const missingCustomerRes = await apiJson('/api/customers/99999');
    assert.equal(missingCustomerRes.status, 404);

    const txForUnknownCustomer = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: 99999,
        type: 'CREDIT',
        amount: 100,
        description: 'Milk',
      }),
    });
    assert.equal(txForUnknownCustomer.status, 404);

    const voiceEnquiry = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({
        transcript: 'How much does GhostCustomer owe me?',
        language: 'en-IN',
      }),
    });
    assert.equal(voiceEnquiry.status, 200);
    assert.equal(voiceEnquiry.body.intent, 'BALANCE_ENQUIRY');
    assert.equal(voiceEnquiry.body.enquiry.found, false);
  });

  it('prevents duplicate submissions with client_request_id', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Karthik' }),
    });
    const karthikId = cBody.customer.id;
    const reqId = 'unique-confirm-uuid-123';

    const first = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: karthikId,
        type: 'CREDIT',
        amount: 250,
        description: 'Oil',
        client_request_id: reqId,
      }),
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.duplicate, false);

    const second = await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: karthikId,
        type: 'CREDIT',
        amount: 250,
        description: 'Oil',
        client_request_id: reqId,
      }),
    });
    assert.equal(second.status, 200);
    assert.equal(second.body.duplicate, true);
    assert.equal(second.body.customer.outstanding_balance, 250);
  });

  it('returns accurate dashboard and today summary metrics from SQLite', async () => {
    const { body: c1 } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ravi' }),
    });
    const { body: c2 } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Meena' }),
    });

    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: c1.customer.id,
        type: 'CREDIT',
        amount: 500,
        description: 'Groceries',
      }),
    });
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: c2.customer.id,
        type: 'CREDIT',
        amount: 300,
        description: 'Rice',
      }),
    });
    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: c2.customer.id,
        type: 'PAYMENT',
        amount: 100,
        description: 'Cash payment',
      }),
    });

    const dash = await apiJson('/api/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.body.total_customers, 2);
    assert.equal(dash.body.total_outstanding, 700);
    assert.equal(dash.body.today.total_credit, 800);
    assert.equal(dash.body.today.total_payment, 100);
    assert.equal(dash.body.today.transaction_count, 3);

    const todaySummary = await apiJson('/api/summary/today');
    assert.equal(todaySummary.status, 200);
    assert.equal(todaySummary.body.total_credit, 800);
    assert.equal(todaySummary.body.total_payment, 100);
    assert.equal(todaySummary.body.current_total_outstanding, 700);
    assert.equal(todaySummary.body.transactions.length, 3);

    // Voice enquiry returns real DB balance
    const enquiry = await apiJson('/api/voice/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'How much does Ravi owe me?', language: 'en-IN' }),
    });
    assert.equal(enquiry.status, 200);
    assert.equal(enquiry.body.enquiry.found, true);
    assert.equal(enquiry.body.enquiry.outstanding_balance, 500);
    assert.match(enquiry.body.enquiry.answer, /Ravi currently owes you ₹500/);
  });

  it('persists SQLite data across database close and reopen', async () => {
    const { body: cBody } = await apiJson('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ name: 'Lakshmi' }),
    });

    await apiJson('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customer_id: cBody.customer.id,
        type: 'CREDIT',
        amount: 420,
        description: 'Provisions',
      }),
    });

    closeDatabase();
    initDatabase(tempDbPath);

    const dash = await apiJson('/api/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.body.total_customers, 1);
    assert.equal(dash.body.total_outstanding, 420);
  });
});
