import axios from 'axios';

const STORAGE_KEY = 'defitex_user_role';
const VALID_ROLES = ['Recruiter', 'Viewer'];

const getInitialRole = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (VALID_ROLES.includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'Recruiter';
};

let currentRole = getInitialRole();

export const getUserRole = () => currentRole;

export const setUserRole = (role) => {
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`Invalid role "${role}". Expected "Recruiter" or "Viewer".`);
  }
  currentRole = role;
  try {
    localStorage.setItem(STORAGE_KEY, role);
  } catch {
    // Ignore storage access errors
  }
  return currentRole;
};

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

apiClient.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers['x-user-role'] = currentRole;
  return config;
});

export default apiClient;
