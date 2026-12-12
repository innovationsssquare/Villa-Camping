"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Minus,
  Plus,
  Users,
  Bed,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { getHotelDayDetailsThunk } from "@/Redux/Slices/hotelSlice";
import { setSelectedRooms } from "@/Redux/Slices/bookingSlice";
import Image from "next/image";

export default function RoomSelectionModal({
  isOpen,
  onClose,
  rooms = [],
  totalGuests = 1,
  dateStr,
  id,
}) {
  const dispatch = useDispatch();
  const { dayDetails, dayDetailsLoading } = useSelector(
    (state) => state.hotel
  );
  const reduxSelectedRooms = useSelector(
    (state) => state.booking.selectedRooms
  );

  const [roomError, setRoomError] = useState("");
  const [localSelected, setLocalSelected] = useState({});

  // 1. Stabilize date (YYYY-MM-DD for IST)
  const formattedDate = useMemo(() => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }, [dateStr]);

  // 2. Fetch day details when modal opens
  useEffect(() => {
    if (!id || !formattedDate || !isOpen) return;
    dispatch(
      getHotelDayDetailsThunk({
        id,
        date: formattedDate,
      })
    );
  }, [id, formattedDate, isOpen, dispatch]);

  const roomsForDay = useMemo(() => {
    return dayDetails?.data?.tents || dayDetails?.data?.rooms || dayDetails?.rooms || [];
  }, [dayDetails]);

  const safeRooms = useMemo(() => {
    if (!Array.isArray(rooms)) return [];
    const map = new Map();

    rooms.forEach((r, idx) => {
      const rawType = r.roomType || r.name || `Room ${idx + 1}`;
      const typeKey = rawType.trim();
      const lowerKey = typeKey.toLowerCase();

      if (!map.has(lowerKey)) {
        map.set(lowerKey, {
          ...r,
          roomType: typeKey,
          totalRooms: Number(r.totalRooms ?? r.totaltents ?? 1),
        });
      } else {
        const existing = map.get(lowerKey);
        existing.totalRooms = (Number(existing.totalRooms) || 0) + Number(r.totalRooms ?? r.totaltents ?? 1);
        const hasImages = existing.images?.length || existing.roomimages?.length;
        if (!hasImages && (r.images?.length || r.roomimages?.length)) {
          existing.images = r.images || r.roomimages;
        }
      }
    });

    return Array.from(map.values());
  }, [rooms]);

  const getRoomConfig = (roomType) =>
    safeRooms.find(
      (r) =>
        (r.roomType || r.name || "").trim().toLowerCase() ===
        (roomType || "").trim().toLowerCase()
    );

  const getRoomCapacity = (roomType) =>
    getRoomConfig(roomType)?.maxCapacity || 2;

  // 4. Availability & Price lookup
  const getAvailabilityForRoom = (room) => {
    const typeKey = (room?.roomType || room?.name || "").trim();
    const summary = roomsForDay.find(
      (r) =>
        (r.roomType || r.name || "").trim().toLowerCase() ===
        typeKey.toLowerCase()
    );
    const configuredTotal = room?.totalRooms ?? room?.totaltents ?? 1;

    if (!summary) {
      return {
        total: configuredTotal,
        booked: 0,
        available: configuredTotal,
        weekdayPrice: room?.pricing?.weekdayPrice || 0,
        weekendPrice:
          room?.pricing?.weekendPrice || room?.pricing?.weekdayPrice || 0,
      };
    }
    const availableCount =
      summary.available !== undefined
        ? Math.max(0, Number(summary.available))
        : Math.max(
            0,
            (Number(summary.total) || configuredTotal) - (Number(summary.booked) || 0)
          );
    return {
      total: summary.total ?? configuredTotal,
      booked: summary.booked ?? 0,
      available: availableCount,
      weekdayPrice: summary.price?.weekday ?? room?.pricing?.weekdayPrice ?? 0,
      weekendPrice:
        summary.price?.weekend ??
        room?.pricing?.weekendPrice ??
        summary.price?.weekday ??
        0,
    };
  };

  // 3. Sync Redux state to local on open and auto-clamp to available inventory
  useEffect(() => {
    if (!isOpen) return;
    const mapped = {};
    Object.entries(reduxSelectedRooms || {}).forEach(([roomType, r]) => {
      const cfg = getRoomConfig(roomType);
      const avail = getAvailabilityForRoom(cfg || { roomType });
      const requestedQty = r?.quantity || 0;
      mapped[roomType] = Math.max(0, Math.min(requestedQty, avail.available));
    });
    setLocalSelected(mapped);
    setRoomError("");
  }, [isOpen, reduxSelectedRooms]);

  // Re-clamp local selection whenever live roomsForDay updates
  useEffect(() => {
    if (!isOpen || safeRooms.length === 0) return;
    setLocalSelected((prev) => {
      let changed = false;
      const next = { ...prev };
      safeRooms.forEach((r) => {
        const typeKey = r.roomType || r.name || "";
        const avail = getAvailabilityForRoom(r).available;
        const currentQty = next[typeKey] || 0;
        const clamped = Math.max(0, Math.min(currentQty, avail));
        if (clamped !== currentQty) {
          next[typeKey] = clamped;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isOpen, roomsForDay, safeRooms]);

  const allRoomsSoldOut = useMemo(() => {
    if (safeRooms.length === 0) return false;
    return safeRooms.every((r) => getAvailabilityForRoom(r).available <= 0);
  }, [safeRooms, roomsForDay]);

  const handleRoomQtyChange = (roomType, qty, available) => {
    const clampedQty = Math.max(0, Math.min(qty, available));
    setLocalSelected((prev) => ({
      ...prev,
      [roomType]: clampedQty,
    }));
    if (roomError) setRoomError("");
  };

  const totalSelectedRooms = Object.values(localSelected).reduce(
    (s, q) => s + (q || 0),
    0
  );

  const totalCapacity = Object.entries(localSelected).reduce(
    (sum, [roomType, qty]) => sum + getRoomCapacity(roomType) * (qty || 0),
    0
  );

  const formatRupee = (amount) =>
    `₹${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(amount || 0)}`;

  const applySelection = () => {
    if (totalSelectedRooms === 0) {
      setRoomError("Please select at least one available room unit to proceed.");
      return;
    }

    // Validate no sold out or over-capacity rooms are included
    for (const [roomType, qty] of Object.entries(localSelected)) {
      if (qty <= 0) continue;
      const cfg = getRoomConfig(roomType);
      const avail = getAvailabilityForRoom(cfg || { roomType });
      if (avail.available <= 0) {
        setRoomError(`${roomType} is sold out for ${formattedDate || "this date"}. Please select another room.`);
        return;
      }
      if (qty > avail.available) {
        setRoomError(`Only ${avail.available} unit(s) of ${roomType} available, but ${qty} selected.`);
        return;
      }
    }

    if (totalGuests > 0 && totalGuests > totalCapacity) {
      setRoomError(
        `Selected rooms can accommodate up to ${totalCapacity} guests, but you have ${totalGuests} guests. Please select additional rooms.`
      );
      return;
    }

    const payload = {};
    Object.entries(localSelected).forEach(([roomType, qty]) => {
      if (qty <= 0) return;
      const cfg = getRoomConfig(roomType);
      const day = roomsForDay.find(
        (r) =>
          (r.roomType || r.name || "").trim().toLowerCase() ===
          roomType.trim().toLowerCase()
      );
      const avail = getAvailabilityForRoom(cfg || { roomType });

      payload[roomType] = {
        quantity: qty,
        roomType,
        unitId: cfg?._id,
        maxCapacity: cfg?.maxCapacity || 2,
        weekdayPrice: day?.price?.weekday ?? cfg?.pricing?.weekdayPrice ?? 0,
        weekendPrice:
          day?.price?.weekend ??
          cfg?.pricing?.weekendPrice ??
          day?.price?.weekday ??
          0,
        available: avail.available,
        totalRooms: avail.total,
        images: cfg?.roomimages || cfg?.images || [],
        amenities: cfg?.amenities || [],
      };
    });

    dispatch(setSelectedRooms(payload));
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl lg:max-w-3xl w-[94vw] sm:w-[90vw] md:w-full max-h-[85vh] sm:max-h-[88vh] flex flex-col gap-0 p-0 overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-gray-100 shadow-2xl z-[150] my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-slate-50 via-white to-slate-50 flex items-start justify-between relative flex-shrink-0">
          <div className="pr-8">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-[#1E293B] text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5">
              <Bed className="w-3.5 h-3.5" />
              <span>Room Selection</span>
            </div>
            <DialogTitle className="text-xl sm:text-2xl font-semibold text-gray-900 tracking-tight">
              Select Your Rooms
            </DialogTitle>
            <p className="text-xs text-gray-500 mt-0.5">
              Choose your preferred rooms or suites for your stay.
              {formattedDate ? ` Viewing live availability for ${formattedDate}.` : ""}
            </p>
          </div>
        </div>

        {/* Guest capacity notice banner */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-2.5 flex items-center justify-between text-xs text-slate-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1E293B]" />
            <span>
              Guests: <strong>{totalGuests}</strong> · Selected Capacity:{" "}
              <strong>{totalCapacity}</strong>
            </span>
          </div>
          {totalCapacity < totalGuests ? (
            <span className="text-[#1E293B] font-semibold text-[11px]">
              Need +{totalGuests - totalCapacity} more capacity
            </span>
          ) : (
            <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Capacity met
            </span>
          )}
        </div>

        {/* Scrollable Room List */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          {roomError && (
            <div className="p-3 sm:p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{roomError}</span>
            </div>
          )}

          {allRoomsSoldOut && (
            <div className="p-3 sm:p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span>All rooms are completely sold out for {formattedDate || "these dates"}. Please select different dates to stay.</span>
            </div>
          )}

          {dayDetailsLoading && (
            <div className="py-2 text-center text-xs text-gray-500 animate-pulse">
              Checking real-time live availability...
            </div>
          )}

          {safeRooms.map((r, index) => {
            const typeKey = r.roomType || r.name || `Room ${index + 1}`;
            const { available, total, weekdayPrice } = getAvailabilityForRoom(r);
            const currentQty = localSelected[typeKey] || 0;
            const isSoldOut = available <= 0;
            const roomImg =
              r.roomimages?.[0] ||
              r.images?.[0] ||
              "/placeholder.svg";

            return (
              <div
                key={r._id || index}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 ${
                  currentQty > 0
                    ? "border-[#1E293B] bg-slate-50 shadow-sm"
                    : isSoldOut
                    ? "border-red-100 bg-red-50/30 opacity-75"
                    : "border-gray-200/90 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  {/* Left: Image & Info */}
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-100">
                      <Image
                        src={roomImg}
                        alt={typeKey}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-sm sm:text-base text-gray-900 tracking-tight">
                          {typeKey}
                        </h4>
                        {isSoldOut ? (
                          <Badge variant="destructive" className="text-[10px] px-2 py-0.5 font-semibold uppercase tracking-wide bg-red-100 text-red-700 border-red-200">
                            Sold Out
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-2 py-0.5 h-5 bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold"
                          >
                            {available} of {total} left
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-gray-400" />
                          Up to {r.maxCapacity || 2} guests
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-sm sm:text-base font-semibold text-gray-900">
                          {formatRupee(weekdayPrice)}
                        </span>
                        <span className="text-[10px] sm:text-xs text-gray-500 font-normal">
                          / night + taxes
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Quantity Stepper */}
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={currentQty === 0}
                      onClick={() => handleRoomQtyChange(typeKey, currentQty - 1, available)}
                      className="w-8 h-8 rounded-full border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer text-gray-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-semibold text-sm text-gray-900">
                      {currentQty}
                    </span>
                    <button
                      type="button"
                      disabled={isSoldOut || currentQty >= available}
                      onClick={() => handleRoomQtyChange(typeKey, currentQty + 1, available)}
                      className="w-8 h-8 rounded-full bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] disabled:opacity-30 disabled:pointer-events-none text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 border-t border-gray-100 bg-gray-50/90 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="text-xs text-gray-500 text-center sm:text-left">
            Total Units: <strong>{totalSelectedRooms}</strong> · Accommodates{" "}
            <strong>{totalCapacity}</strong> guests
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl border-gray-200 text-xs sm:text-sm h-9 sm:h-10 flex-1 sm:flex-initial"
            >
              Cancel
            </Button>
            <Button
              onClick={applySelection}
              disabled={totalSelectedRooms === 0 || allRoomsSoldOut}
              className="rounded-xl bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold px-6 shadow-md shadow-slate-900/15 h-9 sm:h-10 flex-1 sm:flex-initial"
            >
              Confirm Selection
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
