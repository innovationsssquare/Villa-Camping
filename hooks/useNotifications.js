"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { BaseUrl } from "@/lib/API/Baseurl";
import { useSocket } from "@/lib/context/SocketProvider";
import { getCustomerAuthHeaders, getCustomerToken, getStoredUser } from "@/lib/auth";

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const notificationsRef = useRef([]);
  const socket = useSocket();

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead && n.status !== "read").length,
    [notifications]
  );

  const getAuth = useCallback(() => {
    if (typeof window === "undefined") return { customerId: null, token: null };
    const token = getCustomerToken();
    const stored = token ? getStoredUser() : null;
    const customerId = stored?._id || null;
    return { customerId, token };
  }, []);

  const fetchNotifications = useCallback(async () => {
    const { customerId, token } = getAuth();
    if (!customerId || !token) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${BaseUrl}/Notification/user/${customerId}?limit=40`, {
        headers: getCustomerAuthHeaders(),
      });

      if (res.ok) {
        const json = await res.json();
        const data = Array.isArray(json.data) ? json.data : [];
        setNotifications(data);
      } else if (res.status === 401 || res.status === 403) {
        console.warn("Notification fetch unauthorized (invalid or expired token)");
      }
    } catch (err) {
      console.warn("Failed to fetch customer notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [getAuth]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Listen for login/logout auth state changes across the app
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleAuthEvent = () => {
      fetchNotifications();
    };

    window.addEventListener("thevilla_auth_changed", handleAuthEvent);
    window.addEventListener("storage", handleAuthEvent);

    return () => {
      window.removeEventListener("thevilla_auth_changed", handleAuthEvent);
      window.removeEventListener("storage", handleAuthEvent);
    };
  }, [fetchNotifications]);

  // Real-time listener for incoming customer notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (newNotification) => {
      if (!newNotification || typeof newNotification !== "object") return;
      setNotifications((prev) => [newNotification, ...prev]);
    };

    socket.on("customer_notification_new", handleNewNotification);
    return () => {
      socket.off("customer_notification_new", handleNewNotification);
    };
  }, [socket]);

  const markAsRead = async (id) => {
    const { token } = getAuth();
    if (!token) return;
    const prevSnapshot = notificationsRef.current;
    setNotifications((prev) =>
      prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true, status: "read" } : n))
    );

    try {
      const res = await fetch(`${BaseUrl}/Notification/read/${id}`, {
        method: "PATCH",
        headers: getCustomerAuthHeaders(),
      });
      if (!res.ok) {
        setNotifications(prevSnapshot);
      }
    } catch {
      setNotifications(prevSnapshot);
    }
  };

  const markAllAsRead = async () => {
    const { customerId, token } = getAuth();
    if (!customerId || !token) return;
    const prevSnapshot = notificationsRef.current;
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, status: "read" }))
    );

    try {
      const res = await fetch(`${BaseUrl}/Notification/read-all/${customerId}`, {
        method: "PATCH",
        headers: getCustomerAuthHeaders(),
      });
      if (!res.ok) {
        setNotifications(prevSnapshot);
      }
    } catch {
      setNotifications(prevSnapshot);
    }
  };

  const removeNotification = async (id) => {
    const { token } = getAuth();
    if (!token) return;
    const prevSnapshot = notificationsRef.current;
    setNotifications((prev) =>
      prev.filter((n) => n._id !== id && n.id !== id)
    );

    try {
      const res = await fetch(`${BaseUrl}/Notification/${id}`, {
        method: "DELETE",
        headers: getCustomerAuthHeaders(),
      });
      if (!res.ok) {
        setNotifications(prevSnapshot);
      }
    } catch {
      setNotifications(prevSnapshot);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
  };
}
