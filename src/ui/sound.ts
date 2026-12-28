// O som é um extra: se o aparelho não puder tocar, o resto do app segue normalmente.
let context: AudioContext | null = null

/** O iPhone só libera áudio durante um toque: chame antes de qualquer espera. */
export function prepareSound() {
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume().catch(() => {})
  } catch {
    context = null
  }
}

/** Notas curtas geradas na hora, sem arquivos de áudio. */
export function playNotes(kind: 'quest' | 'level') {
  if (!context) return
  try {
    schedule(context, kind)
  } catch {
    context = null
  }
}

function schedule(audio: AudioContext, kind: 'quest' | 'level') {
  const notes = kind === 'quest' ? [659, 988] : [523, 659, 784, 1047]
  const step = kind === 'quest' ? 0.09 : 0.14
  notes.forEach((frequency, i) => {
    const start = audio.currentTime + i * step
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.type = 'triangle'
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.4)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 0.45)
  })
}
