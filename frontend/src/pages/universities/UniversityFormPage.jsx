import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import UniversityForm from '@/components/universities/UniversityForm'
import { paths } from '@/routes/paths'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearUniversityFeedback,
  createUniversity,
  fetchUniversityById,
  updateUniversity,
} from '@/store/slices/universitiesSlice'

export default function UniversityFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { items, current, status, request, error } = useAppSelector((state) => state.universities)
  const isEdit = Boolean(id)
  const university = items.find((item) => item.id === id) || (current?.id === id ? current : null)
  const loadingUniversity = isEdit && !university && status !== 'failed'
  const saving =
    status === 'loading' &&
    (request.startsWith('universities/create') || request.startsWith('universities/update'))
  const saveError =
    status === 'failed' &&
    (request.startsWith('universities/create') || request.startsWith('universities/update'))
      ? error
      : null

  useEffect(() => {
    dispatch(clearUniversityFeedback())
    if (isEdit) dispatch(fetchUniversityById(id))
  }, [dispatch, id, isEdit])

  if (isEdit && !university && !loadingUniversity) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 text-center">
        <h2 className="text-xl font-semibold text-heading">This university is not in the list</h2>
        {error ? <p className="mt-2 text-sm text-muted">{error}</p> : null}
        <Link to={paths.universities} className="mt-4 inline-flex text-sm font-semibold text-logo hover:underline">
          Back to universities
        </Link>
      </div>
    )
  }

  if (loadingUniversity) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 text-center">
        <h2 className="text-xl font-semibold text-heading">Loading university</h2>
        <p className="mt-2 text-sm text-muted">Fetching the latest details from the server.</p>
      </div>
    )
  }

  async function handleSubmit(formData) {
    const result = isEdit
      ? await dispatch(updateUniversity({ id: university.id, payload: formData }))
      : await dispatch(createUniversity(formData))
    const succeeded = isEdit
      ? updateUniversity.fulfilled.match(result)
      : createUniversity.fulfilled.match(result)
    if (succeeded) navigate(paths.universities)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-muted">
        <Link to={paths.universities} className="font-semibold text-logo hover:underline">
          Universities
        </Link>
        <span className="px-2">/</span>
        {isEdit ? 'Edit' : 'Add'}
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-heading">
        {isEdit ? 'Edit university' : 'Add university'}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted">
        Save logo, type, address, education mode, and linked courses. One course can belong to many universities.
      </p>
      <UniversityForm
        key={university?.id || 'new'}
        initialValues={university}
        submitLabel={isEdit ? 'Save changes' : 'Add university'}
        loading={saving}
        error={saveError}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
