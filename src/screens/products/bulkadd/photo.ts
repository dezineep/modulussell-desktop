// A picture from the file → a square 800px photo, like the ones cropped by hand. Big camera photos would make the list slow.
const SIZE = 800
/** bytes: a picture this light is used as it is */
const LIGHT = 300_000

/** pixels: more than any phone camera takes. A small file can hold a picture that fills the memory once it is opened. */
const MAX_PIXELS = 60_000_000
async function isHuge(file: Blob) {
  const head = new DataView(await file.slice(0, 24).arrayBuffer())
  return head.byteLength === 24 && head.getUint32(0) === 0x89504e47 && head.getUint32(16) * head.getUint32(20) > MAX_PIXELS // PNG tells its size first
}

/** undefined when the browser can't show this kind of picture */
export async function squarePhoto(read: () => Promise<Blob>): Promise<string | undefined> {
  try {
    const file = await read(), light = file.size <= LIGHT
    if (await isHuge(file)) return undefined
    const img = await createImageBitmap(file, light ? undefined : { resizeHeight: SIZE, resizeQuality: 'medium' }) // fails for a kind the browser can't show
    if (light) { img.close(); return URL.createObjectURL(file) }
    const size = Math.min(img.width, img.height)
    const canvas = new OffscreenCanvas(size, size), pen = canvas.getContext('2d')!
    pen.fillStyle = '#fff' // see-through pictures get a white back
    pen.fillRect(0, 0, size, size)
    pen.drawImage(img, (size - img.width) / 2, (size - img.height) / 2)
    img.close()
    return URL.createObjectURL(await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 }))
  } catch { return undefined }
}

/** Photos of products that were not added give their memory back. */
export const dropPhotos = (photos: string[]) => photos.forEach(p => URL.revokeObjectURL(p))
