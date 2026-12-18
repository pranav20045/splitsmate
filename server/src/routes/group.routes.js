import { Router } from 'express';
import { addMember, create, getById, list, remove } from '../controllers/group.controller.js';
import { protect } from '../middleware/auth.js';
import { requireGroupMember } from '../middleware/groupMember.js';
import { validate } from '../middleware/validate.js';
import {
  addMemberSchema,
  createGroupSchema,
  groupIdParamSchema,
} from '../validators/group.schema.js';

const router = Router();

router.use(protect);

router.post('/', validate(createGroupSchema), create);
router.get('/', list);
router.get('/:id', validate(groupIdParamSchema), requireGroupMember, getById);
router.post('/:id/members', validate(addMemberSchema), requireGroupMember, addMember);
router.delete('/:id', validate(groupIdParamSchema), requireGroupMember, remove);

export default router;
