'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type HTMLAttributes } from 'react'
import { createPortal } from 'react-dom'

export type ChartTooltipAnchor = {x:number;y:number}
export const chartPointerAnchor = (e:{clientX:number;clientY:number}):ChartTooltipAnchor => ({x:e.clientX,y:e.clientY})
export const chartElementAnchor = (el:Element):ChartTooltipAnchor => {const rect=el.getBoundingClientRect();return{x:rect.left+rect.width/2,y:rect.top+Math.min(rect.height/2,32)}}
/** Place the tooltip close to a pointer or focus target, flipping at viewport edges. */
export function chartTooltipPosition(anchor:ChartTooltipAnchor,width:number,height:number,viewportWidth:number,viewportHeight:number){
  const left=anchor.x+14+width<=viewportWidth-8?anchor.x+14:Math.max(8,anchor.x-width-14)
  const top=anchor.y+14+height<=viewportHeight-8?anchor.y+14:Math.max(8,anchor.y-height-14)
  return {left:Math.max(8,Math.min(left,viewportWidth-width-8)),top:Math.max(8,Math.min(top,viewportHeight-height-8))}
}
/** For custom SVG/HTML charts. Recharts-based views already use its equivalent
 * native pointer-following tooltip positioning. Contents remain domain-specific. */
export function ChartTooltip({id,anchor,children}:{id:string;anchor:ChartTooltipAnchor;children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null)
  const [position,setPosition]=useState({left:anchor.x+14,top:anchor.y+14})
  useLayoutEffect(()=>{
    const node=ref.current
    if(!node)return
    const {width,height}=node.getBoundingClientRect()
    const next=chartTooltipPosition(anchor,width,height,window.innerWidth,window.innerHeight)
    setPosition(previous=>previous.left===next.left&&previous.top===next.top?previous:next)
  },[anchor.x,anchor.y,children])
  return typeof document==='undefined'?null:createPortal(<div id={id} ref={ref} role="tooltip" style={{position:'fixed',width:'max-content',left:position.left,top:position.top,zIndex:1100,maxWidth:'calc(100vw - 16px)'}} className="pointer-events-none rounded-md border border-line bg-elevated p-2 shadow-lg">{children}</div>,document.body)
}
/** Spread the supplied bindings on the actual interactive row, without a layout wrapper. */
export function HoverTooltip({ content, children }: {
  content: ReactNode
  children: (bindings: HTMLAttributes<HTMLElement>) => ReactNode
}) {
  const id = useId()
  const [anchor, setAnchor] = useState<ChartTooltipAnchor | null>(null)
  const visible = anchor !== null
  useEffect(() => {
    if (!visible) return
    const hide = () => setAnchor(null)
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('keydown', escape)
    }
  }, [visible])

  const follow: HTMLAttributes<HTMLElement>['onPointerMove'] = event => {
    if (event.pointerType !== 'touch') setAnchor(chartPointerAnchor(event))
  }
  return <>
    {children({
      'aria-describedby': visible ? id : undefined,
      onPointerEnter: follow,
      onPointerMove: follow,
      onPointerLeave: () => setAnchor(null),
      onPointerDown: () => setAnchor(null),
      onPointerCancel: () => setAnchor(null),
      onFocus: event => {
        if (event.currentTarget.matches(':focus-visible')) setAnchor(chartElementAnchor(event.currentTarget))
      },
      onBlur: () => setAnchor(null),
    })}
    {anchor && <ChartTooltip id={id} anchor={anchor}>
      <div className="max-w-[min(18rem,calc(100vw-36px))] text-left text-xs text-foreground [overflow-wrap:anywhere]">{content}</div>
    </ChartTooltip>}
  </>
}
