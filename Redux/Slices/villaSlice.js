// src/redux/slices/villaSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { GetVillabyid } from "@/lib/API/category/Villa/Villa";
import { getPropertyResponseError } from "@/lib/API/category/fetchCategoryPropertyById";

export const fetchVillaById = createAsyncThunk(
  "villa/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await GetVillabyid(id);
      const validationError = getPropertyResponseError(
        response,
        "Failed to load villa details"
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
      const s = getState().villa;
      return !(s?.loading && s?.fetchingId === id);
    },
  }
);

const villaSlice = createSlice({
  name: "villa",
  initialState: {
    villa: null,
    loading: false,
    fetchingId: null,
    error: null,
  },
  reducers: {
    hydrateVilla: (state, action) => {
      const incoming = action.payload;
      if (incoming?._id && state.villa?._id !== incoming._id) {
        state.villa = incoming;
        state.error = null;
      }
    },
    clearVilla: (state) => {
      state.villa = null;
      state.error = null;
      state.loading = false;
      state.fetchingId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVillaById.pending, (state, action) => {
        state.loading = true;
        state.fetchingId = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchVillaById.fulfilled, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.villa = action.payload;
      })
      .addCase(fetchVillaById.rejected, (state, action) => {
        state.loading = false;
        state.fetchingId = null;
        state.error = action.payload || "Failed to fetch villa";
      });
  },
});

export const { hydrateVilla, clearVilla } = villaSlice.actions;
export default villaSlice.reducer;
