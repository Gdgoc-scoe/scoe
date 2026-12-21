import { SHEET, SHEET_SRC } from './arenaIntroTrack'

/*
 * The two looks for the room behind the TV. Both are the same footage with the same camera move,
 * so the enter-code UI lines up with either one.
 */
export type RoomLook = 'clean' | 'pixel'
export const DEFAULT_LOOK: RoomLook = 'clean'

export interface Room {
  /** Keep hard pixel edges when scaling up. */
  pixelated: boolean
  /** The frame that can be shown right now: the one asked for, or the closest one decoded. */
  ready(frame: number): number
  draw(ctx: CanvasRenderingContext2D, frame: number, x: number, y: number, w: number, h: number): void
}

/** Every frame in one small image, decoded once. */
async function loadPixelRoom(): Promise<Room> {
  const img = new Image()
  img.src = SHEET_SRC
  await img.decode()
  const { cols, cellW, cellH } = SHEET
  return {
    pixelated: true,
    ready: (frame) => frame,
    draw: (ctx, frame, x, y, w, h) =>
      ctx.drawImage(img, (frame % cols) * cellW, Math.floor(frame / cols) * cellH, cellW, cellH, x, y, w, h),
  }
}

/** Decoded frames kept around the current one. Holding all of them would take ~450 MB. */
const AHEAD = 10
const KEEP = 14

/**
 * Full-colour frames, packed into one file:
 * [count: u32] [byte length of each frame: u32 x count] [WebP images, back to back]
 */
async function loadCleanRoom(): Promise<Room> {
  const res = await fetch('/arena/arena-room-clean.bin')
  if (!res.ok) throw new Error(`Arena frames: ${res.status}`)
  const buf = await res.arrayBuffer()
  const view = new DataView(buf)
  const count = view.getUint32(0, true)
  if (count !== SHEET.frames) throw new Error('Arena frames: unexpected file')
  const blobs: Blob[] = []
  let at = 4 + count * 4
  for (let i = 0; i < count; i++) {
    const size = view.getUint32(4 + i * 4, true)
    blobs.push(new Blob([new Uint8Array(buf, at, size)], { type: 'image/webp' }))
    at += size
  }

  const decoded = new Map<number, ImageBitmap>()
  const pending = new Set<number>()
  let centre = 0
  const decode = async (i: number) => {
    if (i < 0 || i >= count || decoded.has(i) || pending.has(i)) return
    pending.add(i)
    try {
      const bitmap = await createImageBitmap(blobs[i]!)
      if (Math.abs(i - centre) > KEEP && decoded.size > 0) bitmap.close()
      else decoded.set(i, bitmap)
    } catch {
      /* Skip it: the closest decoded frame is shown instead. */
    } finally {
      pending.delete(i)
    }
  }

  await Promise.all([decode(0), decode(count - 1)])
  return {
    pixelated: false,
    ready(frame) {
      if (frame !== centre || !decoded.has(frame)) {
        centre = frame
        for (let d = 0; d <= AHEAD; d++) {
          void decode(frame + d)
          void decode(frame - d)
        }
      }
      let best = -1
      for (const i of decoded.keys()) if (best < 0 || Math.abs(i - frame) < Math.abs(best - frame)) best = i
      for (const [i, bitmap] of decoded)
        if (i !== best && Math.abs(i - frame) > KEEP) {
          bitmap.close()
          decoded.delete(i)
        }
      return best < 0 ? frame : best
    },
    draw(ctx, frame, x, y, w, h) {
      const bitmap = decoded.get(frame)
      if (bitmap) ctx.drawImage(bitmap, x, y, w, h)
    },
  }
}

const loading = new Map<RoomLook, Promise<Room>>()
export function loadRoom(look: RoomLook): Promise<Room> {
  let room = loading.get(look)
  if (!room) {
    room = look === 'clean' ? loadCleanRoom() : loadPixelRoom()
    // Let a failed download be tried again.
    room.catch(() => loading.delete(look))
    loading.set(look, room)
  }
  return room
}

const STORAGE_KEY = 'arena-room-look'
export function savedLook(): RoomLook {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'clean' || saved === 'pixel') return saved
  } catch {
    /* Storage blocked: use the default. */
  }
  return DEFAULT_LOOK
}
export function saveLook(look: RoomLook) {
  try {
    localStorage.setItem(STORAGE_KEY, look)
  } catch {
    /* Not remembered, still works for this visit. */
  }
}
