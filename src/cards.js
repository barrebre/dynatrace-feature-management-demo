export const palette = [
  { name: 'Mint', value: '#77f6bc' },
  { name: 'Sky', value: '#87d9ff' },
  { name: 'Orchid', value: '#e8b5ff' },
  { name: 'Gold', value: '#ffdc88' },
  { name: 'Coral', value: '#ffacac' },
];

export function readCard({ reveal, color, seconds, badge }) {
  if (reveal.errorCode || reveal.value !== true) return null;

  return {
    color: Number.isInteger(color) && color >= 0 && color < palette.length ? color : 0,
    seconds: Number.isFinite(seconds) && seconds >= 0.5 && seconds <= 10 ? seconds : 0,
    badge: typeof badge === 'string' ? badge.trim().slice(0, 40) : '',
  };
}
