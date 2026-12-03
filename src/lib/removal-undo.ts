import { toast } from "sonner";

/**
 * Shows the one-step undo that follows a completed removal.
 *
 * Exactly one of `onUndo` and `onExpire` runs: using the action restores the
 * item and the toast never expires it; closing or timing out releases it.
 */
export function showRemovalToast(options: {
  message: string;
  undoLabel: string;
  onUndo: () => void;
  onExpire: () => void;
}) {
  let settled = false;
  const expire = () => {
    if (settled) return;
    settled = true;
    options.onExpire();
  };

  toast.info(options.message, {
    duration: 6000,
    action: {
      label: options.undoLabel,
      onClick: () => {
        if (settled) return;
        settled = true;
        options.onUndo();
      },
    },
    onDismiss: expire,
    onAutoClose: expire,
  });
}
