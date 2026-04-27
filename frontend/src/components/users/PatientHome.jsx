import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const PatientHome = () => {
  const { t } = useTranslation(['userHome', 'userSettings']);

  return (
    <section className='px-4 py-10'>
      <div className='container m-auto text-center'>
        <h2 className='text-3xl font-bold mb-4'>{t('userHome:welcome')}</h2>
        <p className='text-lg mb-6'>{t('userHome:findPractices')}</p>
        <div className='grid gap-6 md:grid-cols-3'>
          <div className='card p-6 bg-base-100 shadow hover:shadow-lg transition'>
            <h3 className='text-xl font-semibold mb-2'>
              {t('userHome:searchDentalPractices')}
            </h3>
            <p className='text-sm text-gray-500 mb-4'>
              {t('userHome:findBestPractice')}
            </p>
            <Link to='/praxen' className='btn btn-outline mt-auto'>
              {t('userHome:findPractices')}
            </Link>
          </div>
          <div className='card p-6 bg-base-100 shadow hover:shadow-lg transition'>
            <h3 className='text-xl font-semibold mb-2'>
              {t('userHome:myAppointments')}
            </h3>
            <p className='text-sm text-gray-500 mb-4'>
              {t('userHome:manageYourAppointments')}
            </p>
            <Link
              to='/patient-appointments'
              className='btn btn-outline mt-auto'
            >
              {t('userHome:myAppointments')}
            </Link>
          </div>
          <div className='card p-6 bg-base-100 shadow hover:shadow-lg transition'>
            <h3 className='text-xl font-semibold mb-2'>
              {t('userSettings:favorites')}
            </h3>
            <p className='text-sm text-gray-500 mb-4'>
              {t('userHome:yourFavoritePracticesDesc')}
            </p>
            <Link to='/patient-favorites' className='btn btn-outline mt-auto'>
              {t('userSettings:favorites')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PatientHome;
