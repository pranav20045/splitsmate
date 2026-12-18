import { describe, expect, it } from 'vitest';
import { formatPaise, paiseToRupeesInput, rupeesToPaise } from '../utils/money.js';

describe('money utils', () => {
  it('formats paise into INR currency string', () => {
    expect(formatPaise(10050)).toBe('₹100.50');
    expect(formatPaise(120000)).toBe('₹1,200.00');
    expect(formatPaise(0)).toBe('₹0.00');
  });

  it('converts rupees to integer paise safely', () => {
    expect(rupeesToPaise('10.50')).toBe(1050);
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise('-5')).toBeNaN();
    expect(rupeesToPaise('')).toBeNaN();
  });

  it('converts paise to input string', () => {
    expect(paiseToRupeesInput(1050)).toBe('10.50');
  });
});
