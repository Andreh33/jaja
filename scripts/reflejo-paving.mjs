// Regenerate the three optional mobile albedo maps from the local JPEGs.
// Pass the directory containing basis_encoder.js and basis_encoder.wasm
// from @loaders.gl/textures 4.5.5 (dist/libs). Offline build tool only.
// node scripts/reflejo-paving.mjs <encoder-directory>
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

if (!process.argv[2]) throw Error('Indica el directorio del codificador Basis.');
const encoderDir = resolve(process.argv[2]);
const factory = createRequire(import.meta.url)(resolve(encoderDir, 'basis_encoder.js'));
const basis = await factory({ wasmBinary: await readFile(resolve(encoderDir, 'basis_encoder.wasm')) });
basis.initializeBasis();
const output = new URL('../public/district/reflejo/vega/', import.meta.url);
for (const name of ['asphalt_01','concrete_pavement_02','square_concrete_pavers']) {
  const file = name + '_diff_2k';
  const { data, info } = await sharp(await readFile(new URL(file + '.jpg', output)))
    .flip().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 2048 || info.height !== 2048) throw Error('Dimensiones inesperadas en ' + file);
  const encoder = new basis.BasisEncoder();
  try {
    encoder.setCreateKTX2File(true);
    encoder.setKTX2AndBasisSRGBTransferFunc(true);
    encoder.setSliceSourceImage(0, data, info.width, info.height, false);
    encoder.setPerceptual(true);
    encoder.setMipSRGB(true);
    encoder.setQualityLevel(234);
    encoder.setETC1SCompressionLevel(2);
    encoder.setUASTC(false);
    encoder.setMipGen(true);
    encoder.setMipWrapping(true);
    const bytes = new Uint8Array(data.length + 65536);
    const size = encoder.encode(bytes);
    if (!size) throw Error('Error al comprimir ' + file);
    await writeFile(new URL(file + '.ktx2', output), bytes.subarray(0, size));
  } finally {
    encoder.delete();
  }
}
