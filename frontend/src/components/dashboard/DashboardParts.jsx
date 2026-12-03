import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Feedback from '@/components/Feedback.jsx';
import Loader from '@/components/Loader.jsx';

export function DashboardPage({ title, description, actions, back, children }) {
  return (
    <div className='dash-page'>
      {back && <Link className='df-link dash-back' to={back.to}>{back.label}</Link>}
      <header className='dash-page-header'>
        <div>
          <h1>{title}</h1>
          {description && <p className='df-muted'>{description}</p>}
        </div>
        {actions && <div className='dash-actions'>{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function DashboardPanel({ title, actions, children }) {
  return (
    <section className='df-panel dash-panel'>
      <div className='dash-panel-header'>
        <h2>{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function DashboardMetrics({ metrics }) {
  const { t, i18n } = useTranslation('dashboard');
  const format = new Intl.NumberFormat(i18n.resolvedLanguage);
  return (
    <dl className='dash-metrics'>
      {metrics.map(({ label, value, icon: Icon }) => (
        <div className='df-panel dash-metric' key={label}>
          <dt>
            <span className='df-icon-tile' aria-hidden='true'><Icon size={19} /></span>
            <span>{label}</span>
          </dt>
          <dd>{typeof value === 'number' ? format.format(value) : <span aria-label={t('metricUnavailable')}>—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DashboardEmpty({ icon: Icon, title, action }) {
  return (
    <div className='dash-empty'>
      {Icon && <span className='df-icon-tile'><Icon size={20} aria-hidden='true' /></span>}
      <p>{title}</p>
      {action}
    </div>
  );
}

export function ResourceState({ resource, errorLabel, children }) {
  const { t } = useTranslation('common');
  if (resource.error) {
    return (
      <Feedback tone='error'>
        <p>{errorLabel}</p>
        <button type='button' className='btn mt-2' onClick={resource.refresh}>{t('retry')}</button>
      </Feedback>
    );
  }
  if (resource.data === null) return <Loader />;
  return children;
}
