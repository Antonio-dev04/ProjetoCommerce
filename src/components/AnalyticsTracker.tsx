"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { identifyUser, trackEvent } from "@/lib/analytics";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const { authenticated, user, workspace } = useWorkspace();

  useEffect(() => {
    if (authenticated && user) {
      identifyUser(user.id, {
        email: user.email,
        name: user.name,
        plan: workspace?.plan ?? "free",
        workspaceId: workspace?.id,
      });
    }
  }, [authenticated, user, workspace]);

  useEffect(() => {
    trackEvent("$pageview", { pathname }, user?.id);
  }, [pathname, user?.id]);

  return null;
}
