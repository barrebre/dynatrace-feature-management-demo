import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { once } from 'node:events';
import { test } from 'node:test';
import { OpenFeature, ProviderEvents } from '@openfeature/web-sdk';
import { readCard } from '../src/cards.js';
import { createDemo, defaultFlags } from '../src/demo.js';
import { nextBuildUrl } from '../src/build-refresh.js';

const directory = new URL('../participants/', import.meta.url);
const files = (await readdir(directory)).filter((file) => file.endsWith('.js') && file !== 'example.js').sort();
const participants = await Promise.all(files.map(async (file) => ({
  id: file.slice(0, -3),
  ...await import(new URL(file, directory)),
})));

test('each completed widget registers its own domain and evaluates its own flags', async (t) => {
  assert.ok(participants.some(({ id }) => id === 'kodai'), 'the finished Kodai reference ships with the workshop');
  t.after(() => OpenFeature.close());

  const widgets = [];
  for (const participant of participants) {
    const { id, name, setup } = participant;
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(typeof name === 'string' && name.trim() && name !== 'Your name', `${id}: set your display name`);
    assert.equal(typeof setup, 'function', `${id}: export a setup function`);
    const demo = createDemo([id]);
    const widget = await setup({ id, demoProvider: demo.provider });
    assert.ok(widget, `${id}: add OpenFeature instrumentation to setup`);
    assert.equal(OpenFeature.getProvider(id), demo.provider, `${id}: register the provider under your widget domain`);
    assert.equal(readCard(widget.evaluate()), null, id);
    widgets.push({ id, demo, ...widget });
  }

  for (const { id, demo, client, evaluate } of widgets) {
    const events = new EventTarget();
    const changed = () => events.dispatchEvent(new Event('changed'));
    client.addHandler(ProviderEvents.ConfigurationChanged, changed);
    try {
      const update = once(events, 'changed', { signal: AbortSignal.timeout(1000) });
      await demo.update(id, { visible: true, color: 2, seconds: 1.5, badge: 'Flag Wrangler' });
      await update;
      assert.deepEqual(readCard(evaluate()), { color: 2, seconds: 1.5, badge: 'Flag Wrangler' });
      for (const other of widgets.filter((widget) => widget.id !== id)) {
        assert.equal(readCard(other.evaluate()), null, other.id);
      }
      await demo.update(id, defaultFlags);
      assert.equal(readCard(evaluate()), null);
    } finally {
      client.removeHandler(ProviderEvents.ConfigurationChanged, changed);
    }
  }
});

test('copying the starter alone does not register a widget, even when its flag is on', async () => {
  const { setup } = await import('../participants/example.js');
  const demo = createDemo(['starter']);
  await demo.update('starter', { visible: true });
  assert.equal(await setup({ id: 'starter', demoProvider: demo.provider }), null);
  assert.notEqual(OpenFeature.getProvider('starter'), demo.provider);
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
