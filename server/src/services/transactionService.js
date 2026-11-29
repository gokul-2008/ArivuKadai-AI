import { getDatabase } from '../database/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { getTodayDateString, isValidDateString } from '../utils/dateUtils.js';
import { getCustomerById } from './customerService.js';

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function getCustomerBalance(customerId) {
  const customer = getCustomerById(customerId);
  return {
    customer_id: customer.id,
    customer_name: customer.name,
    total_credit: customer.total_credit,
    total_payment: customer.total_payment,
    outstanding_balance: customer.outstanding_balance,
  };
}

export function listCustomerTransactions(customerId) {
  const customer = getCustomerById(customerId);
  const db = getDatabase();
  const transactions = db
    .prepare(`
      SELECT t.id, t.customer_id, c.name AS customer_name, t.type, t.amount, t.description, t.transaction_date, t.created_at
      FROM transactions t
      JOIN customers c ON c.id = t.customer_id
      WHERE t.customer_id = ?
      ORDER BY t.transaction_date DESC, t.id DESC
    `)
    .all(customer.id);

  return {
    customer,
    transactions,
  };
}

export function listTransactions({ type, date, customerId, limit = 100 } = {}) {
  const db = getDatabase();
  const conditions = [];
  const params = [];

  if (type) {
    const normalizedType = String(type).toUpperCase();
    if (normalizedType !== 'CREDIT' && normalizedType !== 'PAYMENT') {
      throw new AppError('Transaction type filter must be CREDIT or PAYMENT.', 400);
    }
    conditions.push('t.type = ?');
    params.push(normalizedType);
  }

  if (date) {
    if (!isValidDateString(date)) {
      throw new AppError('Date filter must be a valid YYYY-MM-DD date.', 400);
    }
    conditions.push('t.transaction_date = ?');
    params.push(date);
  }

  if (customerId !== undefined && customerId !== null && customerId !== '') {
    const id = Number(customerId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('customerId filter must be a positive integer.', 400);
    }
    conditions.push('t.customer_id = ?');
    params.push(id);
  }

  const parsedLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(`
      SELECT t.id, t.customer_id, c.name AS customer_name, t.type, t.amount, t.description, t.transaction_date, t.created_at
      FROM transactions t
      JOIN customers c ON c.id = t.customer_id
      ${whereClause}
      ORDER BY t.transaction_date DESC, t.id DESC
      LIMIT ?
    `)
    .all(...params, parsedLimit);

  return rows;
}

export function createTransaction({
  customer_id,
  type,
  amount,
  description,
  transaction_date,
  client_request_id,
}) {
  const customerId = Number(customer_id);
  if (!Number.isInteger(customerId) || customerId <= 0) {
    throw new AppError('A valid customer_id is required.', 400);
  }

  // Verify referenced customer exists before inserting
  getCustomerById(customerId);

  const normalizedType = typeof type === 'string' ? type.trim().toUpperCase() : '';
  if (normalizedType !== 'CREDIT' && normalizedType !== 'PAYMENT') {
    throw new AppError('Transaction type must be CREDIT or PAYMENT.', 400);
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new AppError('Amount must be a positive number greater than 0.', 400);
  }
  const roundedAmount = roundMoney(numericAmount);
  if (roundedAmount <= 0) {
    throw new AppError('Amount must be greater than 0.', 400);
  }

  const cleanedDescription = typeof description === 'string' ? description.trim() : '';
  if (!cleanedDescription) {
    throw new AppError('Description is required.', 400);
  }
  if (cleanedDescription.length > 250) {
    throw new AppError('Description must be 250 characters or fewer.', 400);
  }

  const effectiveDate = transaction_date ? String(transaction_date).trim() : getTodayDateString();
  if (!isValidDateString(effectiveDate)) {
    throw new AppError('transaction_date must be a valid YYYY-MM-DD date.', 400);
  }

  const requestKey =
    typeof client_request_id === 'string' && client_request_id.trim() !== ''
      ? client_request_id.trim()
      : null;

  const db = getDatabase();

  // Prevent duplicate submission if client_request_id was already processed
  if (requestKey) {
    const existing = db
      .prepare(`
        SELECT t.id, t.customer_id, c.name AS customer_name, t.type, t.amount, t.description, t.transaction_date, t.created_at
        FROM transactions t
        JOIN customers c ON c.id = t.customer_id
        WHERE t.client_request_id = ?
      `)
      .get(requestKey);

    if (existing) {
      const updatedCustomer = getCustomerById(customerId);
      return {
        transaction: existing,
        customer: updatedCustomer,
        duplicate: true,
      };
    }
  }

  const result = db
    .prepare(`
      INSERT INTO transactions (customer_id, type, amount, description, transaction_date, client_request_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(customerId, normalizedType, roundedAmount, cleanedDescription, effectiveDate, requestKey);

  const created = db
    .prepare(`
      SELECT t.id, t.customer_id, c.name AS customer_name, t.type, t.amount, t.description, t.transaction_date, t.created_at
      FROM transactions t
      JOIN customers c ON c.id = t.customer_id
      WHERE t.id = ?
    `)
    .get(Number(result.lastInsertRowid));

  const updatedCustomer = getCustomerById(customerId);

  return {
    transaction: created,
    customer: updatedCustomer,
    duplicate: false,
  };
}
