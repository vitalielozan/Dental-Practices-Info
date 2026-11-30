import Favorite from '../models/Favorite.js';
import Praxis from '../models/Praxis.js';
import { hasOnlyFields, isObjectId } from '../middleware/authorization.js';
import { serializeFavorite } from '../services/resourceSerializers.js';

export async function toggleFavorite(req, res) {
  const { praxisId } = req.body || {};
  if (!hasOnlyFields(req.body, ['praxisId']) || !isObjectId(praxisId)) {
    return res.status(400).json({ message: 'Invalid praxis ID or fields' });
  }
  try {
    if (!await Praxis.exists({ _id: praxisId })) {
      return res.status(404).json({ message: 'Praxis not found' });
    }
    const filter = { user: req.user._id, praxis: praxisId };
    const existing = await Favorite.findOneAndDelete(filter);
    if (existing) {
      return res.status(200).json({ message: 'Removed from favorites' });
    }
    const favorite = await Favorite.create(filter);
    res.status(201).json(serializeFavorite(favorite));
  } catch {
    res.status(500).json({ message: 'Error toggling favorite' });
  }
}

export async function getFavoritesByUser(req, res) {
  try {
    const favorites = await Favorite.find({ user: req.user._id }).populate('praxis');
    res.status(200).json(favorites.map(serializeFavorite));
  } catch {
    res.status(500).json({ message: 'Error fetching favorites' });
  }
}
