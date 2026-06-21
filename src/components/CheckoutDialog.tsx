import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckout } from "./StripeEmbeddedCheckout";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  priceId: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
  returnUrl?: string;
  title?: string;
}

export function CheckoutDialog({
  open,
  onOpenChange,
  priceId,
  customerEmail,
  metadata,
  returnUrl,
  title = "Complete Payment",
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="font-display">{title}</DialogTitle>
        </DialogHeader>
        <div className="p-2">
          {open && (
            <StripeEmbeddedCheckout
              priceId={priceId}
              customerEmail={customerEmail}
              metadata={metadata}
              returnUrl={returnUrl}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
