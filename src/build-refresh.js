export function nextBuildUrl(currentUrl, currentVersion, marker) {
  const version = marker?.version;
  if (typeof version !== 'string' || !version || version === currentVersion) return null;

  const next = new URL(currentUrl);
  if (next.searchParams.get('build') === version) return null;

  next.searchParams.set('build', version);
  return next.href;
}

export function watchBuild(currentVersion) {
  const marker = new URL(`${import.meta.env.BASE_URL}version.json`, location.href);

  async function check() {
    try {
      const response = await fetch(marker, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`Build check returned HTTP ${response.status}`);
      const next = nextBuildUrl(location.href, currentVersion, await response.json());
      if (next) {
        location.replace(next);
        return;
      }
    } catch (error) {
      console.warn('Flag Parade could not check for a new build:', error);
    }
    setTimeout(check, 15000);
  }

  setTimeout(check, 15000);
}
