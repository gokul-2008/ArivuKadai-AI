import { processVoiceInput } from '../services/voiceCommandService.js';

export async function postVoiceParse(req, res, next) {
  try {
    const result = await processVoiceInput(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
}
