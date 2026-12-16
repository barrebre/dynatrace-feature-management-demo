export const name = 'Jordan';

export function evaluate(client) {
  return {
    reveal: client.getBooleanDetails('jordan-visible', false),
    color: client.getNumberValue('jordan-color', 0),
    seconds: client.getNumberValue('jordan-animation-seconds', 0),
    badge: client.getStringValue('jordan-badge', ''),
  };
}
