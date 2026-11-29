import { getDashboardData, getTodaySummary } from '../services/dashboardService.js';
import { seedDemoData } from '../database/seed.js';

export function getDashboard(req, res, next) {
  try {
    const data = getDashboardData();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export function getSummaryToday(req, res, next) {
  try {
    const summary = getTodaySummary(req.query.date);
    res.json(summary);
  } catch (err) {
    next(err);
  }
}

export function postDemoSeed(req, res, next) {
  try {
    const result = seedDemoData({ force: Boolean(req.body?.force) });
    res.status(result.seeded ? 201 : 200).json(result);
  } catch (err) {
    next(err);
  }
}
