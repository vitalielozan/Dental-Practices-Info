import mongoose from 'mongoose';

const CommentSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      minlength: 3,
      maxlength: 2000,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      validate: Number.isInteger,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    praxis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Praxis',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

CommentSchema.index({ praxis: 1, createdAt: -1, _id: -1 });

const Comment = mongoose.model('Comment', CommentSchema);

export default Comment;
