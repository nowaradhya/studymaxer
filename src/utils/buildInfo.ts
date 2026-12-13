export interface BuildMetadata {
  version: string;
  deployedAtISO: string;
  deployedLabel: string;
}

export function getBuildMetadata(): BuildMetadata {
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.1.0';
  const rawISO =
    typeof __BUILD_TIMESTAMP__ !== 'undefined'
      ? __BUILD_TIMESTAMP__
      : new Date().toISOString();

  const parsed = new Date(rawISO);
  const deployedLabel = Number.isNaN(parsed.getTime())
    ? rawISO
    : parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

  return {
    version: `v${version}`,
    deployedAtISO: rawISO,
    deployedLabel,
  };
}
