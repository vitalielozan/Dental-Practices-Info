import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, ChevronRight } from 'lucide-react';

const Hero = () => {
  const { t } = useTranslation('hero');

  return (
    <section className='relative overflow-hidden bg-linear-to-br from-blue-50 via-white to-cyan-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 py-20 md:py-28'>
      {/* Decorative circles */}
      <div className='pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-100/60 dark:bg-blue-900/20 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-100/60 dark:bg-cyan-900/20 blur-3xl' />

      <div className='relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
        <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-medium mb-6'>
          <span className='w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse' />
          {t('badge')}
        </span>

        <h1 className='text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 dark:text-white leading-tight tracking-tight'>
          {t('title')}
        </h1>

        <p className='mt-5 text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed'>
          {t('subtitle')}
        </p>

        <div className='mt-10 flex flex-col sm:flex-row items-center justify-center gap-3'>
          <Link
            to='/praxen'
            className='inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm shadow-md hover:bg-blue-700 transition-colors'
          >
            <Search className='w-4 h-4' />
            {t('ctaFind')}
          </Link>
          <Link
            to='/signup'
            className='inline-flex items-center gap-1.5 px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors'
          >
            {t('ctaRegister')}
            <ChevronRight className='w-4 h-4' />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
