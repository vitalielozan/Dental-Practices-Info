import React, { useEffect, useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, MapPin, Heart, Trash2, Edit, Star } from 'lucide-react';
import { getPraxisThunk } from '@/state/praxenSlice.js';
import { setFavorite, getMyFavorites } from '@/services/apiFavorites.js';
import { createAppointment } from '@/services/apiAppointments.js';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';
import PraxisComments from './PraxisComments.jsx';
import { selectAverageRatingByPraxis } from '@/state/commentsSlice.js';
import { Mail, Phone } from 'lucide-react';

const PraxisDetails = () => {
  const { t } = useTranslation(['praxis', 'userPraxis']);
  const currentPraxis = useSelector((state) => state.praxen?.currentPraxis);
  const loading = useSelector((state) => state.praxen.loading);
  const currentUser = useSelector((state) => state.users.currentUser);
  const { id } = useParams();
  const praxis = currentPraxis?._id === id ? currentPraxis : null;
  const dispatch = useDispatch();
  const todayDate = new Date();
  const today = todayDate.toLocaleString('de-DE', { weekday: 'long' });
  const todayLabels = [
    today.toLowerCase().trim(),
    todayDate.toLocaleString('en-US', { weekday: 'long' }).toLowerCase().trim(),
  ];
  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [creatingAppointment, setCreatingAppointment] = useState(false);
  const [appointmentError, setAppointmentError] = useState('');
  const [appointmentSuccess, setAppointmentSuccess] = useState('');

  // Get average rating from comments
  const selectAverageForPraxis = useMemo(
    () => selectAverageRatingByPraxis(id),
    [id],
  );
  const averageData = useSelector(selectAverageForPraxis);
  const averageRating = averageData.averageRating || 0;
  const totalRatings = averageData.totalRatings || 0;

  const todayHours = praxis?.workingHours.find((wh) =>
    todayLabels.includes(wh.day?.toLowerCase().trim()),
  );

  useEffect(() => {
    const fetchPraxis = async () => {
      try {
        await dispatch(getPraxisThunk(id)).unwrap();
        if (currentUser?.role === 'patient') {
          const favorites = await getMyFavorites();
          const isFav = favorites.some((fav) => fav.praxisId === id);
          setIsFavorite(isFav);
        }
      } catch (error) {
        console.error('Error fetching praxis', error);
        toast.error(apiErrorMessage(error, t, t('praxis:failedLoadPractice')));
      }
    };
    fetchPraxis();
  }, [id, dispatch, currentUser, t]);

  const handleToggleFavorite = async () => {
    if (currentUser?.role !== 'patient') {
      toast.warning(t('praxis:onlyPatients'));
      return;
    }
    if (savingFavorite) return;
    setSavingFavorite(true);
    try {
      await setFavorite(id, !isFavorite);
      setIsFavorite(!isFavorite);
      toast.success(
        isFavorite
          ? t('praxis:removedFromFavorites')
          : t('praxis:addedToFavorites'),
      );
    } catch (error) {
      toast.error(apiErrorMessage(error, t, t('praxis:failedToUpdateFavorite')));
    } finally {
      setSavingFavorite(false);
    }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    setAppointmentError('');
    setAppointmentSuccess('');
    setCreatingAppointment(true);

    try {
      if (!appointmentDate) {
        setAppointmentError(t('praxis:selectDateAndTime'));
        setCreatingAppointment(false);
        return;
      }

      await createAppointment({ praxisId: id, date: appointmentDate });
      setAppointmentDate('');
      setAppointmentSuccess(t('praxis:appointmentRequested'));
      setTimeout(() => setAppointmentSuccess(''), 3000);
    } catch (err) {
      const code = err.response?.data?.code;
      setAppointmentError(code === 'INVALID_APPOINTMENT_TIME' ? t('praxis:invalidAppointmentTime') :
        code === 'DUPLICATE_APPOINTMENT' ? t('praxis:duplicateAppointment') : apiErrorMessage(err, t, t('praxis:errorCreatingAppointment')));
    } finally {
      setCreatingAppointment(false);
    }
  };

  if (loading) {
    return (
      <section className='px-4 py-10'>
        <div className='container-xl lg:container m-auto text-center'>
          <span className='loading loading-spinner loading-xl'></span>
        </div>
      </section>
    );
  }

  if (!praxis) return <section className='container mx-auto p-6'>
    <p role='alert'>{t('praxis:failedLoadPractice')}</p>
    <Link to='/praxen' className='btn mt-3'>{t('praxis:backToOverview')}</Link>
  </section>;

  return (
    <>
      <section>
        <div className='container m-auto py-6 px-6'>
          <Link to='/' className='flex items-center'>
            <ArrowLeft className='mr-2' />
            {t('praxis:backToOverview')}
          </Link>
        </div>
      </section>
      <section className=''>
        <div className='container m-auto py-10 px-6'>
          <div className='grid grid-cols-1 md:grid-cols-2 w-full gap-6'>
            <main>
              <div className='border-base-content p-6 rounded-lg shadow-md text-center md:text-left'>
                <div className='text-base-content mb-4'>{praxis?.type}</div>
                <div className='flex justify-between items-center'>
                  <h1 className='text-3xl font-semibold text-indigo-800 mb-4'>
                    {praxis?.title}
                  </h1>
                  {currentUser?.role === 'patient' && (
                    <button
                      onClick={handleToggleFavorite}
                      disabled={savingFavorite}
                      className='btn btn-ghost btn-circle text-2xl'
                      title={
                        isFavorite
                          ? t('praxis:removeFromFavorites')
                          : t('praxis:addToFavorites')
                      }
                    >
                      {isFavorite ? (
                        <Heart className='text-red-500 fill-red-500' />
                      ) : (
                        <Heart className='text-gray-400' />
                      )}
                    </button>
                  )}
                </div>
                {praxis?.services && praxis?.services.length > 0 && (
                  <>
                    <h3 className='text-indigo-800 text-lg font-bold m-2'>
                      {t('praxis:services')}
                    </h3>
                    <ul className='list-disc list-inside text-base-content mb-4'>
                      {praxis?.services.map((service, index) => (
                        <li key={index}>{service}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div className='border-gray-200 dark:border-gray-700 p-6 rounded-lg shadow-md mt-6'>
                <h3 className='text-indigo-800 text-lg font-bold mb-2'>
                  {t('praxis:hours')}
                </h3>
                {todayHours ? (
                  <>
                    <p className='my-2 text-base-content'>
                      {t('praxis:today')} : {todayHours.open} Uhr -
                      {todayHours.close} Uhr
                    </p>
                    {todayHours.close !== '12:00' ? (
                      <p className='my-2 text-xs text-base-content'>
                        {t('praxis:break')}: 12:00 Uhr - 14:00 Uhr
                      </p>
                    ) : (
                      ''
                    )}
                  </>
                ) : (
                  <p className='my-2 text-base-content'>{t('praxis:closed')}</p>
                )}

                <button
                  className='btn btn-info'
                  onClick={() =>
                    document.getElementById('my_modal_workingHours').showModal()
                  }
                >
                  {t('praxis:allHours')}
                </button>

                <dialog id='my_modal_workingHours' className='modal'>
                  <div className='modal-box'>
                    <form method='dialog'>
                      <button className='btn btn-sm btn-circle btn-ghost absolute right-2 top-2'>
                        ✕
                      </button>
                    </form>
                    <h3 className='font-bold text-2xl mb-2'>
                      {t('praxis:hours')}
                    </h3>
                    <hr className='my-4' />
                    <ul className='space-y-2'>
                      {praxis?.workingHours.map((day, i) => (
                        <li
                          key={i}
                          className={`flex items-center justify-between gap-12 px-10  ${
                            todayLabels.includes(day.day?.toLowerCase().trim())
                              ? 'font-bold text-indigo-800'
                              : 'text-base-content'
                          }`}
                        >
                          <span>{day.day}:</span>
                          {day.open} - {day.close}
                        </li>
                      ))}
                    </ul>
                  </div>
                </dialog>
                <hr className='my-4' />
                <h3 className='text-indigo-800 text-lg font-bold mt-4'>
                  {t('userPraxis:address')}
                </h3>
                <div className='space-y-2 mb-2'>
                  {praxis?.praxis.address.map((addr, index) => (
                    <address key={index} className='p-3'>
                      {praxis?.title} <br />
                      {addr.street} {addr.hausNr} <br />
                      {addr.zip} <br />
                      {addr.city} <br />
                      {praxis?.location} <br />
                    </address>
                  ))}
                </div>
              </div>
            </main>
            <aside>
              <div className='text-base-content p-6 rounded-lg shadow-md border-gray-200 dark:border-gray-700'>
                <h3 className='text-xl font-semibold text-indigo-800 mb-6'>
                  {t('praxis:praxisInfo')}
                </h3>
                <p className='my-2 text-base-content'>
                  {praxis?.praxis.description}
                </p>
                <hr className='my-4' />
                <h3 className='text-xl text-indigo-800'>
                  {t('praxis:contactEmail')}
                </h3>
                <div className='flex items-center gap-2'>
                  <Mail />
                  <p className='my-2 text-lg p-2 font-bold'>
                    {praxis?.praxis.contactEmail}
                  </p>
                </div>
                <h3 className='text-xl text-indigo-800'>
                  {t('praxis:contactPhone')}
                </h3>
                <div className='flex items-center gap-2'>
                  <Phone />
                  <p className='my-2 p-2 text-lg font-bold'>
                    {praxis?.praxis.contactPhone}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Appointment Form Section */}
      {currentUser?.role === 'patient' && (
        <section className='py-10 px-6 '>
          <div className='container m-auto'>
            <h2 className='text-2xl font-bold mb-8 text-center'>
              {t('praxis:requestAppointment')}
            </h2>
            <div className='max-w-2xl mx-auto rounded-xl shadow-md border border-gray-200 dark:border-gray-700 p-6'>
              {appointmentError && (
                <div className='mb-6 p-4 rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800'>
                  <p className='text-red-800 dark:text-red-300 text-sm font-medium'>
                    {appointmentError}
                  </p>
                </div>
              )}
              {appointmentSuccess && (
                <div className='mb-6 p-4 rounded-lg bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800'>
                  <p className='text-green-800 dark:text-green-300 text-sm font-medium'>
                    {appointmentSuccess}
                  </p>
                </div>
              )}
              <form onSubmit={handleCreateAppointment} className='space-y-4'>
                <p className='text-sm'>{t('praxis:confirmationPolicy')}</p>
                <div>
                  <label htmlFor='appointment-time' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                    {t('praxis:dateTime')}
                  </label>
                  <input
                    type='datetime-local'
                    id='appointment-time'
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className='w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white'
                    disabled={creatingAppointment}
                  />
                </div>
                <div className='flex gap-3 pt-2'>
                  <button
                    type='submit'
                    disabled={creatingAppointment || !appointmentDate}
                    className='flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
                  >
                    {creatingAppointment
                      ? t('praxis:creating')
                      : t('praxis:bookAppointment')}
                  </button>
                  <button
                    type='reset'
                    onClick={() => {
                      setAppointmentDate('');
                      setAppointmentError('');
                    }}
                    className='flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors'
                  >
                    {t('praxis:reset')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* Comments and Ratings Section */}
      <section className=' py-10 px-6'>
        <div className='container m-auto'>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            <div className='md:col-span-2'>
              <PraxisComments praxisId={id} />
            </div>
            <aside>
              <div className='card shadow-md'>
                <div className='card-body p-6'>
                  <h3 className='card-title mb-4'>{t('praxis:rating')}</h3>

                  <div className='text-center'>
                    <div className='text-5xl font-bold text-indigo-800 mb-2'>
                      {averageRating > 0 ? averageRating.toFixed(1) : 'N/A'}
                    </div>

                    {averageRating > 0 && (
                      <div className='flex justify-center gap-1 mb-3'>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`text-2xl ${
                              star <= Math.round(averageRating)
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    <p className='text-sm text-gray-600'>
                      {totalRatings === 0
                        ? t('praxis:noRatings')
                        : `${t('praxis:basedOn')} ${totalRatings} ${
                            totalRatings !== 1
                              ? t('praxis:ratings')
                              : t('praxis:rating')
                          }`}
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
};

export default PraxisDetails;
