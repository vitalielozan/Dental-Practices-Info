import express from 'express';
import { randomUUID } from 'node:crypto';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { hasOnlyFields, isObjectId, sameId } from '../middleware/authorization.js';
import { MediaInputError, receiveProfileImage } from '../middleware/uploadMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { loadImageCodec, processProfileImage } from '../services/imageProcessor.js';
import { IMAGE_ID, managedProfileImage, profileImageUrl } from '../services/profileImageRef.js';
import { PRIVATE_IMAGE_DIRECTORY, readPrivateImage, writePrivateImage } from '../services/privateImageStorage.js';
import { OWN_USER_FIELDS, serializeOwnUser } from '../services/userSerializer.js';

export function createProfileMediaRouter({
  directory = PRIVATE_IMAGE_DIRECTORY,
  loadCodec = loadImageCodec,
  convert = processProfileImage,
  uploadEnabled = () => process.env.PROFILE_IMAGE_UPLOAD_ENABLED === 'true',
} = {}) {
  const router = express.Router();
  const limit = createRateLimiter({ limit: 30, windowMs: 60 * 60 * 1000 });
  let inFlight = 0;

  router.post('/upload-image', protect, limit, async (req, res) => {
    if (!uploadEnabled()) return res.status(503).json({ message: 'Image processing is unavailable' });
    if (inFlight >= 2) return res.status(503).json({ message: 'Image processing is busy' });
    inFlight += 1;
    try {
      const codec = await loadCodec();
      if (res.destroyed) return;
      if (!codec) return res.status(503).json({ message: 'Image processing is unavailable' });
      const file = await receiveProfileImage(req, res);
      const bytes = await convert(file, () => codec);
      if (res.destroyed) return;

      const id = randomUUID();
      const imageUrl = profileImageUrl(id);
      const discardCandidate = await writePrivateImage(directory, req.user._id, id, bytes);
      // On an ambiguous database failure, retain the file in case the update committed.
      const user = await User.findOneAndUpdate(
        { _id: req.user._id, profileImageUrl: req.user.profileImageUrl ?? null },
        { $set: { profileImageUrl: imageUrl } },
        { returnDocument: 'after', projection: OWN_USER_FIELDS, writeConcern: { w: 'majority' } },
      );
      if (!user) {
        await discardCandidate();
        return res.status(409).json({ message: 'Profile image changed. Please try again' });
      }
      return res.status(200).json({ imageUrl, user: serializeOwnUser(user) });
    } catch (error) {
      if (res.destroyed) return;
      if (error instanceof MediaInputError) return res.status(error.status).json({ message: error.message });
      return res.status(503).json({ message: 'Image upload is unavailable' });
    } finally {
      inFlight -= 1;
    }
  });

  router.get('/profile-image/:id', protect, async (req, res) => {
    res.set('X-Content-Type-Options', 'nosniff');
    const { id } = req.params;
    if (!IMAGE_ID.test(id) || req.user.profileImageUrl !== profileImageUrl(id)) return res.sendStatus(404);
    try {
      const bytes = await readPrivateImage(directory, req.user._id, id);
      if (!bytes) return res.sendStatus(404);
      return res.type('image/jpeg').send(bytes);
    } catch (error) {
      if (['ENOENT', 'ELOOP', 'ENOTDIR'].includes(error.code)) return res.sendStatus(404);
      return res.sendStatus(503);
    }
  });

  // Older clients may confirm the current server-managed reference. They cannot assign one.
  router.put('/update-image', protect, (req, res) => {
    if (!hasOnlyFields(req.body, ['userId', 'profileImageUrl'])) {
      return res.status(400).json({ message: 'Invalid image update fields' });
    }
    const { userId, profileImageUrl: requested } = req.body;
    if (userId !== undefined && !isObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid identifier' });
    }
    if (userId !== undefined && !sameId(userId, req.user._id)) {
      return res.status(403).json({ message: 'Not authorized for this account' });
    }
    if (!managedProfileImage(requested) || requested !== req.user.profileImageUrl) {
      return res.status(400).json({ message: 'Use the profile image upload to replace the current image' });
    }
    return res.json({ message: 'Profile image updated successfully', user: serializeOwnUser(req.user) });
  });
  return router;
}
