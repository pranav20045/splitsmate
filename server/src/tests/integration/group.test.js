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

describe('Groups API', () => {
  it('creates a group, adds a member, and blocks non-members', async () => {
    const aman = await registerUser('Aman', 'aman@example.com');
    const riya = await registerUser('Riya', 'riya@example.com');
    const outsider = await registerUser('Outsider', 'outsider@example.com');

    const createRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ name: 'Flat 402' });

    expect(createRes.status).toBe(201);
    const groupId = createRes.body.data.group._id;

    const addRes = await request(app)
      .post(`/api/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${aman.token}`)
      .send({ email: 'riya@example.com' });

    expect(addRes.status).toBe(200);
    expect(addRes.body.data.group.members).toHaveLength(2);

    const outsiderRes = await request(app)
      .get(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${outsider.token}`);

    expect(outsiderRes.status).toBe(403);

    const nonCreatorDelete = await request(app)
      .delete(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${riya.token}`);

    expect(nonCreatorDelete.status).toBe(403);

    const creatorDelete = await request(app)
      .delete(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${aman.token}`);

    expect(creatorDelete.status).toBe(200);
  });
});
