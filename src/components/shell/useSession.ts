"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import { can, type Policy } from "@/lib/access";
import { api } from "@/state/api";
import { logout as logoutAction } from "@/state/authSlice";

/** The signed-in user, their role, and helpers for role checks and sign-out. */
export function useSession() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user, isAuthenticated, initialized, isLoading } = useAppSelector((state) => state.auth);
  const role = user?.Roles?.name ?? null;

  const allowed = useCallback((policy?: Policy) => (policy ? can(role, policy) : true), [role]);

  const signOut = useCallback(() => {
    dispatch(logoutAction());
    // Drop cached data from the previous user.
    dispatch(api.util.resetApiState());
    router.replace("/login");
  }, [dispatch, router]);

  return { user, role, isAuthenticated, ready: initialized && !isLoading, allowed, signOut };
}
