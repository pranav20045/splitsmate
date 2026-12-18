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
        participants: [{ user: aman.user._id }, { user: outsider.user._id }],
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
        participants: [
          { user: aman.user._id, value: 5000 },
          { user: riya.user._id, value: 4000 },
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
        participants: [{ user: aman.user._id }, { user: riya.user._id }],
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
        participants: [{ user: aman.user._id }, { user: riya.user._id }],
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

  it('supports percentage, shares, and selective participants (including payer outside list)', async () => {
    const aman = await registerUser('Aman', 'aman2@example.com');
    const riya = await registerUser('Riya', 'riya2@example.com');
    const kabir = await registerUser('Kabir', 'kabir2@example.com');

    const groupRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ name: 'Trip' });
    const groupId = groupRes.body.data.group._id;

    await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ email: 'riya2@example.com' });

    await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ email: 'kabir2@example.com' });

    // Percentage split: Aman pays 10000 paise, split 60%/40% between Riya & Kabir (payer excluded)
    const pctRes = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Cab for Riya & Kabir',
        amount: 10000,
        paidBy: aman.user._id,
        splitType: 'percentage',
        participants: [
          { user: riya.user._id, value: 6000 },
          { user: kabir.user._id, value: 4000 },
        ],
      });
    expect(pctRes.status).toBe(201);
    expect(pctRes.body.data.expense.splits).toHaveLength(2);
    expect(pctRes.body.data.expense.splits[0].value).toBe(6000);
    expect(pctRes.body.data.expense.splits[0].share).toBe(6000);
    expect(pctRes.body.data.expense.splits[1].value).toBe(4000);
    expect(pctRes.body.data.expense.splits[1].share).toBe(4000);

    // Shares split: Riya pays 100 paise, split 1:1:1 among all 3
    const sharesRes = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${riya.token}`)
      .send({
        description: 'Tea',
        amount: 100,
        paidBy: riya.user._id,
        splitType: 'shares',
        participants: [
          { user: aman.user._id, value: 1 },
          { user: riya.user._id, value: 1 },
          { user: kabir.user._id, value: 1 },
        ],
      });
    expect(sharesRes.status).toBe(201);
    expect(sharesRes.body.data.expense.splits.map((s) => s.share)).toEqual([34, 33, 33]);

    // Verify net balances sum to 0
    const balRes = await request(app)
      .get(`/api/groups/${groupId}/balances`)
      .set('Authorization', `Bearer ${aman.token}`);
    expect(balRes.status).toBe(200);
    const totalNet = balRes.body.data.balances.reduce((acc, b) => acc + b.netBalance, 0);
    expect(totalNet).toBe(0);

    // Invalid percentage sum -> 400 with field error
    const badPct = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Bad Pct',
        amount: 1000,
        paidBy: aman.user._id,
        splitType: 'percentage',
        participants: [
          { user: aman.user._id, value: 5000 },
          { user: riya.user._id, value: 4000 },
        ],
      });
    expect(badPct.status).toBe(400);
    expect(badPct.body.errors[0].field).toBe('participants');

    // Zero share weight -> 400 with field error
    const badShares = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Bad Shares',
        amount: 1000,
        paidBy: aman.user._id,
        splitType: 'shares',
        participants: [
          { user: aman.user._id, value: 2 },
          { user: riya.user._id, value: 0 },
        ],
      });
    expect(badShares.status).toBe(400);
    expect(badShares.body.errors[0].field).toBe('participants');

    // Duplicate participants -> 400
    const dupParticipants = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({
        description: 'Duplicate',
        amount: 1000,
        paidBy: aman.user._id,
        splitType: 'equal',
        participants: [{ user: aman.user._id }, { user: aman.user._id }],
      });
    expect(dupParticipants.status).toBe(400);
  });
});
