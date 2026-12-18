import { Router } from 'express';
import { balances, create, list } from '../controllers/settlement.controller.js';
import { protect } from '../middleware/auth.js';
import { requireGroupMember } from '../middleware/groupMember.js';
import { validate } from '../middleware/validate.js';
import { createSettlementSchema } from '../validators/expense.schema.js';
import { groupIdParamSchema } from '../validators/group.schema.js';

const router = Router();

router.use(protect);

router.get('/groups/:id/balances', validate(groupIdParamSchema), requireGroupMember, balances);
router.post(
  '/groups/:id/settlements',
  validate(createSettlementSchema),
  requireGroupMember,
  create
);
router.get('/groups/:id/settlements', validate(groupIdParamSchema), requireGroupMember, list);

export default router;
