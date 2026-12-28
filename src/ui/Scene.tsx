import { useId } from 'react'
import type { CapeId } from '../data/schema'
import { CAPES } from './capes'

const STARS = [[40, 50], [92, 28], [150, 70], [340, 34], [372, 82], [-60, 60], [-140, 30], [470, 50], [560, 24], [200, 22]]

/** A torre cresce a cada nível, até o limite do que cabe no céu. */
const towerScale = (level: number) => 0.55 + Math.min(level, 20) * 0.04

export function Scene({ level, cape }: { level: number; cape: CapeId }) {
  const id = useId()
  const color = CAPES[cape]
  return (
    <svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMax meet" aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[calc(100%-84px)] w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1">
          <stop stopColor="#3b1734" />
          <stop offset=".5" stopColor="#a03a4d" />
          <stop offset=".78" stopColor="#f08a63" />
        </linearGradient>
        <linearGradient id={`${id}fade`} x2="0" y2="1">
          <stop stopColor="#18111b" stopOpacity="0" />
          <stop offset="1" stopColor="#18111b" />
        </linearGradient>
        <linearGradient id={`${id}cape`}>
          <stop stopColor={color.light} />
          <stop offset="1" stopColor={color.dark} />
        </linearGradient>
      </defs>
      <path fill="#3b1734" d="M-900-300h2200V1H-900z" />
      <path fill={`url(#${id}sky)`} d="M-900 0h2200v420H-900z" />
      <circle cx="268" cy="150" r="66" fill="#ffd9ad" />
      <circle cx="268" cy="150" r="92" fill="#ffd9ad" opacity=".14" />
      {STARS.map(([x, y]) => (
        <path key={x} d={`M${x} ${y! - 4}l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z`} fill="#ffd9ad" opacity=".7" />
      ))}
      <path fill="#c25a5d" d="M-900 270C-700 200-560 250-420 215S-160 250-60 212 60 190 120 222 210 236 262 206 370 190 430 224 640 180 760 222 1100 190 1300 240V420H-900z" />
      <g transform={`translate(268 226) scale(${towerScale(level)})`} fill="#6d2745">
        <path d="M-46 30V-34l-7-6v-14h9v6h8v-6h9v14l-6 6V-66l-8-8v-16h10v7h8v-7h10v7h8v-7h10v16l-8 8v50l5-6v-14h9v6h8v-6h9v14l-7 6V30z" />
        <path d="M-27-90L-8-132 11-90zM-9-132v-20l18 7-16 6v7z" />
        <path fill="#8d3650" d="M-20-90l12-42 3 42zM-46-34h7v64h-7z" />
        <path fill="#ffd9ad" d="M-12-62a4 5 0 0 1 8 0v10h-8zM22 0a3 4 0 0 1 6 0v8h-6z" />
      </g>
      <path fill="#8a3450" d="M-900 310C-600 230-420 300-240 262S-20 226 60 262 200 290 300 250 480 240 600 280 1000 230 1300 290V420H-900z" />
      <path fill="#c96158" opacity=".75" d="M292 252c-26 16 8 24-34 40s-30 22-86 38l20 6c60-18 64-24 88-42s-2-22 20-42z" />
      <path fill="#4b1c39" d="M-900 350C-600 300-300 350-120 312S60 300 150 322 300 356 420 318 800 350 1300 310V420H-900z" />
      <path fill="#2a1428" d="M-900 420V352C-500 330-200 352-40 330c50-8 90-14 128-8 34 5 44 20 70 24 60 10 200 36 300 34s500-20 840-10v50z" />
      <path fill="#5f2743" d="M-40 330c50-8 90-14 128-8 34 5 44 20 70 24-40-2-52-14-84-17s-70-1-114 1z" />
      <g transform="translate(94 326) scale(1.32)">
        <path fill="#1b0f1d" d="M-9-12h7V2h-9zM4-12h7L13 2H5z" />
        <path fill={`url(#${id}cape)`} d="M-8-68C-18-60-20-34-24-14c-8 8-24 8-40 0 8 16 30 24 48 15C-8 0 10 0 20-4 20-32 17-60 8-68z" />
        <path fill={color.edge} d="M8-68c9 8 12 36 12 64l-4 1C16-30 13-54 5-66z" />
        <path fill="#2a1428" opacity=".45" d="M-6-60c-4 20-6 38-12 58l5-1c5-18 7-36 7-57z" />
        <path fill={color.dark} d="M-10-74c-1-19 21-19 20 0 2 8 0 12-10 14-10-2-12-6-10-14z" />
        <path fill={color.edge} d="M0-88c8 0 11 6 10 14 1 6 0 9-4 11 1-10 1-18-6-25z" />
        <path d="M27-94V2" stroke="#1b0f1d" strokeWidth="3" />
        <path d="M14-44l13-2" stroke={color.dark} strokeWidth="6" strokeLinecap="round" />
        <path fill="#fff1d8" d="M27-112l7 10-7 11-7-11z" />
        <path fill="#ffb98a" d="M27-112l7 10-7 11z" />
      </g>
      <path fill={`url(#${id}fade)`} d="M-900 340h2200v82H-900z" />
      <path fill="#18111b" d="M-900 420h2200v400H-900z" />
    </svg>
  )
}
