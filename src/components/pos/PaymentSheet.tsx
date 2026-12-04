"use client";

import { ReactNode } from "react";
import { Drawer, Modal } from "@/components/ui";

/** Focused tender UI shell — bottom sheet on mobile, modal on desktop. */
export function PaymentSheet({
  open,
  onClose,
  title = "Payment",
  isMobile = false,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  isMobile?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  if (isMobile) {
    return (
      <Drawer open={open} onClose={onClose} title={title} side="bottom">
        {children}
        {footer ? (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            {footer}
          </div>
        ) : null}
      </Drawer>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title={title} size="md" footer={footer}>
      {children}
    </Modal>
  );
}
