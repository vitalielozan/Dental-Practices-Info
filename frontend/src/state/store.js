import { configureStore } from '@reduxjs/toolkit';
import praxenReducer from './praxenSlice.js';
import usersReducer, { setSession } from './usersSlice.js';
import commentsReducer from './commentsSlice.js';
import { combineReducers } from 'redux';
import { setSessionListener } from '@/services/axiosInstance.js';

const appReducer = combineReducers({
  praxen: praxenReducer,
  users: usersReducer,
  comments: commentsReducer,
});

function rootReducer(state, action) {
  if (state && setSession.match(action) && state.users.currentUser?._id !== action.payload.user?._id) {
    state = { ...state, praxen: { ...praxenReducer(undefined, action), mode: state.praxen.mode } };
  }
  return appReducer(state, action);
}

export const store = configureStore({ reducer: rootReducer });

setSessionListener((status, user) => store.dispatch(setSession({ status, user: user ?? null })));
