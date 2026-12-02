import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { getAllUserDataFromApi } from '@/services/apiPraxen.js';
import useDashboardResource from './useDashboardResource.js';

export default function useOwnedPractices() {
  const userId = useSelector((state) => state.users.currentUser?._id);
  const load = useCallback((signal) => getAllUserDataFromApi(userId, signal), [userId]);
  return useDashboardResource(load);
}
