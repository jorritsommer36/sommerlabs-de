"use client";

/**
 * Kontostand aus Sicht des Clients. Die App funktioniert ohne Konto und ohne
 * Server vollständig; dieser Hook macht nur sichtbar, was zusätzlich möglich
 * ist.
 */
import { useCallback, useEffect, useState } from "react";

export interface AccountInfo {
  userId: string;
  handle: string | null;
  friendCode: string | null;
  leaderboardOptIn: boolean;
}

export interface AccountState {
  loading: boolean;
  /** Ist auf dieser Installation überhaupt ein Server eingerichtet? */
  configured: boolean;
  account: AccountInfo | null;
  optIn: boolean;
  refresh: () => Promise<void>;
  setOptIn: (value: boolean) => Promise<void>;
}

export function useAccount(): AccountState {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [account, setAccount] = useState<AccountInfo | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/session");
      const data = (await res.json()) as { configured: boolean; account: AccountInfo | null };
      setConfigured(data.configured);
      setAccount(data.account);
    } catch {
      setConfigured(false);
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setOptIn = useCallback(
    async (value: boolean) => {
      await fetch("/api/leaderboard", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ optIn: value }),
      });
      await refresh();
    },
    [refresh],
  );

  return {
    loading,
    configured,
    account,
    optIn: account?.leaderboardOptIn ?? false,
    refresh,
    setOptIn,
  };
}
