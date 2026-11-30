import {
  editUserFromApi,
  updateProfileImageApi,
} from '@/services/apiUsers.js';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const initialState = {
  currentUser: null,
  token: null,
};

const safeUser = (user) => user ? {
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  profileImageUrl: user.profileImageUrl ?? null,
} : null;

export const editUserThunk = createAsyncThunk(
  'users/editUser',
  async ({ userId, oldPassword, newPassword }) => {
    const response = await editUserFromApi(userId, oldPassword, newPassword);
    return response;
  },
);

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
    setLogin: (state, action) => {
      state.currentUser = safeUser(action.payload.user);
      state.token = action.payload.token;
    },

    setLogout: (state) => {
      state.currentUser = null;
      state.token = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(editUserThunk.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.currentUser = safeUser(action.payload.user);
      })
      .addCase(updateProfileImageThunk.fulfilled, (state, action) => {
        state.currentUser = {
          ...state.currentUser,
          profileImageUrl: action.payload.user.profileImageUrl,
        };
      });
  },
});

export const { setLogin, setLogout } = usersSlice.actions;
export default usersSlice.reducer;
