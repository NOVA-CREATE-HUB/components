import { useContext } from "react";
import { Toaster as SonnerToaster } from "sonner";
import type { ToasterProps } from "../../types/toast";
import { cn } from "../../utils/cn";
import { ThemeContext } from "../theme/ThemeContext";
import { ToastDefaultsContext } from "./ToastProvider";
import "../button/styles/button.css";
import "./styles/toast.css";

export function Toaster({ classNames, className }: ToasterProps) {
  const defaults = useContext(ToastDefaultsContext);
  const themeContext = useContext(ThemeContext);

  if (!defaults) {
    throw new Error("Toaster must be used within a ToastProvider");
  }

  return (
    <SonnerToaster
      position="bottom-right"
      theme={themeContext?.resolvedTheme ?? "system"}
      visibleToasts={defaults.limit}
      duration={defaults.duration}
      className={cn("nova-toast__viewport", classNames?.viewport, className)}
      toastOptions={{
        unstyled: true,
        closeButton: true,
        classNames: {
          toast: "nova-toast",
          title: "nova-toast__title",
          description: "nova-toast__description",
          actionButton: "nova-button nova-button--secondary nova-button--sm",
          closeButton: "nova-button nova-button--sm nova-toast__close",
          icon: "nova-toast__icon",
          default: "nova-toast--default",
          success: "nova-toast--success",
          warning: "nova-toast--warning",
          error: "nova-toast--error",
        },
      }}
    />
  );
}
