import { Router } from 'express';
import { getSummaryToday } from '../controllers/dashboardController.js';

const router = Router();

router.get('/today', getSummaryToday);

export default router;
