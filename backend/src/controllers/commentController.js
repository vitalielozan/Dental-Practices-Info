import Comment from '../models/Comment.js';
import Praxis from '../models/Praxis.js';
import { hasOnlyFields } from '../middleware/authorization.js';
import { serializeComment } from '../services/resourceSerializers.js';

const validText = (value) => typeof value === 'string' && value.trim().length >= 3;
const validRating = (value) => Number.isInteger(value) && value >= 1 && value <= 5;

export async function getCommentsByPraxis(req, res) {
  try {
    const comments = await Comment.find({ praxis: req.params.praxisId })
      .populate('user', '_id fullName')
      .sort({ createdAt: -1 });
    res.status(200).json(comments.map(serializeComment));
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
    if (!await Praxis.exists({ _id: praxisId })) {
      return res.status(404).json({ message: 'Praxis not found' });
    }
    const comment = new Comment({
      text: text.trim(), rating, user: req.user._id, praxis: praxisId,
    });
    await comment.save();
    await comment.populate('user', '_id fullName');
    res.status(201).json(serializeComment(comment));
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
    const fields = {};
    if (text !== undefined) fields.text = text.trim();
    if (rating !== undefined) fields.rating = rating;
    const comment = await Comment.findOneAndUpdate(
      { _id: req.params.commentId, user: req.user._id },
      { $set: fields },
      { returnDocument: 'after', runValidators: true },
    ).populate('user', '_id fullName');
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    res.status(200).json(serializeComment(comment));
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
