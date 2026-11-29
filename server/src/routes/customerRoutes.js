import { Router } from 'express';
import {
  getBalance,
  getCustomer,
  getCustomers,
  getCustomerTransactions,
  postCustomer,
} from '../controllers/customerController.js';

const router = Router();

router.get('/', getCustomers);
router.post('/', postCustomer);
router.get('/:id', getCustomer);
router.get('/:id/transactions', getCustomerTransactions);
router.get('/:id/balance', getBalance);

export default router;
