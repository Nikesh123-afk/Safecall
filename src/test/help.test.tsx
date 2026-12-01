/*
 * The Help page: search finds answers, the urgent way out is always on top, and the feedback
 * form refuses to send a message that contains a backup answer.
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
import { Route as HelpRoute } from "@/routes/help";
import en from "@/locales/en.json";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

async function open() {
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
      path: "/help",
      component: HelpRoute.options.component!,
    }),
    ...["/", "/panic", "/demo", "/home", "/about", "/report"].map(stub),
  ]);
  const router = createRouter({
    routeTree: tree,
    history: createMemoryHistory({ initialEntries: ["/help"] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
  });
}

const question = (entry: string) => entry.split("|")[0]!;
const type = async (label: string, value: string) => {
  const el = await screen.findByLabelText(label);
  await act(async () => {
    fireEvent.change(el, { target: { value } });
  });
};

beforeEach(() => {
  cleanup();
  localStorage.clear();
  seedDemoStorage(Date.now());
});

describe("help page", () => {
  it("shows every question, with the urgent way out first", async () => {
    await open();
    const all = [...en.help.g1, ...en.help.g2, ...en.help.g3, ...en.help.g4, ...en.help.g5];
    for (const e of all) expect(await screen.findByText(question(e))).toBeTruthy();
    expect(screen.getByText(en.help.urgentT)).toBeTruthy();
    // Emergency numbers for several countries: SafeCall does not know where the user is.
    const sos = screen.getByRole("group", { name: en.help.police });
    const tels = [...sos.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(tels).toEqual(["tel:911", "tel:999", "tel:112", "tel:100"]);
  });

  it("search keeps only matching questions", async () => {
    await open();
    await type(en.help.search, "lost phone");
    expect(screen.getByText(question(en.help.g3[2]!))).toBeTruthy();
    expect(screen.queryByText(question(en.help.g1[0]!))).toBeNull();
    expect(screen.getByText(en.help.found1)).toBeTruthy();
  });

  it("says so when nothing matches", async () => {
    await open();
    await type(en.help.search, "zzzz qqqq");
    expect(screen.getByText(en.help.none)).toBeTruthy();
  });

  it("will not send feedback that contains a backup answer", async () => {
    await open();
    const send = await screen.findByRole("button", { name: new RegExp(en.help.fbSend) });
    expect(send.hasAttribute("disabled")).toBe(true);
    await type(en.help.fbMsg, "The app froze on the vault page");
    expect(send.hasAttribute("disabled")).toBe(false);
    await type(en.help.fbMsg, "My answer captain crackle did not save");
    expect(screen.getByRole("alert").textContent).toBe(en.help.fbLeak);
    expect(send.hasAttribute("disabled")).toBe(true);
  });
});
