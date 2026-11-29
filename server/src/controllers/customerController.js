import {
  createCustomer,
  getCustomerById,
  listCustomers,
} from '../services/customerService.js';
import {
  getCustomerBalance,
  listCustomerTransactions,
} from '../services/transactionService.js';

export function getCustomers(req, res, next) {
  try {
    const { search } = req.query;
    const customers = listCustomers(search);
    res.json({ customers });
  } catch (err) {
    next(err);
  }
}

export function postCustomer(req, res, next) {
  try {
    const customer = createCustomer(req.body || {});
    res.status(201).json({ customer });
  } catch (err) {
    next(err);
  }
}

export function getCustomer(req, res, next) {
  try {
    const customer = getCustomerById(req.params.id);
    res.json({ customer });
  } catch (err) {
    next(err);
  }
}

export function getCustomerTransactions(req, res, next) {
  try {
    const data = listCustomerTransactions(req.params.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function getBalance(req, res, next) {
  try {
    const balance = getCustomerBalance(req.params.id);
    res.json(balance);
  } catch (err) {
    next(err);
  }
}
