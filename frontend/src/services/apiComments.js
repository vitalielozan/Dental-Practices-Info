import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

export const getPraxisComments = async (praxisId, signal) => {
  const response = await axiosInstance.get(
    API_PATHS.COMMENTS.GET_PRAXIS_COMMENTS(praxisId), { signal },
  );
  return response.data;
};

export const createComment = async (text, rating, praxisId) => {
  const response = await axiosInstance.post(API_PATHS.COMMENTS.CREATE, {
    text,
    rating,
    praxisId,
  });
  return response.data;
};

export const updateComment = async (commentId, text, rating) => {
  const response = await axiosInstance.patch(
    API_PATHS.COMMENTS.UPDATE(commentId),
    { text, rating },
  );
  return response.data;
};

export const deleteComment = async (commentId) => {
  const response = await axiosInstance.delete(
    API_PATHS.COMMENTS.DELETE(commentId),
  );
  return response.data;
};
