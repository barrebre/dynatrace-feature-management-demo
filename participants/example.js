// Copy this file to participants/<your-prefix>.js, then follow steps 1-4.

import { OpenFeature } from '@openfeature/web-sdk';
// Step 1: Add the Dynatrace provider. Paste this line below:
//   import { DynatraceProvider } from '@dynatrace/openfeature-provider-web';


// Step 2: Your name, exactly as it should appear on the wall.
export const name = 'Your name';

// Step 3: The start of your flag keys in Dynatrace (for example, kodai for kodai-visible).
export const flagPrefix = 'your-prefix';

export async function connect(sdkKey) {
  // Step 4: Connect to Dynatrace. Paste this line below:
  //   await OpenFeature.setProviderAndWait(flagPrefix, new DynatraceProvider(sdkKey, { pollInterval: 5000 }));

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
