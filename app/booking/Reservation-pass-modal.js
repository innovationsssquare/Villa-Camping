"use client";

import { calculateStayGst, formatGstLabel } from "@/lib/gstUtils";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Calendar,
  Users,
  Phone,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  CreditCard,
  Headphones,
  HelpCircle,
  AlertTriangle,
  ShieldAlert,
  XCircle,
  Loader2,
  QrCode,
  Download,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { addToast } from "@heroui/react";
import {
  GetBookingCheckInPassAPI,
  RequestCancellationAPI,
} from "@/lib/API/Booking/Booking";

const PASS_CACHE_PREFIX = "tvc_checkin_pass_v1_";

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || "").split(",");
  if (parts.length < 2) return null;
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function createPngDataUrlFromMatrix(qrMatrix) {
  if (
    typeof document === "undefined" ||
    !qrMatrix?.size ||
    !Array.isArray(qrMatrix?.rows)
  ) {
    return "";
  }
  const quietZone = 4;
  const scale = 12;
  const totalModules = qrMatrix.size + quietZone * 2;
  const pxSize = totalModules * scale;
  const canvas = document.createElement("canvas");
  canvas.width = pxSize;
  canvas.height = pxSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, pxSize, pxSize);
  ctx.fillStyle = "#0F172A";
  qrMatrix.rows.forEach((row, rIdx) => {
    for (let cIdx = 0; cIdx < row.length; cIdx += 1) {
      if (row[cIdx] === "1") {
        ctx.fillRect(
          (cIdx + quietZone) * scale,
          (rIdx + quietZone) * scale,
          scale,
          scale
        );
      }
    }
  });
  return canvas.toDataURL("image/png");
}

