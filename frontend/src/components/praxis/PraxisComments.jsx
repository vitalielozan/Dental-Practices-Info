import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Trash2, Edit, Star } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { createSelector } from '@reduxjs/toolkit';
import { useTranslation } from 'react-i18next';
import { isPublicDemo } from '@/services/publicDemo.js';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';
import Feedback from '@/components/Feedback.jsx';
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
  const { t, i18n } = useTranslation(['comments', 'common']);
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
    if (!onChange) {
      return (
        <p className='df-meta df-rating'>
          <Star size={16} aria-hidden='true' />
          {t('ratingChoice', { value: rating })}
        </p>
      );
    }
    return (
      <div className='flex flex-wrap gap-1' role='group' aria-label={t('yourRating')}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type='button'
            onClick={() => onChange(star)} className='df-icon-button df-review-star'
            aria-label={t('ratingChoice', { value: star })} aria-pressed={star === rating}
          >
            <Star
              size={20}
              aria-hidden='true' className={star <= rating ? 'fill-current' : ''}
            />
          </button>
        ))}
      </div>
    );
  }, [t]);

  return (
    <section className='df-panel'>
        <h2>{t('title')}</h2>

        {error && <Feedback tone='error'>{error}</Feedback>}

        {isLoggedIn && !userHasCommented && (
          <div className='card  border mb-4'>
            <div className='card-body'>
              <p className='text-sm font-medium'>{t('yourRating')}</p>
              <div className='mb-3'>{renderStars(newRating, setNewRating)}</div>

              <textarea aria-label={t('reviewText')}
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

        {!isLoggedIn && !isPublicDemo && <p className='df-muted mb-4'>{t('loginToComment')}</p>}

        {isLoggedIn && userHasCommented && (
          <Feedback tone='success'>{t('alreadyCommented')}</Feedback>
        )}

        <div className='space-y-4'>
          {comments.length === 0 ? (
            <p className='df-muted'>{t(loading ? 'common:loading' : 'beFirst')}</p>
          ) : (
            comments.map((comment) => (
              <div key={comment._id} className='card bg-base-200 border border-base-300'>
                <div className='card-body p-4'>
                  {editingId === comment._id ? (
                    <>
                      <p className='mb-2 text-sm font-medium'>
                        {t('editRating')}
                      </p>
                      {renderStars(editRating, setEditRating)}
                      <textarea aria-label={t('reviewText')}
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
                        {currentUser && currentUser._id === comment.user?._id && (
                          <div className='flex gap-2'>
                            <button
                              onClick={() => startEdit(comment)}
                              type='button' className='df-icon-button' aria-label={t('editReview')}
                            >
                              <Edit size={18} aria-hidden='true' />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(comment._id)}
                              type='button' className='df-icon-button text-error' aria-label={t('deleteReview')}
                            >
                              <Trash2 size={18} aria-hidden='true' />
                            </button>
                          </div>
                        )}
                      </div>

                      {renderStars(comment.rating)}

                      <p className='mt-2 '>{comment.text}</p>

                      <p className='mt-2 text-xs'>
                        {new Date(comment.createdAt).toLocaleDateString(i18n.resolvedLanguage, { timeZone: 'Europe/Berlin' })}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
    </section>
  );
}

export default PraxisComments;
