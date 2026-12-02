import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function FaqList({ short = false }) {
  const { t } = useTranslation('faq');
  const questions = short ? ['discovery', 'appointment', 'accounts'] : ['discovery', 'appointment', 'accounts', 'updates', 'contact'];
  return (
    <div className='df-disclosures'>
      {questions.map((key) => (
        <details key={key}>
          <summary>{t(`${key}.title`)}<ChevronDown size={18} aria-hidden='true' /></summary>
          <p>{t(`${key}.text`)}</p>
        </details>
      ))}
    </div>
  );
}
