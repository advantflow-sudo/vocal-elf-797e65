import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

// Mock useAuth — always returns an authenticated owner user
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "owner-uuid", email: "advantflow@gmail.com" },
    loading: false,
    signOut: vi.fn(async () => {}),
  }),
}));

// Mock Supabase client — first role-row read returns empty (simulating
// transient empty), second returns the admin row. Also exposes RPC fallback.
const fromMock = vi.fn();
const rpcMock = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}));

vi.mock("@/lib/authDiag", () => ({
  logAuthDiag: vi.fn(async () => {}),
}));

// Lightweight stubs for components we don't care about in this test
vi.mock("@/components/NewBookingAlert", () => ({
  default: ({ children }: any) => <>{children}</>,
  BookingAlertBanner: () => null,
  useBookingAlerts: () => ({ pendingBookings: [] }),
}));
vi.mock("@/components/NotificationBell", () => ({ default: () => null }));
vi.mock("@/components/ui/sonner", () => ({ Toaster: () => null }));
vi.mock("@/hooks/usePendingLoop", () => ({ usePendingLoop: () => {} }));
vi.mock("@/lib/faviconBadge", () => ({ setFaviconBadge: () => {} }));

import DashboardLayout from "@/components/DashboardLayout";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/dashboard/*" element={<DashboardLayout />}>
          <Route index element={<div data-testid="dash-home">Dashboard Home</div>} />
        </Route>
        <Route path="/login" element={<div data-testid="login-page">Login</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("DashboardLayout admin gate (mobile + desktop)", () => {
  beforeEach(() => {
    fromMock.mockReset();
    rpcMock.mockReset();
  });

  const buildBuilder = (result: { data: any; error: any }) => ({
    select: () => ({
      eq: () => ({
        eq: () => ({
          maybeSingle: async () => result,
        }),
      }),
    }),
  });

  const setupOwnerWithRow = () => {
    fromMock.mockReturnValue(buildBuilder({ data: { role: "admin" }, error: null }));
    rpcMock.mockResolvedValue({ data: true, error: null });
  };

  const setupTransientEmptyThenRpcOk = () => {
    let calls = 0;
    fromMock.mockImplementation(() => {
      calls += 1;
      return buildBuilder({ data: null, error: null });
    });
    rpcMock.mockResolvedValue({ data: true, error: null });
    return () => calls;
  };

  it("desktop: keeps the owner on /dashboard when role row is present", async () => {
    // simulate desktop width
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1280 });
    setupOwnerWithRow();
    renderAt("/dashboard");
    await waitFor(() => expect(screen.getByTestId("dash-home")).toBeInTheDocument());
    expect(screen.queryByTestId("login-page")).toBeNull();
  });

  it("mobile: keeps the owner on /dashboard when role row is present", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    setupOwnerWithRow();
    renderAt("/dashboard");
    await waitFor(() => expect(screen.getByTestId("dash-home")).toBeInTheDocument());
    expect(screen.queryByTestId("login-page")).toBeNull();
  });

  it("fallback: stays on /dashboard when row is empty but has_role RPC returns true", async () => {
    const getCalls = setupTransientEmptyThenRpcOk();
    renderAt("/dashboard");
    await waitFor(() => expect(screen.getByTestId("dash-home")).toBeInTheDocument());
    // direct read retried, then RPC fallback used
    expect(getCalls()).toBeGreaterThanOrEqual(2);
    expect(rpcMock).toHaveBeenCalled();
  });
});
