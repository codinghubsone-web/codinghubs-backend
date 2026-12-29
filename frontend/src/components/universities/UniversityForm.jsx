import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { courseApi } from '@/api/courseApi'
import Alert from '@/components/common/Alert'
import Button from '@/components/common/Button'
import TextArea from '@/components/common/TextArea'
import TextField from '@/components/common/TextField'
import { paths } from '@/routes/paths'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const emptyValues = {
  name: '',
  type: 'private',
  isActive: true,
  courses: [],
  address: '',
  educationType: 'regular',
  isFeatured: false,
  logo: '',
}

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

export default function UniversityForm({ initialValues, submitLabel, onSubmit, loading = false, error }) {
  const [values, setValues] = useState(() => ({
    ...emptyValues,
    ...initialValues,
    courses: Array.isArray(initialValues?.courses)
      ? initialValues.courses.map((course) => String(course.id || course._id || course || '')).filter(Boolean)
      : [],
    type: initialValues?.type || 'private',
    educationType: initialValues?.educationType || 'regular',
    isActive: initialValues ? initialValues.isActive !== false : true,
    isFeatured: Boolean(initialValues?.isFeatured),
  }))
  const [logoFile, setLogoFile] = useState(null)
  const [courseOptions, setCourseOptions] = useState([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const collected = []
        let nextPage = 1
        let hasNextPage = true
        while (hasNextPage && nextPage <= 10) {
          const data = await courseApi.list({ page: nextPage, limit: 100 })
          const batch = Array.isArray(data?.courses) ? data.courses : []
          collected.push(...batch)
          hasNextPage = Boolean(data?.pagination?.hasNextPage) && batch.length > 0
          nextPage += 1
        }
        if (!cancelled) {
          setCourseOptions(
            collected
              .map((course) => ({
                id: String(course.id || course._id || ''),
                title: course.title || 'Untitled course',
              }))
              .filter((course) => course.id),
          )
        }
      } catch {
        if (!cancelled) setCourseOptions([])
      } finally {
        if (!cancelled) setCoursesLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (values.logo?.startsWith('blob:')) URL.revokeObjectURL(values.logo)
    }
  }, [values.logo])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function toggleCourse(courseId) {
    setValues((current) => {
      const selected = current.courses.includes(courseId)
        ? current.courses.filter((id) => id !== courseId)
        : [...current.courses, courseId]
      return { ...current, courses: selected }
    })
    setErrors((current) => ({ ...current, courses: '' }))
  }

  function handleLogo(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors((current) => ({ ...current, logo: 'Choose an image file.' }))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((current) => ({ ...current, logo: 'Image must be 5MB or smaller.' }))
      return
    }
    if (values.logo?.startsWith('blob:')) URL.revokeObjectURL(values.logo)
    setLogoFile(file)
    update('logo', URL.createObjectURL(file))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {
      name: values.name.trim() ? '' : 'University name is required.',
      type: values.type ? '' : 'University type is required.',
      address: values.address.trim() ? '' : 'Address is required.',
      educationType: values.educationType ? '' : 'Education type is required.',
      courses: values.courses.length ? '' : 'Select at least one course.',
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    const formData = new FormData()
    formData.append('name', values.name.trim())
    formData.append('type', values.type)
    formData.append('address', values.address.trim())
    formData.append('educationType', values.educationType)
    formData.append('isActive', String(values.isActive))
    formData.append('isFeatured', String(values.isFeatured))
    formData.append('courses', JSON.stringify(values.courses))
    if (logoFile) formData.append('logo', logoFile)

    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
      {error ? <Alert>{error}</Alert> : null}

      <div>
        <p className="mb-1.5 text-sm font-medium text-heading">Logo</p>
        <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-surface text-center">
          {values.logo ? (
            <img src={values.logo} alt="" className="max-h-40 w-full object-contain p-4" />
          ) : (
            <span className="px-6 py-10 text-sm text-muted">Choose university logo</span>
          )}
          <input type="file" accept="image/*" className="sr-only" onChange={handleLogo} />
        </label>
        {errors.logo ? <p className="mt-1.5 text-xs text-red-600">{errors.logo}</p> : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="University name"
          name="name"
          value={values.name}
          error={errors.name}
          placeholder="Punjab University"
          onChange={(event) => update('name', event.target.value)}
        />
        <div>
          <label htmlFor="type" className="mb-1.5 block text-sm font-medium text-heading">
            Type
          </label>
          <select
            id="type"
            name="type"
            value={values.type}
            className={`h-11 w-full rounded-lg border bg-white px-3 text-sm text-heading outline-none transition focus:border-logo focus:ring-4 focus:ring-logo/15 ${
              errors.type ? 'border-red-400' : 'border-line'
            }`}
            onChange={(event) => update('type', event.target.value)}
          >
            {Object.entries(typeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {errors.type ? <p className="mt-1.5 text-xs text-red-600">{errors.type}</p> : null}
        </div>
      </div>

      <TextArea
        label="Address"
        name="address"
        rows={3}
        value={values.address}
        error={errors.address}
        placeholder="University campus address"
        onChange={(event) => update('address', event.target.value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="educationType" className="mb-1.5 block text-sm font-medium text-heading">
            Education type
          </label>
          <select
            id="educationType"
            name="educationType"
            value={values.educationType}
            className={`h-11 w-full rounded-lg border bg-white px-3 text-sm text-heading outline-none transition focus:border-logo focus:ring-4 focus:ring-logo/15 ${
              errors.educationType ? 'border-red-400' : 'border-line'
            }`}
            onChange={(event) => update('educationType', event.target.value)}
          >
            {Object.entries(educationLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {errors.educationType ? <p className="mt-1.5 text-xs text-red-600">{errors.educationType}</p> : null}
        </div>
        <div className="grid grid-cols-2 gap-3 self-end">
          <label className="flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm text-heading">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
            />
            Active
          </label>
          <label className="flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm text-heading">
            <input
              type="checkbox"
              checked={values.isFeatured}
              onChange={(event) => update('isFeatured', event.target.checked)}
            />
            Featured
          </label>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-heading">Courses</p>
        <p className="mb-3 text-xs text-muted">
          A course can be linked to many universities. Select every course offered here.
        </p>
        {errors.courses ? <p className="mb-2 text-xs text-red-600">{errors.courses}</p> : null}
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-line bg-surface/40 p-3">
          {coursesLoading ? (
            <p className="px-2 py-6 text-center text-sm text-muted">Loading courses…</p>
          ) : courseOptions.length ? (
            courseOptions.map((course) => (
              <label
                key={course.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm text-heading hover:bg-surface"
              >
                <input
                  type="checkbox"
                  checked={values.courses.includes(course.id)}
                  onChange={() => toggleCourse(course.id)}
                />
                <span>{course.title}</span>
              </label>
            ))
          ) : (
            <p className="px-2 py-6 text-center text-sm text-muted">No courses available yet.</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
        <Link
          to={paths.universities}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface"
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}
