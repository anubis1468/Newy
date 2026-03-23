import { createContext, useContext, useState, ReactNode } from "react";

type ModelChoice = "auto" | "fast" | "expert" | "heavy";

interface AppContextValue {
  model: ModelChoice;
  setModel: (m: ModelChoice) => void;
  isPrivate: boolean;
  setIsPrivate: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppContextProvider({ children }: { children: ReactNode }) {
  const [model, setModel] = useState<ModelChoice>("auto");
  const [isPrivate, setIsPrivate] = useState(false);

  return (
    <AppContext.Provider value={{ model, setModel, isPrivate, setIsPrivate }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppContextProvider");
  return ctx;
}
