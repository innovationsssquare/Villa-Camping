import { optimisticToggle } from "./wishlistSlice";
import { getSocket } from "@/lib/socket";
import { getStoredUser } from "@/lib/auth";

export const initWishlistSocket = (dispatch) => {
  const socket = getSocket();
  if (!socket) return () => {};

  const onConnect = () => {
    const user = getStoredUser();
    if (user?._id) {
      socket.emit("join_customer_room", user._id);
      socket.emit("join-user-room", user._id);
    }
  };

  const onWishlistUpdate = (payload) => {
    dispatch(optimisticToggle(payload));
  };

  socket.off("connect", onConnect);
  socket.off("wishlist:update", onWishlistUpdate);

  socket.on("connect", onConnect);
  socket.on("wishlist:update", onWishlistUpdate);

  if (socket.connected) {
    onConnect();
  }

  return () => {
    socket.off("connect", onConnect);
    socket.off("wishlist:update", onWishlistUpdate);
  };
};
