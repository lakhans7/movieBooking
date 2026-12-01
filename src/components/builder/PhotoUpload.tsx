import { useState } from 'react'
import { fileToResizedDataUrl } from '../../lib/image'
import { UserIcon } from '../ui/Icons'

export function PhotoUpload({
  photoUrl,
  onChange,
  size = 64,
}: {
  photoUrl?: string
  onChange: (dataUrl: string) => void
  size?: number
}) {
  const [error, setError] = useState('')

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    try {
      setError('')
      const dataUrl = await fileToResizedDataUrl(file)
      onChange(dataUrl)
    } catch {
      setError('Could not read that image. Try a different file.')
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-neutral-300 bg-neutral-50"
        style={{ width: size, height: size }}
      >
        {photoUrl ? (
          <img src={photoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <UserIcon className="h-6 w-6 text-neutral-300" />
        )}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-neutral-700 hover:bg-neutral-50">
            {photoUrl ? 'Change photo' : 'Upload photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {photoUrl && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-xs font-bold uppercase text-neutral-400 hover:text-red-500"
            >
              Remove
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-neutral-400">Optional — shown on templates that support a photo.</p>
        {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      </div>
    </div>
  )
}
