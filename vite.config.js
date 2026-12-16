import { randomUUID } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';

const version = randomUUID();

export default defineConfig(({ mode }) => {
  const { DT_WEB_SDK_KEY = '' } = loadEnv(mode, process.cwd(), 'DT_WEB_SDK_KEY');
  if (DT_WEB_SDK_KEY && !/^dt\d+\.web_/.test(DT_WEB_SDK_KEY)) {
    throw new Error('DT_WEB_SDK_KEY must be a Dynatrace Web SDK key, never a Server SDK key or API token.');
  }

  return {
    base: './',
    define: {
      __BUILD_VERSION__: JSON.stringify(version),
      __DT_WEB_SDK_KEY__: JSON.stringify(DT_WEB_SDK_KEY),
    },
    plugins: [{
      name: 'flag-parade-build-marker',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
      },
    }],
  };
});
