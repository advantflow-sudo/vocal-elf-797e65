import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Install from "./pages/Install";
import Login from "./pages/Login";
import DashboardLayout from "./components/DashboardLayout";
import DashboardOverview from "./pages/DashboardOverview";
import CalendarView from "./pages/CalendarView";
import Appointments from "./pages/Appointments";
import Clients from "./pages/Clients";
import Revenue from "./pages/Revenue";

import Settings from "./pages/Settings";
import Loyalty from "./pages/Loyalty";
import Subscriptions from "./pages/Subscriptions";
import Help from "./pages/Help";
import AuditLog from "./pages/AuditLog";
import AdminManagement from "./pages/AdminManagement";
import RecruitingAdmin from "./pages/RecruitingAdmin";
import ContactMessages from "./pages/ContactMessages";
import BookingPage from "./pages/BookingPage";
import BookingStatus from "./pages/BookingStatus";
import Terms from "./pages/Terms";
import CheckoutReturn from "./pages/CheckoutReturn";
import DriverDelivery from "./pages/DriverDelivery";
import Recruiting from "./pages/Recruiting";
import GalleryPage from "./pages/GalleryPage";
import Shop from "./pages/Shop";
import Masterclasses from "./pages/Masterclasses";
import Journal from "./pages/Journal";
import JournalPost from "./pages/JournalPost";
import CutRunHome from "./pages/cutrun/CutRunHome";
import CutRunDriverProfile from "./pages/cutrun/CutRunDriverProfile";
import CutRunBecomeDriver from "./pages/cutrun/CutRunBecomeDriver";
import CutRunEarnings from "./pages/cutrun/CutRunEarnings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/install" element={<Install />} />
            <Route path="/booking" element={<BookingPage />} />
            <Route path="/booking/status" element={<BookingStatus />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/checkout/return" element={<CheckoutReturn />} />
            <Route path="/driver" element={<DriverDelivery />} />
            <Route path="/cutrun" element={<CutRunHome />} />
            <Route path="/cutrun/drivers/:id" element={<CutRunDriverProfile />} />
            <Route path="/cutrun/become-driver" element={<CutRunBecomeDriver />} />
            <Route path="/cutrun/earnings" element={<CutRunEarnings />} />
            <Route path="/recruiting" element={<Recruiting />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/masterclasses" element={<Masterclasses />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/journal/:slug" element={<JournalPost />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="calendar" element={<CalendarView />} />
              <Route path="appointments" element={<Appointments />} />
              <Route path="clients" element={<Clients />} />
              <Route path="revenue" element={<Revenue />} />
              <Route path="loyalty" element={<Loyalty />} />
              <Route path="subscriptions" element={<Subscriptions />} />
              <Route path="settings" element={<Settings />} />
              <Route path="help" element={<Help />} />
              <Route path="audit" element={<AuditLog />} />
              <Route path="admins" element={<AdminManagement />} />
              <Route path="recruiting" element={<RecruitingAdmin />} />
              <Route path="messages" element={<ContactMessages />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
