import { CalendarCheck, MapPin, PanelsTopLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionHeading from './SectionHeading.jsx';

const steps = [['search', MapPin], ['compare', PanelsTopLeft], ['request', CalendarCheck]];

export default function HomeCards() {
  const { t } = useTranslation('homeCards');
  return (
    <section className='df-section df-section--panel'>
      <div className='df-container'>
        <SectionHeading title={t('title')} />
        <div className='df-benefits'>
          {steps.map(([key, Icon]) => (
            <article key={key} className='df-panel'>
              <span className='df-icon-tile'><Icon size={23} aria-hidden='true' /></span>
              <h3>{t(`${key}.title`)}</h3>
              <p className='df-muted'>{t(`${key}.text`)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
