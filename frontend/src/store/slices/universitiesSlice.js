import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { universityApi } from '@/api/universityApi'
import { getErrorMessage } from '@/utils/apiError'

const emptyPagination = {
  total: 0,
  page: 1,
  limit: 50,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
}

const emptyCounts = {
  all: 0,
  active: 0,
  featured: 0,
}

export function toUniversity(item) {
  if (!item) return null
  return {
    id: String(item.id || item._id || ''),
    logo: item.logo || '',
    name: item.name || '',
    type: item.type || '',
    isActive: item.isActive !== false,
    courses: Array.isArray(item.courses)
      ? item.courses.map((course) => ({
          id: String(course.id || course._id || course || ''),
          title: course.title || '',
        })).filter((course) => course.id)
      : [],
    address: item.address || '',
    educationType: item.educationType || '',
    isFeatured: Boolean(item.isFeatured),
    createdAt: item.createdAt || null,
    updatedAt: item.updatedAt || null,
  }
}

function unwrapUniversity(data) {
  return toUniversity(data?.university || data)
}

export const fetchUniversities = createAsyncThunk(
  'universities/fetchAll',
  async (
    { page = 1, limit = 50, search = '', type, educationType, isActive, isFeatured, course } = {},
    { rejectWithValue },
  ) => {
    try {
      const data = await universityApi.list({
        page,
        limit,
        search: search || undefined,
        type: type || undefined,
        educationType: educationType || undefined,
        isActive: isActive === undefined || isActive === '' ? undefined : isActive,
        isFeatured: isFeatured === undefined || isFeatured === '' ? undefined : isFeatured,
        course: course || undefined,
      })
      const list = Array.isArray(data?.universities) ? data.universities : Array.isArray(data) ? data : []
      return {
        items: list.map(toUniversity).filter(Boolean),
        pagination: data?.pagination || {
          ...emptyPagination,
          total: list.length,
          page,
          limit,
        },
        counts: { ...emptyCounts, ...(data?.counts || {}) },
      }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const fetchUniversityById = createAsyncThunk(
  'universities/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const data = await universityApi.getById(id)
      const university = unwrapUniversity(data)
      if (!university?.id) return rejectWithValue('This university was not found.')
      return university
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const createUniversity = createAsyncThunk(
  'universities/create',
  async (payload, { rejectWithValue }) => {
    try {
      const data = await universityApi.create(payload)
      const university = unwrapUniversity(data)
      if (!university?.id) {
        return rejectWithValue('University was created, but the server did not return it.')
      }
      return university
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const updateUniversity = createAsyncThunk(
  'universities/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const data = await universityApi.update(id, payload)
      const university = unwrapUniversity(data)
      if (!university?.id) {
        return rejectWithValue('University was updated, but the server did not return it.')
      }
      return university
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const deleteUniversity = createAsyncThunk(
  'universities/delete',
  async (id, { rejectWithValue }) => {
    try {
      await universityApi.remove(id)
      return id
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const toggleUniversityStatus = createAsyncThunk(
  'universities/toggleStatus',
  async (id, { rejectWithValue }) => {
    try {
      const data = await universityApi.toggleStatus(id)
      const university = unwrapUniversity(data)
      if (!university?.id) return rejectWithValue('Unable to toggle university status.')
      return university
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

export const toggleUniversityFeatured = createAsyncThunk(
  'universities/toggleFeatured',
  async (id, { rejectWithValue }) => {
    try {
      const data = await universityApi.toggleFeatured(id)
      const university = unwrapUniversity(data)
      if (!university?.id) return rejectWithValue('Unable to toggle featured status.')
      return university
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
)

const initialState = {
  items: [],
  current: null,
  pagination: emptyPagination,
  counts: emptyCounts,
  status: 'idle',
  request: '',
  error: null,
}

const universitiesSlice = createSlice({
  name: 'universities',
  initialState,
  reducers: {
    clearUniversityFeedback(state) {
      state.status = 'idle'
      state.request = ''
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUniversities.pending, pending)
      .addCase(fetchUniversities.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        state.items = action.payload.items
        state.pagination = action.payload.pagination
        state.counts = action.payload.counts
      })
      .addCase(fetchUniversities.rejected, rejected)
      .addCase(fetchUniversityById.pending, pending)
      .addCase(fetchUniversityById.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        state.current = action.payload
        const index = state.items.findIndex((item) => item.id === action.payload.id)
        if (index >= 0) state.items[index] = action.payload
      })
      .addCase(fetchUniversityById.rejected, rejected)
      .addCase(createUniversity.pending, pending)
      .addCase(createUniversity.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        state.items.unshift(action.payload)
        state.counts.all += 1
        if (action.payload.isActive) state.counts.active += 1
        if (action.payload.isFeatured) state.counts.featured += 1
        state.pagination.total += 1
      })
      .addCase(createUniversity.rejected, rejected)
      .addCase(updateUniversity.pending, pending)
      .addCase(updateUniversity.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        state.current = action.payload
        const index = state.items.findIndex((item) => item.id === action.payload.id)
        if (index >= 0) state.items[index] = action.payload
      })
      .addCase(updateUniversity.rejected, rejected)
      .addCase(deleteUniversity.pending, pending)
      .addCase(deleteUniversity.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        const removed = state.items.find((item) => item.id === action.payload)
        state.items = state.items.filter((item) => item.id !== action.payload)
        if (state.current?.id === action.payload) state.current = null
        state.counts.all = Math.max(0, state.counts.all - 1)
        if (removed?.isActive) state.counts.active = Math.max(0, state.counts.active - 1)
        if (removed?.isFeatured) state.counts.featured = Math.max(0, state.counts.featured - 1)
        state.pagination.total = Math.max(0, state.pagination.total - 1)
      })
      .addCase(deleteUniversity.rejected, rejected)
      .addCase(toggleUniversityStatus.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        const index = state.items.findIndex((item) => item.id === action.payload.id)
        if (index >= 0) {
          const wasActive = state.items[index].isActive
          state.items[index] = action.payload
          if (wasActive && !action.payload.isActive) state.counts.active = Math.max(0, state.counts.active - 1)
          if (!wasActive && action.payload.isActive) state.counts.active += 1
        }
        if (state.current?.id === action.payload.id) state.current = action.payload
      })
      .addCase(toggleUniversityFeatured.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.error = null
        const index = state.items.findIndex((item) => item.id === action.payload.id)
        if (index >= 0) {
          const wasFeatured = state.items[index].isFeatured
          state.items[index] = action.payload
          if (wasFeatured && !action.payload.isFeatured) {
            state.counts.featured = Math.max(0, state.counts.featured - 1)
          }
          if (!wasFeatured && action.payload.isFeatured) state.counts.featured += 1
        }
        if (state.current?.id === action.payload.id) state.current = action.payload
      })
  },
})

function pending(state, action) {
  state.status = 'loading'
  state.request = action.type
  state.error = null
}

function rejected(state, action) {
  state.status = 'failed'
  state.request = action.type
  state.error = action.payload || 'Request failed'
}

export const { clearUniversityFeedback } = universitiesSlice.actions
export default universitiesSlice.reducer
