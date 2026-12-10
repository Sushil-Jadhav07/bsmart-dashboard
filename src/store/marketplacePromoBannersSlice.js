import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { API_BASE_WITH_PATH } from '../lib/apiBase.js'

const BASE = `${API_BASE_WITH_PATH}/marketplace-banners`

const authHeader = (token) => ({ Authorization: `Bearer ${token}`, Accept: 'application/json' })
const jsonHeader = (token) => ({ ...authHeader(token), 'Content-Type': 'application/json' })

// Admin view — every banner regardless of isActive (the public GET /
// only returns active ones, which would hide anything an admin just
// deactivated instead of deleted).
export const fetchMarketplaceBanners = createAsyncThunk(
  'marketplaceBanners/fetchAll',
  async (_args, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/admin/all`, { headers: authHeader(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch banners')
      return Array.isArray(data?.banners) ? data.banners : []
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

// Same upload-then-store-the-url pattern as giftCardsSlice.js's uploadGiftCardMedia.
export const uploadBannerImage = createAsyncThunk(
  'marketplaceBanners/uploadImage',
  async (file, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`${BASE}/upload`, { method: 'POST', headers: authHeader(token), body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to upload image')
      return { fileName: data.fileName, fileUrl: data.media?.url }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const createMarketplaceBanner = createAsyncThunk(
  'marketplaceBanners/create',
  async (body, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, { method: 'POST', headers: jsonHeader(token), body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to create banner')
      return data?.banner
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const updateMarketplaceBanner = createAsyncThunk(
  'marketplaceBanners/update',
  async ({ id, ...body }, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, { method: 'PUT', headers: jsonHeader(token), body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to update banner')
      return data?.banner
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const deleteMarketplaceBanner = createAsyncThunk(
  'marketplaceBanners/delete',
  async (id, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, { method: 'DELETE', headers: authHeader(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to delete banner')
      return { id }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

const marketplacePromoBannersSlice = createSlice({
  name: 'marketplaceBanners',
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
    clearUploadStatus(state) {
      state.uploadStatus = 'idle'
      state.uploadError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketplaceBanners.pending, (state) => { state.status = 'loading'; state.error = null })
      .addCase(fetchMarketplaceBanners.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchMarketplaceBanners.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload })

      .addCase(uploadBannerImage.pending, (state) => { state.uploadStatus = 'loading'; state.uploadError = null })
      .addCase(uploadBannerImage.fulfilled, (state) => { state.uploadStatus = 'succeeded' })
      .addCase(uploadBannerImage.rejected, (state, action) => { state.uploadStatus = 'failed'; state.uploadError = action.payload })

      .addCase(createMarketplaceBanner.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(createMarketplaceBanner.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) state.items.push(action.payload)
      })
      .addCase(createMarketplaceBanner.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(updateMarketplaceBanner.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(updateMarketplaceBanner.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) {
          const idx = state.items.findIndex((b) => b._id === action.payload._id)
          if (idx !== -1) state.items[idx] = action.payload
        }
      })
      .addCase(updateMarketplaceBanner.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(deleteMarketplaceBanner.fulfilled, (state, action) => {
        state.items = state.items.filter((b) => b._id !== action.payload.id)
      })
  },
})

export const { clearMutateStatus, clearUploadStatus } = marketplacePromoBannersSlice.actions
export default marketplacePromoBannersSlice.reducer
