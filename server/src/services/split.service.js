import { ApiError } from '../utils/ApiError.js';

const PERCENTAGE_TOTAL_BPS = 10000;

/**
 * Normalizes participant entries into `{ user: string, value?: number }`.
 * Supports both `{ user, value }` objects and plain user ID strings (for equal split).
 *
 * @param {Array<string | { user: any, value?: number }>} participants
 * @returns {Array<{ user: string, value: number | undefined }>}
 */
const normalizeParticipants = (participants) => {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'At least one participant is required', [
      { field: 'participants', message: 'At least one participant is required' },
    ]);
  }

  const seen = new Set();
  return participants.map((entry) => {
    const isObj = entry !== null && typeof entry === 'object' && 'user' in entry;
    const rawUser = isObj ? entry.user : entry;
    if (!rawUser) {
      throw new ApiError(400, 'Invalid participant user ID', [
        { field: 'participants', message: 'Participant user ID is required' },
      ]);
    }
    const userId = rawUser.toString();
    if (seen.has(userId)) {
      throw new ApiError(400, 'Duplicate participants are not allowed', [
        { field: 'participants', message: 'Duplicate participants are not allowed' },
      ]);
    }
    seen.add(userId);
    return {
      user: userId,
      value: isObj ? entry.value : undefined,
    };
  });
};

const assertPositiveIntAmount = (amount) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new ApiError(400, 'Amount must be a positive integer in paise', [
      { field: 'amount', message: 'Amount must be a positive integer in paise' },
    ]);
  }
};

/**
 * Distributes `amount` across weighted participants using the largest remainder
 * method with exact integer (BigInt) arithmetic. Ties are broken by participant order.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<{ user: string, value: number }>} entries
 * @param {number} totalWeight
 * @returns {Array<{ user: string, value: number, share: number }>}
 */
const distributeByLargestRemainder = (amount, entries, totalWeight) => {
  const totalAmountBig = BigInt(amount);
  const totalWeightBig = BigInt(totalWeight);

  let floorSum = 0n;
  const rows = entries.map((entry, index) => {
    const numerator = totalAmountBig * BigInt(entry.value);
    const baseShare = numerator / totalWeightBig;
    const remainder = numerator % totalWeightBig;
    floorSum += baseShare;
    return {
      index,
      user: entry.user,
      value: entry.value,
      share: Number(baseShare),
      remainder,
    };
  });

  const leftover = Number(totalAmountBig - floorSum);
  if (leftover > 0) {
    const ranked = [...rows].sort((a, b) => {
      if (b.remainder > a.remainder) return 1;
      if (b.remainder < a.remainder) return -1;
      return a.index - b.index;
    });
    for (let i = 0; i < leftover; i += 1) {
      rows[ranked[i].index].share += 1;
    }
  }

  return rows.map(({ user, value, share }) => ({ user, value, share }));
};

/**
 * Calculates equal split shares in integer paise.
 * Remainder paise are distributed one by one to the first participants.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<string | { user: string, value?: number }>} participants
 * @returns {Array<{ user: string, value: number | null, share: number }>}
 */
export const calculateEqualSplit = (amount, participants) => {
  assertPositiveIntAmount(amount);
  const normalized = normalizeParticipants(participants);

  const count = normalized.length;
  const baseShare = Math.floor(amount / count);
  const remainder = amount % count;

  return normalized.map((entry, index) => ({
    user: entry.user,
    value: Number.isInteger(entry.value) ? entry.value : null,
    share: baseShare + (index < remainder ? 1 : 0),
  }));
};

/**
 * Validates and normalizes exact split shares in integer paise.
 * Accepts `{ user, value }` or legacy `{ user, share }` entries.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<{ user: string, value?: number, share?: number }>} participants
 * @returns {Array<{ user: string, value: number, share: number }>}
 */
