import {
  addMemberByEmail,
  createGroup,
  deleteGroup,
  getGroupDetail,
  listUserGroups,
} from '../services/group.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const group = await createGroup({ name: req.body.name, userId: req.user._id });
  res.status(201).json({ success: true, data: { group } });
});

export const list = asyncHandler(async (req, res) => {
  const groups = await listUserGroups(req.user._id);
  res.status(200).json({ success: true, data: { groups } });
});

export const getById = asyncHandler(async (req, res) => {
  const group = await getGroupDetail(req.group);
  res.status(200).json({ success: true, data: { group } });
});

export const addMember = asyncHandler(async (req, res) => {
  const group = await addMemberByEmail({ group: req.group, email: req.body.email });
  res.status(200).json({ success: true, data: { group } });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteGroup({ group: req.group, userId: req.user._id });
  res.status(200).json({ success: true, data: { message: 'Group deleted' } });
});
