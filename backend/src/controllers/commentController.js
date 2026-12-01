import Comment from '../models/Comment.js';
import Praxis from '../models/Praxis.js';
import { hasOnlyFields } from '../middleware/authorization.js';
import { serializeComment } from '../services/resourceSerializers.js';
import { activePractice, withMutationScope } from '../services/practiceLifecycle.js';

const validText = (value) => typeof value === 'string' && value.length <= 2000 && value.trim().length >= 3 &&
  !/[\p{Cc}]/u.test(value.replace(/[\t\r\n]/g, ''));
const validRating = (value) => Number.isInteger(value) && value >= 1 && value <= 5;
const practiceAvailable = (id) => Praxis.exists({ _id: id, ...activePractice });

export async function getCommentsByPraxis(req, res) {
  try {
    if (!await practiceAvailable(req.params.praxisId)) return res.status(404).json({ message: 'Praxis not found' });
    const comments = await Comment.find({ praxis: req.params.praxisId })
      .populate('user', '_id fullName')
      .sort({ createdAt: -1, _id: -1 });
    res.status(200).json(comments.filter((comment) => validRating(comment.rating) && validText(comment.text)).map(serializeComment));
  } catch {
    res.status(500).json({ message: 'Error fetching comments' });
  }
}

export async function createComment(req, res) {
  const { text, rating, praxisId } = req.body || {};
  if (!hasOnlyFields(req.body, ['text', 'rating', 'praxisId']) ||
    !validText(text) || !validRating(rating)) {
    return res.status(400).json({ message: 'Invalid comment fields' });
  }
  try {
    return await withMutationScope('practice', praxisId, async () => {
      if (!await practiceAvailable(praxisId)) return res.status(404).json({ message: 'Praxis not found' });
      const comment = new Comment({ text: text.trim(), rating, user: req.user._id, praxis: praxisId });
      await comment.save();
      await comment.populate('user', '_id fullName');
      return res.status(201).json(serializeComment(comment));
    });
  } catch {
    res.status(500).json({ message: 'Error creating comment' });
  }
}

export async function updateComment(req, res) {
  const { text, rating } = req.body || {};
  if (!hasOnlyFields(req.body, ['text', 'rating']) ||
    Object.keys(req.body).length === 0 ||
    (text !== undefined && !validText(text)) ||
    (rating !== undefined && !validRating(rating))) {
    return res.status(400).json({ message: 'Invalid comment fields' });
  }
  try {
    const owner = { _id: req.params.commentId, user: req.user._id };
    const existing = await Comment.findOne(owner);
    if (!existing) return res.status(404).json({ message: 'Comment not found' });
    const fields = {};
    if (text !== undefined) fields.text = text.trim();
    if (rating !== undefined) fields.rating = rating;
    return await withMutationScope('practice', existing.praxis, async () => {
      if (!await practiceAvailable(existing.praxis)) return res.status(404).json({ message: 'Comment not found' });
      const comment = await Comment.findOneAndUpdate(
        { ...owner, praxis: existing.praxis }, { $set: fields }, { returnDocument: 'after', runValidators: true },
      ).populate('user', '_id fullName');
      if (!comment) return res.status(404).json({ message: 'Comment not found' });
      return res.json(serializeComment(comment));
    });
  } catch {
    res.status(500).json({ message: 'Error updating comment' });
  }
}

export async function deleteComment(req, res) {
  try {
    const { deletedCount } = await Comment.deleteOne({ _id: req.params.commentId, user: req.user._id });
    if (!deletedCount) return res.status(404).json({ message: 'Comment not found' });
    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch {
    res.status(500).json({ message: 'Error deleting comment' });
  }
}
