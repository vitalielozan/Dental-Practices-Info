import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

export default function precompressAssets() {
  return {
    name: 'precompress-versioned-assets',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (!/^assets\/[^/]+\.(js|css)$/.test(fileName)) continue;
        const path = join(dir, fileName);
        const source = readFileSync(path);
        if (source.byteLength < 1024) continue;

        const brotli = brotliCompressSync(source, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } });
        writeFileSync(`${path}.br`, brotli);
        writeFileSync(`${path}.gz`, gzipSync(source));
      }
    },
  };
}
