import { CalendarIcon } from "lucide-react";
import { Link } from "react-router-dom";

const FloatingActions = () => {
  return (
    <div data-testid="floating-actions" className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      <Link
        to="/booking"
        className="w-14 h-14 bg-gradient-gold rounded-full flex items-center justify-center shadow-gold hover:scale-110 transition-all duration-300"
        aria-label="Book in app"
      >
        <CalendarIcon className="w-6 h-6 text-primary-foreground" />
      </Link>
    </div>
  );
};

export default FloatingActions;
