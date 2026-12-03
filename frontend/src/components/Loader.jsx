import { useTranslation } from 'react-i18next';

export default function Loader({ route = false }) {
  const { t } = useTranslation('common', { useSuspense: false });
  return (
    <div className={route ? 'df-loader df-loader--route' : 'df-loader'} role='status' aria-label={t('loading', { defaultValue: 'Lädt…' })}>
      <span className='df-skeleton' />
      <span className='df-skeleton' />
      <span className='df-skeleton' />
    </div>
  );
}
