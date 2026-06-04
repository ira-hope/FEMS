// Redux state for dashboard summary and report downloads.
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  reportService,
  type ReportQuery,
  type ReportType,
} from '@/services/reportService';
import type { DashboardSummary, ReportFormat } from '@/types';

interface ReportState {
  dashboard: DashboardSummary | null;
  loading: boolean;
  downloading: boolean;
  error: string | null;
}

const initialState: ReportState = {
  dashboard: null,
  loading: false,
  downloading: false,
  error: null,
};

// Thunks
export const fetchDashboardSummary = createAsyncThunk(
  'reports/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      return await reportService.dashboardSummary();
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const downloadReport = createAsyncThunk(
  'reports/download',
  async (
    { type, format }: { type: ReportType; format?: ReportFormat },
    { rejectWithValue },
  ) => {
    try {
      return await reportService.downloadReport(type, { format });
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

// Slice
const reportSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    clearReportError: (state) => {
      state.error = null;
    },
  },
  // Async thunk handlers
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardSummary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.dashboard = action.payload;
      })
      .addCase(fetchDashboardSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(downloadReport.pending, (state) => {
        state.downloading = true;
        state.error = null;
      })
      .addCase(downloadReport.fulfilled, (state) => {
        state.downloading = false;
      })
      .addCase(downloadReport.rejected, (state, action) => {
        state.downloading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearReportError } = reportSlice.actions;
export default reportSlice.reducer;

export type { ReportFormat, ReportType };
