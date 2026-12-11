import mongoose from "mongoose";
import { NextResponse } from "next/server";
import connectDB from "@/lib/dbConnect";
import User from "@/Model/Userschema";
import { getBaseUrl } from "@/lib/API/Baseurl";
import { applySessionCookies } from "@/lib/authCookies";
import { verifyCustomerJwt } from "@/lib/serverAuth";

const PUBLIC_USER_FIELDS = "fullName name email mobile profilePic";

function buildSafeUserDto(record, fallbackId, fallbackRole) {
  if (!record || typeof record !== "object") return null;
  const fullName = record.fullName || record.name || "Member";
  return {
    _id: String(record._id || fallbackId),
    fullName,
    name: record.name || fullName,
    email: record.email || null,
    mobile: record.mobile || record.phone || null,
    profilePic: record.profilePic || null,
    role: fallbackRole || "user",
  };
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = body?.token;
    const refreshToken = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : null;
    const expiresIn = body?.expiresIn;
    const refreshExpiresIn = body?.refreshExpiresIn;

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { error: "Session token is required" },
        { status: 400 }
      );
    }

    const auth = verifyCustomerJwt(token);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let safeUser = null;
    await connectDB();

    if (mongoose.connections[0]?.readyState === 1) {
      const found = await User.findById(auth.userId)
        .select(PUBLIC_USER_FIELDS)
        .lean();
      if (!found) {
        return NextResponse.json({ error: "Account not found" }, { status: 401 });
      }
      safeUser = buildSafeUserDto(found, auth.userId, auth.role);
    } else {
      const verifyRes = await fetch(`${getBaseUrl()}/auth/session/verify`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      if (!verifyRes) {
        return NextResponse.json(
          { error: "Session verification service unavailable" },
          { status: 503 }
        );
      }

      if (verifyRes.status === 401 || verifyRes.status === 404) {
        return NextResponse.json(
          { error: "Invalid or expired session token" },
          { status: 401 }
        );
      }

      const verifyData = await verifyRes.json().catch(() => ({}));
      const verifiedAccount = verifyData?.user || verifyData?.customer || null;
      if (!verifyRes.ok || !verifyData?.success || !verifiedAccount) {
        return NextResponse.json(
          { error: "Unable to verify session" },
          { status: 401 }
        );
      }

      safeUser = buildSafeUserDto(verifiedAccount, auth.userId, auth.role);
    }

    const response = NextResponse.json({
      success: true,
      user: safeUser,
      token,
      expiresIn: expiresIn || null,
      hasRefreshSession: Boolean(refreshToken),
    });

    applySessionCookies(response, req, {
      token,
      refreshToken,
      userId: safeUser?._id || auth.userId,
      accessMaxAgeSeconds: expiresIn,
      refreshMaxAgeSeconds: refreshExpiresIn,
    });

    return response;
  } catch (err) {
    console.error("Login API route error:", err?.message || err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
