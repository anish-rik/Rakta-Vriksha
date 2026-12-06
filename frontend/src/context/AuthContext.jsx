import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('rv_user');
    return saved ? JSON.parse(saved) : null;
  });

  function loginUser(userData, token) {
    localStorage.setItem('rv_user', JSON.stringify(userData));
    if (token) localStorage.setItem('rv_token', token);
    setUser(userData);
  }

  function logoutUser() {
    localStorage.removeItem('rv_user');
    localStorage.removeItem('rv_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
