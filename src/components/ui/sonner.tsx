import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/lib/theme";

/**
 * Toast surface.
 *
 * Sonner ships its own black/grey surface; the site's feedback is a paper-3
 * panel with a hairline rule, square corners and the body face. The surface
 * variables live in index.css on `.app-toaster`, so the component only picks
 * the Sonner slots and the mobile offset. On phones the toaster sits above the
 * fixed ICP strip (32px) with room to spare; the desktop offset stays at 44px.
 */
function Toaster(props: ToasterProps) {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      position="bottom-center"
      offset={44}
      mobileOffset={{ bottom: 48 }}
      closeButton
      className="app-toaster"
      toastOptions={{
        classNames: {
          toast: "app-toast",
          description: "app-toast-description",
          actionButton: "app-toast-action",
          cancelButton: "app-toast-cancel",
          closeButton: "app-toast-close",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
