import {
  updateProfileImageApi,
} from '@/services/apiUsers.js';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const initialState = {
  currentUser: null,
  status: 'restoring',
};

const safeUser = (user) => user ? {
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  profileImageUrl: user.profileImageUrl ?? null,
} : null;

export const updateProfileImageThunk = createAsyncThunk(
  'users/updateProfileImage',
  async ({ userId, profileImageUrl }, { rejectWithValue }) => {
    try {
      const response = await updateProfileImageApi(userId, profileImageUrl);
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Error updating image',
      );
    }
  },
);

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setSession: (state, { payload }) => {
      state.status = payload.status;
      state.currentUser = safeUser(payload.user);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(updateProfileImageThunk.fulfilled, (state, action) => {
        if (state.currentUser?._id === action.payload.user._id) {
          state.currentUser.profileImageUrl = action.payload.user.profileImageUrl;
        }
      });
  },
});

export const { setSession } = usersSlice.actions;
export default usersSlice.reducer;
