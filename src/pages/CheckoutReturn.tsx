import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

export default function CheckoutReturn() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const type = searchParams.get("type") || "deposit";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="card-premium p-10 max-w-md w-full text-center">
        <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-6" />
        <h1 className="font-display text-3xl font-bold text-foreground mb-3">
          {type === "barber-membership"
            ? "Membership Active"
            : type === "subscription"
            ? "Subscription Active"
            : "Payment Received"}
        </h1>
        <p className="font-body text-muted-foreground mb-6">
          {type === "barber-membership"
            ? "Welcome to the Barber Smart network. Complete your application below so our team can match you with clients."
            : type === "subscription"
            ? "Your monthly plan is now active. You can book your trims as normal."
            : "Your deposit has been received. We'll see you at your appointment."}
        </p>
        {sessionId && (
          <p className="text-xs text-muted-foreground/60 mb-6 break-all">
            Reference: {sessionId.slice(-12)}
          </p>
        )}
        <Link
          to={type === "barber-membership" ? "/recruiting#apply" : "/"}
          className="btn-primary inline-flex"
        >
          {type === "barber-membership" ? "Complete your application" : "Back to Home"}
        </Link>
      </div>
    </div>
  );
}
