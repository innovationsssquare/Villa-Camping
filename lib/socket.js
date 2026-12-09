import { io } from "socket.io-client";
import { getSocketUrl } from "@/lib/API/Baseurl";
import { getCustomerToken } from "@/lib/auth";

let socket = null;
let socketToken = null;

export const getSocket = () => {
  const token = getCustomerToken();
  const url = getSocketUrl();
  if (!token || !url) {
    if (socket) {
      socket.disconnect();
      socket = null;
      socketToken = null;
    }
    return null;
  }

  if (!socket || socketToken !== token) {
    if (socket) {
      socket.disconnect();
    }
    socketToken = token;
    socket = io(url, {
      auth: { token },
      withCredentials: true,
      transports: ["websocket"],
      reconnectionAttempts: 5,
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    socketToken = null;
  }
};
