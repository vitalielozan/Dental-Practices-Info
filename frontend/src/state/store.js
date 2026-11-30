import { configureStore } from '@reduxjs/toolkit';
import praxenReducer from './praxenSlice.js';
import searchReducer from './searchSlice.js';
import usersReducer, { setSession } from './usersSlice.js';
import commentsReducer from './commentsSlice.js';
import i18nReducer from './i18nSlice.js';
import { combineReducers } from 'redux';
import storage from 'redux-persist/lib/storage';
import { setSessionListener } from '@/services/axiosInstance.js';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';

const persistedStorage = storage?.default ?? storage;

// Old persistence contained full user objects and JWTs. Delete it without reading or logging it.
try {
  localStorage.removeItem('persist:root');
  localStorage.removeItem('token');
} catch {
  // Storage may be disabled; authentication remains memory-only.
}

const persistConfig = {
  key: 'ui-v2',
  storage: persistedStorage,
  whitelist: ['i18n'],
};

const appReducer = combineReducers({
  praxen: praxenReducer,
  users: usersReducer,
  search: searchReducer,
  comments: commentsReducer,
  i18n: i18nReducer,
});

function rootReducer(state, action) {
  if (state && setSession.match(action) && state.users.currentUser?._id !== action.payload.user?._id) {
    state = { ...state, praxen: { ...praxenReducer(undefined, action), mode: state.praxen.mode } };
  }
  return appReducer(state, action);
}

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

setSessionListener((status, user) => store.dispatch(setSession({ status, user: user ?? null })));

export const persistor = persistStore(store);
