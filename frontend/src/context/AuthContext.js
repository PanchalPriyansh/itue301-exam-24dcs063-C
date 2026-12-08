import { createContext } from 'react';

// Global auth state shape: { user, token, role, login(), logout() }.
// The provider lives in AuthProvider.jsx; read it with the useAuth() hook.
export const AuthContext = createContext(null);
