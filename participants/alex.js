export const name = 'Alex';

export function evaluate(client) {
  return {
    reveal: client.getBooleanDetails('alex-visible', false),
    color: client.getNumberValue('alex-color', 0),
    seconds: client.getNumberValue('alex-animation-seconds', 0),
    badge: client.getStringValue('alex-badge', ''),
  };
}
