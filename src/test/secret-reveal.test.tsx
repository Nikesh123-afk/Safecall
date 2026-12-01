/*
 * SecretReveal: the family word and backup answers stay hidden until tapped, hide again on a
 * second tap, after 10 seconds, and when the phone locks or the app goes to the background.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AUTO_HIDE_MS, SecretReveal } from "@/features/security/components/secret-reveal";

const setup = () =>
  render(
    <SecretReveal
      secret="PURPLE"
      showLabel="Show word"
      hideLabel="Hide word"
      hiddenLabel="Word hidden"
      caution="Don't say it out loud."
      testId="secret"
    />,
  );
const button = () => screen.getByRole("button");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("SecretReveal", () => {
  it("is hidden by default", () => {
    setup();
    expect(screen.queryByText("PURPLE")).toBeNull();
    expect(screen.getByText("Word hidden")).toBeTruthy();
    expect(button().getAttribute("aria-pressed")).toBe("false");
    expect(button().textContent).toContain("Show word");
  });

  it("shows on tap and hides on a second tap", () => {
    setup();
    fireEvent.click(button());
    expect(screen.getByTestId("secret").textContent).toBe("PURPLE");
    expect(button().getAttribute("aria-pressed")).toBe("true");
    expect(button().textContent).toContain("Hide word");
    expect(screen.getByText("Don't say it out loud.")).toBeTruthy();
    fireEvent.click(button());
    expect(screen.queryByText("PURPLE")).toBeNull();
  });

  it("hides by itself after 10 seconds", () => {
    vi.useFakeTimers();
    setup();
    fireEvent.click(button());
    act(() => {
      vi.advanceTimersByTime(AUTO_HIDE_MS - 1);
    });
    expect(screen.queryByText("PURPLE")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText("PURPLE")).toBeNull();
  });

  it("hides when the app goes to the background", () => {
    setup();
    fireEvent.click(button());
    expect(screen.queryByText("PURPLE")).toBeTruthy();
    const vis = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    vis.mockRestore();
    expect(screen.queryByText("PURPLE")).toBeNull();
  });
});
