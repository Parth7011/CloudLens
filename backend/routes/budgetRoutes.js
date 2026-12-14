import { Router } from 'express';
import { getBudgets, getBudgetById, createBudget, updateBudget, deleteBudget } from '../controllers/budgetController.js';

const router = Router();

router.get('/', getBudgets);
router.post('/', createBudget);
router.get('/:id', getBudgetById);
router.patch('/:id', updateBudget);
router.delete('/:id', deleteBudget);

export default router;
