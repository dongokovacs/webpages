import type { ReactNode } from 'react'
import type { ToolIllustrationType } from '../domain/schema'

const drawings: Record<ToolIllustrationType, ReactNode> = {
  helmet: (
    <>
      <path className="tool-drawing-accent" d="M17 48v-9c0-17 12-29 31-29s31 12 31 29v9H17Z" />
      <path d="M12 48h72v8H12zM48 11v22M35 14v19M61 14v19" />
    </>
  ),
  respirator: (
    <>
      <path className="tool-drawing-accent" d="M27 27c7-6 14-9 21-9s14 3 21 9v20c-7 8-14 12-21 12s-14-4-21-12V27Z" />
      <path d="M27 31 15 24M69 31l12-7M27 44l-12 8M69 44l12 8M39 37h18M39 46h18" />
    </>
  ),
  'safety-glasses': (
    <>
      <path className="tool-drawing-accent" d="M14 30h27v19H25c-7 0-11-5-11-12v-7ZM55 30h27v7c0 7-4 12-11 12H55V30Z" />
      <path d="M41 35h14M14 34 8 30M82 34l6-4" />
    </>
  ),
  'work-gloves': (
    <>
      <path className="tool-drawing-accent" d="m34 57-7-19c-2-5 5-8 7-3l4 9-2-25c0-5 7-5 7 0l2 17 2-23c1-5 8-4 8 1l-1 22 5-17c2-5 9-2 7 3l-5 23 7-8c4-4 9 1 5 5L61 59H39Z" />
      <path d="M35 57h27" />
    </>
  ),
  'rubber-gloves': (
    <>
      <path className="tool-drawing-accent" d="m34 59-7-19c-2-5 5-8 7-3l4 9-2-25c0-5 7-5 7 0l2 17 2-23c1-5 8-4 8 1l-1 22 5-17c2-5 9-2 7 3l-5 23 7-8c4-4 9 1 5 5L61 61H39Z" />
      <path d="M30 46 22 27M34 59h28" />
    </>
  ),
  'safety-boots': (
    <>
      <path className="tool-drawing-accent" d="M27 16h26v27l17 8c8 4 11 8 11 14H20c-5 0-8-4-8-9 0-4 3-7 8-9l7-3V16Z" />
      <path d="M20 56h18M34 25h13M34 33h13M15 66h66" />
    </>
  ),
  'knee-pads': (
    <>
      <path className="tool-drawing-accent" d="M28 17h40l7 17-7 27H28l-7-27 7-17Z" />
      <path d="M24 28H13M72 28h11M24 51H13M72 51h11M36 25h24v28H36z" />
    </>
  ),
  'folding-rule': (
    <>
      <path className="tool-drawing-accent" d="m13 51 24-28 15 13-24 28-15-13ZM52 36l25-27 14 13-25 27-14-13Z" />
      <path d="m22 50 4 4M31 39l4 4M61 27l4 4M72 16l4 4M49 34l5-6" />
    </>
  ),
  'tape-measure': (
    <>
      <path className="tool-drawing-accent" d="M19 21h41c10 0 18 8 18 18v19H19c-7 0-12-5-12-12V33c0-7 5-12 12-12Z" />
      <circle cx="36" cy="39" r="11" />
      <path d="M47 39h40v11H47M25 57v7M55 57v7" />
    </>
  ),
  'long-tape': (
    <>
      <circle className="tool-drawing-accent" cx="36" cy="39" r="25" />
      <circle cx="36" cy="39" r="9" />
      <path d="M61 39h25v12H61M31 14v8M17 21l6 6M11 39h8M17 57l6-6M31 64v-8M47 57l-6-6" />
    </>
  ),
  caliper: (
    <>
      <path className="tool-drawing-accent" d="M14 15h65v11H14zM14 48h54v10H14z" />
      <path d="M22 15v20M31 15v8M40 15v8M49 15v8M58 15v8M67 15v8M22 58v10M38 58v7M56 58v10M76 15v41M68 35h18" />
    </>
  ),
  'laser-distance-meter': (
    <>
      <path className="tool-drawing-accent" d="M22 16h39c6 0 10 4 10 10v35H22c-6 0-10-4-10-10V26c0-6 4-10 10-10Z" />
      <circle cx="55" cy="39" r="8" />
      <path d="M71 30h14M71 39h20M71 48h14M20 61v7M61 61v7" />
    </>
  ),
  'steel-square': (
    <>
      <path className="tool-drawing-accent" d="M19 12h17v44h45v17H19V12Z" />
      <path d="M27 21v7M27 35v7M45 64h7M59 64h7M36 28l9 9M36 43l9 9" />
    </>
  ),
  protractor: (
    <>
      <path className="tool-drawing-accent" d="M14 59a34 34 0 0 1 68 0H14Z" />
      <path d="M14 59h68M48 25v8M31 30l4 7M65 30l-4 7M20 44l7 4M76 44l-7 4M48 59V39" />
    </>
  ),
  'digital-angle-gauge': (
    <>
      <path className="tool-drawing-accent" d="M18 45h28V61H18zM46 45h30v16H46z" />
      <path d="M31 45 19 14M61 45l18-26M25 29l8-4M71 30l-8-5M52 50h17M52 56h11" />
      <circle cx="46" cy="45" r="4" />
    </>
  ),
  'angle-copy': (
    <>
      <path className="tool-drawing-accent" d="m48 48-31-31 10-10 31 31-10 10ZM48 48l31-31 10 10-31 31-10-10Z" />
      <circle cx="48" cy="48" r="7" />
      <path d="m23 24 6-6M73 18l6 6" />
    </>
  ),
}

export function ToolIllustration({ type }: { type: ToolIllustrationType }) {
  return (
    <svg className="tool-illustration-svg" viewBox="0 0 96 76" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
        {drawings[type]}
      </g>
    </svg>
  )
}
