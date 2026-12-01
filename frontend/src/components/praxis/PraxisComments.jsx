import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Trash2, Edit, Star } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { createSelector } from '@reduxjs/toolkit';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';
import {
  fetchCommentsThunk,
  createCommentThunk,
  editCommentThunk,
  deleteCommentThunk,
} from '@/state/commentsSlice.js';

const selectCommentsByPraxis = (praxisId) =>
  createSelector(
    (state) => state.comments.byPraxis,
    (byPraxis) => byPraxis[praxisId] || [],
  );

function PraxisComments({ praxisId }) {
  const { t } = useTranslation('comments');
  const selectCommentsForPraxis = useMemo(
    () => selectCommentsByPraxis(praxisId),
    [praxisId],
  );
  const dispatch = useDispatch();
  const comments = useSelector(selectCommentsForPraxis);
  const [newComment, setNewComment] = useState('');
  const [newRating, setNewRating] = useState(5);
  const loading = useSelector((state) => state.comments.loading);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [error, setError] = useState(null);
  const currentUser = useSelector((state) => state.users.currentUser);
  const isLoggedIn = !!currentUser;

  const userHasCommented = useMemo(() => {
    if (!currentUser || !comments.length) return false;
    return comments.some((comment) => comment.user?._id === currentUser._id);
  }, [comments, currentUser]);

  useEffect(() => {
    dispatch(fetchCommentsThunk(praxisId))
      .unwrap()
      .catch((err) => {
        console.error(err);
        setError(apiErrorMessage(err, t, t('failedLoadComments')));
      });
  }, [dispatch, praxisId, t]);

  const handleAddComment = useCallback(async () => {
    if (!isLoggedIn) {
      setError(t('loginToComment'));
      return;
    }

    if (!newComment.trim()) {
      setError(t('cannotEmpty'));
      return;
    }

    try {
      await dispatch(
        createCommentThunk({ text: newComment, rating: newRating, praxisId }),
      ).unwrap();
      setNewComment('');
      setNewRating(5);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, t, t('failedCreateComment')));
      console.error(err);
    }
  }, [dispatch, isLoggedIn, newComment, newRating, praxisId, t]);

  const handleEditComment = useCallback(
    async (commentId) => {
      if (!editText.trim()) {
        setError(t('cannotEmpty'));
        return;
      }

      try {
        await dispatch(
          editCommentThunk({ commentId, text: editText, rating: editRating }),
        ).unwrap();
        setEditingId(null);
        setEditText('');
        setEditRating(5);
        setError(null);
      } catch (err) {
        setError(apiErrorMessage(err, t, t('failedUpdateComment')));
        console.error(err);
      }
    },
    [dispatch, editText, editRating, t],
  );

  const handleDeleteComment = useCallback(
    async (commentId) => {
      if (window.confirm(t('deleteConfirm'))) {
        try {
          await dispatch(deleteCommentThunk({ commentId, praxisId })).unwrap();
          setError(null);
        } catch (err) {
          setError(apiErrorMessage(err, t, t('failedDeleteComment')));
          console.error(err);
        }
      }
    },
    [dispatch, praxisId, t],
  );

  const startEdit = useCallback((comment) => {
    setEditingId(comment._id);
    setEditText(comment.text);
    setEditRating(comment.rating);
  }, []);

  const renderStars = useCallback((rating, onChange = null) => {
    return (
      <div className='flex gap-1'>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type='button'
            onClick={() => onChange && onChange(star)}
            className={`text-lg ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            } ${onChange ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <Star
              size={20}
              className={star <= rating ? 'fill-yellow-400' : ''}
            />
          </button>
        ))}
      </div>
    );
  }, []);

  return (
    <div className='card shadow-md'>
      <div className='card-body p-6'>
        <h3 className='card-title mb-2'>{t('title')}</h3>

        {error && <div className='mb-4 rounded p-3 text-red-700'>{error}</div>}

        {isLoggedIn && !userHasCommented && (
          <div className='card  border mb-4'>
            <div className='card-body'>
              <p className='text-sm font-medium'>{t('yourRating')}</p>
              <div className='mb-3'>{renderStars(newRating, setNewRating)}</div>

              <textarea
                maxLength={2000}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('sharExperience')}
                className='textarea textarea-bordered w-full'
                rows='4'
              />

              <div className='mt-3'>
                <button
                  onClick={handleAddComment}
                  disabled={loading || !newComment.trim()}
                  className='btn btn-primary'
                >
                  {loading ? t('posting') : t('postComment')}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isLoggedIn && (
          <div className='alert alert-info mb-4'>
            <div>{t('loginToComment')}</div>
          </div>
        )}

        {isLoggedIn && userHasCommented && (
          <div className='alert alert-success mb-4'>
            <div>{t('alreadyCommented')}</div>
          </div>
        )}

        <div className='space-y-4'>
          {comments.length === 0 ? (
            <p className='text-center text-gray-500'>{t('beFirst')}</p>
          ) : (
            comments.map((comment) => (
              <div key={comment._id} className='card shadow-sm'>
                <div className='card-body p-4'>
                  {editingId === comment._id ? (
                    <>
                      <p className='mb-2 text-sm font-medium'>
                        {t('editRating')}
                      </p>
                      {renderStars(editRating, setEditRating)}
                      <textarea
                        maxLength={2000}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className='textarea textarea-bordered w-full'
                        rows='4'
                      />
                      <div className='mt-3 flex gap-2'>
                        <button
                          onClick={() => handleEditComment(comment._id)}
                          disabled={loading}
                          className='btn btn-success btn-sm'
                        >
                          {t('save')}
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className='btn btn-ghost btn-sm'
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className='mb-2 flex items-center justify-between'>
                        <p className='font-medium '>
                          {comment.user?.fullName || t('anonymous')}
                        </p>
                        {currentUser?._id === comment.user?._id && (
                          <div className='flex gap-2'>
                            <button
                              onClick={() => startEdit(comment)}
                              className='text-blue-600 hover:text-blue-700'
                              title='Edit'
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(comment._id)}
                              className='text-red-600 hover:text-red-700'
                              title='Delete'
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        )}
                      </div>

                      {renderStars(comment.rating)}

                      <p className='mt-2 '>{comment.text}</p>

                      <p className='mt-2 text-xs'>
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default PraxisComments;
