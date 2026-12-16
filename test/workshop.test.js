import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { once } from 'node:events';
import { test } from 'node:test';
import { OpenFeature, ProviderEvents } from '@openfeature/web-sdk';
import { DynatraceProvider } from '@dynatrace/openfeature-provider-web';
import { readCard } from '../src/cards.js';
import { demoFlags } from '../src/demo-provider.js';
import { nextBuildUrl } from '../src/build-refresh.js';

const directory = new URL('../participants/', import.meta.url);
const files = (await readdir(directory)).filter((file) => file.endsWith('.js') && file !== 'example.js').sort();
const participants = await Promise.all(files.map(async (file) => ({ file, ...await import(new URL(file, directory)) })));

test('each finished widget connects its own Dynatrace provider and reads only its own flags', async (t) => {
  assert.ok(participants.some(({ file }) => file === 'kodai.js'), 'the finished Kodai reference ships with the workshop');
  t.after(async () => {
    demoFlags.reset();
    await OpenFeature.close();
  });

  const widgets = [];
  for (const { file, name, flagPrefix, connect, readFlags } of participants) {
    assert.ok(typeof name === 'string' && name.trim() && name !== 'Your name', `${file}: set your name`);
    assert.match(flagPrefix, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${file}: set flagPrefix to lowercase letters, numbers, and dashes`);
    assert.notEqual(flagPrefix, 'your-prefix', `${file}: set flagPrefix to match your Dynatrace flags`);
    const options = { pollInterval: 5000, apiOrigin: 'https://ofrep.example.test' };
    const client = await connect('dt01.web_test', options);
    const provider = OpenFeature.getProvider(flagPrefix);
    assert.ok(provider instanceof DynatraceProvider, `${file}: add the Dynatrace import and setProviderAndWait line`);
    assert.equal(provider.options, options, `${file}: pass options to new DynatraceProvider(sdkKey, options)`);
    assert.equal(readCard(readFlags(client)), null, file);
    widgets.push({ file, flagPrefix, client, readFlags });
  }

  for (const { file, flagPrefix, client, readFlags } of widgets) {
    const events = new EventTarget();
    const notify = () => events.dispatchEvent(new Event('changed'));
    client.addHandler(ProviderEvents.ConfigurationChanged, notify);
    try {
      const update = once(events, 'changed', { signal: AbortSignal.timeout(1000) });
      demoFlags.set(`${flagPrefix}-visible`, true);
      demoFlags.set(`${flagPrefix}-color`, 2);
      demoFlags.set(`${flagPrefix}-animation-seconds`, 1.5);
      demoFlags.set(`${flagPrefix}-badge`, 'Flag Wrangler');
      await update;
      assert.deepEqual(readCard(readFlags(client)), { color: 2, seconds: 1.5, badge: 'Flag Wrangler' }, file);
      for (const other of widgets.filter((widget) => widget.file !== file)) {
        assert.equal(readCard(other.readFlags(other.client)), null, other.file);
      }
      demoFlags.reset();
      assert.equal(readCard(readFlags(client)), null, file);
    } finally {
      client.removeHandler(ProviderEvents.ConfigurationChanged, notify);
    }
  }
});

test('a copied starter stays hidden until the Dynatrace lines are added', async (t) => {
  t.after(() => demoFlags.reset());
  const { flagPrefix, connect, readFlags } = await import('../participants/example.js');
  demoFlags.set(`${flagPrefix}-visible`, true);
  const client = await connect('dt01.web_test');
  assert.equal(readCard(readFlags(client)), null);
});

test('a failed reveal stays hidden and unsupported styles fall back safely', () => {
  assert.equal(readCard({ visible: { value: true, errorCode: 'GENERAL' } }), null);
  assert.deepEqual(
    readCard({ visible: { value: true }, color: 2.5, animationSeconds: Infinity, badge: 'x'.repeat(100) }),
    { color: 0, seconds: 0, badge: 'x'.repeat(40) },
  );
});

test('a new deployment triggers one cache-busted refresh without losing the existing query', () => {
  const page = 'https://example.com/flag-parade/?screen=projector#wall';
  assert.equal(nextBuildUrl(page, 'a', { version: 'a' }), null);
  assert.equal(nextBuildUrl(page, 'a', { version: '' }), null);
  const next = 'https://example.com/flag-parade/?screen=projector&build=b#wall';
  assert.equal(nextBuildUrl(page, 'a', { version: 'b' }), next);
  assert.equal(nextBuildUrl(next, 'a', { version: 'b' }), null);
});
