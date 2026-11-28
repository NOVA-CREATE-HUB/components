import type { ButtonHTMLAttributes } from "react";

export interface RemoveButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> {
  /** Accessible name stating what is removed, such as "Remove Finance directorate". */
  label: string;
  className?: string;
}
