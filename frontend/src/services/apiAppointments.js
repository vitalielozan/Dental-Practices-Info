import axiosInstance from './axiosInstance.js';
import { API_PATHS } from './apiPaths.js';

export const createAppointment = async ({ praxisId, date, notes }) => {
  const res = await axiosInstance.post(API_PATHS.APPOINTMENTS.CREATE, {
    praxisId,
    date,
    notes,
  });
  return res.data;
};

export const getMyAppointments = async () => {
  const res = await axiosInstance.get(API_PATHS.APPOINTMENTS.GET_ME);
  return res.data;
};

export const deleteAppointment = async (id) => {
  const res = await axiosInstance.delete(API_PATHS.APPOINTMENTS.DELETE(id));
  return res.data;
};

export const getDentistAppointments = async () => {
  const res = await axiosInstance.get(API_PATHS.APPOINTMENTS.GET_DENTIST);
  return res.data;
};
