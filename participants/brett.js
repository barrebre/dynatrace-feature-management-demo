import { OpenFeature } from '@openfeature/web-sdk';
import { DynatraceProvider } from '@dynatrace/openfeature-provider-web';

// Your name, exactly as it should appear on the wall.
export const name = 'Brett';

// The start of your flag keys in Dynatrace: brett-visible, brett-color, ...
export const flagPrefix = 'brett';

export async function connect(sdkKey, options) {
  await OpenFeature.setProviderAndWait(flagPrefix, new DynatraceProvider(sdkKey, options));
  return OpenFeature.getClient(flagPrefix);
}

export function readFlags(client) {
  return {
    visible: client.getBooleanDetails(flagPrefix + '-visible', false),
    color: client.getNumberValue(flagPrefix + '-color', 0),
    animationSeconds: client.getNumberValue(flagPrefix + '-animation-seconds', 0),
    badge: client.getStringValue(flagPrefix + '-badge', ''),
  };
}
