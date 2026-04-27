import { Link, useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function NotFound() {
  const navigate = useNavigate();
  const { t } = useTranslation('notFound');

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className='relative flex min-h-screen min-w-screen flex-col items-center justify-center overflow-hidden px-4 py-12'>
      <div
        className='absolute inset-0 z-0 opacity-60 dark:opacity-50'
        style={{
          backgroundImage: `url('/404-error.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
        }}
      />

      <div className='absolute inset-0 z-10 bg-background/30 dark:bg-background/40' />

      <div className='relative z-20 mx-auto w-full max-w-2xl text-center drop-shadow-lg'>
        <div className='flex flex-col items-center gap-6'>
          <div className='space-y-4'>
            <h1 className='text-7xl font-bold tracking-tight text-primary sm:text-8xl lg:text-9xl'>
              404
            </h1>

            <h2 className='text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl'>
              {t('title')}
            </h2>

            <p className='mx-auto max-w-md text-lg text-base-content sm:text-xl'>
              {t('description')}
            </p>
          </div>

          <div className='flex flex-col gap-4 sm:flex-row sm:justify-center'>
            <Link to='/' className='flex btn btn-neutral'>
              <Home className='h-4 w-4 transition-transform group-hover:-translate-y-0.5' />
              {t('goHome')}
            </Link>

            <button
              className='btn btn-primary shadow-lg backdrop-blur-sm bg-background/80'
              onClick={handleBack}
            >
              <ArrowLeft className='h-4 w-4 transition-transform group-hover:-translate-x-0.5' />
              {t('goBack')}
            </button>
          </div>

          <div className='mt-8 w-full rounded-lg border border-border/50 bg-muted/80 p-4 backdrop-blur-sm shadow-lg'>
            <p className='text-sm text-base-content'>
              <strong className='font-semibold text-base-content'>
                {t('needHelp')}
              </strong>{' '}
              {t('helpText')}{' '}
              <Link
                to='/'
                className='font-medium text-primary underline-offset-4 hover:underline'
              >
                {t('homepage')}
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
