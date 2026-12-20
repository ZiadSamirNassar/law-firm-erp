import { useState, type ReactNode } from 'react'
import { getErrorDetails, getErrorMessage } from '../api/axios'
import { Alert } from './Alert'
import { Button } from './Button'
import { Modal } from './Modal'

interface ConfirmModalProps {
  title: string
  message: ReactNode
  confirmLabel: string
  /** Should throw on failure; the parent closes/unmounts the modal on success. */
  onConfirm: () => Promise<void>
  onClose: () => void
}

/** Danger confirmation dialog with built-in loading (blocks double submit) and error display. */
export function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }: ConfirmModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const handleConfirm = async () => {
    if (loading) return
    setError('')
    setDetails([])
    setLoading(true)
    try {
      await onConfirm()
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose} busy={loading}>
      <div className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}
        <div className="text-sm text-slate-600">{message}</div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button variant="danger" loading={loading} onClick={() => void handleConfirm()}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}