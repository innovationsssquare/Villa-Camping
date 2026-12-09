import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import moment from "moment-timezone";

const timezone = "Asia/Kolkata";
const today = moment().tz(timezone).startOf("day");
const tomorrow = today.clone().add(1, "day");

const initialState = {
  selectedCategoryId: null,
  selectedCategoryName: "",
  selectedCategoryImage: null,

  selectedSubtype: { type: "", quantity: 1 },
  checkin: null,
  checkout: null,
  selectedGuest: {
    adults: 1,
    childrenn: 0,
    infants: 0,
    pets: 0,
  },
  isGuestSelected: false,
  propertyId: null,
  ownerId: null,
  propertyType: "",
  categoryId: null,

  customerDetails: {
    bookingFor: "myself",
    firstName: "",
    lastName: "",
    mobile: "",
    email: "",
    city: "",
  },
  selectedTents: {},
  appliedCoupon: null,
  specialRequests: "",
  acceptedTerms: false,
  selectedCottages: {},
  selectedRooms: {},
};

const bookingSlice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    setSelectedCategory: (state, action) => {
      state.selectedCategoryId = action.payload;
    },
    setSelectedCategoryname: (state, action) => {
      state.selectedCategoryName = action.payload;
    },
    setSelectedCategoryImage: (state, action) => {
      state.selectedCategoryImage = action.payload;
    },

    setSelectedSubtype: (state, action) => {
      state.selectedSubtype = action.payload; // expects { type, quantity }
    },
    updateSubtypeQuantity: (state, action) => {
      state.selectedSubtype.quantity = action.payload;
    },

    setCheckin: (state, action) => {
      state.checkin = action.payload;
    },
    setCheckout: (state, action) => {
      state.checkout = action.payload;
    },
    setSelectedGuest: (state, action) => {
      state.selectedGuest = { ...state.selectedGuest, ...action.payload };
      state.isGuestSelected = true;
    },
    updateGuestCount: (state, action) => {
      state.selectedGuest[action.payload.type] = action.payload.value;
      state.isGuestSelected = true;
    },
    setIsGuestSelected: (state, action) => {
      state.isGuestSelected = !!action.payload;
    },

    setPropertyId: (state, action) => {
      if (state.propertyId !== action.payload) {
        state.appliedCoupon = null;
        state.selectedTents = {};
        state.selectedCottages = {};
        state.selectedRooms = {};
        state.selectedSubtype = { type: "", quantity: 1 };
        state.specialRequests = "";
        state.acceptedTerms = false;
      }
      state.propertyId = action.payload;
    },
    setcategoryId: (state, action) => {
      state.categoryId = action.payload;
    },
    setOwnerId: (state, action) => {
      state.ownerId = action.payload;
    },
    setPropertyType: (state, action) => {
      state.propertyType = action.payload;
    },

    setCustomerDetails: (state, action) => {
      state.customerDetails = { ...state.customerDetails, ...action.payload };
    },
    updateCustomerField: (state, action) => {
      const { field, value } = action.payload;
      state.customerDetails[field] = value;
    },

    setAppliedCoupon: (state, action) => {
      state.appliedCoupon = action.payload;
    },
    removeCoupon: (state) => {
      state.appliedCoupon = null;
    },
    setSpecialRequests: (state, action) => {
      state.specialRequests = action.payload;
    },
    setAcceptedTerms: (state, action) => {
      state.acceptedTerms = action.payload;
    },
    setSelectedTents: (state, action) => {
      state.selectedTents = action.payload;
    },

    updateTentQuantity: (state, action) => {
      const { tentType, tentData } = action.payload;
      state.selectedTents[tentType] = tentData;
    },

    removeTent: (state, action) => {
      delete state.selectedTents[action.payload];
    },

    clearSelectedTents: (state) => {
      state.selectedTents = {};
    },

    // ------------------ 🆕 COTTAGE ------------------
    setSelectedCottages: (state, action) => {
      state.selectedCottages = action.payload;
    },

    updateCottageQuantity: (state, action) => {
      const { cottageId, cottageData } = action.payload;
      state.selectedCottages[cottageId] = cottageData;
    },

    removeCottage: (state, action) => {
      delete state.selectedCottages[action.payload];
    },

    clearSelectedCottages: (state) => {
      state.selectedCottages = {};
    },

//--------------roooms--------------------
  setSelectedRooms: (state, action) => {
      state.selectedRooms = action.payload;
    },

    updateRoomQuantity: (state, action) => {
      const { roomId, roomData } = action.payload;
      state.selectedRooms[roomId] = roomData;
    },

    removeRoom: (state, action) => {
      delete state.selectedRooms[action.payload];
    },

    clearSelectedRooms: (state) => {
      state.selectedRooms = {};
    },


    resetBooking: (state) => {
      return initialState;
    },
    hydrateBooking: (state, action) => {
      if (!action.payload || typeof action.payload !== "object") return state;
      return { ...initialState, ...action.payload };
    },
  },
});

export const {
  setSelectedCategory,
  setCheckin,
  setCheckout,
  setSelectedGuest,
  updateGuestCount,
  setIsGuestSelected,
  resetBooking,
  hydrateBooking,
  setSelectedCategoryname,
  setSelectedSubtype,
  updateSubtypeQuantity,
  setPropertyId,
  setcategoryId,
  setOwnerId,
  setPropertyType,
  setCustomerDetails,
  updateCustomerField,
  setAppliedCoupon,
  removeCoupon,
  setSpecialRequests,
  setAcceptedTerms,
  setSelectedCategoryImage,

  setSelectedTents,
  updateTentQuantity,
  removeTent,
  clearSelectedTents,

  setSelectedCottages,
  updateCottageQuantity,
  removeCottage,
  clearSelectedCottages,

  setSelectedRooms,
  updateRoomQuantity,
  removeRoom,
  clearSelectedRooms,


} = bookingSlice.actions;

export default bookingSlice.reducer;
