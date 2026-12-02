import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { getMyFavorites } from './apiFavorites.js';

export default function usePracticeFavorites() {
  const user = useSelector((state) => state.users.currentUser);
  const patientId = user?.role === 'patient' ? user._id : null;
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    if (!patientId) return;
    const controller = new AbortController();
    getMyFavorites(controller.signal).then((favorites) => {
      if (!controller.signal.aborted) setSnapshot({ patientId, ids: new Set(favorites.map(({ praxisId }) => praxisId)) });
    }).catch(() => {
      if (!controller.signal.aborted) setSnapshot({ patientId, ids: null });
    });
    return () => controller.abort();
  }, [patientId]);

  function update(id, selected) {
    setSnapshot((previous) => {
      if (previous?.patientId !== patientId || !previous?.ids) return previous;
      const ids = new Set(previous.ids);
      if (selected) ids.add(id);
      else ids.delete(id);
      return { patientId, ids };
    });
  }

  return {
    isPatient: Boolean(patientId),
    ids: patientId && snapshot?.patientId === patientId ? snapshot.ids : undefined,
    update,
  };
}
