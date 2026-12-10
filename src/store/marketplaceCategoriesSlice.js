import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { API_BASE_WITH_PATH } from '../lib/apiBase.js'

const BASE = `${API_BASE_WITH_PATH}/marketplace-categories`

const authHeaders = (token) => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
})

// Public GET (no admin gate on the backend), but still sent with the admin
// token since every call in this dashboard goes through the same pattern.
export const fetchMarketplaceCategories = createAsyncThunk(
  'marketplaceCategories/fetchAll',
  async (_args, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, { headers: authHeaders(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch categories')
      return Array.isArray(data?.categories) ? data.categories : []
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

// Same upload-then-store-the-url pattern as marketplacePromoBannersSlice.js's
// uploadBannerImage — dimensions (must be exactly 400x400) are validated
// client-side in MarketplaceCategories.jsx before this ever fires.
export const uploadMarketplaceCategoryImage = createAsyncThunk(
  'marketplaceCategories/uploadImage',
  async (file, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`${BASE}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to upload image')
      return { fileName: data.fileName, fileUrl: data.media?.url }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const createMarketplaceCategory = createAsyncThunk(
  'marketplaceCategories/create',
  async (body, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to create category')
      return data?.category
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const updateMarketplaceCategory = createAsyncThunk(
  'marketplaceCategories/update',
  async ({ id, ...body }, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to update category')
      return data?.category
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

// Backend clears `category` on every affected product/service (never
// deletes/deactivates them) and notifies each owner — the response tells us
// how many listings were touched so the admin gets that feedback here too.
export const deleteMarketplaceCategory = createAsyncThunk(
  'marketplaceCategories/delete',
  async (id, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to delete category')
      return { id, affected: data?.affected_listings ?? 0 }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

const marketplaceCategoriesSlice = createSlice({
  name: 'marketplaceCategories',
  initialState: {
    items: [],
    status: 'idle',
    error: null,
    mutateStatus: 'idle',
    mutateError: null,
    uploadStatus: 'idle',
    uploadError: null,
  },
  reducers: {
    clearMutateStatus(state) {
      state.mutateStatus = 'idle'
      state.mutateError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketplaceCategories.pending, (state) => { state.status = 'loading'; state.error = null })
      .addCase(fetchMarketplaceCategories.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchMarketplaceCategories.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload })

      .addCase(createMarketplaceCategory.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(createMarketplaceCategory.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) state.items.push(action.payload)
      })
      .addCase(createMarketplaceCategory.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(updateMarketplaceCategory.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(updateMarketplaceCategory.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) {
          const idx = state.items.findIndex((c) => c._id === action.payload._id)
          if (idx !== -1) state.items[idx] = action.payload
        }
      })
      .addCase(updateMarketplaceCategory.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(deleteMarketplaceCategory.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c._id !== action.payload.id)
      })

      .addCase(uploadMarketplaceCategoryImage.pending, (state) => { state.uploadStatus = 'loading'; state.uploadError = null })
      .addCase(uploadMarketplaceCategoryImage.fulfilled, (state) => { state.uploadStatus = 'succeeded' })
      .addCase(uploadMarketplaceCategoryImage.rejected, (state, action) => { state.uploadStatus = 'failed'; state.uploadError = action.payload })
  },
})

export const { clearMutateStatus } = marketplaceCategoriesSlice.actions
export default marketplaceCategoriesSlice.reducer
