import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';

const sample = { name: 'Example User', email: 'user@example.com' };
const missing = '/api/users/00000000-0000-4000-8000-000000000001';

describe('users API', () => {
  let http: ReturnType<typeof request>;

  beforeEach(() => {
    http = request(createApp({ log: vi.fn() }));
  });

  it('creates a user and retrieves it via Location', async () => {
    const created = await http.post('/api/users').send(sample).expect(201);
    expect(created.body).toEqual({
      success: true,
      data: {
        ...sample,
        id: expect.any(String),
        createdAt: expect.any(String),
      },
    });
    await http.get(created.headers.location).expect(200, created.body);
  });

  it('lists users asynchronously with an optional limit', async () => {
    await http.get('/api/users').expect(200, { success: true, data: [] });
    const first = await http.post('/api/users').send(sample).expect(201);
    await http
      .post('/api/users')
      .send({ ...sample, email: 'second@example.com' })
      .expect(201);
    await http
      .get('/api/users?limit=1')
      .expect(200, { success: true, data: [first.body.data] });
    const all = await http.get('/api/users').expect(200);
    expect(all.body.data).toHaveLength(2);
  });

  it('updates only supplied fields and preserves identity', async () => {
    const created = await http.post('/api/users').send(sample).expect(201);
    const updated = await http
      .patch(created.headers.location)
      .send({ name: ' Updated ' })
      .expect(200);
    expect(updated.body.data).toEqual({
      ...created.body.data,
      name: 'Updated',
    });
  });

  it('rejects case-insensitive duplicates on create and update without mutating users', async () => {
    await http.post('/api/users').send(sample).expect(201);
    const duplicate = await http
      .post('/api/users')
      .send({ ...sample, email: 'USER@example.com' })
      .expect(409);
    expect(duplicate.body.error.code).toBe('EMAIL_CONFLICT');
    const second = await http
      .post('/api/users')
      .send({ ...sample, email: 'second@example.com' })
      .expect(201);
    await http
      .patch(second.headers.location)
      .send({ email: sample.email })
      .expect(409);
    await http.get(second.headers.location).expect(200, second.body);
  });

  it('releases an email after deletion and sends an empty 204', async () => {
    const created = await http.post('/api/users').send(sample).expect(201);
    await http.delete(created.headers.location).expect(204, '');
    await http.get(created.headers.location).expect(404);
    await http.post('/api/users').send(sample).expect(201);
  });

  it('returns resource 404 for missing users on reads, updates and deletes', async () => {
    const read = await http.get(missing).expect(404);
    const update = await http
      .patch(missing)
      .send({ name: 'Example' })
      .expect(404);
    const remove = await http.delete(missing).expect(404);
    for (const result of [read, update, remove])
      expect(result.body.error.code).toBe('USER_NOT_FOUND');
  });

  it.each([
    [{}, 'body.name'],
    [{ ...sample, email: 'invalid' }, 'body.email'],
    [{ ...sample, unexpected: true }, 'body'],
    [{ ...sample, name: 'x'.repeat(81) }, 'body.name'],
    [[], 'body'],
  ])('rejects an invalid create payload %#', async (body, field) => {
    const response = await http.post('/api/users').send(body).expect(422);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('rejects an empty patch', async () => {
    await http.patch(missing).send({}).expect(422);
  });

  it('validates UUID syntax before repository lookup', async () => {
    const response = await http.get('/api/users/invalid').expect(422);
    expect(response.body.error.details[0].field).toBe('params.id');
  });

  it.each([
    'limit=0',
    'limit=101',
    'limit=abc',
    'limit=1&limit=2',
    'unknown=1',
  ])('rejects invalid query %s', async (query) => {
    await http.get('/api/users?' + query).expect(422);
  });

  it('requires JSON on writes', async () => {
    await http.post('/api/users').type('text').send('example').expect(415);
  });

  it('returns a resource-specific Allow header', async () => {
    await http
      .put(missing)
      .expect('Allow', 'GET, HEAD, PATCH, DELETE, OPTIONS')
      .expect(405);
    const head = await http.head(missing).expect(404);
    expect(head.text).toBeUndefined();
  });
});
