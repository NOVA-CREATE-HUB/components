import { CheckCircleIcon, InfoIcon, WarningIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import { Button, ToastProvider, Toaster, useToast } from "@nova-create-hub/components";

function ToastTriggers() {
  const { toast } = useToast();

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Profile saved",
            description: "Your changes were applied.",
            variant: "success",
            icon: <CheckCircleIcon size={18} aria-hidden />,
          })
        }
      >
        Success
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Sync in progress",
            description: "This may take a few seconds.",
            variant: "warning",
            icon: <WarningIcon size={18} aria-hidden />,
          })
        }
      >
        Warning
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Upload failed",
            description: "The file could not be uploaded.",
            variant: "error",
            icon: <XCircleIcon size={18} aria-hidden />,
            action: {
              label: "Retry",
              onClick: () => {
                toast({
                  title: "Retrying upload",
                  variant: "default",
                  icon: <InfoIcon size={18} aria-hidden />,
                });
              },
            },
          })
        }
      >
        Error with action
      </Button>
    </div>
  );
}

export function ToastExample() {
  return (
    <ToastProvider>
      <ToastTriggers />
      <Toaster />
    </ToastProvider>
  );
}
