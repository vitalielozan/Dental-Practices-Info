import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

export const setFavorite = async (praxisId, selected) => {
  await axiosInstance.request({ method: selected ? 'PUT' : 'DELETE', url: API_PATHS.FAVORITES.ITEM(praxisId) });
};

export const getMyFavorites = async (signal) => {
  const res = await axiosInstance.get(API_PATHS.FAVORITES.GET_ME, { signal });
  return res.data;
};
