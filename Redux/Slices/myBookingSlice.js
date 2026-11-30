import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { MyBooking } from "@/lib/API/User/User";

/**
 * Fetch bookings by customer ID
 */
export const fetchMyBookings = createAsyncThunk(
  "myBookings/fetchMyBookings",
  async (arg, { rejectWithValue }) => {
    const customerId = typeof arg === "object" ? arg?.customerId : arg;
    try {
      const res = await MyBooking(customerId);

      if (!res || res.error) {
        return rejectWithValue(res?.message || "Failed to fetch bookings");
      }

      return res.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  },
  {
    condition: (arg, { getState }) => {
      const customerId = typeof arg === "object" ? arg?.customerId : arg;
      const force = typeof arg === "object" ? Boolean(arg?.force) : false;
      if (!customerId) return false;
      if (force) return true;

      const myBookings = getState()?.myBookings;
      if (!myBookings) return true;
      if (myBookings.loading) return false;
      if (
        myBookings.loadedForUserId === String(customerId) &&
        myBookings.lastFetchedAt &&
        Date.now() - myBookings.lastFetchedAt < 10000
      ) {
        return false;
      }
      return true;
    },
  }
);

const myBookingSlice = createSlice({
  name: "myBookings",
  initialState: {
    bookings: [],
    loading: false,
    error: null,
    loadedForUserId: null,
    lastFetchedAt: 0,
  },
  reducers: {
    clearMyBookings: (state) => {
      state.bookings = [];
      state.error = null;
      state.loadedForUserId = null;
      state.lastFetchedAt = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyBookings.pending, (state, action) => {
        const arg = action.meta.arg;
        const customerId = typeof arg === "object" ? arg?.customerId : arg;
        state.loading = true;
        state.error = null;
        state.loadedForUserId = customerId ? String(customerId) : null;
        state.lastFetchedAt = Date.now();
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.bookings = action.payload;
        state.lastFetchedAt = Date.now();
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.lastFetchedAt = Date.now();
      });
  },
});

export const { clearMyBookings } = myBookingSlice.actions;
export default myBookingSlice.reducer;
