import { getDatabase } from '../database/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { matchCustomerWithTamilSupport } from '../utils/tamilNlp.js';

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function mapCustomerRow(row) {
  if (!row) return null;
  const totalCredit = roundMoney(row.total_credit);
  const totalPayment = roundMoney(row.total_payment);
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || null,
    created_at: row.created_at,
    total_credit: totalCredit,
    total_payment: totalPayment,
    outstanding_balance: roundMoney(totalCredit - totalPayment),
    transaction_count: Number(row.transaction_count || 0),
    last_transaction_date: row.last_transaction_date || null,
  };
}

export function listCustomers(search = '') {
  const db = getDatabase();
  const q = String(search || '').trim().toLowerCase();

  const baseQuery = `
    SELECT
      c.id,
      c.name,
      c.phone,
      c.created_at,
      COALESCE(SUM(CASE WHEN t.type = 'CREDIT' THEN t.amount ELSE 0 END), 0) AS total_credit,
      COALESCE(SUM(CASE WHEN t.type = 'PAYMENT' THEN t.amount ELSE 0 END), 0) AS total_payment,
      (
        COALESCE(SUM(CASE WHEN t.type = 'CREDIT' THEN t.amount ELSE 0 END), 0) -
        COALESCE(SUM(CASE WHEN t.type = 'PAYMENT' THEN t.amount ELSE 0 END), 0)
      ) AS outstanding_balance,
      COUNT(t.id) AS transaction_count,
      MAX(t.transaction_date) AS last_transaction_date
    FROM customers c
    LEFT JOIN transactions t ON t.customer_id = c.id
  `;

  if (q) {
    const stmt = db.prepare(`
      ${baseQuery}
      WHERE lower(c.name) LIKE ? OR lower(COALESCE(c.phone, '')) LIKE ?
      GROUP BY c.id
      ORDER BY outstanding_balance DESC, c.name COLLATE NOCASE ASC
    `);
    const like = `%${q}%`;
    return stmt.all(like, like).map(mapCustomerRow);
  }

  const stmt = db.prepare(`
    ${baseQuery}
    GROUP BY c.id
    ORDER BY outstanding_balance DESC, c.name COLLATE NOCASE ASC
  `);
  return stmt.all().map(mapCustomerRow);
}

export function getCustomerById(customerId) {
  const id = Number(customerId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid customer ID.', 400);
  }

  const db = getDatabase();
  const row = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.phone,
        c.created_at,
        COALESCE(SUM(CASE WHEN t.type = 'CREDIT' THEN t.amount ELSE 0 END), 0) AS total_credit,
        COALESCE(SUM(CASE WHEN t.type = 'PAYMENT' THEN t.amount ELSE 0 END), 0) AS total_payment,
        COUNT(t.id) AS transaction_count,
        MAX(t.transaction_date) AS last_transaction_date
      FROM customers c
      LEFT JOIN transactions t ON t.customer_id = c.id
      WHERE c.id = ?
      GROUP BY c.id
    `)
    .get(id);

  if (!row) {
    throw new AppError(`Customer with ID ${id} not found.`, 404);
  }

  return mapCustomerRow(row);
}

export function findCustomerByName(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return null;

  const db = getDatabase();
  const exact = db
    .prepare(`SELECT id, name, phone, created_at FROM customers WHERE lower(trim(name)) = lower(trim(?)) LIMIT 1`)
    .get(cleaned);

  if (exact) {
    return getCustomerById(exact.id);
  }

  // Check with Tamil/English transliteration & suffix stripping
  const allCustomers = listCustomers();
  const tamilMatch = matchCustomerWithTamilSupport(cleaned, allCustomers);
  if (tamilMatch.matchedCustomer) {
    return getCustomerById(tamilMatch.matchedCustomer.id);
  }

  const partial = db
    .prepare(`SELECT id, name, phone, created_at FROM customers WHERE lower(name) LIKE ? ORDER BY length(name) ASC LIMIT 1`)
    .get(`%${cleaned.toLowerCase()}%`);

  return partial ? getCustomerById(partial.id) : null;
}

export function createCustomer({ name, phone }) {
  const cleanedName = typeof name === 'string' ? name.trim() : '';
  if (!cleanedName) {
    throw new AppError('Customer name is required.', 400);
  }
  if (cleanedName.length > 100) {
    throw new AppError('Customer name must be 100 characters or fewer.', 400);
  }

  const cleanedPhone = typeof phone === 'string' && phone.trim() !== '' ? phone.trim() : null;
  if (cleanedPhone && !/^[+\d\s-]{6,20}$/.test(cleanedPhone)) {
    throw new AppError('Phone number format is invalid.', 400);
  }

  const db = getDatabase();
  const result = db
    .prepare('INSERT INTO customers (name, phone) VALUES (?, ?)')
    .run(cleanedName, cleanedPhone);

  return getCustomerById(Number(result.lastInsertRowid));
}
