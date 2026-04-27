import React from 'react';
import AppRoutes from '@/routes/AppRoutes.jsx';
import { useSelector } from 'react-redux';

function App() {
  const mode = useSelector((state) => state.praxen.mode);

  return (
    <div data-theme={`${mode === 'dark' ? 'dark' : 'light'}`}>
      <AppRoutes />
    </div>
  );
}

export default App;
