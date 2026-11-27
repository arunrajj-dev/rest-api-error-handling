import request from 'supertest';
import { it } from 'vitest';
import { createApp } from '../src/app.ts';

it('returns a 200 health envelope', async () => {
  await request(createApp())
    .get('/health')
    .expect(200, { success: true, data: { status: 'ok' } });
});
