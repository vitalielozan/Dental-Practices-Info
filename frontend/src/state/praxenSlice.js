import {
  postDataToApi,
  getDataByIdApi,
  editDataFromApi,
  deleteDataFromApi,
} from '@/services/apiPraxen.js';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// ADD
export const addPraxisThunk = createAsyncThunk(
  'praxen/postPraxis',
  async (payload, { rejectWithValue }) => {
    try {
      return await postDataToApi(payload);
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  },
);

// GET ONE
export const getPraxisThunk = createAsyncThunk(
  'praxen/getOnePraxis',
  async (id, { rejectWithValue }) => {
    try {
      return await getDataByIdApi(id);
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  },
);

// EDIT
export const editPraxisThunk = createAsyncThunk(
  'praxen/editOnePraxis',
  async (payload, { rejectWithValue }) => {
    const { _id, ...fields } = payload;
    try {
      return await editDataFromApi(_id, fields);
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  },
);

// DELETE
export const deletePraxisThunk = createAsyncThunk(
  'praxen/deleteOnePraxis',
  async (id, { rejectWithValue }) => {
    try {
      await deleteDataFromApi(id);
      return id;
    } catch (error) {
      return rejectWithValue({ status: error.response?.status });
    }
  },
);

const initialState = {
  mode: 'dark',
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
      // GET ONE
      .addCase(getPraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.currentPraxis = null;
      })
      .addCase(getPraxisThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.currentPraxis = action.payload;
      })
      .addCase(getPraxisThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
        state.currentPraxis = null;
      })
      // ADD
      .addCase(addPraxisThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addPraxisThunk.fulfilled, (state) => {
        state.loading = false;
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
