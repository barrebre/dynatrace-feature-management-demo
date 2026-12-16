import { registerHooks } from 'node:module';

const demoProvider = new URL('../src/demo-provider.js', import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@dynatrace/openfeature-provider-web') return { url: demoProvider, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
