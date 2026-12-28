import { createBackup } from '../../data/backup'
import { updateSettings } from '../../data/repository'
import { isIos } from '../../app/platform'

/** No iPhone abre a folha de compartilhamento (Arquivos, iCloud); nos demais, baixa o arquivo. */
export async function exportBackup(): Promise<boolean> {
  const backup = await createBackup()
  const now = new Date(backup.exportedAt)
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  const file = new File([JSON.stringify(backup)], `reality-rpg-${stamp}.json`, { type: 'application/json' })
  if (isIos() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      throw error
    }
  } else {
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  await updateSettings({ lastBackupAt: backup.exportedAt })
  return true
}
