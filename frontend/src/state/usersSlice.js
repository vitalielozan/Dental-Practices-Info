import { createSlice } from '@reduxjs/toolkit';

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

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setSession: (state, { payload }) => {
      state.status = payload.status;
      state.currentUser = safeUser(payload.user);
    },
    setProfileImage: (state, { payload }) => {
      if (state.currentUser?._id === payload._id) {
        state.currentUser.profileImageUrl = payload.profileImageUrl;
      }
    },
  },
});

export const { setSession, setProfileImage } = usersSlice.actions;
export default usersSlice.reducer;
