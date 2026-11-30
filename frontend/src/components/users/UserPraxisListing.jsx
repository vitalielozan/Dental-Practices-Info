import React, { useEffect } from 'react';
import { getAllUserPraxen, deletePraxisThunk } from '@/state/praxenSlice.js';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  ArrowLeft,
  Edit,
  Trash2,
  Trash,
  SquarePen,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

const UserPraxisListing = () => {
  const navigate = useNavigate();
  const { t } = useTranslation(['userPraxis', 'praxis']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const praxen = useSelector((state) => state.praxen?.userPraxen);
  const loading = useSelector((state) => state.praxen.loading);
  const dispatch = useDispatch();
  const todayDate = new Date();
  const today = todayDate.toLocaleString('de-DE', { weekday: 'long' });
  const todayLabels = [
    today.toLowerCase().trim(),
    todayDate.toLocaleString('en-US', { weekday: 'long' }).toLowerCase().trim(),
  ];
  const praxis = praxen[0];
  const todayHours = praxis?.workingHours?.find((wh) =>
    todayLabels.includes(wh.day?.toLowerCase().trim()),
  );

  useEffect(() => {
    const fetchUserPraxen = async () => {
      try {
        if (currentUser?.role === 'dentist') {
          await dispatch(getAllUserPraxen(currentUser._id)).unwrap();
        }
      } catch (error) {
        console.error('Error fetching praxen', error);
        toast.error(apiErrorMessage(error, t, t('userPraxis:noPracticesFound')));
      }
    };
    fetchUserPraxen();
  }, [dispatch, currentUser, t]);

  const onDeleteClick = async (praxisId) => {
    try {
      await dispatch(deletePraxisThunk(praxisId)).unwrap();
      toast.success(t('userPraxis:deletedSuccessfully'));
      navigate('/dentist-dashboard');
    } catch (error) {
      console.error('Error deleting praxis', error);
      toast.error(apiErrorMessage(error, t, t('userPraxis:deleteFailed')));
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

  if (!praxen || praxen.length === 0) {
    return (
      <section className='px-4 py-10'>
        <div className='container-xl lg:container m-auto text-center'>
          <p>{t('userPraxis:noPracticesFound')}</p>
        </div>
      </section>
    );
  }

  return (
    <div className='container-xl lg:container m-auto'>
      <h2 className='text-3xl font-bold text-base-content mb-6 text-center'>
        {t('userPraxis:myPractice')}
      </h2>

      <section>
        <div className='container m-auto py-6 px-6'>
          <Link to='/dentist-dashboard' className='flex items-center'>
            <ArrowLeft className='mr-2' />
            {t('praxis:backToOverview')}
          </Link>
        </div>
      </section>

      <section className='px-4 py-10'>
        <div className='container m-auto py-10 px-6'>
          <div className='grid grid-cols-1 md:grid-cols-2 w-full gap-6'>
            <main>
              <div className=' p-6 text-base-content rounded-lg shadow-md text-center md:text-left'>
                <div className='text-sm mb-4 '>{praxis.type}</div>
                <h1 className='text-3xl font-semibold text-indigo-800 mb-4'>
                  {praxis.title}
                </h1>
                <div className=' mb-4 flex align-middle justify-center md:justify-start'>
                  <MapPin className='text-sky-700 mr-1 cursor-pointer' />
                  <p className='text-sky-700'>{praxis.location}</p>
                </div>
                {praxis.services && praxis.services.length > 0 && (
                  <>
                    <h3 className='text-indigo-800 text-lg font-bold m-2'>
                      {t('praxis:services')}
                    </h3>
                    <ul className='list-disc list-inside text-base-content mb-4'>
                      {praxis.services.map((service, index) => (
                        <li key={index}>{service}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className='p-6 rounded-lg shadow-md mt-6'>
                <h3 className='text-indigo-800 text-lg font-bold mb-2'>
                  {t('praxis:hours')}
                </h3>
                {todayHours ? (
                  <>
                    <p className='my-2 text-base-content'>
                      {t('praxis:today')} : {todayHours.open} Uhr -{' '}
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
                      {praxis.workingHours.map((day, i) => (
                        <li
                          key={i}
                          className={`flex items-center justify-between gap-12 px-10  ${
                            day.day === today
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
                <div className='space-y-2 my-2'>
                  {praxis.praxis.address.map((addr, index) => (
                    <address key={index} className='p-3'>
                      {praxis.title} <br />
                      {addr.street} {addr.hausNr} <br />
                      {addr.zip} <br />
                      {addr.city} <br />
                      {praxis.location} <br />
                    </address>
                  ))}
                </div>
              </div>
            </main>

            <aside>
              <div className=' p-6 rounded-lg shadow-md'>
                <h3 className='text-xl font-semibold text-indigo-800 mb-6'>
                  {t('userPraxis:practiceInfo')}
                </h3>
                <p className='my-2'>{praxis.praxis.description}</p>
                <hr className='my-4' />
                <h3 className='text-xl text-indigo-800'>
                  {t('userPraxis:contactEmail')}:
                </h3>
                <p className='my-2  p-2 font-bold'>
                  {praxis.praxis.contactEmail}
                </p>
                <h3 className='text-xl text-indigo-800'>
                  {t('userPraxis:contactPhone')}:
                </h3>
                <p className='my-2  p-2 font-bold'>
                  {praxis.praxis.contactPhone}
                </p>
              </div>
              <div className='p-6 rounded-lg shadow-md mt-6'>
                <h3 className='text-xl text-indigo-800 ml-5 font-semibold mb-6'>
                  {t('userPraxis:managePractice')}
                </h3>
                <Link
                  to={`/edit-praxis/${praxis._id}`}
                  className='btn btn-info w-ful flex items-center gap-10 mb-4'
                >
                  <SquarePen size={28} />
                  {t('userPraxis:editPractice')}
                </Link>
                <button
                  onClick={() => onDeleteClick(praxis._id)}
                  className='btn btn-error w-full flex items-center gap-10 mb-4'
                >
                  <Trash size={28} />
                  {t('userPraxis:deletePractice')}
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
};

export default UserPraxisListing;
