import { ArrowLeft } from "lucide-react";

type BackButtonProps = {
  className?: string;
  returnTo?: string | null;
};

export default function BackButton({ className = "", returnTo = null }: BackButtonProps) {
  const handleBack = () => {
    const safeReturnTo = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;
    if (safeReturnTo) {
      window.location.assign(safeReturnTo);
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.assign("/");
  };

  return (
    <button className={`page-back-button ${className}`.trim()} type="button" onClick={handleBack} aria-label="Voltar à página anterior">
      <ArrowLeft size={19} aria-hidden="true" />
      <span>Voltar</span>
    </button>
  );
}
