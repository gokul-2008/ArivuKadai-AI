import { Router } from 'express';
import { getDashboard, postDemoSeed } from '../controllers/dashboardController.js';

const router = Router();

router.get('/', getDashboard);
router.post('/seed', postDemoSeed);

export default router;
