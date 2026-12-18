import { Router } from 'express';
import { create, list, remove, update } from '../controllers/expense.controller.js';
import { protect } from '../middleware/auth.js';
import { requireGroupMember } from '../middleware/groupMember.js';
import { validate } from '../middleware/validate.js';
import {
  createExpenseSchema,
  expenseIdParamSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from '../validators/expense.schema.js';

const router = Router();

router.use(protect);

router.post('/groups/:id/expenses', validate(createExpenseSchema), requireGroupMember, create);
router.get('/groups/:id/expenses', validate(listExpensesQuerySchema), requireGroupMember, list);
router.put('/expenses/:expenseId', validate(updateExpenseSchema), update);
router.delete('/expenses/:expenseId', validate(expenseIdParamSchema), remove);

export default router;
