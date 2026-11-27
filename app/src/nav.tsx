import { createContext, useContext, type ReactNode } from "react";

export type AppNav = {
  home: () => void;
  manageTeams: () => void;
  resume: () => void;
  newMatch: () => void;
  history: () => void;
  backup: () => void;
  storage: () => void;
};

const NavContext = createContext<AppNav | null>(null);

export function NavProvider({ value, children }: { value: AppNav; children: ReactNode }) {
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useAppNav() {
  return useContext(NavContext);
}
