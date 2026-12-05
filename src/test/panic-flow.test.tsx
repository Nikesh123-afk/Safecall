/*
 * The panic flow as Linda uses it, with the real screens, in demo mode (the Carter family).
 * Covers the safety rules: a correct word alone never passes, missing the word but answering
 * the question asks for a call-back first, and "Warn my family" appears after hanging up.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { webcrypto } from "node:crypto";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { StoreProvider } from "@/features/family/store";
import { seedDemoStorage } from "@/features/family/demo-storage";
import { ToastProvider } from "@/components/ui/toast";
import { Route as PanicRoute } from "@/routes/panic";
import { Route as SafeRoute } from "@/routes/safe-outcome";
import en from "@/locales/en.json";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

/** The real panic and outcome screens in a small router (no HTML shell, no service worker). */
async function open(path = "/panic") {
  const root = createRootRoute({
    component: () => (
      <StoreProvider>
        <ToastProvider>
          <Outlet />
        </ToastProvider>
      </StoreProvider>
    ),
  });
  const stub = (p: string) =>
    createRoute({ getParentRoute: () => root, path: p, component: () => <p>{p}</p> });
  const tree = root.addChildren([
    createRoute({
      getParentRoute: () => root,
      path: "/panic",
      component: PanicRoute.options.component!,
    }),
    createRoute({
      getParentRoute: () => root,
      path: "/safe-outcome",
      validateSearch: SafeRoute.options.validateSearch!,
      component: SafeRoute.options.component!,
    }),
    stub("/home"),
    stub("/report"),
  ]);
  const router = createRouter({
    routeTree: tree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
  });
  return router;
}

const tap = async (name: string) => {
  const el = await screen.findByRole("button", { name: new RegExp(name, "i") });
  await act(async () => {
    fireEvent.click(el);
  });
};

beforeEach(() => {
  cleanup();
  localStorage.clear();
  seedDemoStorage(Date.now());
});

describe("panic flow", () => {
  it("asks a backup question even when the word was right", async () => {
    await open();
    await screen.findByText(en.panic.breathe);
    await tap(en.panic.knew);
    expect(await screen.findByText(en.panic.q2titleOk)).toBeTruthy();
    // The backup answer is hidden until Linda taps, then shown so she can check it.
    expect(screen.queryByTestId("panic-answer")).toBeNull();
    await tap(en.panic.showAnswer);
    expect(screen.getByTestId("panic-answer").textContent).toMatch(
      /Captain Crackle|Sir Nibbles|Sky soup/,
    );
  });

  it("starts on a family question, then offers today's questions from SafeCall", async () => {
    await open();
    await tap(en.panic.knew);
    await screen.findByText(en.panic.q2titleOk);
    expect(screen.queryByText(en.daily.tag)).toBeNull();
    // The demo family has 3 own questions; at most 3 taps reach today's 5.
    for (let i = 0; i < 3 && !screen.queryByText(en.daily.tag); i++)
      await tap(en.panic.otherQuestion);
    expect(screen.getByText(en.daily.tag)).toBeTruthy();
    await tap(en.panic.showAnswer);
    expect(screen.getByTestId("panic-answer").textContent).toMatch(/^[A-Z][a-z]+$/);
  });

  it("word right + answer right: it's really them", async () => {
    const router = await open();
    await tap(en.panic.knew);
    await screen.findByText(en.panic.q2titleOk);
    await tap(en.panic.correct);
    expect(await screen.findByText(en.safe.title)).toBeTruthy();
    expect(router.state.location.search).toEqual({});
  });

  it("word wrong + answer right: call them back first", async () => {
    await open();
    await tap(en.panic.didnt);
    await screen.findByText(en.panic.q2title);
    await tap(en.panic.correct);
    expect(await screen.findByText(en.safe.partialTitle)).toBeTruthy();
    expect(screen.getByText(en.safe.partialNote)).toBeTruthy();
  });

  it("hides the family word until Linda taps to see it", async () => {
    await open();
    await screen.findByText(en.panic.neverSay);
    expect(screen.queryByTestId("panic-safeword")).toBeNull();
    await tap(en.panic.showWord);
    expect(screen.getByTestId("panic-safeword").textContent).toBeTruthy();
  });

  it("caller asks Linda for the word: straight to likely scam", async () => {
    await open();
    await tap(en.panic.askedMe);
    expect(await screen.findByText(en.panic.scam)).toBeTruthy();
    expect(screen.getByText(en.panic.askedMeWhy)).toBeTruthy();
  });

  it("word right + answer wrong: likely a scam, then warn the family", async () => {
    await open();
    await tap(en.panic.knew);
    await tap(en.panic.wrong);
    expect(await screen.findByText(en.panic.scam)).toBeTruthy();
    // Jake's latest check-in from the demo family.
    expect(screen.getByText(/Jake checked in/)).toBeTruthy();
    await tap(en.panic.hangup);
    await tap(en.panic.warn);
    expect((await screen.findAllByText(en.panic.warnedDemo)).length).toBeGreaterThan(0);
  });
});
