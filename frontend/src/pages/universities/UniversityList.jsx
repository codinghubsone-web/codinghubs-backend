import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '@/components/common/Alert'
import Icon from '@/components/common/Icon'
import ConfirmDialog from '@/components/courses/ConfirmDialog'
import { paths } from '@/routes/paths'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearUniversityFeedback,
  deleteUniversity,
  fetchUniversities,
  toggleUniversityFeatured,
  toggleUniversityStatus,
} from '@/store/slices/universitiesSlice'

const PAGE_SIZE = 50

const typeLabels = {
  private: 'Private',
  state: 'State',
  centre: 'Centre',
}

const educationLabels = {
  regular: 'Regular',
  distance: 'Distance',
  both: 'Regular & Distance',
}

export default function UniversityList() {
  const dispatch = useAppDispatch()
  const { items, pagination, counts, status, request, error } = useAppSelector((state) => state.universities)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const loading = status === 'loading' && request.startsWith('universities/fetchAll')
  const deleting = status === 'loading' && request.startsWith('universities/delete')

  useEffect(() => {
    dispatch(clearUniversityFeedback())
    const timer = window.setTimeout(
      () => {
        dispatch(
          fetchUniversities({
            page,
            limit: PAGE_SIZE,
            search: query.trim(),
            type: type || undefined,
          }),
        )
      },
      query.trim() ? 300 : 0,
    )
    return () => window.clearTimeout(timer)
  }, [dispatch, page, query, type])

  async function handleDelete() {
    if (!pendingDelete) return
    const result = await dispatch(deleteUniversity(pendingDelete.id))
    setPendingDelete(null)
    if (deleteUniversity.fulfilled.match(result)) {
      dispatch(fetchUniversities({ page, limit: PAGE_SIZE, search: query.trim(), type: type || undefined }))
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-logo">Institute</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-heading">Universities</h2>
          <p className="mt-1 text-sm text-muted">
            {counts.all} universities · {counts.active} active · {counts.featured} featured
          </p>
        </div>
        <Link
          to={paths.universityNew}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          <Icon name="plus" className="h-4 w-4" />
          Add university
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="min-w-0 flex-1 basis-full sm:basis-0">
          <span className="sr-only">Search universities</span>
          <input
            value={query}
            placeholder="Search name or address"
            className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-heading outline-none transition placeholder:text-muted/70 focus:border-logo focus:ring-4 focus:ring-logo/15"
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="w-full sm:w-48 shrink-0">
          <span className="sr-only">Filter by type</span>
          <select
            value={type}
            className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-heading outline-none transition focus:border-logo focus:ring-4 focus:ring-logo/15"
            onChange={(event) => {
              setType(event.target.value)
              setPage(1)
            }}
          >
            <option value="">All types</option>
            {Object.entries(typeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        {loading && !items.length ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-heading">Loading universities</h3>
            <p className="mt-1 text-sm text-muted">Fetching the latest list from the server.</p>
          </div>
        ) : items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-surface text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">University</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Education</th>
                  <th className="px-4 py-3 font-semibold">Courses</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((university) => (
                  <tr key={university.id} className="border-t border-line align-middle hover:bg-surface/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface">
                          {university.logo ? (
                            <img src={university.logo} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Icon name="universities" className="h-5 w-5 text-muted" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-heading">{university.name}</p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{university.address}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-heading">{typeLabels[university.type] || university.type}</td>
                    <td className="px-4 py-4 text-heading">
                      {educationLabels[university.educationType] || university.educationType}
                    </td>
                    <td className="px-4 py-4 text-heading">{university.courses.length}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            university.isActive ? 'bg-primary/10 text-primary' : 'bg-surface text-muted'
                          }`}
                          onClick={() => dispatch(toggleUniversityStatus(university.id))}
                        >
                          {university.isActive ? 'Active' : 'Inactive'}
                        </button>
                        <button
                          type="button"
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            university.isFeatured ? 'bg-gold/20 text-heading' : 'bg-surface text-muted'
                          }`}
                          onClick={() => dispatch(toggleUniversityFeatured(university.id))}
                        >
                          {university.isFeatured ? 'Featured' : 'Not featured'}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={paths.universityEdit(university.id)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-heading hover:bg-surface"
                        >
                          <Icon name="pencil" className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-heading hover:bg-surface hover:text-red-600"
                          onClick={() => setPendingDelete(university)}
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-heading">
              {query.trim() || type ? 'No universities match these filters' : 'No universities yet'}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {query.trim() || type
                ? 'Try another name, address, or type.'
                : 'Add a university with logo, type, courses, and education mode.'}
            </p>
          </div>
        )}
      </section>

      {pagination.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={!pagination.hasPreviousPage || loading}
            className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </button>
          <p className="text-sm text-muted">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <button
            type="button"
            disabled={!pagination.hasNextPage || loading}
            className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete this university?"
          description={`${pendingDelete.name} will be removed from the universities list.`}
          loading={deleting}
          onClose={() => {
            if (!deleting) setPendingDelete(null)
          }}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  )
}
