import { getDatabase } from '../database/db.js';
import { getTodayDateString } from '../utils/dateUtils.js';
import { listCustomers } from './customerService.js';
import { listTransactions } from './transactionService.js';

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function getTodaySummary(dateOverride) {
  const db = getDatabase();
  const targetDate = dateOverride || getTodayDateString();

  const todayStats = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) AS total_credit,
        COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS total_payment,
        COUNT(id) AS transaction_count
      FROM transactions
      WHERE transaction_date = ?
    `)
    .get(targetDate);

  const overallStats = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) AS all_credit,
        COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS all_payment
      FROM transactions
    `)
    .get();

  const transactions = listTransactions({ date: targetDate, limit: 200 });

  return {
    date: targetDate,
    total_credit: roundMoney(todayStats.total_credit),
    total_payment: roundMoney(todayStats.total_payment),
    transaction_count: Number(todayStats.transaction_count || 0),
    current_total_outstanding: roundMoney(overallStats.all_credit - overallStats.all_payment),
    transactions,
  };
}

export function getDashboardData() {
  const db = getDatabase();
  const today = getTodayDateString();

  const overallStats = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) AS total_credit,
        COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS total_payment,
        COUNT(id) AS total_transactions
      FROM transactions
    `)
    .get();

  const customerCountRow = db.prepare('SELECT COUNT(id) AS count FROM customers').get();
  const todaySummary = getTodaySummary(today);
  const recentTransactions = listTransactions({ limit: 8 });
  const customers = listCustomers();

  return {
    total_outstanding: roundMoney(overallStats.total_credit - overallStats.total_payment),
    total_credit_all_time: roundMoney(overallStats.total_credit),
    total_payment_all_time: roundMoney(overallStats.total_payment),
    total_transactions: Number(overallStats.total_transactions || 0),
    total_customers: Number(customerCountRow.count || 0),
    today: {
      date: todaySummary.date,
      total_credit: todaySummary.total_credit,
      total_payment: todaySummary.total_payment,
      transaction_count: todaySummary.transaction_count,
    },
    recent_transactions: recentTransactions,
    customers_preview: customers.slice(0, 6),
    ai_mode: process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '' ? 'gemini' : 'local-fallback',
  };
}
