import { createTransaction, listTransactions } from '../services/transactionService.js';

export function getTransactions(req, res, next) {
  try {
    const { type, date, customerId, limit } = req.query;
    const transactions = listTransactions({ type, date, customerId, limit });
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

export function postTransaction(req, res, next) {
  try {
    const result = createTransaction(req.body || {});
    const statusCode = result.duplicate ? 200 : 201;
    res.status(statusCode).json(result);
  } catch (err) {
    next(err);
  }
}
