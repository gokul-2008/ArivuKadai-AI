import { Router } from 'express';
import { getTransactions, postTransaction } from '../controllers/transactionController.js';

const router = Router();

router.get('/', getTransactions);
router.post('/', postTransaction);

export default router;
