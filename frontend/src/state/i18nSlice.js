import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  locale: localStorage.getItem('locale') === 'en' ? 'en' : 'de',
};

const i18nSlice = createSlice({
  name: 'i18n',
  initialState,
  reducers: {
    setLocale: (state, action) => {
      state.locale = action.payload;
      localStorage.setItem('locale', action.payload);
    },
  },
});

export const { setLocale } = i18nSlice.actions;
export default i18nSlice.reducer;
