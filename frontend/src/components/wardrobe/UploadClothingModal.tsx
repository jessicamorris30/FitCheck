import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react'
import { uploadClothingItem } from '../../api/clothing'
import { parseApiError } from '../../api/errors'
import { EMPTY_DETAILS, toClothingDetails, type DetailsFormValues } from '../../lib/clothingForm'
import type { ClothingItem } from '../../types'
import Button from '../ui/Button'
import { CameraIcon, CloseIcon } from '../ui/icons'
import ClothingDetailsFields from './ClothingDetailsFields'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 10 * 1024 * 1024 // must match the backend's 10 MB limit

interface UploadClothingModalProps {
  onClose: () => void
  /** Called with the saved item after a successful upload. */
  onUploaded: (item: ClothingItem) => void
}

/**
 * The "Add Item" popup (Phase 9.3 look, from the mockups): photo on the left, details on the right
 * (stacked on phones). Opened by the bottom bar's + from any page (AddItemContext).
 *
 * Uses the browser's built-in <dialog> element with showModal(), which gives us for free:
 * a dimmed backdrop, Esc to close, keyboard focus kept inside the dialog, and screen-reader
 * support. The parent only renders this component while it's open, so every opening starts
 * with an empty form.
 *
 * "Add or take photo": on phones, the file picker itself offers the camera or the photo library.
 */
export default function UploadClothingModal({ onClose, onUploaded }: UploadClothingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [details, setDetails] = useState<DetailsFormValues>(EMPTY_DETAILS)

  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [progress, setProgress] = useState<number | null>(null) // null = not uploading

  // Open as a modal when mounted. (Syncing React with a browser API is what effects are for.)
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  // The preview is a temporary "blob:" URL pointing at the file in memory. Free it when the
  // dialog closes so the browser can release the image.
  const previewRef = useRef<string | null>(null)
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
  }, [])

  const uploading = progress !== null

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null
    setFieldErrors((errs) => ({ ...errs, image: '' }))

    // Quick checks so the user gets instant feedback. The backend checks again (and properly,
    // by reading the file's bytes), because anything in the browser can be bypassed.
    if (picked && !ACCEPTED_TYPES.includes(picked.type)) {
      setFieldErrors((errs) => ({ ...errs, image: 'Please choose a JPEG, PNG or WebP image' }))
      return
    }
    if (picked && picked.size > MAX_BYTES) {
      setFieldErrors((errs) => ({ ...errs, image: 'That file is too large (max 10 MB)' }))
      return
    }

    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = picked ? URL.createObjectURL(picked) : null
    setPreview(previewRef.current)
    setFile(picked)

    // Suggest a name from the file name: "blue-jeans_2.jpg" → "Blue jeans 2". Phone camera names
    // like "IMG_1234" aren't a useful name, so those are skipped.
    if (picked && !details.name) {
      const suggested = nameFromFile(picked.name)
      if (!/^(img|dsc|pxl|photo|image)\b/i.test(suggested)) setDetails((d) => ({ ...d, name: suggested }))
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file) {
      setFieldErrors({ image: 'Please add a photo' })
      return
    }
    setError(null)
    setFieldErrors({})
    setProgress(0)
    try {
      const item = await uploadClothingItem(file, toClothingDetails(details), setProgress)
      onUploaded(item)
      onClose()
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed.message)
      setFieldErrors(parsed.fieldErrors)
      setProgress(null)
    }
  }

  // Click on the dimmed backdrop (outside the panel) closes the dialog, unless mid-upload.
  function handleBackdropClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current && !uploading) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-item-title"
      onCancel={(e) => {
        e.preventDefault() // we close via React state instead of letting the browser do it
        if (!uploading) onClose()
      }}
      onClick={handleBackdropClick}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-[2rem] border border-gray-300 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} noValidate>
        <header className="relative border-b border-gray-300 px-14 py-4 text-center">
          <h2 id="add-item-title" className="text-2xl font-bold sm:text-4xl">
            Add Item
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="Close"
            className="absolute top-1/2 right-4 grid size-10 -translate-y-1/2 place-items-center rounded-full text-charcoal hover:bg-gray-100 disabled:opacity-40"
          >
            <CloseIcon size={22} />
          </button>
        </header>

        <div className="flex flex-col gap-6 p-5 sm:p-8">
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-red-700">
              {error}
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10">
            {/* Photo box. The <label> makes the whole box open the file picker (or camera, on phones). */}
            {/* On wide screens the box is exactly as tall as the fields beside it. */}
            <div className="flex flex-col gap-2">
              <label
                className={`relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-[1.75rem] border border-dashed text-center transition md:aspect-auto md:min-h-72 md:flex-1 ${
                  fieldErrors.image ? 'border-red-400' : 'border-gray-400 hover:border-gray-900'
                } ${preview ? 'bg-photo' : ''}`}
              >
                {preview ? (
                  <>
                    <img src={preview} alt="Preview of the selected photo" className="absolute inset-0 h-full w-full object-contain p-3" />
                    {!uploading && (
                      <span className="absolute bottom-3 rounded-full bg-white/90 px-3 py-1 text-sm text-gray-700 shadow-sm">
                        Click to change the photo
                      </span>
                    )}
                  </>
                ) : (
                  <span className="flex flex-col items-center gap-2 px-4">
                    <CameraIcon size={64} className="text-gray-900" />
                    <span className="text-xl sm:text-2xl">Click to add or take photo</span>
                    <span className="text-sm text-gray-600">JPEG, PNG or WebP, up to 10 MB</span>
                  </span>
                )}
                <input
                  type="file"
                  accept={ACCEPTED_TYPES.join(',')}
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
              {fieldErrors.image && <p className="text-red-600">{fieldErrors.image}</p>}
            </div>

            <ClothingDetailsFields values={details} onChange={setDetails} errors={fieldErrors} disabled={uploading} />
          </div>

          <footer className="flex flex-col gap-3">
            {uploading && (
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-gray-100"
              >
                <div className="bg-brand h-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose} disabled={uploading}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" loading={uploading}>
                Add item
              </Button>
            </div>
          </footer>
        </div>
      </form>
    </dialog>
  )
}

/** "blue-jeans_2.jpg" → "Blue jeans 2" */
function nameFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : ''
}
