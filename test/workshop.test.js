import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { once } from 'node:events';
import { test } from 'node:test';
import { OpenFeature, ProviderEvents } from '@openfeature/web-sdk';
import { readCard } from '../src/cards.js';
import { createDemo, defaultFlags } from '../src/demo.js';
import { nextBuildUrl } from '../src/build-refresh.js';

const directory = new URL('../participants/', import.meta.url);
const files = (await readdir(directory)).filter((file) => file.endsWith('.js')).sort();
const participants = await Promise.all(files.map(async (file) => ({
  id: file.slice(0, -3),
  ...await import(new URL(file, directory)),
})));

test('participant modules evaluate their own typed flags and change without registering a new provider', async (t) => {
  assert.ok(participants.length >= 3, 'the workshop ships with at least three participants');
  const demo = createDemo(participants.map(({ id }) => id));
  const client = OpenFeature.getClient('test-demo');
  await OpenFeature.setProviderAndWait('test-demo', demo.provider);
  t.after(() => OpenFeature.close());

  for (const participant of participants) {
    assert.match(participant.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(typeof participant.name === 'string' && participant.name.trim());
    assert.equal(readCard(participant.evaluate(client)), null, participant.id);
  }

  for (const participant of participants) {
    const events = new EventTarget();
    const changed = () => events.dispatchEvent(new Event('changed'));
    client.addHandler(ProviderEvents.ConfigurationChanged, changed);
    try {
      const update = once(events, 'changed', { signal: AbortSignal.timeout(1000) });
      await demo.update(participant.id, { visible: true, color: 2, seconds: 1.5, badge: 'Flag Wrangler' });
      await update;
      assert.deepEqual(readCard(participant.evaluate(client)), { color: 2, seconds: 1.5, badge: 'Flag Wrangler' });
      for (const other of participants.filter(({ id }) => id !== participant.id)) {
        assert.equal(readCard(other.evaluate(client)), null, other.id);
      }
      await demo.update(participant.id, defaultFlags);
      assert.equal(readCard(participant.evaluate(client)), null);
    } finally {
      client.removeHandler(ProviderEvents.ConfigurationChanged, changed);
    }
  }
});

test('a failed reveal stays hidden and unsupported styles fall back safely', () => {
  assert.equal(readCard({ reveal: { value: true, errorCode: 'GENERAL' } }), null);
  assert.deepEqual(
    readCard({ reveal: { value: true }, color: 2.5, seconds: Infinity, badge: 'x'.repeat(100) }),
    { color: 0, seconds: 0, badge: 'x'.repeat(40) },
  );
});

test('a new deployment triggers one cache-busted refresh without losing the demo query', () => {
  const page = 'https://example.com/flag-parade/?demo#wall';
  assert.equal(nextBuildUrl(page, 'a', { version: 'a' }), null);
  assert.equal(nextBuildUrl(page, 'a', { version: '' }), null);
  const next = 'https://example.com/flag-parade/?demo=&build=b#wall';
  assert.equal(nextBuildUrl(page, 'a', { version: 'b' }), next);
  assert.equal(nextBuildUrl(next, 'a', { version: 'b' }), null);
});
