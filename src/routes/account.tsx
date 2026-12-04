import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn, LogOut, UserCheck, UserPlus } from "lucide-react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PAGE } from "@/components/layout/page-width";
import { TopBar } from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { INPUT } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import type { AccountError } from "@/features/family/account";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import { canEncrypt } from "@/features/security/vault-crypto";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Mode = "create" | "login";

export const Route = createFileRoute("/account")({
  head: () =>
    pageHead("Account", "Optional SafeCall account: get your family back on a new phone."),
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } =>
    s["mode"] === "login" ? { mode: "login" } : {},
  component: AccountScreen,
});

const ERROR_KEY: Record<AccountError, string> = {
  exists: "account.errExists",
  bad_login: "account.errLogin",
  weak_password: "account.errWeak",
  bad_email: "account.errEmail",
  confirm_email: "account.confirmEmail",
  network: "onboarding.needsInternet",
};

/**
 * /account: the optional email + password account. Logged out: create an account or log in.
 * Logged in: who you are, and log out. Nothing else in SafeCall needs an account.
 */
function AccountScreen() {
  const { t, ready, data, account } = useStore();
  usePageTitle(t("account.title"));
  return (
    <div className="app-frame min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in space-y-6 pt-3 pb-32")}>
        <PageHeader title={t("account.title")} desc={t("account.desc")} />
        {!syncEnabled ? (
          <Message tone="caution">{t("account.off")}</Message>
        ) : !ready ? null : account ? (
          <LoggedIn email={account} />
        ) : (
          <AccountForm />
        )}
      </main>
      {ready && data.circle && <BottomNav />}
    </div>
  );
}

function LoggedIn({ email }: { email: string }) {
  const { t, logOut, data } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Card className="space-y-4">
      <p className="flex items-center gap-2 font-semibold">
        <UserCheck className="shrink-0 text-safe" aria-hidden="true" />
        <span>
          {t("account.loggedInAs")}{" "}
          <span lang="en" className="break-all" data-testid="account-email">
            {email}
          </span>
        </span>
      </p>
      <p>{t(data.circle ? "account.backedUp" : "account.noFamily")}</p>
      {!data.circle && (
        <Button variant="trust" onClick={() => navigate({ to: "/onboarding" })}>
          {t("account.setUpFamily")}
        </Button>
      )}
      <Button
        variant="outline"
        icon={LogOut}
        loading={busy}
        onClick={async () => {
          if (!window.confirm(t("account.logoutConfirm"))) return;
          setBusy(true);
          await logOut().finally(() => setBusy(false));
          toast(t("account.loggedOut"));
          navigate({ to: "/" });
        }}
      >
        {t("account.logout")}
      </Button>
    </Card>
  );
}

function AccountForm() {
  const { t, data, createAccount, logIn } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const search = Route.useSearch();
  const [mode, setMode] = useState<Mode>(search.mode ?? (data.circle ? "create" : "login"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e: Record<string, string> = {};
    const mail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) e["email"] = t("account.errEmail");
    if (password.length < 8) e["password"] = t("account.errShort");
    setErrors(e);
    setMsg("");
    if (Object.keys(e).length) return;
    if (!canEncrypt()) return setMsg(t("common.needsHttps"));
    setBusy(true);
    try {
      if (mode === "create") {
        const err = await createAccount(mail, password);
        if (err) return setMsg(t(ERROR_KEY[err]));
        toast(t("account.created"));
        navigate({ to: data.circle ? "/family" : "/onboarding" });
        return;
      }
      const r = await logIn(mail, password);
      if ("error" in r) return setMsg(t(ERROR_KEY[r.error]));
      if (r.outcome === "restored") {
        toast(t("account.restored"));
        navigate({ to: "/home" });
      } else if (r.outcome === "removed" || r.outcome === "keyLost") {
        setMsg(t(r.outcome === "removed" ? "account.removed" : "account.keyLost"));
      } else {
        toast(t("account.loggedIn"));
        navigate({ to: data.circle ? "/home" : "/onboarding" });
      }
    } finally {
      setBusy(false);
    }
  };

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setErrors({});
        setMsg("");
      }}
      className={cn(
        "pressable min-h-12 flex-1 rounded-button px-3 font-semibold",
        mode === m ? "bg-trust text-on-color" : "text-trust hover:bg-trust-tint",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex gap-1 rounded-card border border-line bg-surface p-1">
        {tab("login", t("account.login"))}
        {tab("create", t("account.create"))}
      </div>
      <p>{t(mode === "create" ? "account.createText" : "account.loginText")}</p>
      <form
        className="space-y-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label={t("account.email")} {...(errors["email"] ? { error: errors["email"] } : {})}>
          {(id, d) => (
            <input
              id={id}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT}
              aria-invalid={!!errors["email"]}
              aria-describedby={d}
              data-testid="account-email-input"
            />
          )}
        </Field>
        <Field
          label={t("account.password")}
          {...(mode === "create" ? { help: t("account.passwordHelp") } : {})}
          {...(errors["password"] ? { error: errors["password"] } : {})}
        >
          {(id, d) => (
            <input
              id={id}
              type="password"
              autoComplete={mode === "create" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT}
              aria-invalid={!!errors["password"]}
              aria-describedby={d}
              data-testid="account-password-input"
            />
          )}
        </Field>
        <Message tone="danger">{msg}</Message>
        <Button
          type="submit"
          variant="trust"
          icon={mode === "create" ? UserPlus : LogIn}
          loading={busy}
        >
          {t(mode === "create" ? "account.createBtn" : "account.loginBtn")}
        </Button>
      </form>
    </div>
  );
}
