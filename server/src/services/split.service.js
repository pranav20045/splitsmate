import { ApiError } from '../utils/ApiError.js';

/**
 * Calculates equal split shares in integer paise.
 * Remainder paise are distributed one by one to the first participants.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {string[]} participantIds - Unique participant user IDs
 * @returns {Array<{ user: string, share: number }>}
 */
export const calculateEqualSplit = (amount, participantIds) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new ApiError(400, 'Amount must be a positive integer in paise');
  }

  if (!Array.isArray(participantIds) || participantIds.length === 0) {
    throw new ApiError(400, 'At least one participant is required');
  }

  const uniqueParticipants = [...new Set(participantIds.map((id) => id.toString()))];
  if (uniqueParticipants.length !== participantIds.length) {
    throw new ApiError(400, 'Duplicate participants are not allowed');
  }

  const count = uniqueParticipants.length;
  const baseShare = Math.floor(amount / count);
  const remainder = amount % count;

  return uniqueParticipants.map((user, index) => ({
    user,
    share: baseShare + (index < remainder ? 1 : 0),
  }));
};

/**
 * Validates and normalizes exact split shares in integer paise.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<{ user: string, share: number }>} splits
 * @returns {Array<{ user: string, share: number }>}
 */
export const validateExactSplit = (amount, splits) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new ApiError(400, 'Amount must be a positive integer in paise');
  }

  if (!Array.isArray(splits) || splits.length === 0) {
    throw new ApiError(400, 'At least one split entry is required');
  }

  const seen = new Set();
  const normalized = splits.map((entry) => {
    const userId = entry.user.toString();
    if (seen.has(userId)) {
      throw new ApiError(400, 'Duplicate participants are not allowed');
    }
    seen.add(userId);

    if (!Number.isInteger(entry.share) || entry.share < 0) {
      throw new ApiError(400, 'Each split share must be a non-negative integer in paise');
    }

    return { user: userId, share: entry.share };
  });

  const total = normalized.reduce((sum, entry) => sum + entry.share, 0);
  if (total !== amount) {
    throw new ApiError(400, 'Exact splits must sum to the total amount', [
      { field: 'splits', message: `Expected sum ${amount}, got ${total}` },
    ]);
  }

  return normalized;
};

/**
 * Computes normalized splits for either equal or exact split types.
 *
 * @param {{ amount: number, splitType: 'equal' | 'exact', participants?: string[], splits?: Array<{ user: string, share: number }> }} input
 * @returns {Array<{ user: string, share: number }>}
 */
export const buildSplits = ({ amount, splitType, participants, splits }) => {
  if (splitType === 'equal') {
    return calculateEqualSplit(amount, participants);
  }
  if (splitType === 'exact') {
    return validateExactSplit(amount, splits);
  }
  throw new ApiError(400, 'Split type must be equal or exact');
};
