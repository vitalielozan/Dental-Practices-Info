import Favorite from '../models/Favorite.js';

export async function toggleFavorite(req, res) {
  try {
    const userId = req.user._id;
    const { praxisId } = req.body;
    if (!praxisId)
      return res.status(400).json({ message: 'praxisId required' });

    const existing = await Favorite.findOne({ user: userId, praxis: praxisId });
    if (existing) {
      await existing.deleteOne();
      return res.status(200).json({ message: 'Removed from favorites' });
    }

    const fav = await Favorite.create({ user: userId, praxis: praxisId });
    res.status(201).json(fav);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error toggling favorite', error: error.message });
  }
}

export async function getFavoritesByUser(req, res) {
  try {
    const userId = req.user._id;
    const favs = await Favorite.find({ user: userId }).populate('praxis');
    res.status(200).json(favs);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error fetching favorites', error: error.message });
  }
}
