import { Router } from 'express';
import {
  createExpense,
  getExpenseById,
  getMonthlySummary,
  listExpenses,
  updateExpenseStatus,
} from '../controllers/expenseController';

const router = Router();

router.get('/', listExpenses);
router.get('/summary', getMonthlySummary);
router.get('/:id', getExpenseById);
router.post('/', createExpense);
router.patch('/:id/status', updateExpenseStatus);

export default router;
