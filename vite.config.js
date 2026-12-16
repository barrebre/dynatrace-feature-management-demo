import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const version = randomUUID();

export default defineConfig(({ mode }) => {
  const {
    DT_WEB_SDK_KEY = '',
    DT_FM_API_ORIGIN = '',
    DT_FM_METRICS_ORIGIN = '',
  } = loadEnv(mode, process.cwd(), ['DT_WEB_SDK_KEY', 'DT_FM_']);
  if (DT_WEB_SDK_KEY && !/^dt\d+\.web_/.test(DT_WEB_SDK_KEY)) {
    throw new Error('DT_WEB_SDK_KEY must be a Dynatrace Web SDK key, never a Server SDK key or API token.');
  }

  const providerOptions = { pollInterval: 5000 };
  for (const [name, option, value] of [
    ['DT_FM_API_ORIGIN', 'apiOrigin', DT_FM_API_ORIGIN],
    ['DT_FM_METRICS_ORIGIN', 'metricsOrigin', DT_FM_METRICS_ORIGIN],
  ]) {
    if (!value.trim()) continue;
    const url = URL.canParse(value.trim()) ? new URL(value.trim()) : null;
    if (url?.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
      throw new Error(`${name} must be an https origin such as https://ofrep.us.fm.dynatrace.com.`);
    }
    providerOptions[option] = url.origin;
  }

  const demo = mode === 'demo';
  return {
    base: './',
    resolve: {
      alias: demo ? [{
        find: /^@dynatrace\/openfeature-provider-web$/,
        replacement: fileURLToPath(new URL('./src/demo-provider.js', import.meta.url)),
      }] : [],
    },
    define: {
      __DEMO__: JSON.stringify(demo),
      __BUILD_VERSION__: JSON.stringify(version),
      __DT_WEB_SDK_KEY__: JSON.stringify(DT_WEB_SDK_KEY),
      __DT_PROVIDER_OPTIONS__: JSON.stringify(providerOptions),
    },
    plugins: [{
      name: 'flag-parade-build-marker',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
      },
    }],
  };
});
