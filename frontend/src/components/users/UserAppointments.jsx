import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getMyAppointments,
  deleteAppointment,
} from '@/services/apiAppointments.js';
import { Link } from 'react-router-dom';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

const UserAppointments = () => {
  const { t } = useTranslation('userAppointments');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        const data = await getMyAppointments();
        setAppointments(data);
      } catch (err) {
        console.error(err);
        setError(apiErrorMessage(err, t, t('errorCancellingAppointment')));
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, [t]);

  const futureAppointments = appointments.filter(
    (appointment) => new Date(appointment.date) > new Date(),
  );

  const handleDelete = async (id) => {
    if (!window.confirm(t('cancelConfirmation'))) return;

    try {
      await deleteAppointment(id);
      setAppointments((prev) => prev.filter((a) => a._id !== id));
      setSuccess(t('appointmentCancelled'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError(apiErrorMessage(err, t, t('errorCancellingAppointment')));
    }
  };

  if (loading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600'></div>
      </div>
    );
  }

  return (
    <div className='max-w-4xl mx-auto px-4 py-8'>
      <div className='mb-8'>
        <h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-2'>
          {t('myAppointments')}
        </h1>
        <p className='text-gray-600 dark:text-gray-400'>
          {t('manageAppointments')}
        </p>
      </div>

      {error && (
        <div className='mb-6 p-4 rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800'>
          <p className='text-red-800 dark:text-red-300 text-sm font-medium'>
            {error}
          </p>
        </div>
      )}
      {success && (
        <div className='mb-6 p-4 rounded-lg bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800'>
          <p className='text-green-800 dark:text-green-300 text-sm font-medium'>
            {success}
          </p>
        </div>
      )}

      {futureAppointments.length === 0 ? (
        <div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center'>
          <div className='text-gray-400 dark:text-gray-500 mb-4'>
            <svg
              className='w-12 h-12 mx-auto opacity-50'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'
              />
            </svg>
          </div>
          <p className='text-gray-600 dark:text-gray-400 mb-4'>
            {t('noFutureAppointments')}
          </p>
          <Link
            to='/praxen'
            className='inline-block px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors'
          >
            {t('toPracticeOverview')}
          </Link>
        </div>
      ) : (
        <div className='space-y-4'>
          {futureAppointments.map((appointment) => (
            <div
              key={appointment._id}
              className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-all'
            >
              <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
                <div className='flex-1'>
                  <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
                    {appointment.praxis?.title || 'Praxis'}
                  </h3>
                  <div className='flex flex-col md:flex-row gap-4 mt-3 text-sm'>
                    <div className='flex items-center gap-2 text-gray-600 dark:text-gray-400'>
                      <svg
                        className='w-4 h-4'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'
                        />
                      </svg>
                      {new Date(appointment.date).toLocaleDateString('de-DE')}
                    </div>
                    <div className='flex items-center gap-2 text-gray-600 dark:text-gray-400'>
                      <svg
                        className='w-4 h-4'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M12 8v4l3 2m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
                        />
                      </svg>
                      {new Date(appointment.date).toLocaleTimeString('de-DE', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
                <div className='flex gap-2'>
                  <Link
                    to={`/praxis/${appointment.praxis?._id}`}
                    className='px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors'
                  >
                    {t('toPractice')}
                  </Link>
                  <button
                    onClick={() => handleDelete(appointment._id)}
                    className='px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors'
                  >
                    {t('cancel')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserAppointments;
