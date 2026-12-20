"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      richColors
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--raised)",
          "--normal-text": "var(--ink)",
          "--normal-border": "var(--rule)",
          "--border-radius": "var(--corner)",
          "--success-bg": "var(--success-wash)",
          "--success-text": "var(--success)",
          "--success-border": "var(--success)",
          "--info-bg": "var(--info-wash)",
          "--info-text": "var(--info)",
          "--info-border": "var(--info)",
          "--warning-bg": "var(--warning-wash)",
          "--warning-text": "var(--warning)",
          "--warning-border": "var(--warning)",
          "--error-bg": "var(--danger-wash)",
          "--error-text": "var(--danger)",
          "--error-border": "var(--danger)",
        } as React.CSSProperties
      }
      // Sonner's own stylesheet casts a shadow; an inline style outranks it.
      // It also sets its own typeface and sizes with selectors that outrank a
      // utility class, so the text roles are marked important.
      toastOptions={{
        style: { boxShadow: "none" },
        classNames: {
          title: "type-control!",
          description: "type-meta!",
          actionButton: "type-control!",
          cancelButton: "type-control!",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
