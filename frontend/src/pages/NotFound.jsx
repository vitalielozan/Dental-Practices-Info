import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionHeading from '@/components/SectionHeading.jsx';

export default function NotFound() {
  const { t } = useTranslation(['notFound', 'searchBar']);
  return (
    <section className='df-container df-section'>
      <div className='df-panel max-w-2xl mx-auto'>
        <span className='df-icon-tile mb-4'><MapPinOff size={23} aria-hidden='true' /></span>
        <SectionHeading as='h1' title={t('title')} description={t('description')} />
        <div className='mt-5 flex flex-wrap gap-2'>
          <Link to='/' className='btn btn-primary'>{t('goHome')}</Link>
          <Link to='/praxen' className='btn'>{t('searchBar:findPractices')}</Link>
        </div>
      </div>
    </section>
  );
}
