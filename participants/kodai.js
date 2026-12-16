import { DynatraceProvider } from '@dynatrace/openfeature-provider-web';
import { OpenFeature } from '@openfeature/web-sdk';

export const name = 'Kodai';

export async function setup({ id, webSdkKey, demoProvider }) {
  const provider = demoProvider ?? new DynatraceProvider(webSdkKey, { pollInterval: 5000 });
  await OpenFeature.setProviderAndWait(id, provider, { targetingKey: 'flag-parade-wall' });
  const client = OpenFeature.getClient(id);

  return {
    client,
    evaluate() {
      return {
        reveal: client.getBooleanDetails('kodai-visible', false),
        color: client.getNumberValue('kodai-color', 0),
        seconds: client.getNumberValue('kodai-animation-seconds', 0),
        badge: client.getStringValue('kodai-badge', ''),
      };
    },
  };
}
