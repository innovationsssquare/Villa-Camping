// src/redux/slices/hotelSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  GetHotelbyid,
  Gethoteldaydetails,
} from "@/lib/API/category/Hotel/Hotel";
import { getPropertyResponseError } from "@/lib/API/category/fetchCategoryPropertyById";

export const fetchHotelById = createAsyncThunk(
  "hotel/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await GetHotelbyid(id);
      const validationError = getPropertyResponseError(
        response,
        "Failed to load hotel details"
      );
      if (validationError) {
        return rejectWithValue(validationError);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message || "Something went wrong");
    }
  },
  {
    condition: (id, { getState }) => {
      if (!id) return false;
      const s = getState().hotel;
      return !(s?.loading && s?.fetchingId === id);
    },
  }
);

export const getHotelDayDetailsThunk = createAsyncThunk(
  "Hotel/getDayDetailsThunk",
  async ({ id, date }, thunkAPI) => {
    try {
      const response = await Gethoteldaydetails(id, date);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const hotelSlice = createSlice({
  name: "hotel",
  initialState: {
    hotel: null,
    loading: false,
    fetchingId: null,
    error: null,

    dayDetails: null,
    dayDetailsLoading: false,
    dayDetailsError: null,
  },
  reducers: {
    hydrateHotel: (state, action) => {
      const incoming = action.payload;
      if (incoming?._id && state.hotel?._id !== incoming._id) {
        state.hotel = incoming;
        state.error = null;
      }
    },
    clearHotel: (state) => {
      state.hotel = null;
      state.error = null;
      state.loading = false;
      state.fetchingId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHotelById.pending, (state, action) => {
        state.loading = true;
        state.fetchingId = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchHotelById.fulfilled, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.hotel = action.payload;
      })
      .addCase(fetchHotelById.rejected, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.error = action.payload || "Failed to fetch hotel details";
      })
      .addCase(getHotelDayDetailsThunk.pending, (state) => {
        state.dayDetailsLoading = true;
        state.dayDetailsError = null;
      })
      .addCase(getHotelDayDetailsThunk.fulfilled, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetails = action.payload;
      })
      .addCase(getHotelDayDetailsThunk.rejected, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetailsError = action.payload;
      });
  },
});

export const { hydrateHotel, clearHotel } = hotelSlice.actions;
export default hotelSlice.reducer;
