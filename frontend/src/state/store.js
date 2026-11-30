import { configureStore } from '@reduxjs/toolkit';
import praxenReducer from './praxenSlice.js';
import searchReducer from './searchSlice.js';
import usersReducer from './usersSlice.js';
import commentsReducer from './commentsSlice.js';
import i18nReducer from './i18nSlice.js';
import { combineReducers } from 'redux';
import storage from 'redux-persist/lib/storage';
import { setTokenProvider } from '@/services/axiosInstance.js';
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

const rootReducer = combineReducers({
  praxen: praxenReducer,
  users: usersReducer,
  search: searchReducer,
  comments: commentsReducer,
  i18n: i18nReducer,
});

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

setTokenProvider(() => store.getState().users.token);

export const persistor = persistStore(store);
