import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getPraxisComments } from '@/services/apiComments.js';

export default function PracticeRating({ id }) {
  const { t, i18n } = useTranslation('praxis');
  const target = useRef(null);
  const [summary, setSummary] = useState(undefined);

  useEffect(() => {
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      getPraxisComments(id, controller.signal).then((reviews) => {
        if (!controller.signal.aborted) {
          const count = reviews.length;
          setSummary(count ? { count, average: reviews.reduce((sum, review) => sum + review.rating, 0) / count } : null);
        }
      }).catch(() => {
        if (!controller.signal.aborted) setSummary(false);
      });
    }, { rootMargin: '120px' });
    observer.observe(target.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [id]);

  const locale = i18n.resolvedLanguage;
  return (
    <p ref={target} className='df-meta df-rating min-h-6'>
      <Star size={16} aria-hidden='true' />
      {summary ? t('ratingSummary', {
        count: summary.count, total: summary.count.toLocaleString(locale),
        value: summary.average.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      }) : t(summary === null ? 'noRatings' : summary === false ? 'ratingsUnavailable' : 'ratingsLoading')}
    </p>
  );
}
