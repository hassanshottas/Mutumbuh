import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { request } from "../data/client";

export type Me = {
  id: string;
  email: string | null;
  phone: string | null;
  display_name: string;
  role: "listener" | "artist" | "admin";
  artist_id?: string | null;
};

type AuthState = {
  ready: boolean;
  token: string | null;
  me: Me | null;
  login: (login: string, password: string) => Promise<void>;
  register: (input: { display_name: string; login: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const KEY = "mutumbuh_token";
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const loadMe = useCallback(async (t: string) => {
    try {
      setMe(await request<Me>("/me", { token: t }));
    } catch (e: any) {
      if (e?.status === 401) {
        await SecureStore.deleteItemAsync(KEY);
        setToken(null);
        setMe(null);
      }
      // hors-ligne : on garde le jeton, on réessaiera
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const t = await SecureStore.getItemAsync(KEY);
        if (t) {
          setToken(t);
          await loadMe(t);
        }
      } finally {
        setReady(true);
      }
    })();
  }, [loadMe]);

  const finish = useCallback(
    async (r: { token: string }) => {
      await SecureStore.setItemAsync(KEY, r.token);
      setToken(r.token);
      await loadMe(r.token);
    },
    [loadMe]
  );

  const value = useMemo<AuthState>(
    () => ({
      ready,
      token,
      me,
      login: async (login, password) => finish(await request("/auth/login", { body: { login, password } })),
      register: async ({ display_name, login, password }) => {
        const isMail = login.includes("@");
        await finish(
          await request("/auth/register", {
            body: { display_name, password, ...(isMail ? { email: login } : { phone: login }) },
          })
        );
      },
      logout: async () => {
        await SecureStore.deleteItemAsync(KEY);
        setToken(null);
        setMe(null);
      },
      refresh: async () => {
        if (token) await loadMe(token);
      },
    }),
    [ready, token, me, finish, loadMe]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return v;
}
