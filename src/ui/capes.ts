import type { CapeId } from '../data/schema'

export const CAPES: Record<CapeId, { label: string; light: string; dark: string; edge: string }> = {
  ember: { label: 'Brasa', light: '#f0644c', dark: '#8f2437', edge: '#ff9a72' },
  moss: { label: 'Musgo', light: '#5f9a6c', dark: '#1f4a3c', edge: '#b9cf8e' },
  dusk: { label: 'Crepúsculo', light: '#8f78dd', dark: '#3f2f7d', edge: '#d3b4f2' },
  bone: { label: 'Osso', light: '#f3e2c7', dark: '#a3806f', edge: '#fff6e6' },
}
