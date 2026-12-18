import request from 'supertest';
import app from '../../app.js';
import { setupTestDB } from './setup.js';

setupTestDB();

describe('Auth API', () => {
  const userPayload = {
    name: 'Aman Sharma',
    email: 'aman@example.com',
    password: 'password123',
  };

  it('registers a new user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('aman@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.token).toBeTruthy();
  });

  it('returns 409 when registering a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 on login with wrong password', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/login').send({
      email: 'aman@example.com',
      password: 'wrongpassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns current user on GET /api/auth/me with valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send(userPayload);
    const token = reg.body.data.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('aman@example.com');
  });

  it('returns 401 on GET /api/auth/me without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
