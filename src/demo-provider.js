// Stand-in for @dynatrace/openfeature-provider-web, used by `npm run demo` and the tests.
import { OpenFeatureEventEmitter, ProviderEvents } from '@openfeature/web-sdk';

const values = new Map();
const providers = new Set();

function changed(flagsChanged) {
  for (const provider of providers) provider.events.emit(ProviderEvents.ConfigurationChanged, { flagsChanged });
}

export const demoFlags = {
  set(key, value) {
    values.set(key, value);
    changed([key]);
  },
  reset() {
    const keys = [...values.keys()];
    values.clear();
    changed(keys);
  },
};

function resolve(key, fallback) {
  const value = values.get(key);
  return typeof value === typeof fallback ? { value, reason: 'STATIC' } : { value: fallback, reason: 'DEFAULT' };
}

export class DynatraceProvider {
  metadata = { name: 'Flag Parade demo' };
  runsOn = 'client';
  events = new OpenFeatureEventEmitter();

  constructor(sdkKey, options) {
    this.options = options;
    providers.add(this);
  }

  onClose() {
    providers.delete(this);
  }

  resolveBooleanEvaluation(key, fallback) { return resolve(key, fallback); }
  resolveNumberEvaluation(key, fallback) { return resolve(key, fallback); }
  resolveStringEvaluation(key, fallback) { return resolve(key, fallback); }
  resolveObjectEvaluation(key, fallback) { return resolve(key, fallback); }
}
