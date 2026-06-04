// Redux store configuration and root types.
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import extinguisherReducer from './slices/extinguisherSlice';
import reportReducer from './slices/reportSlice';

/** Global store: auth session plus extinguisher and report list caches. */
export const store = configureStore({
  reducer: {
    auth: authReducer,
    extinguishers: extinguisherReducer,
    reports: reportReducer,
  },
});

/** Inferred state shape for useAppSelector. */
export type RootState = ReturnType<typeof store.getState>;

/** Dispatch type for useAppDispatch and thunks. */
export type AppDispatch = typeof store.dispatch;
