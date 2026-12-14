export interface BuildMetadata {
  version: string;
}

export function getBuildMetadata(): BuildMetadata {
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.2.4';
  return {
    version: `v${version}`,
  };
}
