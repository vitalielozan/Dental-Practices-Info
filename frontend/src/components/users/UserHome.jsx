import React from 'react';
import { useSelector } from 'react-redux';
import PatientHome from './PatientHome.jsx';
import DentistHome from './DentistHome.jsx';

const UserHome = () => {
  const currentUser = useSelector((state) => state.users.currentUser);

  return (
    <>{currentUser?.role === 'dentist' ? <DentistHome key={currentUser._id} /> : <PatientHome />}</>
  );
};

export default UserHome;
