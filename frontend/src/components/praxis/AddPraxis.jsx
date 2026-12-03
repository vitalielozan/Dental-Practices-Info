import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify/unstyled';
import { addPraxisThunk } from '@/state/praxenSlice.js';
import PracticeForm from './PracticeForm.jsx';

export default function AddPraxis() {
  const { t } = useTranslation('praxisForm');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  async function save(fields) {
    const practice = await dispatch(addPraxisThunk(fields)).unwrap();
    toast.success(t('successAdd'));
    navigate(`/dentist-praxen/${practice._id}`);
  }

  return <PracticeForm onSave={save} />;
}
