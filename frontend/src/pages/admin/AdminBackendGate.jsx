import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { api } from "../../lib/api";
import { assetUrl } from "../../lib/assets";

const AdminBackendGate = () => {
  const [state, setState] = useState("checking");
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();
  const isLoginPage = location.pathname.endsWith("/admin/login");

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();
    const maxWaitMs = 120_000;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const wakeBackend = async () => {
      setState("checking");

      // Wake the service once while the login form is visible. Sign-in itself
      // retries the login request, so the form never depends on this probe.
      if (isLoginPage) {
        try {
          await api.get("/", { timeout: 12_000 });
          if (active) setState("ready");
        } catch {
          // The login screen remains available; submitting will retry login.
        }
        return;
      }

      while (active && Date.now() - startedAt < maxWaitMs) {
        try {
          // This lightweight API request wakes a sleeping Render service.
          await api.get("/", { timeout: 12_000 });
          if (active) setState("ready");
          return;
        } catch {
          if (!active) return;
          await wait(2_500);
        }
      }
      if (active) setState("unavailable");
    };

    wakeBackend();
    return () => {
      active = false;
    };
  }, [attempt, isLoginPage]);

  // Let staff enter credentials while the background wake-up request runs.
  // Protected admin pages remain behind the readiness screen.
  if (state === "ready" || isLoginPage) return <Outlet />;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6 py-16 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #8A4D6F 0%, transparent 40%), radial-gradient(circle at 80% 70%, #0d9488 0%, transparent 40%)" }} />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white mb-3 overflow-hidden">
            <img src={assetUrl("/Palisadoes_logo_shotcut.png")} alt="Palisadoes logo" className="w-14 h-14 object-contain" />
          </div>
          <h1 className="text-2xl font-bold">Palisadoes Admin</h1>
          <p className="text-sm text-slate-400 mt-1">Secure staff portal</p>
        </div>
        <Card className="border-0 bg-slate-900/80 backdrop-blur shadow-2xl">
          <CardContent className="p-8 text-center" aria-live="polite">
            {state === "checking" ? (
              <>
                <LoaderCircle className="w-9 h-9 mx-auto mb-4 animate-spin text-teal-400" aria-hidden="true" />
                <h2 className="text-lg font-semibold">Waking up the admin service</h2>
                <p className="text-sm text-slate-400 mt-2">
                  This can take up to a minute if the service has been idle. The admin page will open when it is ready.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold">The admin service is taking longer than expected</h2>
                <p className="text-sm text-slate-400 mt-2">
                  The admin area is unavailable until the service responds. Please try again in a moment.
                </p>
                <Button
                  type="button"
                  onClick={() => setAttempt((previous) => previous + 1)}
                  className="mt-5 bg-gradient-to-r from-[#8A4D6F] to-[#0d9488] hover:opacity-90 text-white"
                >
                  Try again
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminBackendGate;
