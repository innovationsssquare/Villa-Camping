// src/redux/slices/campingSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  GetCampingbyid,
  Getcampingdaydetails,
} from "@/lib/API/category/Camping/Camping";
import { getPropertyResponseError } from "@/lib/API/category/fetchCategoryPropertyById";

export const fetchCampingById = createAsyncThunk(
  "camping/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await GetCampingbyid(id);
      const validationError = getPropertyResponseError(
        response,
        "Failed to load camping details"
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
      const s = getState().camping;
      return !(s?.loading && s?.fetchingId === id);
    },
  }
);

export const getCampingDayDetailsThunk = createAsyncThunk(
  "Camping/getDayDetailsThunk",
  async ({ id, date }, thunkAPI) => {
    try {
      const response = await Getcampingdaydetails(id, date);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const campingSlice = createSlice({
  name: "camping",
  initialState: {
    camping: null,
    loading: false,
    fetchingId: null,
    error: null,

    dayDetails: null,
    dayDetailsLoading: false,
    dayDetailsError: null,
  },
  reducers: {
    hydrateCamping: (state, action) => {
      const incoming = action.payload;
      if (incoming?._id && state.camping?._id !== incoming._id) {
        state.camping = incoming;
        state.error = null;
      }
    },
    clearCamping: (state) => {
      state.camping = null;
      state.error = null;
      state.loading = false;
      state.fetchingId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCampingById.pending, (state, action) => {
        state.loading = true;
        state.fetchingId = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchCampingById.fulfilled, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.camping = action.payload;
      })
      .addCase(fetchCampingById.rejected, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.error = action.payload || "Failed to fetch camping";
      })
      .addCase(getCampingDayDetailsThunk.pending, (state) => {
        state.dayDetailsLoading = true;
        state.dayDetailsError = null;
      })
      .addCase(getCampingDayDetailsThunk.fulfilled, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetails = action.payload;
      })
      .addCase(getCampingDayDetailsThunk.rejected, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetailsError = action.payload;
      });
  },
});

export const { hydrateCamping, clearCamping } = campingSlice.actions;
export default campingSlice.reducer;