function readCachedPass(bookingId) {
  if (typeof window === "undefined" || !bookingId) return null;
  try {
    const raw = window.localStorage.getItem(`${PASS_CACHE_PREFIX}${bookingId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.qrDataUrl || parsed?.checkInCode ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedPass(bookingId, data) {
  if (typeof window === "undefined" || !bookingId || !data) return;
  try {
    window.localStorage.setItem(`${PASS_CACHE_PREFIX}${bookingId}`, JSON.stringify(data));
  } catch {}
}

function WhatsAppIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.42 0-2.82-.37-4.06-1.07l-.29-.16-3.02.79.81-2.94-.19-.3a8.204 8.204 0 0 1-1.26-4.36c0-4.54 3.7-8.24 8.24-8.24zm4.52 11.66c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43s-.56-1.35-.77-1.85c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.12.17 1.77 2.7 4.29 3.78.6.26 1.07.41 1.44.53.6.19 1.15.16 1.59.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.07-.12-.23-.19-.48-.31z" />
    </svg>
  );
}

export function ReservationPassModal({
  isOpen,
  onClose,
  booking,
  onPayNow,
  onRefresh,
}) {
  const isMobile = useIsMobile();
  const [copiedId, setCopiedId] = useState(false);
  const [localStatus, setLocalStatus] = useState(booking?.status || "confirmed");
  const [localCancellation, setLocalCancellation] = useState(booking?.cancellation || {});
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);
  const [passResult, setPassResult] = useState(null);
  const [passRefreshTick, setPassRefreshTick] = useState(0);
  const [copiedPin, setCopiedPin] = useState(false);
  const [downloadingQr, setDownloadingQr] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState(null);

  const modalStatusStr = (localStatus || booking?.status || booking?.bookingStatus || "confirmed").toLowerCase();
  const modalCancelledFlag =
    modalStatusStr === "cancelled" || Boolean(localCancellation?.cancelled);
  const modalCancellationRequestedFlag =
    modalStatusStr === "cancellation_requested" || Boolean(localCancellation?.requested);
  const modalCompletedFlag = modalStatusStr === "completed";
  const modalPendingFlag =
    !modalCancelledFlag &&
    !modalCancellationRequestedFlag &&
    !modalCompletedFlag &&
    (modalStatusStr === "pending" || (booking?.paymentStatus || "").toLowerCase() === "unpaid");
  const bookingIdStr = booking?._id ? String(booking._id) : "";

  const shouldFetchPass = Boolean(
    isOpen && bookingIdStr && !modalCancelledFlag && !modalPendingFlag
  );
  const currentPassEntry =
    passResult && passResult.bookingId === bookingIdStr ? passResult : null;
  const passData = shouldFetchPass ? currentPassEntry?.data || null : null;
  const passError = shouldFetchPass ? currentPassEntry?.error || "" : "";
  const isOfflineCached = Boolean(shouldFetchPass && currentPassEntry?.offlineCached);
  const passLoading = shouldFetchPass && !currentPassEntry;

  const loadCheckInPass = () => {
    if (!bookingIdStr || modalCancelledFlag || modalPendingFlag) return;
    setPassResult(null);
    setPassRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    if (booking) {
      setLocalStatus(booking.status || "confirmed");
      setLocalCancellation(booking.cancellation || {});
      setShowCancelForm(false);
      setCancelReason("");
    }
  }, [booking]);

  useEffect(() => {
    if (!shouldFetchPass) return;

    let cancelled = false;
    let liveResolved = false;
    const cachedPass = readCachedPass(bookingIdStr);

    if (cachedPass) {
      Promise.resolve().then(() => {
        if (cancelled || liveResolved) return;
        setPassResult({
          bookingId: bookingIdStr,
          data: cachedPass,
          offlineCached: true,
          error: "",
        });
      });
    }

    GetBookingCheckInPassAPI(bookingIdStr).then((res) => {
      if (cancelled) return;
      if (res?.success && res?.data) {
        liveResolved = true;
        writeCachedPass(bookingIdStr, res.data);
        setPassResult({
          bookingId: bookingIdStr,
          data: res.data,
          offlineCached: false,
          error: "",
        });
      } else if (cachedPass) {
        setPassResult({
          bookingId: bookingIdStr,
          data: cachedPass,
          offlineCached: true,
          error: "",
        });
      } else {
        setPassResult({
          bookingId: bookingIdStr,
          data: null,
          offlineCached: false,
          error: res?.message || "Unable to load QR check-in pass",
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [shouldFetchPass, bookingIdStr, passRefreshTick]);

  if (!booking) return null;

  const liveCheckInVerification =
    passData?.checkInVerification || booking.checkInVerification;
  const isCheckedIn = liveCheckInVerification?.status === "checked_in";
  const checkedInAtFmt = liveCheckInVerification?.checkedInAt
    ? new Date(liveCheckInVerification.checkedInAt).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  const handleCopyCheckInPin = () => {
    const pin = passData?.checkInCode || booking.checkInVerification?.checkInCode || "";
    if (!pin || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(pin);
    setCopiedPin(true);
    addToast({
      title: "Check-In PIN Copied",
      description: `Backup PIN ${pin} copied to clipboard`,
      color: "success",
    });
    setTimeout(() => setCopiedPin(false), 1800);
  };

  const prop = booking.propertyId || booking.property;
  const propName =
    prop?.name ||
    prop?.campName ||
    prop?.cottageTitle ||
    prop?.hotelName ||
    booking.items?.[0]?.typeName ||
    (booking.propertyType ? `${booking.propertyType} Stay` : "The Villa Camp Haven");

  const images = prop?.images || [];
  const cover =
    images[0] ||
    prop?.coverImage ||
    prop?.propertyImage ||
    "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&auto=format&fit=crop&q=80";

  const city =
    prop?.city ||
    prop?.address?.city ||
    prop?.address?.street ||
    prop?.location?.name ||
    "Lonavala";

  const bookingCode =
    booking._id?.slice(-8).toUpperCase() || "DE1F59B8";

  const activeStatusStr = (localStatus || booking.status || booking.bookingStatus || "confirmed").toLowerCase();
  const isCancellationRequested =
    activeStatusStr === "cancellation_requested" || Boolean(localCancellation?.requested);
  const isCancelled =
    activeStatusStr === "cancelled" || Boolean(localCancellation?.cancelled);
  const isCompleted = activeStatusStr === "completed";
  const isPending =
    !isCancelled &&
    !isCancellationRequested &&
    !isCompleted &&
    (activeStatusStr === "pending" || (booking.paymentStatus || "").toLowerCase() === "unpaid");

  const checkInDate = booking.checkIn ? new Date(booking.checkIn) : null;
  const checkOutDate = booking.checkOut ? new Date(booking.checkOut) : null;

  const daysUntilCheckIn = checkInDate && !isNaN(checkInDate)
    ? Math.ceil((checkInDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : 0;

  const bookingPaidAmount =
    booking.totalPaid !== undefined
      ? Number(booking.totalPaid) || 0
      : (booking.payments || [])
          .filter((p) => p.status === "successful")
          .reduce((s, p) => s + (p.amount || 0), 0);
  const isUnpaidPending =
    isPending &&
    bookingPaidAmount <= 0 &&
    !["fully_paid", "partially_paid", "refunded", "paid_conflict_pending_refund"].includes(
      booking.paymentStatus
    );

  const handleRequestCancel = async () => {
    if (!isUnpaidPending && !cancelReason.trim()) {
      addToast({
        title: "Reason Required",
        description: "Please specify why you need to cancel this reservation.",
        color: "warning",
      });
      return;
    }

    const reasonToSend =
      cancelReason.trim() ||
      (isUnpaidPending ? "Cancelled by guest before payment" : "");

    setIsSubmittingCancel(true);
    try {
      const res = await RequestCancellationAPI(booking._id, reasonToSend);
      if (res?.success) {
        const cancelledDirectly =
          Boolean(res?.cancelledDirectly) ||
          Boolean(res?.data?.cancelledDirectly) ||
          res?.data?.booking?.status === "cancelled";

        if (cancelledDirectly) {
          addToast({
            title: "Reservation Cancelled",
            description: "No payment was collected, so no refund applies.",
            color: "success",
          });
          setLocalStatus("cancelled");
          setLocalCancellation({
            requested: false,
            cancelled: true,
            reason: reasonToSend,
            cancelledAt: new Date(),
            refundAmount: 0,
            refundStatus: "non_refundable",
          });
        } else {
          addToast({
            title: "Cancellation Request Submitted 📋",
            description: "Your request is under review. You will be notified once reviewed.",
            color: "success",
          });
          setLocalStatus("cancellation_requested");
          setLocalCancellation({
            requested: true,
            cancelled: false,
            reason: reasonToSend,
            requestedAt: new Date(),
          });
        }
        setShowCancelForm(false);
        if (onRefresh) onRefresh();
      } else {
        addToast({
          title: "Submission Failed",
          description: res?.message || "Failed to submit cancellation request",
          color: "danger",
        });
      }
    } catch (err) {
      addToast({
        title: "Error",
        description: err?.message || "An unexpected error occurred",
        color: "danger",
      });
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  const checkInFmt = checkInDate
    ? checkInDate.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : "Fri, 23 Oct, 2026";

  const checkOutFmt = checkOutDate
    ? checkOutDate.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : "Sat, 24 Oct, 2026";

  const nightsCount =
    booking.checkIn && booking.checkOut
      ? Math.max(
        1,
        Math.round(
          (new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) /
          (1000 * 60 * 60 * 24)
        )
      )
      : 1;

  const fallbackSubtotal = Number(booking.totalPrice || 0);
  const fallbackGst = calculateStayGst({
    baseAmount: fallbackSubtotal,
    nights: nightsCount,
    quantity: Math.max(
      1,
      Array.isArray(booking.items)
        ? booking.items.reduce((sum, it) => sum + Math.max(0, Number(it?.quantity) || 0), 0)
        : 1
    ),
  });
  const pricing = booking.pricing || {
    subtotal: fallbackSubtotal,
    eventExtraCharge: 0,
    mealExtraCharge: 0,
    discountAmount: 0,
    taxRate: fallbackGst.taxRate,
    taxAmount: fallbackGst.taxAmount,
    totalAmount: fallbackGst.totalAmount,
    currency: "INR",
  };

  const guestName =
    booking.customerDetails?.name ||
    (booking.customerDetails?.firstName
      ? `${booking.customerDetails.firstName} ${booking.customerDetails.lastName || ""}`.trim()
      : "") ||
    booking.userName ||
    booking.guestName ||
    booking.userId?.name ||
    booking.userId?.fullName ||
    "Guest";

  const guestPhone =
    booking.customerDetails?.mobile ||
    booking.customerDetails?.phone ||
    booking.userPhone ||
    booking.phone ||
    booking.userId?.mobile ||
    "";

  const guestEmail =
    booking.customerDetails?.email ||
    booking.userEmail ||
    booking.email ||
    booking.userId?.email ||
    "";

  const guestCity =
    booking.customerDetails?.city ||
    booking.userCity ||
    booking.city ||
    booking.userId?.city ||
    "";

  const handleDownloadQrPass = async () => {
    if (!bookingIdStr || !passData || downloadingQr) return;
    setDownloadingQr(true);
    setDownloadStatus(null);
    try {
      const pngSource =
        passData.qrDataUrl || createPngDataUrlFromMatrix(passData.qrMatrix);
      if (!pngSource) {
        throw new Error("QR pass image is still loading. Try again in a moment.");
      }

      const safeCode =
        (passData.checkInCode || bookingCode || "pass").replace(/[^a-zA-Z0-9_-]/g, "") ||
        "pass";
      const fileName = `villacamp-qr-${safeCode}.png`;

      let blob = pngSource.startsWith("data:") ? dataUrlToBlob(pngSource) : null;
      if (!blob && !pngSource.startsWith("data:")) {
        const res = await fetch(pngSource);
        if (!res.ok) {
          throw new Error("Failed to fetch QR pass image.");
        }
        blob = await res.blob();
      }

      const link = document.createElement("a");
      let objectUrl = "";
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        link.href = objectUrl;
      } else {
        link.href = pngSource;
      }
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (objectUrl) {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      const msg = `Saved ${fileName} to your device downloads / gallery.`;
      setDownloadStatus({ bookingId: bookingIdStr, type: "success", text: msg });
      addToast({
        title: "QR Pass Downloaded",
        description: msg,
        color: "success",
      });
    } catch (err) {
      const msg =
        err?.message ||
        "Could not download QR image. Offline pass remains cached in your browser.";
      setDownloadStatus({ bookingId: bookingIdStr, type: "error", text: msg });
      addToast({
        title: "Download Failed",
        description: msg,
        color: "danger",
      });
    } finally {
      setDownloadingQr(false);
    }
  };

  // Payments & Balance Calculation
  const successfulPayments = (booking.payments || []).filter(
    (p) => p.status === "successful"
  );

  const paidAmount =
    booking.totalPaid !== undefined
      ? booking.totalPaid
      : successfulPayments.length > 0
        ? successfulPayments.reduce((s, p) => s + (p.amount || 0), 0)
        : !isPending && !isCancelled
          ? Number(pricing.totalAmount || 0)
          : 0;

  const balanceDue =
    booking.pendingAmount !== undefined
      ? booking.pendingAmount
      : Math.max(0, (pricing.totalAmount || 0) - paidAmount);

  const latestPayment = successfulPayments[successfulPayments.length - 1];
  const paymentMethodName = latestPayment?.paymentMethod
    ? latestPayment.paymentMethod.toUpperCase()
    : paidAmount > 0
      ? "ONLINE (UPI / RAZORPAY)"
      : "PAYMENT PENDING";

  const transactionRef = latestPayment?.transactionId
    ? `#${latestPayment.transactionId.slice(-10).toUpperCase()}`
    : booking.paymentId || booking.razorpayPaymentId || null;

  const hostPhone =
    prop?.contactNumber ||
    prop?.phone ||
    prop?.mobileNumber ||
    prop?.hostPhone ||
    booking.hostPhone ||
    "";

  const hostPhoneClean = hostPhone ? hostPhone.replace(/\D/g, "").slice(-10) : "";

  const handleCopyId = (e) => {
    e?.stopPropagation();
    if (typeof window !== "undefined" && booking._id) {
      navigator.clipboard.writeText(booking._id);
      setCopiedId(true);
      addToast({
        title: "Booking ID Copied",
        description: `Booking #${bookingCode} copied to clipboard`,
        color: "success",
      });
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Reserved Accommodations list
  const accommodations = Array.isArray(booking.items) ? booking.items : [];

  // Inner Content Layout (Exact 1:1 replication of Thevillacamp app)
  const modalContent = (
    <div className="flex flex-col h-full bg-[#F8FAFC]">
      {/* Top Grabber Handle (For mobile bottom sheet feel) */}
      <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
        <div className="w-12 h-1.5 bg-neutral-300 rounded-full" />
      </div>

      {/* Modal Header */}
      <div className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-2 sm:pt-4 pb-3 bg-white border-b border-neutral-100 shrink-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-semibold text-neutral-900 tracking-tight">
              Reservation Details
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${
                isCancelled
                  ? "bg-rose-600 text-white"
                  : isCancellationRequested
                    ? "bg-amber-500 text-white animate-pulse"
                    : isPending
                      ? "bg-amber-500 text-white"
                      : isCompleted
                        ? "bg-neutral-800 text-white"
                        : "bg-[#00875A] text-white"
              }`}
            >
              {isCancelled
                ? "CANCELLED"
                : isCancellationRequested
                  ? "CANCEL REQUESTED"
                  : isPending
                    ? "PENDING"
                    : isCompleted
                      ? "COMPLETED"
                      : "CONFIRMED"}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-neutral-400 font-mono font-medium">
              Booking Ref: #{bookingCode}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              className="text-neutral-400 hover:text-neutral-700 cursor-pointer p-0.5"
              title="Copy Booking ID"
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body with Cards */}
      <div
        data-vaul-no-drag
        className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 pb-8 sm:pb-6 space-y-3.5 no-scrollbar overscroll-contain"
      >
        {/* 🚨 CANCELLATION REQUESTED BANNER */}
        {isCancellationRequested && (
          <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Cancellation Request Under Review
              </span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Your cancellation request has been submitted and is currently under review in accordance with the cancellation policy. To protect your stay and prevent errors, your reserved dates are retained until the review is complete.
            </p>
            {localCancellation?.reason && (
              <div className="text-[11px] text-amber-800/90 pt-1.5 border-t border-amber-200/70">
                <span className="font-semibold">Reason Provided:</span> &ldquo;{localCancellation.reason}&rdquo;
              </div>
            )}
          </div>
        )}

        {/* 📋 CANCELLED SUMMARY CARD */}
        {isCancelled && (
          <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-800">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wider">Stay Cancelled</span>
              </div>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  localCancellation?.refundStatus === "processed"
                    ? "bg-emerald-100 text-emerald-800"
                    : localCancellation?.refundStatus === "pending"
                      ? "bg-blue-100 text-blue-800"
                      : localCancellation?.refundStatus === "rejected"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-neutral-200 text-neutral-800"
                }`}
              >
                {localCancellation?.refundStatus
                  ? localCancellation.refundStatus.replace("_", " ")
                  : "Non-refundable"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-neutral-700 pt-1">
              <div>
                <span className="text-neutral-400 block text-[10px] font-semibold uppercase">Refund Amount</span>
                <span className="font-semibold text-neutral-900">
                  ₹{(localCancellation?.refundAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
              {localCancellation?.refundTransactionId && (
                <div>
                  <span className="text-neutral-400 block text-[10px] font-semibold uppercase">Refund Reference</span>
                  <span className="font-mono text-neutral-900 truncate block text-[11px]">
                    {localCancellation.refundTransactionId}
                  </span>
                </div>
              )}
            </div>
            {localCancellation?.adminNotes && (
              <p className="text-[11px] text-neutral-500 pt-1 border-t border-rose-100">
                Note: {localCancellation.adminNotes}
              </p>
            )}
          </div>
        )}
        {/* 0.5 Digital QR Check-In Pass Card */}
        {!isCancelled && !isPending && (
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {isCheckedIn ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <QrCode className="w-4 h-4 text-[#0F172A]" />
                )}
                <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  {isCheckedIn ? "Arrival Verified" : "Digital Check-In Pass"}
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                  isCheckedIn
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-50 text-[#0F172A] border-slate-200"
                }`}
              >
                {isCheckedIn ? "Checked In" : isOfflineCached ? "Offline Saved" : "Ready at Gate"}
              </span>
            </div>

            {isCheckedIn ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white border border-emerald-200 flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-emerald-900">
                    Guest Check-In Verified
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    {checkedInAtFmt
                      ? `Verified at arrival on ${checkedInAtFmt}`
                      : "Your host has confirmed your check-in."}
                  </div>
                </div>
              </div>
            ) : passLoading ? (
              <div className="py-6 flex flex-col items-center justify-center gap-2 text-xs text-neutral-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#0F172A]" />
                <span>Preparing your secure QR pass...</span>
              </div>
            ) : passData ? (
              <div className="flex flex-col items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white border border-neutral-200 shadow-2xs">
                  {passData.qrMatrix?.size && Array.isArray(passData.qrMatrix?.rows) ? (
                    <svg
                      viewBox={`0 0 ${passData.qrMatrix.size + 4} ${passData.qrMatrix.size + 4}`}
                      className="w-40 h-40 block"
                      shapeRendering="crispEdges"
                      aria-label="Digital check-in QR pass"
                    >
                      <rect
                        width={passData.qrMatrix.size + 4}
                        height={passData.qrMatrix.size + 4}
                        fill="#FFFFFF"
                      />
                      {passData.qrMatrix.rows.map((row, rIdx) =>
                        row.split("").map((cell, cIdx) =>
                          cell === "1" ? (
                            <rect
                              key={`${rIdx}-${cIdx}`}
                              x={cIdx + 2}
                              y={rIdx + 2}
                              width={1}
                              height={1}
                              fill="#0F172A"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  ) : (
                    <img
                      src={passData.qrDataUrl}
                      alt="Check-in QR Pass"
                      className="w-40 h-40 object-contain"
                    />
                  )}
                </div>

                <p className="text-[11.5px] text-neutral-500 text-center">
                  Show this QR pass or backup PIN to your host at arrival.
                </p>

                <div className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[9.5px] font-semibold uppercase tracking-wider text-neutral-500 block">
                      Backup PIN
                    </span>
                    <span className="text-base font-bold font-mono tracking-[0.22em] text-[#0F172A]">
                      {passData.checkInCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCheckInPin}
                      className="px-2.5 py-1.5 rounded-full bg-white hover:bg-neutral-100 border border-neutral-200 text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPin ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-neutral-600" />
                      )}
                      <span>{copiedPin ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                {balanceDue > 0 && (
                  <div className="w-full rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11.5px] font-semibold text-amber-900 text-center">
                    Remaining balance ₹{balanceDue.toLocaleString("en-IN")} payable at check-in
                  </div>
                )}

                {/* Offline backup notice & PNG gallery download */}
                <div className="w-full space-y-2 pt-1 border-t border-neutral-100">
                  <p className="text-[11px] text-neutral-500 text-center">
                    {isOfflineCached
                      ? "Showing saved offline pass. Reconnect to refresh verification status."
                      : "Saved in browser for offline arrival. Download PNG to your gallery before travel."}
                  </p>

                  <button
                    type="button"
                    disabled={downloadingQr}
                    onClick={handleDownloadQrPass}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {downloadingQr ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <Download className="w-4 h-4 text-white" />
                    )}
                    <span>
                      {downloadingQr ? "Downloading QR..." : "Download QR to Gallery"}
                    </span>
                  </button>

                  {downloadStatus && downloadStatus.bookingId === bookingIdStr && (
                    <div
                      className={`rounded-xl px-3 py-2 text-[11.5px] font-medium border ${
                        downloadStatus.type === "success"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : downloadStatus.type === "error"
                            ? "bg-rose-50 border-rose-200 text-rose-800"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      {downloadStatus.text}
                    </div>
                  )}
                </div>
              </div>
            ) : passError ? (
              <div className="py-4 flex flex-col items-center gap-2 text-center">
                <span className="text-xs text-rose-600">{passError}</span>
                <button
                  type="button"
                  onClick={loadCheckInPass}
                  className="px-3.5 py-1.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
                >
                  Retry Pass
                </button>
              </div>
            ) : null}
          </div>
        )}

        {/* 1. Property Card */}
        <div className="bg-white rounded-2xl p-3 border border-neutral-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-neutral-100">
            <img
              src={cover}
              alt={propName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold tracking-wider text-[#1E293B] uppercase truncate">
              {(booking.propertyType || "CAMPING").toUpperCase()} • {city.toUpperCase()}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-neutral-900 truncate mt-0.5">
              {propName}
            </h3>
            <p className="text-xs text-neutral-500 truncate mt-0.5">
              {booking.items?.[0]?.typeName ||
                (booking.propertyType
                  ? `Exclusive ${booking.propertyType} Stay`
                  : "Single")}
            </p>
          </div>
        </div>

        {/* 2. Check-In & Check-Out Grid */}
        <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-3">
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">
                CHECK-IN
              </span>
              <div className="text-xs sm:text-sm font-semibold text-neutral-900 mt-0.5">
                {checkInFmt}
              </div>
              <span className="text-[11px] text-neutral-500 block mt-0.5">
                From 2:00 PM
              </span>
            </div>

            <div className="border-l border-neutral-200 pl-3.5">
              <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">
                CHECK-OUT
              </span>
              <div className="text-xs sm:text-sm font-semibold text-neutral-900 mt-0.5">
                {checkOutFmt}
              </div>
              <span className="text-[11px] text-neutral-500 block mt-0.5">
                Until 11:00 AM
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-neutral-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Calendar className="w-4 h-4 text-[#1E293B]" />
              <span>
                {nightsCount} Night{nightsCount > 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Users className="w-4 h-4 text-[#1E293B]" />
              <span>
                {booking.guests?.adults || 3} Adults
                {booking.guests?.children ? `, ${booking.guests.children} Children` : ", 1 Children"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Primary Guest Information */}
        <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-2">
          <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">
            PRIMARY GUEST DETAILS
          </span>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-50 text-[#1E293B] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">
                {guestName}
              </div>
              {(guestPhone || guestEmail) && (
                <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                  {[guestPhone ? `+91 ${guestPhone}` : null, guestEmail || null]
                    .filter(Boolean)
                    .join(" • ")}
                </div>
              )}
              {guestCity && (
                <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                  Location: {guestCity}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4. Reserved Accommodations */}
        {accommodations.length > 0 && (
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-2.5">
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">
              RESERVED ACCOMMODATIONS
            </span>
            {accommodations.map((item, idx) => (
              <div key={idx} className="flex items-start justify-between gap-2 pt-1 first:pt-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#1E293B] shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">
                      {item.quantity || 1} × {item.typeName || item.unitType || "Stay Unit"}
                    </span>
                  </div>
                  {item.pricePerNight ? (
                    <div className="text-[11px] text-neutral-400 pl-4 mt-0.5">
                      ₹{Number(item.pricePerNight).toLocaleString("en-IN")} / night
                    </div>
                  ) : null}
                </div>
                <span className="text-xs sm:text-sm font-semibold text-neutral-900 shrink-0">
                  ₹{Number(item.totalPrice ?? (Number(item.pricePerNight || 0) * Number(item.quantity || 1))).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 5. Official Price Breakdown (INR) */}
        <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-2.5">
          <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">
            OFFICIAL PRICE BREAKDOWN (INR)
          </span>

          <div className="flex items-center justify-between text-xs text-neutral-600">
            <span>Base stay rate × {nightsCount} night{nightsCount > 1 ? "s" : ""}</span>
            <span className="font-semibold text-neutral-900">
              ₹{(pricing.subtotal || 1600).toLocaleString("en-IN")}
            </span>
          </div>

          {Boolean(pricing.eventExtraCharge) && (
            <div className="flex items-center justify-between text-xs text-neutral-600">
              <span>Event venue & guest charge</span>
              <span className="font-semibold text-neutral-900">
                ₹{pricing.eventExtraCharge.toLocaleString("en-IN")}
              </span>
            </div>
          )}

          {Boolean(pricing.mealExtraCharge) && (
            <div className="flex items-center justify-between text-xs text-neutral-600">
              <span>Meal dining package</span>
              <span className="font-semibold text-neutral-900">
                ₹{pricing.mealExtraCharge.toLocaleString("en-IN")}
              </span>
            </div>
          )}

          {Boolean(pricing.discountAmount) && (
            <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold">
              <span>Coupon discount ({booking.coupon?.code || "APPLIED"})</span>
              <span>-₹{pricing.discountAmount.toLocaleString("en-IN")}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-neutral-600">
            <span>{formatGstLabel(pricing, "Taxes & fees (Incl. taxes)")}</span>
            <span className="font-semibold text-neutral-900">
              ₹{(pricing.taxAmount || 0).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-neutral-100 text-xs sm:text-sm">
            <span className="font-semibold text-neutral-900">Total Reservation Amount</span>
            <span className="font-semibold text-neutral-900">
              ₹{(pricing.totalAmount || 0).toLocaleString("en-IN")}
            </span>
          </div>

          {/* Amount Paid Row */}
          <div className="flex items-center justify-between text-xs pt-1">
            <div>
              <span className="text-neutral-600 font-medium block">
                Amount Paid ({paymentMethodName})
              </span>
              {transactionRef && (
                <span className="text-[10px] text-neutral-400 block font-mono">
                  Txn Ref: {transactionRef}
                </span>
              )}
            </div>
            <span className="font-semibold text-emerald-600 text-sm">
              ₹{paidAmount.toLocaleString("en-IN")}
            </span>
          </div>

          {/* Balance Due Row (Pill format matching screenshot 3) */}
          <div
            className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold mt-1 ${balanceDue > 0
                ? "bg-amber-50 text-amber-900 border-amber-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
          >
            <div className="flex items-center gap-2">
              {balanceDue > 0 ? (
                <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <span>Balance Due</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">
                ₹{balanceDue.toLocaleString("en-IN")}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${balanceDue > 0
                    ? "bg-amber-200 text-amber-900"
                    : "bg-emerald-100 text-emerald-800"
                  }`}
              >
                {balanceDue > 0 ? "Pending" : "Fully Cleared"}
              </span>
            </div>
          </div>

          {/* Pay Balance Button if Pending */}
          {isPending && balanceDue > 0 && onPayNow && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPayNow(booking);
              }}
              className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>Pay Balance Now • ₹{balanceDue.toLocaleString("en-IN")}</span>
            </button>
          )}
        </div>

        {/* 6. Host & Stay Assistance Support (Exact match to screenshot 3) */}
        <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-slate-50 text-[#1E293B] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">
                  Host & Stay Assistance
                </div>
                <div className="text-[11px] text-neutral-500 truncate">
                  Direct on-ground care for your getaway
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Active Desk</span>
            </div>
          </div>

          <p className="text-xs text-neutral-600 leading-relaxed">
            Need directions to {propName}, early check-in coordination, meal planning, or key handover? Connect directly with the villa host or our 24/7 guest support team.
          </p>

          {/* Action Buttons Row */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {hostPhoneClean ? (
              <>
                <a
                  href={`tel:${hostPhoneClean}`}
                  className="py-2.5 px-2 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Host</span>
                </a>

                <a
                  href={`https://wa.me/91${hostPhoneClean}?text=${encodeURIComponent(
                    `Hello! I have a confirmed reservation #${bookingCode} for ${propName}. I need assistance regarding my stay.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </>
            ) : (
              <span className="col-span-2 py-2.5 px-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-500 text-xs font-medium flex items-center justify-center">
                Host contact shared before check-in
              </span>
            )}

            <Link
              href="/contact"
              className="py-2.5 px-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-neutral-500" />
              <span>24/7 Help</span>
            </Link>
          </div>
        </div>

        {/* 7. Cancellation Section (direct cancel for unpaid pending; admin review for paid bookings) */}
        {!isCancelled && !isCancellationRequested && !isCompleted && (
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-neutral-500" />
                <span className="text-xs font-semibold text-neutral-900 uppercase tracking-wider">
                  {isUnpaidPending ? "Pending Hold & Cancellation" : "Cancellation Policy & Options"}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-neutral-500">
                {daysUntilCheckIn > 0 ? `${daysUntilCheckIn} day(s) to check-in` : "Check-in today"}
              </span>
            </div>

            {!showCancelForm ? (
              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {isUnpaidPending
                    ? "No payment has been collected for this reservation yet. You can cancel it immediately with ₹0 refund."
                    : "Need to cancel your stay? Cancellation requests are placed under review prior to refund processing."}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCancelForm(true)}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 border border-neutral-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  {isUnpaidPending ? "Cancel Reservation" : "Request Cancellation"}
                </button>
              </div>
            ) : (
              <div className="bg-neutral-50 rounded-xl p-3 border border-neutral-200 space-y-3 pt-2">
                <div className="text-xs space-y-1">
                  {isUnpaidPending ? (
                    <>
                      <p className="font-semibold text-neutral-800">
                        Refund Amount: <span className="text-[#1E293B]">₹0 (No payment collected)</span>
                      </p>
                      <p className="text-[11px] text-neutral-500 leading-relaxed">
                        Cancelling releases this unpaid pending reservation immediately without review.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-neutral-800">
                        Estimated Policy Tier:{" "}
                        <span className="text-[#1E293B]">
                          {daysUntilCheckIn > 7
                            ? `Flexible Tier (~90% of ₹${paidAmount.toLocaleString("en-IN")} paid, subject to review)`
                            : daysUntilCheckIn > 3
                            ? `Moderate Tier (~50% of ₹${paidAmount.toLocaleString("en-IN")} paid, subject to review)`
                            : "Strict Tier (Non-refundable proximity)"}
                        </span>
                      </p>
                      <p className="text-[11px] text-neutral-500 leading-relaxed">
                        To prevent errors and safeguard your booking, each request is placed under review before eligible refunds are processed.
                      </p>
                    </>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-neutral-700 block mb-1">
                    Reason for Cancellation{" "}
                    {isUnpaidPending ? (
                      <span className="text-neutral-400 font-normal">(optional)</span>
                    ) : (
                      <span className="text-rose-500">*</span>
                    )}
                  </label>
                  <textarea
                    rows={2}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder={
                      isUnpaidPending
                        ? "Optional: tell us why you're cancelling..."
                        : "Please explain why you need to cancel this booking..."
                    }
                    className="w-full text-xs p-2.5 rounded-lg border border-neutral-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#1E293B]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSubmittingCancel}
                    onClick={handleRequestCancel}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingCancel ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isUnpaidPending ? "Confirm Cancellation" : "Submit Cancellation Request"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingCancel}
                    onClick={() => setShowCancelForm(false)}
                    className="px-3 py-2 rounded-xl bg-neutral-200 hover:bg-neutral-300 text-neutral-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Keep Reservation
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Safe bottom spacer to ensure complete visibility above the footer */}
        <div className="h-12 sm:h-6 w-full shrink-0" aria-hidden="true" />
      </div>

      {/* Bottom Action Footer */}
      <div className="bg-white/95 backdrop-blur-md p-3 sm:p-4 pb-6 sm:pb-4 border-t border-neutral-200/80 flex items-center gap-2 z-20 shrink-0">
        {isPending ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onPayNow && onPayNow(booking);
            }}
            className="flex-1 h-11 sm:h-12 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all active:scale-98"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay Now • ₹{balanceDue.toLocaleString("en-IN")}</span>
          </button>
        ) : hostPhoneClean ? (
          <>
            <a
              href={`tel:${hostPhoneClean}`}
              className="flex-1 h-11 sm:h-12 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>Call Villa Host</span>
            </a>

            <a
              href={`https://wa.me/91${hostPhoneClean}?text=${encodeURIComponent(
                `Hello! I have a confirmed reservation #${bookingCode} for ${propName}. I need assistance regarding my stay.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 sm:w-12 h-11 sm:h-12 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 transition-colors shadow-2xs cursor-pointer"
              aria-label="Chat with host on WhatsApp"
            >
              <WhatsAppIcon className="w-5 h-5" />
            </a>
          </>
        ) : (
          <Link
            href="/contact"
            className="flex-1 h-11 sm:h-12 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Contact Support</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onClose}
          className="h-11 sm:h-12 px-4 sm:px-5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-xs shrink-0 transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );

  // Mobile Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="h-[92vh] max-h-[92vh] data-[vaul-drawer-direction=bottom]:max-h-[92vh] bg-[#F8FAFC] rounded-t-3xl border-t border-neutral-200 flex flex-col p-0 overflow-hidden outline-none z-[9999]">
          <DrawerTitle className="sr-only">Reservation Details</DrawerTitle>
          {modalContent}
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop Centered Modal
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] h-[85vh] bg-[#F8FAFC] rounded-3xl border border-neutral-200 p-0 overflow-hidden shadow-2xl z-[9999] outline-none flex flex-col">
        <DialogTitle className="sr-only">Reservation Details</DialogTitle>
        {modalContent}
      </DialogContent>
    </Dialog>
  );
}
