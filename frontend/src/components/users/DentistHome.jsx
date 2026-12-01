import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getAllUserDataFromApi } from '@/services/apiPraxen.js';
import UserPraxenListing from './UserPraxenListing.jsx';
import UserAppointments from './UserAppointments.jsx';

export default function DentistHome() {
  const userId = useSelector((state) => state.users.currentUser?._id);
  const { t } = useTranslation(['dentistHome', 'userSettings', 'userAppointments']);
  const [practices, setPractices] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getAllUserDataFromApi(userId).then((items) => {
      if (active) setPractices(items);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [userId]);

  return (
    <>
      <section className='container mx-auto px-4 py-8'>
        <div className='flex flex-wrap gap-3 justify-between mb-4'>
          <h2 className='text-3xl font-bold'>{t('userSettings:myPractices')}</h2>
          <Link to='/add-praxis' className='btn btn-success'>{t('dentistHome:addPractice')}</Link>
        </div>
        {error ? <p role='alert'>{t('dentistHome:practicesUnavailable')}</p> : practices === null ? (
          <p role='status'>{t('userAppointments:loading')}</p>
        ) : practices.length === 0 ? <p>{t('dentistHome:createFirstPractice')}</p> : (
          <div className='grid gap-6 sm:grid-cols-[repeat(auto-fit,minmax(250px,1fr))]'>
            {practices.map((praxis) => <UserPraxenListing praxis={praxis} key={praxis._id} />)}
          </div>
        )}
      </section>
      <UserAppointments dentist />
    </>
  );
}
