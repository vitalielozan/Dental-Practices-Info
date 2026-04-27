import {
  postDataToApi,
  getDataFromApi,
  getDataByIdApi,
  editDataFromApi,
  deleteDataFromApi,
  getAllUserDataFromApi,
} from '@/services/apiPraxen.js';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// ADD
export const addPraxisThunk = createAsyncThunk(
  'praxen/postPraxis',
  async (payload) => {
    const data = await postDataToApi(payload);
    return data;
  },
);

// GET ALL
export const getPraxenThunk = createAsyncThunk(
  'praxen/getAllPraxen',
  async (isHome) => {
    const data = await getDataFromApi(isHome);
    return data;
  },
);

// GET ALL FOR USER
export const getAllUserPraxen = createAsyncThunk(
  'praxen/getAllUserPraxen',
  async (id) => {
    const data = await getAllUserDataFromApi(id);
    return data;
  },
);

// GET ONE
export const getPraxisThunk = createAsyncThunk(
  'praxen/getOnePraxis',
  async (id) => {
    const data = await getDataByIdApi(id);
    return data;
  },
);

// EDIT
export const editPraxisThunk = createAsyncThunk(
  'praxen/editOnePraxis',
  async (payload) => {
    const data = await editDataFromApi(payload._id, payload);
    return data;
  },
);

// DELETE
export const deletePraxisThunk = createAsyncThunk(
  'praxen/deleteOnePraxis',
  async (id) => {
    const data = await deleteDataFromApi(id);
    return data;
  },
);

const initialState = {
  mode: 'dark',
  praxen: [],
  userPraxen: [],
  currentPraxis: null,
  loading: false,
  error: null,
};

const praxenSlice = createSlice({
  name: 'praxen',
  initialState,
  reducers: {
    setMode: (state) => {
      state.mode = state.mode === 'dark' ? 'light' : 'dark';
    },
  },
  extraReducers: (builder) => {
    builder
      // GET ALL
      .addCase(getPraxenThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getPraxenThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.praxen = action.payload;
      })
      .addCase(getPraxenThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // GET ONE
      .addCase(getPraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getPraxisThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.currentPraxis = action.payload;
      })
      .addCase(getPraxisThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // GET ALL FOR USER
      .addCase(getAllUserPraxen.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAllUserPraxen.fulfilled, (state, action) => {
        state.loading = false;
        state.userPraxen = action.payload;
      })
      .addCase(getAllUserPraxen.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // ADD
      .addCase(addPraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addPraxisThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.praxen = [action.payload, ...state.praxen];
      })
      .addCase(addPraxisThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // EDIT
      .addCase(editPraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editPraxisThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.praxen = state.praxen.map((praxis) =>
          praxis._id === action.payload._id ? action.payload : praxis,
        );
        state.userPraxen = state.userPraxen.map((praxis) =>
          praxis._id === action.payload._id ? action.payload : praxis,
        );
        if (state.currentPraxis?._id === action.payload._id) {
          state.currentPraxis = action.payload;
        }
      })
      .addCase(editPraxisThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // DELETE
      .addCase(deletePraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deletePraxisThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.praxen = state.praxen.filter(
          (praxis) => praxis._id !== action.payload,
        );
        state.userPraxen = state.userPraxen.filter(
          (praxis) => praxis._id !== action.payload,
        );
        if (state.currentPraxis?._id === action.payload) {
          state.currentPraxis = null;
        }
      })
      .addCase(deletePraxisThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { setMode } = praxenSlice.actions;
export default praxenSlice.reducer;
