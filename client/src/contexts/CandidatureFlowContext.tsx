import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type CandidateDraft = {
  areaId: "obra" | "tecnica" | "escritorio";
  role: string;
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
  photo: File;
  curriculum: File;
  challengeId: string;
};

type CandidatureFlowContextValue = {
  draft: CandidateDraft | null;
  setDraft: (draft: CandidateDraft | null) => void;
};

const CandidatureFlowContext = createContext<CandidatureFlowContextValue | null>(null);

export function CandidatureFlowProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<CandidateDraft | null>(null);
  const value = useMemo(() => ({ draft, setDraft }), [draft]);
  return <CandidatureFlowContext.Provider value={value}>{children}</CandidatureFlowContext.Provider>;
}

export function useCandidatureFlow(): CandidatureFlowContextValue {
  const context = useContext(CandidatureFlowContext);
  if (!context) throw new Error("CandidatureFlowProvider em falta.");
  return context;
}
