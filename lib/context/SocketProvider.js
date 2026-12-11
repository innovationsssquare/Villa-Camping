"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useDispatch } from "react-redux";
import { optimisticToggle, fetchWishlistIds, fetchmyWishlists } from "@/Redux/Slices/wishlistSlice";
import { fetchMyBookings } from "@/Redux/Slices/myBookingSlice";
import {
  getCustomerToken,
  getStoredUser,
  hasCustomerSessionHint,
  refreshCustomerSession,
  verifyAndSyncSession,
} from "@/lib/auth";
import { getSocketUrl } from "@/lib/API/Baseurl";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const activeAuthRef = useRef({ userId: null, token: null });
  const [socketInstance, setSocketInstance] = useState(null);
  const dispatch = useDispatch();

  useEffect(() => {
    const url = getSocketUrl();
    if (!url) return;

    const syncSocketAuth = ({ forceDataRefresh = false } = {}) => {
      const token = getCustomerToken();
      const user = getStoredUser();

      if (!token || !user?._id) {
        if (hasCustomerSessionHint()) {
          refreshCustomerSession();
        }
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
        }
        activeAuthRef.current = { userId: null, token: null };
        setSocketInstance(null);
        return;
      }

      const userId = String(user._id);
      const isSameSession =
        socketRef.current &&
        activeAuthRef.current.userId === userId &&
        activeAuthRef.current.token === token;

      if (isSameSession) {
        if (forceDataRefresh) {
          dispatch(fetchWishlistIds({ userId, force: true }));
          dispatch(fetchmyWishlists(userId));
          dispatch(fetchMyBookings({ customerId: userId, force: true }));
        }
        if (socketRef.current.connected) {
          socketRef.current.emit("join_customer_room", userId);
          socketRef.current.emit("join-user-room", userId);
        }
        return;
      }

      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      verifyAndSyncSession();

      dispatch(
        forceDataRefresh
          ? fetchWishlistIds({ userId, force: true })
          : fetchWishlistIds(userId)
      );
      dispatch(fetchmyWishlists(userId));
      dispatch(
        forceDataRefresh
          ? fetchMyBookings({ customerId: userId, force: true })
          : fetchMyBookings(userId)
      );

      const nextSocket = io(url, {
        auth: { token },
        withCredentials: true,
        transports: ["websocket"],
        reconnectionAttempts: 5,
      });

      nextSocket.on("connect", () => {
        const currentUser = getStoredUser();
        if (currentUser?._id) {
          nextSocket.emit("join_customer_room", currentUser._id);
          nextSocket.emit("join-user-room", currentUser._id);
        }
      });

      nextSocket.on("wishlist:update", (payload) => {
        dispatch(optimisticToggle(payload));
      });

      nextSocket.on("connect_error", () => {
        if (hasCustomerSessionHint()) {
          refreshCustomerSession();
        }
      });

      socketRef.current = nextSocket;
      activeAuthRef.current = { userId, token };
      setSocketInstance(nextSocket);
    };

    syncSocketAuth({ forceDataRefresh: false });

    const handleAuthChange = () => {
      syncSocketAuth({ forceDataRefresh: true });
    };

    window.addEventListener("thevilla_auth_changed", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("thevilla_auth_changed", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
      socketRef.current?.disconnect();
      socketRef.current = null;
      activeAuthRef.current = { userId: null, token: null };
      setSocketInstance(null);
    };
  }, [dispatch]);

  return (
    <SocketContext.Provider value={socketInstance}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
