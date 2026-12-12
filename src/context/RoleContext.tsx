import { createContext, ReactNode, useContext, useState } from 'react';
import { Role } from '../types';

type RoleContextValue = {
  role: Role | null;
  userName: string;
  login: (role: Role, userName?: string) => void;
  logout: () => void;
};

const RoleContext = createContext<RoleContextValue | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [userName, setUserName] = useState('');

  function login(nextRole: Role, nextName = '') {
    setRole(nextRole);
    setUserName(nextName.trim());
  }

  function logout() {
    setRole(null);
    setUserName('');
  }

  return (
    <RoleContext.Provider value={{ role, userName, login, logout }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const context = useContext(RoleContext);
  if (!context) throw new Error('useRole must be used inside RoleProvider');
  return context;
}
