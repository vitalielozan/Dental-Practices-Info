import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Brand() {
  const { t } = useTranslation('header');
  return (
    <Link className='df-brand' to='/' aria-label={t('brandHome')}>
      <img src='/brand/dentafinder-mark.svg' width='38' height='38' alt='' />
      <span>Denta<span>Finder</span></span>
    </Link>
  );
}
