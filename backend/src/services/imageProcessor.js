import { MAX_UPLOAD_BYTES, MediaInputError } from '../middleware/uploadMiddleware.js';

const maxEdge = 4096;
const maxPixels = 16_000_000;
const outputEdge = 1024;
const jpegSignature = Buffer.from([255, 216, 255]);
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
export const MAX_ENCODED_BYTES = 2 * 1024 * 1024;

function detectedFormat(buffer) {
  if (buffer.subarray(0, 3).equals(jpegSignature)) return 'jpeg';
  if (buffer.subarray(0, 8).equals(pngSignature)) return 'png';
  if (buffer.length >= 12 && buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function validateJpegContainer(buffer) {
  let offset = 2;
  let inScan = false;
  while (offset < buffer.length) {
    if (inScan) offset = buffer.indexOf(0xff, offset);
    if (offset === -1 || buffer[offset] !== 0xff) break;
    while (buffer[offset] === 0xff) offset += 1;
    const marker = buffer[offset++];
    // Escaped data bytes and restart markers do not end the entropy-coded scan.
    if (marker === 0x01 || (inScan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7)))) continue;
    if (marker === 0xd9 && offset === buffer.length) return;
    if (marker === 0xd8 || marker === 0xd9 || offset + 2 > buffer.length) break;
    const length = buffer.readUInt16BE(offset);
    if (length < 2 || offset + length > buffer.length) break;
    // MPF (used by MPO and gain-map JPEGs) can be silently ignored by a JPEG decoder.
    if (marker === 0xe2 && length >= 6 && buffer.toString('latin1', offset + 2, offset + 6) === 'MPF\0') {
      throw new MediaInputError(422, 'Animated or multi-image files are unsupported');
    }
    inScan = marker === 0xda || (inScan && marker === 0xdc);
    offset += length;
  }
  throw new MediaInputError(422, 'Invalid JPEG container');
}

function validateChunkedContainer(buffer, format) {
  const png = format === 'png';
  let offset = png ? 8 : 12;
  if (!png && buffer.readUInt32LE(4) !== buffer.length - 8) {
    throw new MediaInputError(422, 'Incomplete WebP image');
  }

  while (offset + 8 <= buffer.length) {
    const length = png ? buffer.readUInt32BE(offset) : buffer.readUInt32LE(offset + 4);
    const typeOffset = png ? offset + 4 : offset;
    const type = buffer.toString('latin1', typeOffset, typeOffset + 4);
    const next = offset + 8 + length + (png ? 4 : length % 2);
    if (next > buffer.length) break;
    if (png && type === 'IEND') {
      if (length === 0 && next === buffer.length) return;
      break;
    }
    // A native loader can accept the default image of a container with extra frames.
    if (['acTL', 'fcTL', 'fdAT', 'ANIM', 'ANMF'].includes(type) ||
      (!png && type === 'VP8X' && length > 0 && (buffer[offset + 8] & 0x02))) {
      throw new MediaInputError(422, 'Animated or multi-image files are unsupported');
    }
    offset = next;
  }

  if (png || offset !== buffer.length) throw new MediaInputError(422, 'Incomplete image container');
}

async function initializeImageCodec() {
  const { default: sharp } = await import('sharp');
  sharp.cache(false);
  sharp.concurrency(1);

  // Probe the actual native decoders and JPEG encoder once before accepting uploads.
  const sample = { create: { width: 2, height: 2, channels: 3, background: '#ffffff' } };
  for (const format of ['jpeg', 'png', 'webp']) {
    const input = await sharp(sample).toFormat(format).timeout({ seconds: 5 }).toBuffer();
    const output = await sharp(input, { failOn: 'warning' }).jpeg().timeout({ seconds: 5 }).toBuffer();
    if (detectedFormat(output) !== 'jpeg') throw new Error('Invalid image codec output');
  }
  return sharp;
}

let codecLoad;
export async function loadImageCodec() {
  codecLoad ??= initializeImageCodec().catch(() => null);
  return codecLoad;
}

export async function processProfileImage(file, loadCodec = loadImageCodec) {
  if (file.buffer.length > MAX_UPLOAD_BYTES) {
    throw new MediaInputError(413, 'Image exceeds 5 MiB');
  }
  const format = detectedFormat(file.buffer);
  if (!format || file.mimetype !== `image/${format}`) {
    throw new MediaInputError(415, 'Image contents do not match the declared format');
  }
  const sharp = await loadCodec();
  if (!sharp) throw new MediaInputError(503, 'Image processing is unavailable');

  try {
    if (format === 'jpeg') validateJpegContainer(file.buffer);
    else validateChunkedContainer(file.buffer, format);

    const image = sharp(file.buffer, {
      failOn: 'warning',
      limitInputPixels: maxPixels,
      limitInputChannels: 5,
      autoOrient: true,
      sequentialRead: true,
    });
    const info = await image.metadata();
    if (info.format !== format || !Number.isInteger(info.width) || !Number.isInteger(info.height) ||
      info.width < 1 || info.height < 1 || info.width > maxEdge || info.height > maxEdge ||
      info.width * info.height > maxPixels || (info.pages ?? 1) !== 1) {
      throw new MediaInputError(422, 'Invalid image dimensions or unsupported image');
    }
    const { data: output, info: encoded } = await image.resize(outputEdge, outputEdge, {
      fit: 'inside', withoutEnlargement: true, fastShrinkOnLoad: false,
    })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .timeout({ seconds: 5 })
      .toBuffer({ resolveWithObject: true });
    if (encoded.format !== 'jpeg' || encoded.width > outputEdge || encoded.height > outputEdge ||
      detectedFormat(output) !== 'jpeg' || output.length > MAX_ENCODED_BYTES) {
      throw new MediaInputError(422, 'Image could not be normalized');
    }
    return output;
  } catch (error) {
    if (error instanceof MediaInputError) throw error;
    throw new MediaInputError(422, 'Image could not be decoded');
  }
}
