import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { operatorFields, operatorEmail } from '@/services/legalOperator.js';

export default function Impressum() {
  const { t } = useTranslation(['legal', 'common']);
  return (
    <article className='df-article'>
      <h1>{t('title')}</h1>
      <p>{t('draft')}</p>
      <h2>{t('operator')}</h2>
      {operatorFields.length > 0 || operatorEmail ? (
        <dl className='space-y-3 whitespace-pre-line'>
          {operatorFields.map(([key, value]) => <div key={key}><dt className='font-semibold'>{t(key)}</dt><dd>{value}</dd></div>)}
          {operatorEmail && <div><dt className='font-semibold'>{t('email')}</dt><dd><a className='df-link' href={`mailto:${operatorEmail}`}>{operatorEmail}</a></dd></div>}
        </dl>
      ) : <p>{t('operatorPending')}</p>}
      <Link to='/contact' className='df-link inline-flex min-h-11 items-center'>{t('contact')}</Link>
    </article>
  );
}
