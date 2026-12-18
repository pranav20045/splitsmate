const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise as Indian Rupees (e.g. 120050 -> "₹1,200.50").
 * @param {number} paise
 * @returns {string}
 */
export const formatPaise = (paise) => {
  const value = Number.isFinite(paise) ? paise : 0;
  return inrFormatter.format(value / 100);
};

/**
 * Converts a rupee amount (number or string) to integer paise.
 * Returns NaN for invalid or negative inputs.
 * @param {string | number} rupees
 * @returns {number}
 */
export const rupeesToPaise = (rupees) => {
  if (rupees === '' || rupees === null || rupees === undefined) {
    return NaN;
  }
  const num = Number(rupees);
  if (!Number.isFinite(num) || num < 0) {
    return NaN;
  }
  return Math.round(num * 100);
};

/**
 * Converts integer paise to a decimal string for form inputs.
 * @param {number} paise
 * @returns {string}
 */
export const paiseToRupeesInput = (paise) => {
  if (!Number.isFinite(paise)) return '';
  return (paise / 100).toFixed(2);
};

/**
 * Converts a percentage string/number (up to 2 decimals) to integer basis points (50.00% -> 5000).
 * Returns NaN for invalid or negative inputs.
 * @param {string | number} percent
 * @returns {number}
 */
export const percentToBasisPoints = (percent) => {
  if (percent === '' || percent === null || percent === undefined) {
    return NaN;
  }
  const num = Number(percent);
  if (!Number.isFinite(num) || num < 0) {
    return NaN;
  }
  return Math.round(num * 100);
};

/**
 * Converts integer basis points to a percentage string for form inputs (5000 -> "50.00").
 * @param {number} bps
 * @returns {string}
 */
export const basisPointsToPercentInput = (bps) => {
  if (!Number.isFinite(bps)) return '';
  return (bps / 100).toFixed(2);
};