export const validateExactSplit = (amount, participants) => {
  assertPositiveIntAmount(amount);
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'At least one participant is required', [
      { field: 'participants', message: 'At least one participant is required' },
    ]);
  }

  const seen = new Set();
  const normalized = participants.map((entry) => {
    const userId = entry.user.toString();
    if (seen.has(userId)) {
      throw new ApiError(400, 'Duplicate participants are not allowed', [
        { field: 'participants', message: 'Duplicate participants are not allowed' },
      ]);
    }
    seen.add(userId);

    const exactVal = entry.value !== undefined ? entry.value : entry.share;
    if (!Number.isInteger(exactVal) || exactVal < 0) {
      throw new ApiError(400, 'Each exact split value must be a non-negative integer in paise', [
        { field: 'participants', message: 'Each exact split value must be a non-negative integer in paise' },
      ]);
    }

    return { user: userId, value: exactVal, share: exactVal };
  });

  const total = normalized.reduce((sum, entry) => sum + entry.share, 0);
  if (total !== amount) {
    throw new ApiError(400, 'Exact splits must sum to the total amount', [
      { field: 'participants', message: `Expected sum ${amount}, got ${total}` },
    ]);
  }

  return normalized;
};

/**
 * Calculates percentage split shares in integer paise.
 * Participant values are in basis points (e.g., 50.00% = 5000) and must sum to 10000.
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<{ user: string, value: number }>} participants
 * @returns {Array<{ user: string, value: number, share: number }>}
 */
export const calculatePercentageSplit = (amount, participants) => {
  assertPositiveIntAmount(amount);
  const normalized = normalizeParticipants(participants);

  let totalBps = 0;
  for (const entry of normalized) {
    if (!Number.isInteger(entry.value) || entry.value < 0) {
      throw new ApiError(400, 'Each percentage value must be a non-negative integer in basis points', [
        { field: 'participants', message: 'Percentage value must be a non-negative integer in basis points' },
      ]);
    }
    totalBps += entry.value;
  }

  if (totalBps !== PERCENTAGE_TOTAL_BPS) {
    throw new ApiError(400, 'Percentage splits must sum to 10000 basis points (100%)', [
      { field: 'participants', message: `Expected sum 10000, got ${totalBps}` },
    ]);
  }

  return distributeByLargestRemainder(amount, normalized, PERCENTAGE_TOTAL_BPS);
};

/**
 * Calculates shares-based split in integer paise.
 * Participant values are positive integer weights (e.g., 2, 1, 1).
 *
 * @param {number} amount - Total amount in integer paise (> 0)
 * @param {Array<{ user: string, value: number }>} participants
 * @returns {Array<{ user: string, value: number, share: number }>}
 */
export const calculateSharesSplit = (amount, participants) => {
  assertPositiveIntAmount(amount);
  const normalized = normalizeParticipants(participants);

  let totalWeight = 0;
  for (const entry of normalized) {
    if (!Number.isInteger(entry.value) || entry.value <= 0) {
      throw new ApiError(400, 'Each share weight must be a positive integer', [
        { field: 'participants', message: 'Share weight must be a positive integer' },
      ]);
    }
    totalWeight += entry.value;
  }

  return distributeByLargestRemainder(amount, normalized, totalWeight);
};

/**
 * Computes normalized splits for equal, exact, percentage, or shares split types.
 *
 * @param {{
 *   amount: number,
 *   splitType: 'equal' | 'exact' | 'percentage' | 'shares',
 *   participants?: Array<string | { user: string, value?: number }>,
 *   splits?: Array<{ user: string, share: number }>
 * }} input
 * @returns {Array<{ user: string, value: number | null, share: number }>}
 */
export const buildSplits = ({ amount, splitType, participants, splits }) => {
  if (splitType === 'equal') {
    return calculateEqualSplit(amount, participants);
  }
  if (splitType === 'exact') {
    return validateExactSplit(amount, participants ?? splits);
  }
  if (splitType === 'percentage') {
    return calculatePercentageSplit(amount, participants);
  }
  if (splitType === 'shares') {
    return calculateSharesSplit(amount, participants);
  }
  throw new ApiError(400, 'Split type must be equal, exact, percentage, or shares');
};
