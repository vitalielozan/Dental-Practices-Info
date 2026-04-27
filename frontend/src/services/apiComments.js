import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

// Get all comments for a praxis
export const getPraxisComments = async (praxisId) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.COMMENTS.GET_PRAXIS_COMMENTS(praxisId)
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Create a new comment
export const createComment = async (text, rating, praxisId) => {
  try {
    const response = await axiosInstance.post(API_PATHS.COMMENTS.CREATE, {
      text,
      rating,
      praxisId,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Update a comment
export const updateComment = async (commentId, text, rating) => {
  try {
    const response = await axiosInstance.patch(
      API_PATHS.COMMENTS.UPDATE(commentId),
      {
        text,
        rating,
      }
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Delete a comment
export const deleteComment = async (commentId) => {
  try {
    const response = await axiosInstance.delete(
      API_PATHS.COMMENTS.DELETE(commentId)
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
