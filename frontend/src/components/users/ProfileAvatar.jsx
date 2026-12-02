import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getInitials } from '@/services/helper.js';
import { fetchProfileImage } from '@/services/uploadImage.js';

export default function ProfileAvatar({ user, size = 'size-10' }) {
  const { t } = useTranslation('userSettings');
  const fallback = <span aria-hidden='true'>{getInitials(user?.fullName) || ''}</span>;
  return (
    <span className={`${size} rounded-full bg-primary/10 text-primary grid place-items-center overflow-hidden font-semibold shrink-0`}>
      {user?.profileImageUrl ? <PrivateImage key={`${user._id}/${user.profileImageUrl}`}
        url={user.profileImageUrl} alt={t('profile')} fallback={fallback} /> : fallback}
    </span>
  );
}

function PrivateImage({ url, alt, fallback }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    let objectUrl;
    fetchProfileImage(url, request.signal).then((image) => {
      if (!image || request.signal.aborted) return;
      objectUrl = URL.createObjectURL(image);
      setSrc(objectUrl);
    }).catch(() => {
      // Initials stay visible when the private image is unavailable.
    });
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return src ? <img className='size-full object-cover' src={src} alt={alt} onError={() => setSrc(null)} /> : fallback;
}
