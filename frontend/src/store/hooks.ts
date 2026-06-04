// Typed Redux dispatch and selector hooks.
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './index';

/** Dispatch hook bound to the app store action types. */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/** Selector hook with RootState inferred for each slice. */
export const useAppSelector = useSelector.withTypes<RootState>();
