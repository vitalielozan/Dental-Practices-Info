import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Praxis from '../models/Praxis.js';

// Get all comments for a praxis
export async function getCommentsByPraxis(req, res) {
  try {
    const { praxisId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(praxisId)) {
      return res.status(400).json({ error: 'Invalid praxis ID' });
    }

    const comments = await Comment.find({ praxis: praxisId })
      .populate('user', 'fullName')
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching comments',
      error: error.message,
    });
  }
}

// Create a new comment
export async function createComment(req, res) {
  try {
    const { text, rating, praxisId } = req.body;

    if (!text || !rating || !praxisId) {
      return res.status(400).json({
        message: 'Missing required fields: text, rating, praxisId',
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        message: 'Rating must be between 1 and 5',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(praxisId)) {
      return res.status(400).json({ error: 'Invalid praxis ID' });
    }

    // Check if praxis exists
    const praxis = await Praxis.findById(praxisId);
    if (!praxis) {
      return res.status(404).json({ message: 'Praxis not found' });
    }

    const newComment = new Comment({
      text,
      rating,
      user: req.user._id,
      praxis: praxisId,
    });

    const savedComment = await newComment.save();
    const populatedComment = await savedComment.populate('user', 'fullName');

    res.status(201).json(populatedComment);
  } catch (error) {
    res.status(500).json({
      message: 'Error creating comment',
      error: error.message,
    });
  }
}

// Update a comment
export async function updateComment(req, res) {
  try {
    const { commentId } = req.params;
    const { text, rating } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user owns the comment
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'You can only edit your own comments',
      });
    }

    if (text) comment.text = text;
    if (rating) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({
          message: 'Rating must be between 1 and 5',
        });
      }
      comment.rating = rating;
    }

    const updatedComment = await comment.save();
    await updatedComment.populate('user', 'fullName');

    res.status(200).json(updatedComment);
  } catch (error) {
    res.status(500).json({
      message: 'Error updating comment',
      error: error.message,
    });
  }
}

// Delete a comment
export async function deleteComment(req, res) {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user owns the comment
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'You can only delete your own comments',
      });
    }

    await comment.deleteOne();
    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error deleting comment',
      error: error.message,
    });
  }
}
