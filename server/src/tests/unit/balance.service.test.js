import { calculateNetBalances, simplifyDebts } from '../../services/balance.service.js';

describe('balance.service', () => {
  describe('calculateNetBalances', () => {
    it('calculates net balances for a single expense and sums to zero', () => {
      const balances = calculateNetBalances(
        ['aman', 'riya', 'kabir'],
        [
          {
            amount: 120000,
            paidBy: 'aman',
            splits: [
              { user: 'aman', share: 40000 },
              { user: 'riya', share: 40000 },
              { user: 'kabir', share: 40000 },
            ],
          },
        ],
        []
      );

      expect(balances).toEqual({
        aman: 80000,
        riya: -40000,
        kabir: -40000,
      });

      const sum = Object.values(balances).reduce((a, b) => a + b, 0);
      expect(sum).toBe(0);
    });

    it('calculates net balances across multiple expenses and settlements', () => {
      const balances = calculateNetBalances(
        ['aman', 'riya', 'kabir'],
        [
          {
            amount: 120000,
            paidBy: 'aman',
            splits: [
              { user: 'aman', share: 40000 },
              { user: 'riya', share: 40000 },
              { user: 'kabir', share: 40000 },
            ],
          },
          {
            amount: 30000,
            paidBy: 'riya',
            splits: [
              { user: 'aman', share: 15000 },
              { user: 'riya', share: 15000 },
            ],
          },
        ],
        [{ from: 'riya', to: 'aman', amount: 25000 }]
      );

      // aman: +120000 - 40000 - 15000 - 25000 = +40000
      // riya: +30000 - 40000 - 15000 + 25000 = 0
      // kabir: -40000
      expect(balances).toEqual({
        aman: 40000,
        riya: 0,
        kabir: -40000,
      });

      const sum = Object.values(balances).reduce((a, b) => a + b, 0);
      expect(sum).toBe(0);
    });
  });

  describe('simplifyDebts', () => {
    it('simplifies 2-person debt', () => {
      const suggestions = simplifyDebts({ aman: 50000, riya: -50000 });
      expect(suggestions).toEqual([{ from: 'riya', to: 'aman', amount: 50000 }]);
    });

    it('simplifies 3-person chain into minimal transactions', () => {
      const suggestions = simplifyDebts({
        aman: 60000,
        riya: -40000,
        kabir: -20000,
      });
      expect(suggestions).toEqual([
        { from: 'riya', to: 'aman', amount: 40000 },
        { from: 'kabir', to: 'aman', amount: 20000 },
      ]);
    });

    it('returns empty array when all balances are settled', () => {
      const suggestions = simplifyDebts({ aman: 0, riya: 0, kabir: 0 });
      expect(suggestions).toEqual([]);
    });
  });
});
