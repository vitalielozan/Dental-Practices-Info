import { configureStore } from '@reduxjs/toolkit';
import praxenReducer from './praxenSlice.js';
import searchReducer from './searchSlice.js';
import usersReducer from './usersSlice.js';
import commentsReducer from './commentsSlice.js';
import i18nReducer from './i18nSlice.js';
import { combineReducers } from 'redux';
import storage from 'redux-persist/lib/storage';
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

const persistConfig = {
  key: 'root',
  storage: persistedStorage,
  whitelist: ['praxen', 'search', 'users', 'comments', 'i18n'],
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

export const persistor = persistStore(store);
