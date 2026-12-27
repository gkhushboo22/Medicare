import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { toastStyles } from "../assets/dummyStyles";

export default function Toast({ message, type = "success", onClose, duration = 4500 }) {
  useEffect(() => {
    if (!message || !onClose) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  const isError = type === "error";
  const style = isError ? toastStyles.errorToast : toastStyles.successToast;

  return (
    <div
      role="status"
      aria-live="polite"
      style={style}
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 px-4 py-3 text-sm font-medium"
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
      )}
      <span className="flex-1">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="text-gray-500 hover:text-gray-800"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
