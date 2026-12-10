import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { API_BASE_WITH_PATH } from '../lib/apiBase.js'

const BASE = `${API_BASE_WITH_PATH}/marketplace-hero-slides`

const authHeader = (token) => ({ Authorization: `Bearer ${token}`, Accept: 'application/json' })
const jsonHeader = (token) => ({ ...authHeader(token), 'Content-Type': 'application/json' })

// Admin view — every slide regardless of isActive.
export const fetchMarketplaceHeroSlides = createAsyncThunk(
  'marketplaceHeroSlides/fetchAll',
  async (_args, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/admin/all`, { headers: authHeader(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to fetch slides')
      return Array.isArray(data?.slides) ? data.slides : []
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const uploadHeroSlideImage = createAsyncThunk(
  'marketplaceHeroSlides/uploadImage',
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

export const createMarketplaceHeroSlide = createAsyncThunk(
  'marketplaceHeroSlides/create',
  async (body, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(BASE, { method: 'POST', headers: jsonHeader(token), body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to create slide')
      return data?.slide
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const updateMarketplaceHeroSlide = createAsyncThunk(
  'marketplaceHeroSlides/update',
  async ({ id, ...body }, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, { method: 'PUT', headers: jsonHeader(token), body: JSON.stringify(body) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to update slide')
      return data?.slide
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

export const deleteMarketplaceHeroSlide = createAsyncThunk(
  'marketplaceHeroSlides/delete',
  async (id, { getState, rejectWithValue }) => {
    const token = getState().auth.token
    try {
      const res = await fetch(`${BASE}/${id}`, { method: 'DELETE', headers: authHeader(token) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return rejectWithValue(data?.message || 'Failed to delete slide')
      return { id }
    } catch (e) {
      return rejectWithValue(e.message || 'Network error')
    }
  }
)

const marketplaceHeroSlidesSlice = createSlice({
  name: 'marketplaceHeroSlides',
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
      .addCase(fetchMarketplaceHeroSlides.pending, (state) => { state.status = 'loading'; state.error = null })
      .addCase(fetchMarketplaceHeroSlides.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchMarketplaceHeroSlides.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload })

      .addCase(uploadHeroSlideImage.pending, (state) => { state.uploadStatus = 'loading'; state.uploadError = null })
      .addCase(uploadHeroSlideImage.fulfilled, (state) => { state.uploadStatus = 'succeeded' })
      .addCase(uploadHeroSlideImage.rejected, (state, action) => { state.uploadStatus = 'failed'; state.uploadError = action.payload })

      .addCase(createMarketplaceHeroSlide.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(createMarketplaceHeroSlide.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) state.items.push(action.payload)
      })
      .addCase(createMarketplaceHeroSlide.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(updateMarketplaceHeroSlide.pending, (state) => { state.mutateStatus = 'loading'; state.mutateError = null })
      .addCase(updateMarketplaceHeroSlide.fulfilled, (state, action) => {
        state.mutateStatus = 'succeeded'
        if (action.payload) {
          const idx = state.items.findIndex((s) => s._id === action.payload._id)
          if (idx !== -1) state.items[idx] = action.payload
        }
      })
      .addCase(updateMarketplaceHeroSlide.rejected, (state, action) => { state.mutateStatus = 'failed'; state.mutateError = action.payload })

      .addCase(deleteMarketplaceHeroSlide.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s._id !== action.payload.id)
      })
  },
})

export const { clearMutateStatus, clearUploadStatus } = marketplaceHeroSlidesSlice.actions
export default marketplaceHeroSlidesSlice.reducer
