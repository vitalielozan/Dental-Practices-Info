import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify/unstyled';
import { editPraxisThunk } from '@/state/praxenSlice.js';
import { getOwnedPractice } from '@/services/apiPraxen.js';
import Feedback from '@/components/Feedback.jsx';
import { DashboardPage, ResourceState } from '@/components/dashboard/DashboardParts.jsx';
import useDashboardResource from '@/components/dashboard/useDashboardResource.js';
import PracticeForm from './PracticeForm.jsx';

export default function EditPraxis() {
  const { id } = useParams();
  return <PracticeEditor key={id} id={id} />;
}

function PracticeEditor({ id }) {
  const { t } = useTranslation(['praxisForm', 'dashboard', 'userPraxis']);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const load = useCallback((signal) => getOwnedPractice(id, signal), [id]);
  const resource = useDashboardResource(load);

  async function save(fields) {
    await dispatch(editPraxisThunk({ _id: id, ...fields })).unwrap();
    toast.success(t('successUpdate'));
    navigate(`/dentist-praxen/${id}`);
  }

  if (resource.data && !resource.data.archivedAt) return <PracticeForm practice={resource.data} onSave={save} />;

  return (
    <DashboardPage title={t('editTitle')} back={{ to: '/dentist-practices', label: t('dashboard:backToPractices') }}>
      {resource.data?.archivedAt ? <Feedback>{t('dashboard:archivedPracticeNote')}</Feedback> :
        <ResourceState resource={resource} errorLabel={t('userPraxis:loadFailed')} />}
    </DashboardPage>
  );
}
