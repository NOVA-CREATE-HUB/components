import { BellIcon, CheckCircleIcon, InfoIcon, PaperclipIcon } from "@phosphor-icons/react/ssr";
import { Button, ToastProvider, Toaster, useToast } from "@nova-create-hub/components";

function ToastIconTriggers() {
  const { toast } = useToast();

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "New message",
            description: "Alex sent you a file.",
            icon: <BellIcon size={18} aria-hidden />,
          })
        }
      >
        Default + icon
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Backup complete",
            variant: "success",
            icon: <CheckCircleIcon size={18} aria-hidden />,
          })
        }
      >
        Title only
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Attachment added",
            description: "report-q2.pdf",
            variant: "default",
            icon: <PaperclipIcon size={18} aria-hidden />,
          })
        }
      >
        Custom SVG
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Tip",
            description: "Any React node works — emoji, SVG, or component.",
            icon: <span aria-hidden>💡</span>,
          })
        }
      >
        Emoji icon
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Session expiring",
            description: "Save your work to keep changes.",
            variant: "warning",
            icon: <InfoIcon size={18} aria-hidden />,
            action: {
              label: "Extend",
              onClick: () => {},
            },
          })
        }
      >
        Icon + action
      </Button>
    </div>
  );
}

export function ToastIconsExample() {
  return (
    <ToastProvider>
      <ToastIconTriggers />
      <Toaster />
    </ToastProvider>
  );
}
