export const BASE_URL = import.meta.env.DEV
  ? import.meta.env.VITE_API_URL || '/api'
  : '/api';

export const API_PATHS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    FORGOT_PASSWORD: 'auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    GET_USER_INFO: '/auth/get-user',
    EDIT_USER: '/auth/edit-user',
    DELETE_USER: (userId) => `/auth/${userId}`,
  },
  PRAXEN: {
    ADD_PRAXIS: '/praxen',
    GET_ALL_PRAXEN: '/praxen',
    GET_USER_PRAXEN: (userId) => `/praxen/user/${userId}`,
    GET_PRAXIS: (praxisId) => `/praxen/${praxisId}`,
    EDIT_PRAXIS: (praxisId) => `/praxen/${praxisId}`,
    DELETE_PRAXIS: (praxisId) => `/praxen/${praxisId}`,
  },
  IMAGE: {
    UPLOAD_IMAGE: '/auth/upload-image',
    UPDATE_IMAGE: '/auth/update-image',
  },
  APPOINTMENTS: {
    CREATE: '/appointments',
    GET_ME: '/appointments/me',
    GET_DENTIST: '/appointments/dentist',
    DELETE: (id) => `/appointments/${id}`,
  },
  FAVORITES: {
    TOGGLE: '/favorites',
    GET_ME: '/favorites/me',
  },
  COMMENTS: {
    GET_PRAXIS_COMMENTS: (praxisId) => `/comments/${praxisId}`,
    CREATE: '/comments',
    UPDATE: (commentId) => `/comments/${commentId}`,
    DELETE: (commentId) => `/comments/${commentId}`,
  },
};
