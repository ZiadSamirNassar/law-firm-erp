import type { AttachableType, Attachment } from '../types'
import { api } from './axios'
import { toList } from './paged'

export const attachmentsApi = {
  /** GET /attachments?attachable_type&attachable_id (no URLs) */
  async list(type: AttachableType, id: number): Promise<Attachment[]> {
    const { data } = await api.get<Attachment[] | { items: Attachment[] }>('/attachments', {
      params: { attachable_type: type, attachable_id: id },
    })
    return toList(data)
  },

  /** POST /attachments — ONE file per request (multipart). */
  async upload(p: {
    file: File
    attachable_type: AttachableType
    attachable_id: number
    document_name?: string
  }): Promise<Attachment> {
    const form = new FormData()
    form.append('file', p.file)
    form.append('attachable_type', p.attachable_type)
    form.append('attachable_id', String(p.attachable_id))
    if (p.document_name) form.append('document_name', p.document_name)
    const { data } = await api.post<Attachment>('/attachments', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  /** GET /attachments/:id → record + temporary `url` (10 min). */
  async get(id: number): Promise<Attachment> {
    const { data } = await api.get<Attachment>(`/attachments/${id}`)
    return data
  },

  /** DELETE /attachments/:id (ADMIN) — soft delete. */
  async remove(id: number): Promise<void> {
    await api.delete(`/attachments/${id}`)
  },
}