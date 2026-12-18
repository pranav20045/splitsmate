import {
  buildSplits,
  calculateEqualSplit,
  validateExactSplit,
} from '../../services/split.service.js';

describe('split.service', () => {
  describe('calculateEqualSplit', () => {
    it('splits divisible amount evenly', () => {
      const result = calculateEqualSplit(120000, ['u1', 'u2', 'u3']);
      expect(result).toEqual([
        { user: 'u1', share: 40000 },
        { user: 'u2', share: 40000 },
        { user: 'u3', share: 40000 },
      ]);
    });

    it('distributes remainder paise one by one to first participants', () => {
      const result = calculateEqualSplit(10000, ['u1', 'u2', 'u3']);
      expect(result).toEqual([
        { user: 'u1', share: 3334 },
        { user: 'u2', share: 3333 },
        { user: 'u3', share: 3333 },
      ]);
      const sum = result.reduce((acc, s) => acc + s.share, 0);
      expect(sum).toBe(10000);
    });

    it('handles a single participant', () => {
      const result = calculateEqualSplit(5500, ['u1']);
      expect(result).toEqual([{ user: 'u1', share: 5500 }]);
    });

    it('throws 400 on duplicate participants', () => {
      expect(() => calculateEqualSplit(1000, ['u1', 'u1'])).toThrow(
        'Duplicate participants are not allowed'
      );
    });

    it('throws 400 on non-integer or non-positive amount', () => {
      expect(() => calculateEqualSplit(10.5, ['u1'])).toThrow();
      expect(() => calculateEqualSplit(0, ['u1'])).toThrow();
    });
  });

  describe('validateExactSplit', () => {
    it('accepts exact splits summing to total amount', () => {
      const result = validateExactSplit(10000, [
        { user: 'u1', share: 6000 },
        { user: 'u2', share: 4000 },
      ]);
      expect(result).toEqual([
        { user: 'u1', share: 6000 },
        { user: 'u2', share: 4000 },
      ]);
    });

    it('throws 400 when exact splits do not sum to total amount', () => {
      expect(() =>
        validateExactSplit(10000, [
          { user: 'u1', share: 6000 },
          { user: 'u2', share: 3000 },
        ])
      ).toThrow('Exact splits must sum to the total amount');
    });

    it('throws 400 on negative share', () => {
      expect(() =>
        validateExactSplit(10000, [
          { user: 'u1', share: 11000 },
          { user: 'u2', share: -1000 },
        ])
      ).toThrow();
    });
  });

  describe('buildSplits', () => {
    it('dispatches equal and exact split modes', () => {
      const equal = buildSplits({
        amount: 500,
        splitType: 'equal',
        participants: ['u1', 'u2'],
      });
      expect(equal).toEqual([
        { user: 'u1', share: 250 },
        { user: 'u2', share: 250 },
      ]);

      const exact = buildSplits({
        amount: 500,
        splitType: 'exact',
        splits: [
          { user: 'u1', share: 100 },
          { user: 'u2', share: 400 },
        ],
      });
      expect(exact).toEqual([
        { user: 'u1', share: 100 },
        { user: 'u2', share: 400 },
      ]);
    });
  });
});
