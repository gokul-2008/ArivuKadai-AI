import { getDatabase, initDatabase } from './db.js';
import { getTodayDateString, getYesterdayDateString } from '../utils/dateUtils.js';
import { fileURLToPath } from 'node:url';

export const SAMPLE_CUSTOMERS = [
  { name: 'Ravi', phone: '9876543210' },
  { name: 'Meena', phone: '9876543211' },
  { name: 'Karthik', phone: '9876543212' },
  { name: 'Lakshmi', phone: '9876543213' },
  { name: 'Suresh', phone: '9876543214' },
];

/**
 * Populate clearly marked sample Kirana customers and transactions when database is empty.
 */
export function seedDemoData({ force = false } = {}) {
  const db = getDatabase();
  const existingCount = db.prepare('SELECT COUNT(id) AS count FROM customers').get().count;

  if (existingCount > 0 && !force) {
    return { seeded: false, message: 'Database already contains customer records.', customersAdded: 0, transactionsAdded: 0 };
  }

  if (force) {
    db.exec('DELETE FROM transactions; DELETE FROM customers;');
  }

  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  const insertCustomer = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)');
  const insertTx = db.prepare(
    'INSERT INTO transactions (customer_id, type, amount, description, transaction_date) VALUES (?, ?, ?, ?, ?)'
  );

  const customerIds = {};
  for (const c of SAMPLE_CUSTOMERS) {
    const res = insertCustomer.run(c.name, c.phone);
    customerIds[c.name] = Number(res.lastInsertRowid);
  }

  const sampleTransactions = [
    { customer: 'Ravi', type: 'CREDIT', amount: 450, description: '[Sample] Rice 5kg & Toor Dal', date: yesterday },
    { customer: 'Ravi', type: 'PAYMENT', amount: 250, description: '[Sample] Cash payment', date: yesterday },
    { customer: 'Meena', type: 'CREDIT', amount: 320, description: '[Sample] Cooking oil & spices', date: today },
    { customer: 'Meena', type: 'PAYMENT', amount: 120, description: '[Sample] Partial UPI payment', date: today },
    { customer: 'Karthik', type: 'CREDIT', amount: 680, description: '[Sample] Monthly provisions', date: yesterday },
    { customer: 'Karthik', type: 'CREDIT', amount: 150, description: '[Sample] Milk, bread & eggs', date: today },
    { customer: 'Lakshmi', type: 'CREDIT', amount: 240, description: '[Sample] Vegetables & sugar', date: yesterday },
    { customer: 'Lakshmi', type: 'PAYMENT', amount: 240, description: '[Sample] Full settlement', date: today },
    { customer: 'Suresh', type: 'CREDIT', amount: 520, description: '[Sample] Wheat flour & tea powder', date: today },
  ];

  for (const tx of sampleTransactions) {
    insertTx.run(customerIds[tx.customer], tx.type, tx.amount, tx.description, tx.date);
  }

  return {
    seeded: true,
    message: 'Sample Kirana shop data loaded successfully.',
    customersAdded: SAMPLE_CUSTOMERS.length,
    transactionsAdded: sampleTransactions.length,
  };
}

// Allow running directly via `node src/database/seed.js`
const isDirectExecution = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectExecution) {
  const force = process.argv.includes('--force');
  initDatabase();
  const result = seedDemoData({ force });
  console.log(result.message, result);
}
