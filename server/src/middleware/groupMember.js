import mongoose from 'mongoose';
import { Group } from '../models/Group.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Ensures the group exists and the authenticated user is a member.
 * Attaches the loaded group document to req.group.
 */
export const requireGroupMember = asyncHandler(async (req, _res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid group ID');
  }

  const group = await Group.findById(id);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const userId = req.user._id.toString();
  const isMember = group.members.some((memberId) => memberId.toString() === userId);
  if (!isMember) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  req.group = group;
  next();
});
