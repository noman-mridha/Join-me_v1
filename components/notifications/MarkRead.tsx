"use client";

import { useEffect } from "react";
import { markAllNotificationsRead } from "@/lib/actions/notifications";

/** Marks everything as read once the list has been seen. */
export function MarkRead() {
  useEffect(() => {
    void markAllNotificationsRead();
  }, []);
  return null;
}
