import request from 'supertest';
import app from '../../app.js';
import { setupTestDB } from './setup.js';

setupTestDB();

const registerUser = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return res.body.data;
};

describe('Expenses, Balances & Settlements API', () => {
  it('validates participants, exact splits, edit permissions, and full settle flow', async () => {
    const aman = await registerUser('Aman', 'aman@example.com');
    const riya = await registerUser('Riya', 'riya@example.com');
    const outsider = await registerUser('Outsider', 'outsider@example.com');

    const groupRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ name: 'Flat 402' });
    const groupId = groupRes.body.data.group._id;

    await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ email: 'riya@example.com' });

    // Non-member participant -> 400
    const nonMemberExp = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Dinner',
        amount: 10000,
        paidBy: aman.user._id,
        splitType: 'equal',
        participants: [aman.user._id, outsider.user._id],
      });
    expect(nonMemberExp.status).toBe(400);

    // Exact split not summing to amount -> 400
    const badExact = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Dinner',
        amount: 10000,
        paidBy: aman.user._id,
        splitType: 'exact',
        splits: [
          { user: aman.user._id, share: 5000 },
          { user: riya.user._id, share: 4000 },
        ],
      });
    expect(badExact.status).toBe(400);

    // Valid equal expense: ₹1,200 (120000 paise) paid by Aman, split between Aman & Riya
    const validExp = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Groceries',
        amount: 120000,
        paidBy: aman.user._id,
        splitType: 'equal',
        participants: [aman.user._id, riya.user._id],
      });
    expect(validExp.status).toBe(201);
    const expenseId = validExp.body.data.expense._id;

    // Non-creator cannot edit -> 403
    const nonCreatorEdit = await request(app)
      .put(`/api/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${riya.token}`)
      .send({
        description: 'Groceries Edited',
        amount: 120000,
        paidBy: aman.user._id,
        splitType: 'equal',
        participants: [aman.user._id, riya.user._id],
      });
    expect(nonCreatorEdit.status).toBe(403);

    // Check balances -> Riya owes Aman 60000 paise
    const balBefore = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${aman.token}`);
    expect(balBefore.status).toBe(200);
    expect(balBefore.body.data.suggestions).toHaveLength(1);
    expect(balBefore.body.data.suggestions[0].amount).toBe(60000);

    // Riya settles ₹600
    const settleRes = await request(app)
      .post(`/api/groups/${groupId}/settlements`)
      .set('Authorization', `Bearer ${riya.token}`)
      .send({
        from: riya.user._id,
        to: aman.user._id,
        amount: 60000,
        note: 'UPI',
      });
    expect(settleRes.status).toBe(201);

    // Check balances -> all zero
    const balAfter = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${aman.token}`);
    expect(balAfter.status).toBe(200);
    expect(balAfter.body.data.suggestions).toHaveLength(0);
    expect(balAfter.body.data.balances.every((b) => b.netBalance === 0)).toBe(true);
  });
});
