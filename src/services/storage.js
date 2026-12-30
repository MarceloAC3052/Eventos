const PREFIX = 'hp15_';

export const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const getCollection = (key, defaultValue = []) => {
  try {
    const raw = localStorage.getItem(`${PREFIX}${key}`);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (error) {
    console.error(`Error leyendo ${key}:`, error);
    return defaultValue;
  }
};

export const saveCollection = (key, data) => {
  try {
    localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error guardando ${key}:`, error);
    return false;
  }
};

export const clearAllData = () => {
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith(PREFIX)) {
      localStorage.removeItem(k);
    }
  });
};