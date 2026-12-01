"use client";

import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

/**
 * Resolves a property matched to the active route ID (preferring Redux, falling back to SSR initialData),
 * hydrates Redux on mount, triggers background refresh, and exposes a retry callback.
 */
export function usePropertyDetail({
  sliceKey,
  id,
  initialProperty = null,
  hydrateAction,
  fetchAction,
}) {
  const dispatch = useDispatch();
  const slice = useSelector((state) => state?.[sliceKey]);
  const reduxProperty = slice?.[sliceKey] || null;
  const loading = Boolean(slice?.loading);
  const error = slice?.error || null;

  const matchedRedux =
    reduxProperty && (!id || String(reduxProperty._id) === String(id))
      ? reduxProperty
      : null;
  const matchedInitial =
    initialProperty && (!id || String(initialProperty._id) === String(id))
      ? initialProperty
      : null;

  const property = matchedRedux || matchedInitial || null;

  useEffect(() => {
    if (!id) return;
    if (matchedInitial && hydrateAction) {
      dispatch(hydrateAction(matchedInitial));
    }
    dispatch(fetchAction(id));
  }, [id, dispatch, hydrateAction, fetchAction, matchedInitial]);

  const retry = useCallback(() => {
    if (id) dispatch(fetchAction(id));
  }, [id, dispatch, fetchAction]);

  return { property, loading, error, retry };
}
