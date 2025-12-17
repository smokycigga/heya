import React, { useRef, useState, useMemo, useCallback } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"

export const TextHoverEffect = ({
  text,
  duration = 0.3,
  fontSize = 56,
}) => {
  const svgRef = useRef(null)
  const maskGradientRef = useRef(null)
  const animatedTextRef = useRef(null)
  const [hovered, setHovered] = useState(false)

  // Generate unique IDs for this component instance
  const uniqueId = useMemo(() => Math.random().toString(36).substr(2, 9), [])
  const textGradientId = `textGradient-${uniqueId}`
  const revealMaskId = `revealMask-${uniqueId}`
  const textMaskId = `textMask-${uniqueId}`

  useGSAP(() => {
    gsap.fromTo(
      animatedTextRef.current,
      { strokeDashoffset: 1000, strokeDasharray: 1000 },
      {
        strokeDashoffset: 0,
        strokeDasharray: 1000,
        duration: 4,
        ease: "power2.inOut",
      }
    )
  }, { scope: svgRef })

  const handleMouseMove = useCallback((e) => {
    if (svgRef.current && maskGradientRef.current) {
      const svgRect = svgRef.current.getBoundingClientRect()
      const x = e.clientX
      const y = e.clientY

      const cxPercentage = ((x - svgRect.left) / svgRect.width) * 100
      const cyPercentage = ((y - svgRect.top) / svgRect.height) * 100

      const cx = `${Math.max(0, Math.min(100, cxPercentage))}%`
      const cy = `${Math.max(0, Math.min(100, cyPercentage))}%`

      gsap.to(maskGradientRef.current, {
        attr: { cx, cy },
        duration: duration,
        ease: "power2.out",
      })
    }
  }, [duration])

  const handleMouseEnter = () => setHovered(true)
  const handleMouseLeave = () => setHovered(false)

  const handleTouchStart = (e) => {
    e.preventDefault()
    setHovered(true)
    if (e.touches.length > 0) {
      handleMouseMove(e.touches[0])
    }
  }

  const handleTouchMove = (e) => {
    e.preventDefault()
    if (e.touches.length > 0) {
      handleMouseMove(e.touches[0])
    }
  }

  const handleTouchEnd = (e) => {
    e.preventDefault()
    setHovered(false)
  }

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox="0 0 1200 300"
      xmlns="http://www.w3.org/2000/svg"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="select-none cursor-pointer"
      style={{ pointerEvents: 'all' }}
    >
      <defs>
        <radialGradient
          id={textGradientId}
          gradientUnits="userSpaceOnUse"
          cx="50%"
          cy="50%"
          r="50%"
        >
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="25%" stopColor="#3b82f6" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="75%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ef4444" />
        </radialGradient>
        <radialGradient
          id={revealMaskId}
          ref={maskGradientRef}
          gradientUnits="userSpaceOnUse"
          r="30%"
          cx="50%"
          cy="50%"
        >
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>
        <mask id={textMaskId}>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={`url(#${revealMaskId})`}
          />
        </mask>
      </defs>
      {/* Base text layer */}
      <text
        x="50%"
        y="60%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="1.5"
        className="fill-transparent stroke-neutral-400 dark:stroke-neutral-600 font-bold"
        style={{
          fontSize,
          opacity: hovered ? 0.4 : 1,
          transition: 'opacity 0.3s ease',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {text}
      </text>

      {/* Animated stroke layer */}
      <text
        ref={animatedTextRef}
        x="50%"
        y="60%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="1.2"
        className="fill-transparent stroke-neutral-500 dark:stroke-neutral-500 font-bold"
        style={{
          fontSize,
          opacity: 0.8,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {text}
      </text>

      {/* Colorful gradient layer with mask */}
      <text
        x="50%"
        y="60%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="1.8"
        className="fill-transparent font-bold"
        stroke={`url(#${textGradientId})`}
        mask={`url(#${textMaskId})`}
        style={{
          fontSize,
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.3s ease',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {text}
      </text>
    </svg>
  )
}
