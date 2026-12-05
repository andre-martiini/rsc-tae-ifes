import { describe, expect, it } from 'vitest';
import { handleFeedbackNotificationRequest as handle } from './feedback-notification';

const SITE = 'https://rsc-tae-ifes.vercel.app';
let n = 0;
const newId = () => `abcdefghij${String(n++).padStart(10, '0')}`;

function post(body: unknown, { origin = SITE, ip = '10.0.0.1' } = {}) {
  return handle(new Request(`${SITE}/api/feedback-notification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin, 'x-real-ip': ip },
    body: JSON.stringify(body),
  }));
}

const feedback = { mensagem: 'teste', tipo: 'outro' };

describe('feedback-notification', () => {
  it('aceita o envio legítimo do próprio site', async () => {
    const res = await post({ feedbackId: newId(), feedback }, { ip: '10.0.0.2' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it('recusa outra origem ou chamada sem origem', async () => {
    expect((await post({ feedbackId: newId(), feedback }, { origin: 'https://exemplo.com', ip: '10.0.0.3' })).status).toBe(403);
    expect((await post({ feedbackId: newId(), feedback }, { origin: 'https://rsc-tae-ifes-outro.vercel.app', ip: '10.0.0.3' })).status).toBe(403);
    expect((await post({ feedbackId: newId(), feedback }, { origin: '', ip: '10.0.0.3' })).status).toBe(403);
  });

  it('recusa ID fora do formato do Firestore', async () => {
    expect((await post({ feedbackId: 'x', feedback }, { ip: '10.0.0.4' })).status).toBe(400);
    expect((await post({ feedbackId: 123, feedback }, { ip: '10.0.0.4' })).status).toBe(400);
  });

  it('não repete o aviso do mesmo feedback', async () => {
    const id = newId();
    await post({ feedbackId: id, feedback }, { ip: '10.0.0.5' });
    expect(await (await post({ feedbackId: id, feedback }, { ip: '10.0.0.5' })).json()).toMatchObject({ reason: 'duplicate' });
  });

  it('limita avisos por IP', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await post({ feedbackId: newId(), feedback }, { ip: '10.0.0.6' })).status);
    expect(statuses.slice(0, 5).every((s) => s === 200)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});
