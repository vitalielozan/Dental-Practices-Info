import Favorite from '../models/Favorite.js';
import Praxis from '../models/Praxis.js';
import { hasOnlyFields } from '../middleware/authorization.js';
import { serializeFavorite } from '../services/resourceSerializers.js';
import { activePractice, withMutationScope } from '../services/practiceLifecycle.js';

const emptyBody = (req) => req.body === undefined || hasOnlyFields(req.body, []);
const ownFavorite = (req) => ({ user: req.user._id, praxis: req.params.praxisId });

export async function addFavorite(req, res) {
  if (!emptyBody(req)) return res.status(400).json({ message: 'Invalid favorite fields' });
  try {
    return await withMutationScope('practice', req.params.praxisId, async () => {
      if (!await Praxis.exists({ _id: req.params.praxisId, ...activePractice })) {
        return res.status(404).json({ message: 'Praxis not found' });
      }
      const now = new Date();
      const filter = ownFavorite(req);
      await Favorite.updateOne(filter, { $setOnInsert: { ...filter, createdAt: now, updatedAt: now } }, {
        upsert: true, runValidators: true, timestamps: false,
      });
      return res.sendStatus(204);
    });
  } catch (error) {
    if (error.code === 11000) return res.sendStatus(204);
    return res.status(500).json({ message: 'Error saving favorite' });
  }
}

export async function removeFavorite(req, res) {
  if (!emptyBody(req)) return res.status(400).json({ message: 'Invalid favorite fields' });
  try {
    await Favorite.deleteOne(ownFavorite(req));
    return res.sendStatus(204);
  } catch {
    return res.status(500).json({ message: 'Error removing favorite' });
  }
}

export async function getFavoritesByUser(req, res) {
  try {
    const favorites = await Favorite.find({ user: req.user._id }).populate({
      path: 'praxis', match: activePractice, transform: (doc, id) => doc ?? id,
    });
    res.status(200).json(favorites.map(serializeFavorite));
  } catch {
    res.status(500).json({ message: 'Error fetching favorites' });
  }
}
