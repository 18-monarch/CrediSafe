"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GpsPoint, MvpSnapshot, Trip, Vehicle } from "@/lib/mvp/types";
import { calculateGpsTrip } from "@/lib/mvp/scoring";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const emptySnapshot = (backendMode: MvpSnapshot["backendMode"]): MvpSnapshot => ({
  profile: { id: "", fullName: "", city: "" },
  vehicles: [],
  trips: [],
  accountLinked: false,
  backendMode,
});

interface AddVehicleInput {
  registrationNumber: string;
  makeModel: string;
  vehicleType: Vehicle["vehicleType"];
  isPrimary: boolean;
}

interface MvpContextValue {
  snapshot: MvpSnapshot;
  ready: boolean;
  busy: boolean;
  refreshing: boolean;
  message: string | null;
  refresh: () => Promise<void>;
  completeGpsTrip: (payload: {
    startedAt: string;
    endedAt: string;
    points: GpsPoint[];
    vehicleId?: string | null;
  }) => Promise<Trip>;
  addVehicle: (input: AddVehicleInput) => Promise<void>;
  updateProfile: (input: { fullName: string; city: string }) => Promise<void>;
  clearMessage: () => void;
}

const MvpContext = createContext<MvpContextValue | null>(null);

export function MvpProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<MvpSnapshot>(() => emptySnapshot("unconfigured"));
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const refresh = useCallback(async () => {
    setRefreshing(true);
    if (!configured) {
      setSnapshot(emptySnapshot("unconfigured"));
      setMessage("Supabase is not configured. Local demo data has been removed.");
      setReady(true);
      setRefreshing(false);
      return;
    }

    try {
      const response = await fetch("/api/mvp", { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.data) {
        throw new Error(body.error ?? "Could not load your CrediSafe account data.");
      }

      const nextSnapshot = body.data as MvpSnapshot;
      setSnapshot({
        ...nextSnapshot,
        accountLinked: nextSnapshot.accountLinked ?? nextSnapshot.backendMode === "credisafe",
      });
      setReady(true);
      setMessage(null);
    } catch (error) {
      // Keep the durable Neon account-link state separate from API availability.
      // The signed status request can confirm that the link still exists even
      // when the verified-progress endpoint is temporarily unavailable.
      let accountLinked = false;
      try {
        const linkStatusResponse = await fetch("/api/account/link", { cache: "no-store" });
        const linkStatus = await linkStatusResponse.json().catch(() => ({}));
        accountLinked = linkStatusResponse.ok && linkStatus.linked === true;
      } catch {
        // Status is unknown if even the website session endpoint is unreachable.
      }
      setSnapshot(current => ({
        ...emptySnapshot("unavailable"),
        profile: current.profile,
        accountLinked,
      }));
      setReady(true);
      setMessage(error instanceof Error ? error.message : "CrediSafe account data is temporarily unavailable.");
      throw error;
    } finally {
      setRefreshing(false);
    }
  }, [configured]);

  useEffect(() => {
    // Remove storage created by the retired browser demo/local fallback.
    try {
      window.localStorage.removeItem("credisafe:mvp:v1");
      window.localStorage.removeItem("credisafe:mvp:v2");
      window.localStorage.removeItem("credisafe-cinematic-demo-v3");
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }, []);

  useEffect(() => {
    refresh().catch((error) => {
      // refresh() already preserves the website profile and recovers the durable
      // Android-link state. Do not overwrite that result with an empty snapshot.
      setMessage(error instanceof Error ? error.message : "Could not load CrediSafe account data.");
      setReady(true);
    });
  }, [configured, refresh]);

  const run = useCallback(async <T,>(
    work: () => Promise<T>,
    successMessage?: string,
  ) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await work();
      if (successMessage) setMessage(successMessage);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Something went wrong.";
      setMessage(errorMessage);
      throw error;
    } finally {
      setBusy(false);
    }
  }, []);

  const completeGpsTrip = useCallback(
    (payload: {
      startedAt: string;
      endedAt: string;
      points: GpsPoint[];
      vehicleId?: string | null;
    }) =>
      run(async () => {
        // Browser GPS is measured locally for immediate route feedback only.
        // Do not write it through the legacy trip RPC: older deployed SQL
        // versions still touch the XP ledger even for a zero-XP preview.
        return {
          id: crypto.randomUUID(),
          ...calculateGpsTrip(payload),
        };
      }, "Route captured in this browser session. It was not saved to account history and earned no XP or rewards."),
    [run],
  );

  const addVehicle = useCallback(
    (input: AddVehicleInput) =>
      run(async () => {
        const response = await fetch("/api/vehicles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error ?? "Could not add vehicle.");
        await refresh();
      }, "Vehicle details saved. Official registration verification is still pending."),
    [refresh, run],
  );

  const updateProfile = useCallback(
    (input: { fullName: string; city: string }) =>
      run(async () => {
        const response = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error ?? "Could not update profile.");
        await refresh();
      }, "Profile updated."),
    [refresh, run],
  );

  const value = useMemo<MvpContextValue>(
    () => ({
      snapshot,
      ready,
      busy,
      refreshing,
      message,
      refresh,
      completeGpsTrip,
      addVehicle,
      updateProfile,
      clearMessage: () => setMessage(null),
    }),
    [snapshot, ready, busy, refreshing, message, refresh, completeGpsTrip, addVehicle, updateProfile],
  );

  return <MvpContext.Provider value={value}>{children}</MvpContext.Provider>;
}

export function useMvp() {
  const context = useContext(MvpContext);
  if (!context) throw new Error("useMvp must be used inside MvpProvider");
  return context;
}
