const KEY = import.meta.env.VITE_APP_DATA_KEY || '';
const VERSION = 1;

const encodeBase64 = (value) => {
  const str = typeof value === 'string' ? value : JSON.stringify(value ?? {});
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch {
    return btoa(str);
  }
};

export const encodePayload = (data) => {
  if (data instanceof FormData) {
    return data;
  }
  const encoded = encodeBase64(data ?? {});
  return {
    k: KEY,
    v: VERSION,
    d: encoded
  };
};
