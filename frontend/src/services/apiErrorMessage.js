export function apiErrorMessage(error, t, fallback) {
  const key = {
    400: 'badRequest',
    401: 'unauthorized',
    403: 'forbidden',
    404: 'notFound',
  }[error?.status ?? error?.response?.status];
  return key ? t(`common:apiErrors.${key}`) : fallback;
}
