import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { API_BASE_WITH_PATH } from '../lib/apiBase.js'

const BASE = `${API_BASE_WITH_PATH}/marketplace-tags`

const authHeaders = (token) => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
})

// Public GET (no admin gate on the backend), but still sent with the admin
// token since every call in this dashboard goes through the same pattern.
export const fetchMarketplaceTags = createAsyncThunk(
  'marketplaceTags/fetchAll',
  async (_args, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, { headers: authHeaders(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch tags')
      return Array.isArray(data?.tags) ? data.tags : []
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const createMarketplaceTag = createAsyncThunk(
  'marketplaceTags/create',
  async (body, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to create tag')
      return data?.tag
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const updateMarketplaceTag = createAsyncThunk(
  'marketplaceTags/update',
  async ({ id, ...body }, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to update tag')
      return data?.tag
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

// Backend pulls this tag out of `tags` on every affected product/service
// (never deletes/deactivates them) and notifies each owner — the response
// tells us how many listings were touched so the admin gets that feedback too.
export const deleteMarketplaceTag = createAsyncThunk(
  'marketplaceTags/delete',
  async (id, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to delete tag')
      return { id, affected: data?.affected_listings ?? 0 }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

const marketplaceTagsSlice = createSlice({
  name: 'marketplaceTags',
  initialState: {
    items: [],
    status: 'idle',
    error: null,
    mutateStatus: 'idle',
    mutateError: null,
  },
  reducers: {
    clearMutateStatus(state) {
      state.mutateStatus = 'idle'
      state.mutateError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketplaceTags.pending, (state) => { state.status = 'loading'; state.error = null })
      .addCase(fetchMarketplaceTags.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchMarketplaceTags.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload })

      .addCase(createMarketplaceTag.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(createMarketplaceTag.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) state.items.push(action.payload)
      })
      .addCase(createMarketplaceTag.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(updateMarketplaceTag.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(updateMarketplaceTag.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) {
          const idx = state.items.findIndex((t) => t._id === action.payload._id)
          if (idx !== -1) state.items[idx] = action.payload
        }
      })
      .addCase(updateMarketplaceTag.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(deleteMarketplaceTag.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t._id !== action.payload.id)
      })
  },
})

export const { clearMutateStatus } = marketplaceTagsSlice.actions
export default marketplaceTagsSlice.reducer
