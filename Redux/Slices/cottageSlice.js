// src/redux/slices/cottageSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  GetCottagebyid,
  Getcottagedaydetails,
} from "@/lib/API/category/Cottage/Cottage";
import { getPropertyResponseError } from "@/lib/API/category/fetchCategoryPropertyById";

export const fetchCottageById = createAsyncThunk(
  "cottage/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await GetCottagebyid(id);
      const validationError = getPropertyResponseError(
        response,
        "Failed to load cottage details"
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
      const s = getState().cottage;
      return !(s?.loading && s?.fetchingId === id);
    },
  }
);

export const getCottageDayDetailsThunk = createAsyncThunk(
  "Cottage/getDayDetailsThunk",
  async ({ id, date }, thunkAPI) => {
    try {
      const response = await Getcottagedaydetails(id, date);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const cottageSlice = createSlice({
  name: "cottage",
  initialState: {
    cottage: null,
    loading: false,
    fetchingId: null,
    error: null,

    dayDetails: null,
    dayDetailsLoading: false,
    dayDetailsError: null,
  },
  reducers: {
    hydrateCottage: (state, action) => {
      const incoming = action.payload;
      if (incoming?._id && state.cottage?._id !== incoming._id) {
        state.cottage = incoming;
        state.error = null;
      }
    },
    clearCottage: (state) => {
      state.cottage = null;
      state.error = null;
      state.loading = false;
      state.fetchingId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCottageById.pending, (state, action) => {
        state.loading = true;
        state.fetchingId = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchCottageById.fulfilled, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.cottage = action.payload;
      })
      .addCase(fetchCottageById.rejected, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.error = action.payload || "Failed to fetch cottage";
      })
      .addCase(getCottageDayDetailsThunk.pending, (state) => {
        state.dayDetailsLoading = true;
        state.dayDetailsError = null;
      })
      .addCase(getCottageDayDetailsThunk.fulfilled, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetails = action.payload;
      })
      .addCase(getCottageDayDetailsThunk.rejected, (state, action) => {
        state.dayDetailsLoading = false;
        state.dayDetailsError = action.payload;
      });
  },
});

export const { hydrateCottage, clearCottage } = cottageSlice.actions;
export default cottageSlice.reducer;
