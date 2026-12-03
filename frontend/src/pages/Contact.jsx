import { Link } from 'react-router-dom';
import { operatorEmail } from '@/services/legalOperator.js';
import { useTranslation } from 'react-i18next';
import SectionHeading from '@/components/SectionHeading.jsx';

export default function Contact() {
  const { t } = useTranslation('contact');

  return (
    <div className='df-container df-section'>
      <SectionHeading as='h1' title={t('heading')} description={t('intro')} />
      <div className='df-benefits df-contact-panels'>
        <article className='df-panel'>
          <h2 className='text-lg font-bold mb-2'>{t('practiceTitle')}</h2>
          <p className='df-muted'>{t('practiceText')}</p>
          <Link className='btn btn-primary mt-4' to='/praxen'>{t('practiceLink')}</Link>
        </article>
        <article className='df-panel'>
          <h2 className='text-lg font-bold mb-2'>{t('platformTitle')}</h2>
          <p className='df-muted'>{t('platformText')}</p>
          <Link className='btn mt-4' to='/faq'>{t('platformLink')}</Link>
          <p className='df-muted mt-4'>{t(operatorEmail ? 'operatorAvailable' : 'operatorPending')}</p>
          {operatorEmail && <a className='df-link inline-flex min-h-11 items-center' href={`mailto:${operatorEmail}`}>{operatorEmail}</a>}
          <p><Link className='df-link inline-flex min-h-11 items-center' to='/impressum'>{t('operatorLink')}</Link></p>
        </article>
      </div>
    </div>
  );
}
