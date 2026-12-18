import {
  buildSplits,
  calculateEqualSplit,
  calculatePercentageSplit,
  calculateSharesSplit,
  validateExactSplit,
} from '../../services/split.service.js';

describe('split.service', () => {
  describe('calculateEqualSplit', () => {
    it('splits divisible amount evenly', () => {
      const result = calculateEqualSplit(120000, ['u1', 'u2', 'u3']);
      expect(result).toEqual([
        { user: 'u1', value: null, share: 40000 },
        { user: 'u2', value: null, share: 40000 },
        { user: 'u3', value: null, share: 40000 },
      ]);
    });

    it('distributes remainder paise one by one to first participants', () => {
      const result = calculateEqualSplit(10000, ['u1', 'u2', 'u3']);
      expect(result).toEqual([
        { user: 'u1', value: null, share: 3334 },
        { user: 'u2', value: null, share: 3333 },
        { user: 'u3', value: null, share: 3333 },
      ]);
      expect(result.reduce((acc, s) => acc + s.share, 0)).toBe(10000);
    });

    it('handles a single participant', () => {
      const result = calculateEqualSplit(5500, [{ user: 'u1' }]);
      expect(result).toEqual([{ user: 'u1', value: null, share: 5500 }]);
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
        { user: 'u1', value: 6000 },
        { user: 'u2', value: 4000 },
      ]);
      expect(result).toEqual([
        { user: 'u1', value: 6000, share: 6000 },
        { user: 'u2', value: 4000, share: 4000 },
      ]);
    });

    it('throws 400 when exact splits do not sum to total amount', () => {
      expect(() =>
        validateExactSplit(10000, [
          { user: 'u1', value: 6000 },
          { user: 'u2', value: 3000 },
        ])
      ).toThrow('Exact splits must sum to the total amount');
    });

    it('throws 400 on negative share', () => {
      expect(() =>
        validateExactSplit(10000, [
          { user: 'u1', value: 11000 },
          { user: 'u2', value: -1000 },
        ])
      ).toThrow();
    });
  });

  describe('calculatePercentageSplit', () => {
    it('splits 50/30/20 accurately', () => {
      const result = calculatePercentageSplit(10000, [
        { user: 'u1', value: 5000 },
        { user: 'u2', value: 3000 },
        { user: 'u3', value: 2000 },
      ]);
      expect(result).toEqual([
        { user: 'u1', value: 5000, share: 5000 },
        { user: 'u2', value: 3000, share: 3000 },
        { user: 'u3', value: 2000, share: 2000 },
      ]);
    });

    it('splits 33.33/33.33/33.34 using largest remainder method', () => {
      const result = calculatePercentageSplit(100, [
        { user: 'u1', value: 3333 },
        { user: 'u2', value: 3333 },
        { user: 'u3', value: 3334 },
      ]);
      expect(result).toEqual([
        { user: 'u1', value: 3333, share: 33 },
        { user: 'u2', value: 3333, share: 33 },
        { user: 'u3', value: 3334, share: 34 },
      ]);
      expect(result.reduce((s, r) => s + r.share, 0)).toBe(100);
    });

    it('rejects percentage sum not equal to 10000', () => {
      expect(() =>
        calculatePercentageSplit(10000, [
          { user: 'u1', value: 5000 },
          { user: 'u2', value: 4000 },
        ])
      ).toThrow('Percentage splits must sum to 10000 basis points (100%)');
    });

    it('rejects negative percentage', () => {
      expect(() =>
        calculatePercentageSplit(10000, [
          { user: 'u1', value: 11000 },
          { user: 'u2', value: -1000 },
        ])
      ).toThrow();
    });
  });

  describe('calculateSharesSplit', () => {
    it('splits 2:1:1 evenly', () => {
      const result = calculateSharesSplit(10000, [
        { user: 'u1', value: 2 },
        { user: 'u2', value: 1 },
        { user: 'u3', value: 1 },
      ]);
      expect(result).toEqual([
        { user: 'u1', value: 2, share: 5000 },
        { user: 'u2', value: 1, share: 2500 },
        { user: 'u3', value: 1, share: 2500 },
      ]);
    });

    it('splits 1:1:1 with leftover paise breaking ties by participant order', () => {
      const result = calculateSharesSplit(100, [
        { user: 'u1', value: 1 },
        { user: 'u2', value: 1 },
        { user: 'u3', value: 1 },
      ]);
      expect(result).toEqual([
        { user: 'u1', value: 1, share: 34 },
        { user: 'u2', value: 1, share: 33 },
        { user: 'u3', value: 1, share: 33 },
      ]);
      expect(result.reduce((s, r) => s + r.share, 0)).toBe(100);
    });

    it('rejects zero or negative share weights', () => {
      expect(() =>
        calculateSharesSplit(1000, [
          { user: 'u1', value: 2 },
          { user: 'u2', value: 0 },
        ])
      ).toThrow('Each share weight must be a positive integer');

      expect(() =>
        calculateSharesSplit(1000, [
          { user: 'u1', value: 2 },
          { user: 'u2', value: -1 },
        ])
      ).toThrow('Each share weight must be a positive integer');
    });
  });

  describe('selective participants & invariants', () => {
    it('supports subset of 3 of 5 members and single participant', () => {
      const subset = buildSplits({
        amount: 9000,
        splitType: 'shares',
        participants: [
          { user: 'u2', value: 1 },
          { user: 'u4', value: 2 },
          { user: 'u5', value: 3 },
        ],
      });
      expect(subset).toHaveLength(3);
      expect(subset.map((s) => s.user)).toEqual(['u2', 'u4', 'u5']);
      expect(subset.reduce((s, r) => s + r.share, 0)).toBe(9000);

      const single = buildSplits({
        amount: 4501,
        splitType: 'percentage',
        participants: [{ user: 'u3', value: 10000 }],
      });
      expect(single).toEqual([{ user: 'u3', value: 10000, share: 4501 }]);
    });

    it('rejects duplicate participants across split types', () => {
      expect(() =>
        buildSplits({
          amount: 1000,
          splitType: 'percentage',
          participants: [
            { user: 'u1', value: 5000 },
            { user: 'u1', value: 5000 },
          ],
        })
      ).toThrow('Duplicate participants are not allowed');
    });

    it('maintains sum(share) === amount across 100 random inputs for equal, percentage, and shares', () => {
      let seed = 42;
      const randInt = (min, max) => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return min + (seed % (max - min + 1));
      };

      for (let i = 0; i < 100; i += 1) {
        const amount = randInt(1, 500000);
        const count = randInt(1, 8);
        const users = Array.from({ length: count }, (_, idx) => `u${idx}`);

        const eq = buildSplits({
          amount,
          splitType: 'equal',
          participants: users.map((u) => ({ user: u })),
        });
        expect(eq.reduce((s, r) => s + r.share, 0)).toBe(amount);

        const shareParticipants = users.map((u) => ({ user: u, value: randInt(1, 25) }));
        const sh = buildSplits({ amount, splitType: 'shares', participants: shareParticipants });
        expect(sh.reduce((s, r) => s + r.share, 0)).toBe(amount);

        let remainingBps = 10000;
        const pctParticipants = users.map((u, idx) => {
          if (idx === users.length - 1) {
            return { user: u, value: remainingBps };
          }
          const val = randInt(0, remainingBps);
          remainingBps -= val;
          return { user: u, value: val };
        });
        const pct = buildSplits({
          amount,
          splitType: 'percentage',
          participants: pctParticipants,
        });
        expect(pct.reduce((s, r) => s + r.share, 0)).toBe(amount);
      }
    });
  });
});
