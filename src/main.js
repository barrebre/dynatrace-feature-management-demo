import { NOOP_PROVIDER, OpenFeature, ProviderEvents } from '@openfeature/web-sdk';
import { palette, readCard } from './cards.js';
import { watchBuild } from './build-refresh.js';
import './style.css';

const wall = document.querySelector('#wall');
const entries = import.meta.glob(['../participants/*.js', '!../participants/example.js']);
const cards = new Map();

async function start() {
  if (!__DEMO__ && !__DT_WEB_SDK_KEY__) {
    console.warn('Flag Parade: no DT_WEB_SDK_KEY configured. Run `npm run demo` to try it locally.');
    return;
  }

  await OpenFeature.setContext({ targetingKey: 'flag-parade-wall' });
  const demo = __DEMO__ ? await import('./demo-provider.js') : null;
  const panels = await Promise.all(Object.keys(entries).sort().map((path) => startWidget(path, demo)));
  const controls = panels.filter(Boolean);
  if (controls.length) {
    document.querySelector('#demo-controls').append(...controls);
    document.querySelector('#demo').hidden = false;
  }
}

async function startWidget(path, demo) {
  const file = path.split('/').at(-1);
  try {
    const { name, flagPrefix, connect, readFlags } = await entries[path]();
    const client = await connect(__DT_WEB_SDK_KEY__ || 'dt01.web_demo', { ...__DT_PROVIDER_OPTIONS__ });
    if (OpenFeature.getProviderMetadata(flagPrefix).name === NOOP_PROVIDER.metadata.name) {
      console.warn(`[${file}] Not connected to Dynatrace yet. Add the two lines from steps 1 and 4; see participants/kodai.js.`);
      return;
    }

    function refresh() {
      try {
        const flags = readFlags(client);
        if (flags.visible.errorCode) {
          console.warn(`[${file}] ${flagPrefix}-visible: ${flags.visible.errorCode}`, flags.visible.errorMessage);
        }
        render(flagPrefix, name, readCard(flags));
      } catch (error) {
        console.error(`[${file}] Could not read flags:`, error);
        render(flagPrefix, name, null);
      }
    }

    client.addHandler(ProviderEvents.ConfigurationChanged, refresh);
    client.addHandler(ProviderEvents.Error, (details) => console.warn(`[${file}] OpenFeature provider error:`, details));
    refresh();
    if (demo) return demoPanel(flagPrefix, name, demo.demoFlags);
  } catch (error) {
    console.error(`[${file}] Could not start widget:`, error);
  }
}

function render(id, name, style) {
  let card = cards.get(id);
  if (!style) {
    card?.node.remove();
    cards.delete(id);
    return;
  }

  if (!card) {
    const node = document.createElement('article');
    node.className = 'card';
    const heading = document.createElement('h2');
    heading.textContent = name;
    const badge = document.createElement('p');
    node.append(heading, badge);
    const next = [...wall.children].find((child) => child.dataset.id > id) ?? null;
    node.dataset.id = id;
    wall.insertBefore(node, next);
    card = { node, heading, badge };
    cards.set(id, card);
  }

  card.node.style.setProperty('--accent', palette[style.color].value);
  card.node.style.setProperty('--cycle', `${style.seconds}s`);
  card.heading.classList.toggle('animated', style.seconds > 0);
  card.badge.hidden = !style.badge;
  if (card.badge.textContent !== style.badge) card.badge.textContent = style.badge;
}

function demoPanel(prefix, name, demoFlags) {
  const panel = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = name;
  panel.append(legend);

  function control(title, input, flag, value) {
    const label = document.createElement('label');
    label.append(input, title);
    panel.append(label);
    input.addEventListener('change', () => demoFlags.set(`${prefix}-${flag}`, value(input)));
  }

  function select(options) {
    const input = document.createElement('select');
    for (const [value, label] of options) input.add(new Option(label, value));
    return input;
  }

  const show = document.createElement('input');
  show.type = 'checkbox';
  control('Show name', show, 'visible', (input) => input.checked);
  control('Color', select(palette.map(({ name }, index) => [index, name])), 'color', (input) => Number(input.value));
  control('Animation', select([[0, 'Off'], [1.5, '1.5 seconds'], [3.5, '3.5 seconds']]), 'animation-seconds', (input) => Number(input.value));
  const badge = document.createElement('input');
  badge.type = 'text';
  badge.maxLength = 40;
  control('Badge', badge, 'badge', (input) => input.value);
  return panel;
}

if (import.meta.env.PROD) watchBuild(__BUILD_VERSION__);
start().catch((error) => console.error('Flag Parade could not start OpenFeature:', error));
