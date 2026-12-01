import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

export const createAppointment = async ({ praxisId, date }) => {
  const res = await axiosInstance.post(API_PATHS.APPOINTMENTS.CREATE, {
    praxisId,
    date,
  });
  return res.data;
};

export const getMyAppointments = async (signal) => {
  const res = await axiosInstance.get(API_PATHS.APPOINTMENTS.GET_ME, { signal });
  return res.data;
};

export const updateAppointmentStatus = async (id, fromStatus, status) => {
  const res = await axiosInstance.patch(API_PATHS.APPOINTMENTS.STATUS(id), { fromStatus, status });
  return res.data;
};

export const getDentistAppointments = async (signal) => {
  const res = await axiosInstance.get(API_PATHS.APPOINTMENTS.GET_DENTIST, { signal });
  return res.data;
};
