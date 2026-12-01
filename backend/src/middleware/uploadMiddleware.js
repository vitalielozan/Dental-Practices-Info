import multer from 'multer';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const formats = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export class MediaInputError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const receive = multer({
  preservePath: true,
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES + 1, files: 1, fields: 0, parts: 2 },
  fileFilter(_req, file, done) {
    const name = file.originalname;
    if (Buffer.byteLength(name) > 160 || !name || name !== name.trim() ||
      /^[. ]|[<>:"/\\|?*\p{Cc}\p{Cf}]/u.test(name) ||
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])\s*(\.|$)/i.test(name)) {
      return done(new MediaInputError(400, 'Invalid image filename'));
    }
    const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
    if (!extension || !Object.hasOwn(formats, extension) || formats[extension] !== file.mimetype) {
      return done(new MediaInputError(415, 'Use a JPEG, PNG or WebP image with the matching extension'));
    }
    done(null, true);
  },
}).single('image');

export function receiveProfileImage(req, res) {
  return new Promise((resolve, reject) => {
    receive(req, res, (error) => {
      if (error instanceof MediaInputError) return reject(error);
      if (error?.code === 'LIMIT_FILE_SIZE' || req.file?.size > MAX_UPLOAD_BYTES) {
        return reject(new MediaInputError(413, 'Image exceeds 5 MiB'));
      }
      if (error || !req.file) return reject(new MediaInputError(400, 'Expected one image file'));
      resolve(req.file);
    });
  });
}
