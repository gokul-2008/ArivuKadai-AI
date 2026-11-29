import { Router } from 'express';
import { postVoiceParse } from '../controllers/voiceController.js';

const router = Router();

router.post('/parse', postVoiceParse);

export default router;
