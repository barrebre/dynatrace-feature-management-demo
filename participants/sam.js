export const name = 'Sam';

export function evaluate(client) {
  return {
    reveal: client.getBooleanDetails('sam-visible', false),
    color: client.getNumberValue('sam-color', 0),
    seconds: client.getNumberValue('sam-animation-seconds', 0),
    badge: client.getStringValue('sam-badge', ''),
  };
}
