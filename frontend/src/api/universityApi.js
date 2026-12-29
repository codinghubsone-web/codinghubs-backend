import api from '@/api/axiosInstance'
import { endpoints } from '@/api/endpoints'

function unwrap(response) {
  const body = response?.data
  if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'data')) {
    return body.data
  }
  return body
}

export const universityApi = {
  list(params) {
    return api.get(endpoints.universities, { params }).then(unwrap)
  },
  getById(id) {
    return api.get(endpoints.university(id)).then(unwrap)
  },
  create(payload) {
    return api.post(endpoints.universities, payload).then(unwrap)
  },
  update(id, payload) {
    return api.put(endpoints.university(id), payload).then(unwrap)
  },
  remove(id) {
    return api.delete(endpoints.university(id)).then(unwrap)
  },
  toggleStatus(id) {
    return api.patch(endpoints.university(id)).then(unwrap)
  },
  toggleFeatured(id) {
    return api.patch(endpoints.universityFeatured(id)).then(unwrap)
  },
}
