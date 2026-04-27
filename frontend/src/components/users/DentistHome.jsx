import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getAllUserPraxen } from '@/state/praxenSlice.js';
import addPraxisBg from '@/assets/images/addPraxisBg.jpg';
import UserPraxenListing from './UserPraxenListing.jsx';
import UserPraxisListing from './UserPraxisListing.jsx';

const DentistHome = () => {
  const currentUser = useSelector((state) => state.users.currentUser);
  const praxen = useSelector((state) => state.praxen?.userPraxen);
  const { t } = useTranslation(['dentistHome', 'userSettings', 'auth']);
  const dispatch = useDispatch();


  useEffect(() => {
    const fetchUserPraxen = async () => {
      try {
        if (currentUser?.role === 'dentist') {
          await dispatch(getAllUserPraxen(currentUser._id));
        }
      } catch (error) {
        console.error('Error fetching praxen', error);
      }
    };
    fetchUserPraxen();
  }, [dispatch, currentUser]);

  return (
    <>
      {!praxen || praxen.length === 0 ? (
        <section className='px-4 py-10 max-w-xl m-auto'>
          <div className='card bg-base-100 w-full shadow-lg'>
            <figure>
              <img src={addPraxisBg} alt='background card image' />
            </figure>
            <div className='card-body items-center text-center'>
              <h2 className='card-title text-2xl font-semibold'>
                {t('auth:welcomeBack')}
              </h2>
              <p className='text-lg'>{t('dentistHome:createFirstPractice')}</p>
              <div className='card-actions justify-end'>
                <Link
                  to='/add-praxis'
                  className='btn btn-success'
                >
                  {t('dentistHome:addPractice')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className='px-4 py-10'>
          {praxen.length === 1 ? (
            <UserPraxisListing />
          ) : (
            <div className='container-xl lg:container m-auto'>
              <div className='flex justify-between items-center mb-6'>
                <h2 className='text-3xl font-bold text-base-content'>
                  {t('userSettings:myPractices')}
                </h2>
                <Link
                  to='/add-praxis'
                  className='btn btn-success'
                >
                  {t('dentistHome:newPractice')}
                </Link>
              </div>
              <div className='grid gap-6 px-4 py-8 sm:grid-cols-[repeat(auto-fit,minmax(250px,1fr))]'>
                {praxen.map((praxis) => (
                  <UserPraxenListing praxis={praxis} key={praxis._id} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
};

export default DentistHome;
