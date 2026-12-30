"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

interface SubmitButtonProps {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  title?: string;
  disabled?: boolean;
}

export function SubmitButton({
  children,
  pendingText,
  className = "",
  title,
  disabled = false,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;

  return (
    <button
      type="submit"
      disabled={isDisabled}
      title={title}
      aria-busy={pending}
      className={`inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
      <span>{pending && pendingText ? pendingText : children}</span>
    </button>
  );
}
