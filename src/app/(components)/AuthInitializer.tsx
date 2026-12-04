"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import { fetchUserData, setInitialized, logout } from "@/state/authSlice";

const AuthInitializer = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, initialized, token } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;

    if (!storedToken) {
      if (isAuthenticated || token) {
        dispatch(logout());
      } else {
        dispatch(setInitialized());
      }
      return;
    }

    // Token present: refresh profile once on boot if needed
    if (!initialized) {
      dispatch(fetchUserData());
    }
  }, [dispatch, initialized, isAuthenticated, token]);

  return <>{children}</>;
};

export default AuthInitializer;
