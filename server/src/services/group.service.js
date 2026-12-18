import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { Settlement } from '../models/Settlement.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Creates a new group with the creator as the initial member.
 */
export const createGroup = async ({ name, userId }) => {
  const group = await Group.create({
    name,
    members: [userId],
    createdBy: userId,
  });

  return group.populate('members', 'name email');
};

/**
 * Lists all groups the user belongs to, sorted newest first.
 */
export const listUserGroups = async (userId) =>
  Group.find({ members: userId })
    .populate('members', 'name email')
    .sort({ createdAt: -1 });

/**
 * Returns a group with populated members.
 */
export const getGroupDetail = async (group) => group.populate('members', 'name email');

/**
 * Adds a registered user to a group by email.
 */
export const addMemberByEmail = async ({ group, email }) => {
  const userToAdd = await User.findOne({ email }).select('name email');
  if (!userToAdd) {
    throw new ApiError(404, 'No registered user found with that email', [
      { field: 'email', message: 'User not found' },
    ]);
  }

  const alreadyMember = group.members.some(
    (memberId) => memberId.toString() === userToAdd._id.toString()
  );
  if (alreadyMember) {
    throw new ApiError(409, 'User is already a member of this group', [
      { field: 'email', message: 'User is already a member' },
    ]);
  }

  group.members.push(userToAdd._id);
  await group.save();

  return group.populate('members', 'name email');
};

/**
 * Deletes a group and its associated expenses and settlements (creator only).
 */
export const deleteGroup = async ({ group, userId }) => {
  if (group.createdBy.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the group creator can delete this group');
  }

  await Promise.all([
    Expense.deleteMany({ group: group._id }),
    Settlement.deleteMany({ group: group._id }),
    Group.deleteOne({ _id: group._id }),
  ]);
};
