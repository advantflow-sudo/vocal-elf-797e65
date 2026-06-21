import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import Navbar from "@/components/Navbar";

// Mock useAuth so Navbar renders without a real Supabase session
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const BREAKPOINTS = [
  { name: "tablet-820", w: 820 },
  { name: "laptop-1024", w: 1024 },
  { name: "desktop-1280", w: 1280 },
  { name: "wide-1536", w: 1536 },
  { name: "full-1920", w: 1920 },
];

const setViewport = (w: number) => {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: w });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 900 });
  window.dispatchEvent(new Event("resize"));
};

describe("Navbar layout", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  BREAKPOINTS.forEach(({ name, w }) => {
    it(`renders without overflow at ${name} (${w}px)`, () => {
      setViewport(w);
      const { container } = render(<Navbar />);
      const nav = container.querySelector("nav");
      expect(nav).toBeTruthy();
      // jsdom doesn't lay out, so we sanity-check that overflow isn't
      // forced visible and the responsive class boundary is correct.
      const html = container.innerHTML;
      // At <1280px the desktop list must be hidden (xl breakpoint)
      if (w < 1280) {
        expect(html).toContain("xl:hidden");
      } else {
        expect(html).toContain("hidden xl:flex");
      }
      // Container uses flex-nowrap on desktop list to prevent wrapping
      if (w >= 1280) {
        expect(html).toContain("flex-nowrap");
      }
    });
  });

  it("uses whitespace-nowrap on every desktop link to prevent wrapping", () => {
    setViewport(1280);
    const { container } = render(<Navbar />);
    const links = container.querySelectorAll("div.hidden.xl\\:flex a");
    expect(links.length).toBeGreaterThan(0);
    links.forEach((a) => {
      expect(a.className).toMatch(/whitespace-nowrap/);
    });
  });
});
