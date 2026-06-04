// Redux state for extinguisher list and mutations.
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  extinguisherService,
  type CreateExtinguisherPayload,
  type UpdateExtinguisherPayload,
} from '@/services/extinguisherService';
import type { ExtinguisherFilters, FireExtinguisher, PaginatedResult } from '@/types';

interface ExtinguisherState {
  items: FireExtinguisher[];
  meta: PaginatedResult<FireExtinguisher>['meta'] | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: ExtinguisherState = {
  items: [],
  meta: null,
  loading: false,
  saving: false,
  error: null,
};

// Thunks
export const fetchExtinguishers = createAsyncThunk(
  'extinguishers/fetchAll',
  async (
    params: ExtinguisherFilters & { scope: 'staff' | 'user' },
    { rejectWithValue },
  ) => {
    try {
      const { scope, ...filters } = params;
      return scope === 'staff'
        ? await extinguisherService.listAll(filters)
        : await extinguisherService.listMine(filters);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const createExtinguisher = createAsyncThunk(
  'extinguishers/create',
  async (payload: CreateExtinguisherPayload, { rejectWithValue }) => {
    try {
      return await extinguisherService.create(payload);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const updateExtinguisher = createAsyncThunk(
  'extinguishers/update',
  async (
    { id, payload }: { id: string; payload: UpdateExtinguisherPayload },
    { rejectWithValue },
  ) => {
    try {
      return await extinguisherService.update(id, payload);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const assignExtinguisher = createAsyncThunk(
  'extinguishers/assign',
  async (
    { id, userId }: { id: string; userId: string },
    { rejectWithValue },
  ) => {
    try {
      return await extinguisherService.assignUser(id, userId);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const unassignExtinguisher = createAsyncThunk(
  'extinguishers/unassign',
  async (id: string, { rejectWithValue }) => {
    try {
      return await extinguisherService.unassign(id);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const deleteExtinguisher = createAsyncThunk(
  'extinguishers/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await extinguisherService.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

// Slice
const extinguisherSlice = createSlice({
  name: 'extinguishers',
  initialState,
  reducers: {
    clearExtinguisherError: (state) => {
      state.error = null;
    },
  },
  // Async thunk handlers
  extraReducers: (builder) => {
    builder
      .addCase(fetchExtinguishers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExtinguishers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.meta = action.payload.meta;
      })
      .addCase(fetchExtinguishers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createExtinguisher.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createExtinguisher.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items.filter((e) => e.id !== action.payload.id)];
        if (state.meta) {
          state.meta.total += 1;
          state.meta.totalPages = Math.ceil(state.meta.total / state.meta.limit) || 1;
        }
      })
      .addCase(createExtinguisher.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      })
      .addCase(updateExtinguisher.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateExtinguisher.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(updateExtinguisher.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      })
      .addCase(assignExtinguisher.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(assignExtinguisher.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(assignExtinguisher.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload as string;
      })
      .addCase(unassignExtinguisher.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(deleteExtinguisher.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload);
        if (state.meta) {
          state.meta.total = Math.max(0, state.meta.total - 1);
        }
      });
  },
});

export const { clearExtinguisherError } = extinguisherSlice.actions;
export default extinguisherSlice.reducer;
