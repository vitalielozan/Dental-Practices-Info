import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

export const toggleFavoriteApi = async (praxisId) => {
  const res = await axiosInstance.post(API_PATHS.FAVORITES.TOGGLE, {
    praxisId,
  });
  return res.data;
};

export const getMyFavorites = async () => {
  const res = await axiosInstance.get(API_PATHS.FAVORITES.GET_ME);
  return res.data;
};
