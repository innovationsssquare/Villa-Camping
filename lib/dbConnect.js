import mongoose from "mongoose";
import dns from "dns";

const dbConnect = async () => {
  if (mongoose.connections[0]?.readyState) return;

  // Optionally override DNS servers only when explicitly enabled for local SRV workaround
  if (process.env.FORCE_PUBLIC_DNS === "true") {
    try {
      dns.setServers(["1.1.1.1", "8.8.8.8"]);
    } catch (err) {
      console.warn("Failed to set custom DNS servers:", err.message);
    }
  }

  const uri = process.env.MONGODB_URI_DIRECT || process.env.MONGODB_URI;
  if (!uri) return;

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    console.warn("dbConnect warning:", err.message);
  }
};

export default dbConnect;

