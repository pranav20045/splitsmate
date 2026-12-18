import {
  createSettlement,
  getGroupBalances,
  listGroupSettlements,
} from '../services/settlement.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const balances = asyncHandler(async (req, res) => {
  const result = await getGroupBalances(req.group);
  res.status(200).json({ success: true, data: result });
});

export const create = asyncHandler(async (req, res) => {
  const settlement = await createSettlement({
    group: req.group,
    payload: req.body,
  });
  res.status(201).json({ success: true, data: { settlement } });
});

export const list = asyncHandler(async (req, res) => {
  const settlements = await listGroupSettlements(req.group._id);
  res.status(200).json({ success: true, data: { settlements } });
});
