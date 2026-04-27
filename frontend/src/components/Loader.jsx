import { ClipLoader } from 'react-spinners';

const Loader = () => (
  <div
    style={{
      height: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
    }}
  >
    <ClipLoader size={60} color='#4A90E2' />
  </div>
);

export default Loader;
