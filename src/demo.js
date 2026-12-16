import { TypedInMemoryProvider } from '@openfeature/web-sdk';

export const defaultFlags = { visible: false, color: 0, seconds: 0, badge: '' };

export function createDemo(ids) {
  const people = new Map(ids.map((id) => [id, { ...defaultFlags }]));
  const config = () => Object.fromEntries(
    [...people].flatMap(([id, flags]) => [
      [`${id}-visible`, flags.visible],
      [`${id}-color`, flags.color],
      [`${id}-animation-seconds`, flags.seconds],
      [`${id}-badge`, flags.badge],
    ]).map(([key, value]) => [key, { variants: { demo: value }, defaultVariant: 'demo', disabled: false }]),
  );
  const provider = new TypedInMemoryProvider(config());

  return {
    provider,
    async update(id, patch) {
      if (!people.has(id)) throw new Error(`Unknown demo participant: ${id}`);
      Object.assign(people.get(id), patch);
      await provider.putConfiguration(config());
    },
  };
}
