import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { toast } from 'react-toastify/unstyled';
import { setFavorite } from '@/services/apiFavorites.js';
import { apiErrorMessage } from '@/services/apiErrorMessage.js';

export default function FavoriteButton({ id, favorites, labeled = false }) {
  const { t } = useTranslation('praxis');
  const [saving, setSaving] = useState(false);
  if (!favorites.isPatient) return null;
  const active = Boolean(favorites.ids?.has(id));
  const label = t(active ? 'removeFromFavorites' : 'addToFavorites');

  async function toggle() {
    setSaving(true);
    try {
      await setFavorite(id, !active);
      favorites.update(id, !active);
      toast.success(t(active ? 'removedFromFavorites' : 'addedToFavorites'));
    } catch (error) {
      toast.error(apiErrorMessage(error, t, t('failedToUpdateFavorite')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <button type='button' className={`df-favorite ${labeled ? 'btn' : 'df-icon-button'}`} disabled={saving || !favorites.ids}
      aria-label={label} title={label} aria-pressed={active} onClick={toggle}>
      <Heart size={20} aria-hidden='true' />
      {labeled && label}
    </button>
  );
}
