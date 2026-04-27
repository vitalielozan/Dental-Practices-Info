import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import { Search, Building2 } from 'lucide-react';

const HomeCards = () => {
  const { t } = useTranslation(['homeCards', 'userHome', 'common']);
  const currentUser = useSelector((state) => state.users.currentUser);
  const navigate = useNavigate();

  const handleAddPraxis = () => {
    if (!currentUser) {
      toast.info(t('userHome:mustLoginFirst'));
      navigate('/login');
      return;
    }
    if (currentUser.role === 'dentist') {
      navigate('/add-praxis');
    } else {
      toast.info(t('userHome:onlyDentistsHaveAccess'));
    }
  };

  return (
    <section className='py-8 px-4'>
      <div className='max-w-5xl mx-auto'>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          <div className='group flex flex-col gap-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm hover:shadow-md transition-shadow'>
            <div className='w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center'>
              <Search className='w-6 h-6 text-blue-600 dark:text-blue-400' />
            </div>
            <div>
              <h2 className='text-xl font-semibold text-gray-900 dark:text-white mb-2'>
                {t('homeCards:forPatients')}
              </h2>
              <p className='text-gray-500 dark:text-gray-400 text-sm leading-relaxed'>
                {t('homeCards:forPatientsDescript')}
              </p>
            </div>
            <Link
              to='/praxen'
              className='mt-auto inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors'
            >
              {t('homeCards:viewAllPractices')}
            </Link>
          </div>

          <div className='group flex flex-col gap-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm hover:shadow-md transition-shadow'>
            <div className='w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center'>
              <Building2 className='w-6 h-6 text-emerald-600 dark:text-emerald-400' />
            </div>
            <div>
              <h2 className='text-xl font-semibold text-gray-900 dark:text-white mb-2'>
                {t('homeCards:forDentists')}
              </h2>
              <p className='text-gray-500 dark:text-gray-400 text-sm leading-relaxed'>
                {t('homeCards:forDentistsDescript')}
              </p>
            </div>
            <button
              onClick={handleAddPraxis}
              className='mt-auto inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors'
            >
              {t('common:addPractice')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeCards;
