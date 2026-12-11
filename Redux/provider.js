'use client';
import { Provider } from "react-redux";
import { store } from "./Store";
import { useEffect } from "react";
import { hydrateBooking } from "./Slices/bookingSlice";
import {
  getCustomerToken,
  hasCustomerSessionHint,
  verifyAndSyncSession,
} from "@/lib/auth";
import { decodeJwtPayload, isJwtExpired } from "@/lib/authToken";

const BOOKING_SESSION_KEY = "thevilla_booking_state";

function BookingPersist() {
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(BOOKING_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          store.dispatch(hydrateBooking(parsed));
        }
      }
    } catch {
      // Ignore invalid persisted booking state
    }

    const unsubscribe = store.subscribe(() => {
      try {
        sessionStorage.setItem(
          BOOKING_SESSION_KEY,
          JSON.stringify(store.getState().booking)
        );
      } catch {
        // Quota or private-mode failures should not break checkout
      }
    });

    return unsubscribe;
  }, []);

  return null;
}

function CustomerSessionSync() {
  useEffect(() => {
    const syncIfNeeded = () => {
      if (!hasCustomerSessionHint()) return;
      const token = getCustomerToken();
      if (!token) {
        verifyAndSyncSession({ force: true });
        return;
      }
      const payload = decodeJwtPayload(token);
      if (!payload || isJwtExpired(payload, 120000)) {
        verifyAndSyncSession({ force: true });
      }
    };

    syncIfNeeded();

    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        syncIfNeeded();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, []);

  return null;
}

export function Providers({ children }) {
  return (
    <Provider store={store}>
      <BookingPersist />
      <CustomerSessionSync />
      {children}
    </Provider>
  );
}
