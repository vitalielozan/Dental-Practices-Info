import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { createSelector } from '@reduxjs/toolkit';
import {
  getPraxisComments,
  createComment,
  updateComment,
  deleteComment,
} from '@/services/apiComments.js';

export const fetchCommentsThunk = createAsyncThunk(
  'comments/fetchByPraxis',
  async (praxisId, { rejectWithValue }) => {
    try {
      const data = await getPraxisComments(praxisId);
      return { praxisId, comments: data };
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  }
);

export const createCommentThunk = createAsyncThunk(
  'comments/create',
  async ({ text, rating, praxisId }, { rejectWithValue }) => {
    try {
      const data = await createComment(text, rating, praxisId);
      return { praxisId, comment: data };
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  }
);

export const editCommentThunk = createAsyncThunk(
  'comments/edit',
  async ({ commentId, text, rating }, { rejectWithValue }) => {
    try {
      const data = await updateComment(commentId, text, rating);
      return { comment: data };
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  }
);

export const deleteCommentThunk = createAsyncThunk(
  'comments/delete',
  async ({ commentId, praxisId }, { rejectWithValue }) => {
    try {
      await deleteComment(commentId);
      return { commentId, praxisId };
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  }
);

const initialState = {
  byPraxis: {},
  loading: false,
  error: null,
};

const commentsSlice = createSlice({
  name: 'comments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCommentsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCommentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.byPraxis[action.payload.praxisId] = action.payload.comments;
      })
      .addCase(fetchCommentsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })

      .addCase(createCommentThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCommentThunk.fulfilled, (state, action) => {
        state.loading = false;
        const { praxisId, comment } = action.payload;
        state.byPraxis[praxisId] = [
          comment,
          ...(state.byPraxis[praxisId] || []),
        ];
      })
      .addCase(createCommentThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })

      .addCase(editCommentThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editCommentThunk.fulfilled, (state, action) => {
        state.loading = false;
        const updated = action.payload.comment;
        const praxisId = updated.praxis;
        if (state.byPraxis[praxisId]) {
          state.byPraxis[praxisId] = state.byPraxis[praxisId].map((c) =>
            c._id === updated._id ? updated : c
          );
        }
      })
      .addCase(editCommentThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })

      .addCase(deleteCommentThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCommentThunk.fulfilled, (state, action) => {
        state.loading = false;
        const { commentId, praxisId } = action.payload;
        if (state.byPraxis[praxisId]) {
          state.byPraxis[praxisId] = state.byPraxis[praxisId].filter(
            (c) => c._id !== commentId
          );
        }
      })
      .addCase(deleteCommentThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

// Selector to get average rating from comments
export const selectAverageRatingByPraxis = (praxisId) =>
  createSelector(
    (state) => state.comments.byPraxis,
    (byPraxis) => {
      const comments = byPraxis[praxisId] || [];
      if (comments.length === 0) {
        return { averageRating: 0, totalRatings: 0 };
      }
      const sum = comments.reduce((acc, comment) => acc + comment.rating, 0);
      return {
        averageRating: sum / comments.length,
        totalRatings: comments.length,
      };
    }
  );

export default commentsSlice.reducer;
