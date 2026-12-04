"use client";

import { ReactNode } from "react";
import DashboardWrapper from "../dashboard/dashboardWrapper";

interface ProviderWrapperProps {
  children: ReactNode;
}

export default function ProviderWrapper({ children }: ProviderWrapperProps) {
  return <DashboardWrapper>{children}</DashboardWrapper>;
}
