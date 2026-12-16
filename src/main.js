import { ProviderEvents } from '@openfeature/web-sdk';
import { palette, readCard } from './cards.js';
import { createDemo } from './demo.js';
import { watchBuild } from './build-refresh.js';
import './style.css';

const wall = document.querySelector('#wall');
const entries = import.meta.glob(['../participants/*.js', '!../participants/example.js']);
const demoMode = new URLSearchParams(location.search).has('demo');
const cards = new Map();

async function start() {
  if (!demoMode && !__DT_WEB_SDK_KEY__) {
    console.warn('Flag Parade: no DT_WEB_SDK_KEY configured. Use ?demo to try the local flags.');
    return;
  }

  const panels = await Promise.all(Object.keys(entries).sort().map(startWidget));
  const controls = panels.filter(Boolean);
  if (controls.length) {
    document.querySelector('#demo-controls').append(...controls);
    document.querySelector('#demo').hidden = false;
  }
}

async function startWidget(path) {
  const id = path.split('/').at(-1).slice(0, -3);
  try {
    const { name, setup } = await entries[path]();
    const demo = demoMode ? createDemo([id]) : null;
    const widget = await setup({ id, webSdkKey: __DT_WEB_SDK_KEY__, demoProvider: demo?.provider });
    if (!widget) {
      console.warn(`[${id}] Widget has not been instrumented. See participants/kodai.js for a reference.`);
      return;
    }
    const { client, evaluate } = widget;

    function refresh() {
      try {
        const flags = evaluate(client);
        if (flags.reveal.errorCode) {
          console.warn(`[${id}] Reveal evaluation failed: ${flags.reveal.errorCode}`, flags.reveal.errorMessage);
        }
        render(id, name, readCard(flags));
      } catch (error) {
        console.error(`Could not evaluate flags for ${id}:`, error);
        render(id, name, null);
      }
    }

    client.addHandler(ProviderEvents.ConfigurationChanged, refresh);
    client.addHandler(ProviderEvents.Error, (details) => console.warn(`[${id}] OpenFeature provider error:`, details));
    refresh();
    if (demo) return demoPanel({ id, name }, demo);
  } catch (error) {
    console.error(`Could not start widget ${id}:`, error);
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

function demoPanel({ id, name }, demo) {
  const panel = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = name;
  panel.append(legend);

  function control(title, input, key, value) {
    const label = document.createElement('label');
    label.append(input, title);
    panel.append(label);
    input.addEventListener('change', () => {
      demo.update(id, { [key]: value(input) }).catch((error) => console.error('Demo flag update failed:', error));
    });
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
  control('Animation', select([[0, 'Off'], [1.5, '1.5 seconds'], [3.5, '3.5 seconds']]), 'seconds', (input) => Number(input.value));
  const badge = document.createElement('input');
  badge.type = 'text';
  badge.maxLength = 40;
  control('Badge', badge, 'badge', (input) => input.value);
  return panel;
}

if (import.meta.env.PROD) watchBuild(__BUILD_VERSION__);
start().catch((error) => console.error('Flag Parade could not start OpenFeature:', error));
