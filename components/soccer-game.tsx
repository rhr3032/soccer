"use client"

import { useEffect, useRef, useState, useCallback } from "react"

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

interface Player {
  x: number
  legAngle: number
}

export default function SoccerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [gameStarted, setGameStarted] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [difficulty, setDifficulty] = useState(1)

  const ballRef = useRef<Ball>({
    x: 200,
    y: 150,
    vx: 0,
    vy: 0,
    radius: 20,
  })

  const playerRef = useRef<Player>({
    x: 200,
    legAngle: 0,
  })

  const mouseXRef = useRef<number>(200)
  const mouseYRef = useRef<number>(400)
  const scoreRef = useRef<number>(0)
  const animationRef = useRef<number>(0)
  const lastKickTimeRef = useRef<number>(0)
  const timeRef = useRef<number>(0)

  useEffect(() => {
    const saved = localStorage.getItem("soccerJuggleBest")
    if (saved) setBestScore(Number.parseInt(saved))
  }, [])

  const resetGame = useCallback(() => {
    const canvas = canvasRef.current
    ballRef.current = {
      x: canvas ? canvas.width / 2 : 200,
      y: 150,
      vx: 0,
      vy: 0,
      radius: 20,
    }
    scoreRef.current = 0
    setScore(0)
    setGameOver(false)
    setGameStarted(true)
    setDifficulty(1)
  }, [])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const mouseX = (e.clientX - rect.left) * scaleX
    const mouseY = (e.clientY - rect.top) * scaleY

    mouseXRef.current = mouseX
    mouseYRef.current = mouseY
  }, [])

  const handleClick = useCallback(() => {
    if (!gameStarted || gameOver) {
      resetGame()
    }
  }, [gameStarted, gameOver, resetGame])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.addEventListener("mousemove", handleMouseMove)
    canvas.addEventListener("click", handleClick)

    const baseGravity = 0.4
    const bounceDamping = 0.7
    const baseKickStrength = 14

    const drawStadium = () => {
      const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.5)
      skyGradient.addColorStop(0, "#0a1628")
      skyGradient.addColorStop(1, "#152238")
      ctx.fillStyle = skyGradient
      ctx.fillRect(0, 0, canvas.width, canvas.height * 0.55)

      ctx.fillStyle = "rgba(100, 150, 200, 0.15)"
      ctx.beginPath()
      ctx.arc(80, 80, 60, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(canvas.width - 80, 80, 60, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#0a0a0a"
      ctx.fillRect(0, canvas.height * 0.55, canvas.width, canvas.height * 0.45)

      const grassGradient = ctx.createLinearGradient(0, canvas.height * 0.85, 0, canvas.height)
      grassGradient.addColorStop(0, "#1a4d1a")
      grassGradient.addColorStop(1, "#0d260d")
      ctx.fillStyle = grassGradient
      ctx.fillRect(0, canvas.height * 0.85, canvas.width, canvas.height * 0.15)

      ctx.strokeStyle = "rgba(255, 255, 255, 0.3)"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(canvas.width * 0.3, canvas.height * 0.85)
      ctx.lineTo(canvas.width * 0.7, canvas.height * 0.85)
      ctx.stroke()
    }

    const drawPlayer = () => {
      const player = playerRef.current
      timeRef.current += 0.05

      const targetX = Math.max(60, Math.min(canvas.width - 60, mouseXRef.current))
      player.x += (targetX - player.x) * 0.15

      const playerX = player.x
      const groundY = canvas.height * 0.85
      const playerY = groundY

      const legRestY = playerY - 60
      const yDiff = mouseYRef.current - legRestY
      const normalizedY = Math.max(0, Math.min(1, (yDiff + 150) / 250))
      player.legAngle = -1.0 + normalizedY * 1.5

      const xDiff = mouseXRef.current - playerX
      const horizontalAngle = Math.max(-0.3, Math.min(0.3, xDiff / 200))

      const headRadius = 18
      const torsoHeight = 45
      const torsoWidth = 35
      const legLength = 50
      const footLength = 28

      ctx.fillStyle = "rgba(0, 0, 0, 0.4)"
      ctx.beginPath()
      ctx.ellipse(playerX, groundY + 5, 35, 10, 0, 0, Math.PI * 2)
      ctx.fill()

      const standLegX = playerX + 8
      const standLegStartY = playerY - 25
      ctx.strokeStyle = "#e8b89d"
      ctx.lineWidth = 12
      ctx.lineCap = "round"
      ctx.beginPath()
      ctx.moveTo(standLegX, standLegStartY)
      ctx.lineTo(standLegX + 3, groundY - 8)
      ctx.stroke()

      ctx.fillStyle = "#dc2626"
      ctx.beginPath()
      ctx.ellipse(standLegX + 12, groundY - 5, 18, 8, 0.2, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.ellipse(standLegX + 18, groundY - 5, 6, 4, 0, 0, Math.PI * 2)
      ctx.fill()

      const kickLegX = playerX - 8
      const kickLegStartY = playerY - 25
      const kickAngle = player.legAngle + horizontalAngle

      const kneeX = kickLegX + Math.sin(kickAngle * 0.7) * (legLength * 0.5)
      const kneeY = kickLegStartY + Math.cos(kickAngle * 0.7) * (legLength * 0.5)

      ctx.strokeStyle = "#e8b89d"
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.moveTo(kickLegX, kickLegStartY)
      ctx.lineTo(kneeX, kneeY)
      ctx.stroke()

      const legEndX = kneeX + Math.sin(kickAngle) * (legLength * 0.5)
      const legEndY = kneeY + Math.cos(kickAngle) * (legLength * 0.5)

      ctx.lineWidth = 11
      ctx.beginPath()
      ctx.moveTo(kneeX, kneeY)
      ctx.lineTo(legEndX, legEndY)
      ctx.stroke()

      ctx.save()
      ctx.translate(legEndX, legEndY)
      ctx.rotate(kickAngle)

      ctx.fillStyle = "#dc2626"
      ctx.beginPath()
      ctx.ellipse(footLength / 2, 0, footLength / 2 + 4, 9, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.ellipse(footLength / 2 + 5, 0, 7, 5, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#1a1a1a"
      ctx.beginPath()
      ctx.ellipse(footLength / 2, 7, footLength / 2 - 2, 3, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()

      const footTipX = legEndX + Math.cos(kickAngle) * footLength
      const footTipY = legEndY + Math.sin(kickAngle) * footLength

      ctx.fillStyle = "#1e40af"
      ctx.beginPath()
      ctx.moveTo(playerX - 20, playerY - 45)
      ctx.lineTo(playerX + 20, playerY - 45)
      ctx.lineTo(playerX + 22, playerY - 20)
      ctx.lineTo(playerX - 22, playerY - 20)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = "#dc2626"
      ctx.beginPath()
      ctx.moveTo(playerX - 18, playerY - 85)
      ctx.lineTo(playerX + 18, playerY - 85)
      ctx.quadraticCurveTo(playerX + 22, playerY - 65, playerX + 20, playerY - 45)
      ctx.lineTo(playerX - 20, playerY - 45)
      ctx.quadraticCurveTo(playerX - 22, playerY - 65, playerX - 18, playerY - 85)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 16px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText("10", playerX, playerY - 58)

      ctx.strokeStyle = "#e8b89d"
      ctx.lineWidth = 8
      ctx.lineCap = "round"

      const armSwing = Math.sin(player.legAngle * 2) * 0.3
      ctx.beginPath()
      ctx.moveTo(playerX - 16, playerY - 78)
      ctx.quadraticCurveTo(playerX - 35, playerY - 65 + armSwing * 20, playerX - 30, playerY - 50)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(playerX + 16, playerY - 78)
      ctx.quadraticCurveTo(playerX + 35, playerY - 65 - armSwing * 20, playerX + 30, playerY - 50)
      ctx.stroke()

      ctx.fillStyle = "#e8b89d"
      ctx.beginPath()
      ctx.arc(playerX, playerY - 100, headRadius, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#2d1810"
      ctx.beginPath()
      ctx.arc(playerX, playerY - 105, headRadius - 2, Math.PI, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#1a1a1a"
      ctx.beginPath()
      ctx.arc(playerX - 6, playerY - 100, 2, 0, Math.PI * 2)
      ctx.arc(playerX + 6, playerY - 100, 2, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = "#c9887a"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(playerX, playerY - 93, 5, 0.1 * Math.PI, 0.9 * Math.PI)
      ctx.stroke()

      return {
        legStartX: kickLegX,
        legStartY: kickLegStartY,
        kneeX,
        kneeY,
        legEndX,
        legEndY,
        footTipX,
        footTipY,
        angle: kickAngle,
        playerX,
        playerY,
      }
    }

    const drawCursor = () => {
      const mx = mouseXRef.current
      const my = mouseYRef.current

      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(mx, my, 15, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = "rgba(255, 255, 255, 0.8)"
      ctx.beginPath()
      ctx.arc(mx, my, 4, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(mx - 20, my)
      ctx.lineTo(mx - 8, my)
      ctx.moveTo(mx + 8, my)
      ctx.lineTo(mx + 20, my)
      ctx.moveTo(mx, my - 20)
      ctx.lineTo(mx, my - 8)
      ctx.moveTo(mx, my + 8)
      ctx.lineTo(mx, my + 20)
      ctx.stroke()
    }

    const drawBall = () => {
      const ball = ballRef.current

      ctx.save()
      ctx.translate(ball.x, ball.y)

      ctx.fillStyle = "rgba(0, 0, 0, 0.3)"
      ctx.beginPath()
      ctx.ellipse(5, ball.radius + 5, ball.radius * 0.8, ball.radius * 0.3, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(0, 0, ball.radius, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#1a1a1a"
      const pentagonRadius = ball.radius * 0.4
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2
        const px = Math.cos(angle) * pentagonRadius
        const py = Math.sin(angle) * pentagonRadius
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = "#cccccc"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, ball.radius, 0, Math.PI * 2)
      ctx.stroke()

      ctx.restore()
    }

    const getDifficultySettings = () => {
      const currentScore = scoreRef.current
      let level = 1
      let gravityMultiplier = 1
      let kickStrengthMultiplier = 1
      let collisionShrink = 0
      let ballSpeedMultiplier = 1
      let windEffect = 0

      if (currentScore >= 10) {
        level = 2
        gravityMultiplier = 1.15
        kickStrengthMultiplier = 0.95
        collisionShrink = 2
        ballSpeedMultiplier = 1.1
        windEffect = 0.02
      }
      if (currentScore >= 20) {
        level = 3
        gravityMultiplier = 1.3
        kickStrengthMultiplier = 0.9
        collisionShrink = 4
        ballSpeedMultiplier = 1.2
        windEffect = 0.04
      }
      if (currentScore >= 35) {
        level = 4
        gravityMultiplier = 1.45
        kickStrengthMultiplier = 0.85
        collisionShrink = 6
        ballSpeedMultiplier = 1.3
        windEffect = 0.06
      }
      if (currentScore >= 50) {
        level = 5
        gravityMultiplier = 1.6
        kickStrengthMultiplier = 0.8
        collisionShrink = 8
        ballSpeedMultiplier = 1.4
        windEffect = 0.08
      }

      return { level, gravityMultiplier, kickStrengthMultiplier, collisionShrink, ballSpeedMultiplier, windEffect }
    }

    const drawDifficultyIndicator = (level: number) => {
      const colors = ["#22c55e", "#84cc16", "#eab308", "#f97316", "#ef4444"]
      const labels = ["EASY", "MEDIUM", "HARD", "EXPERT", "INSANE"]

      ctx.fillStyle = colors[level - 1] || colors[4]
      ctx.font = "bold 12px sans-serif"
      ctx.textAlign = "right"
      ctx.fillText(`LVL ${level}: ${labels[level - 1] || "INSANE"}`, canvas.width - 10, 25)

      const barWidth = 60
      const barHeight = 6
      const barX = canvas.width - 70
      const barY = 32

      ctx.fillStyle = "rgba(255, 255, 255, 0.2)"
      ctx.fillRect(barX, barY, barWidth, barHeight)

      const thresholds = [0, 10, 20, 35, 50, 999]
      const currentThreshold = thresholds[level - 1]
      const nextThreshold = thresholds[level]
      const progress = Math.min(1, (scoreRef.current - currentThreshold) / (nextThreshold - currentThreshold))

      ctx.fillStyle = colors[level - 1] || colors[4]
      ctx.fillRect(barX, barY, barWidth * progress, barHeight)
    }

    const checkCollision = (foot: {
      legStartX: number
      legStartY: number
      kneeX: number
      kneeY: number
      legEndX: number
      legEndY: number
      footTipX: number
      footTipY: number
      angle: number
      playerX: number
      playerY: number
    }) => {
      const ball = ballRef.current
      const now = Date.now()

      if (now - lastKickTimeRef.current < 150) return false

      const { collisionShrink, kickStrengthMultiplier } = getDifficultySettings()
      const adjustedKickStrength = baseKickStrength * kickStrengthMultiplier

      const collisionPoints = [
        { x: foot.legEndX, y: foot.legEndY, radius: 25 - collisionShrink },
        { x: foot.footTipX, y: foot.footTipY, radius: 22 - collisionShrink },
        { x: (foot.legEndX + foot.footTipX) / 2, y: (foot.legEndY + foot.footTipY) / 2, radius: 24 - collisionShrink },
        { x: foot.kneeX, y: foot.kneeY, radius: 18 - collisionShrink },
        { x: (foot.kneeX + foot.legEndX) / 2, y: (foot.kneeY + foot.legEndY) / 2, radius: 16 - collisionShrink },
      ]

      for (const point of collisionPoints) {
        const dx = ball.x - point.x
        const dy = ball.y - point.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const collisionRadius = ball.radius + point.radius

        if (distance < collisionRadius) {
          ball.vy = -adjustedKickStrength - Math.random() * 2
          ball.vx = (ball.x - foot.playerX) * 0.08 + (Math.random() - 0.5) * 3

          scoreRef.current++
          setScore(scoreRef.current)

          const { level } = getDifficultySettings()
          setDifficulty(level)

          if (scoreRef.current > bestScore) {
            setBestScore(scoreRef.current)
            localStorage.setItem("soccerJuggleBest", scoreRef.current.toString())
          }

          lastKickTimeRef.current = now
          return true
        }
      }
      return false
    }

    const gameLoop = () => {
      if (!ctx) return

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      drawStadium()

      if (gameStarted && !gameOver) {
        const ball = ballRef.current

        const { gravityMultiplier, windEffect, level } = getDifficultySettings()
        const adjustedGravity = baseGravity * gravityMultiplier

        ball.vy += adjustedGravity

        if (windEffect > 0) {
          const windDirection = Math.sin(timeRef.current * 0.5) * windEffect
          ball.vx += windDirection
        }

        ball.x += ball.vx
        ball.y += ball.vy

        if (ball.x - ball.radius < 0) {
          ball.x = ball.radius
          ball.vx *= -bounceDamping
        }
        if (ball.x + ball.radius > canvas.width) {
          ball.x = canvas.width - ball.radius
          ball.vx *= -bounceDamping
        }

        if (ball.y + ball.radius > canvas.height * 0.85) {
          setGameOver(true)
        }

        ball.vx *= 0.995

        drawDifficultyIndicator(level)
      }

      const foot = drawPlayer()

      drawBall()

      drawCursor()

      if (gameStarted && !gameOver) {
        checkCollision(foot)
      }

      if (!gameStarted || gameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.fillStyle = "#ffffff"
        ctx.font = "bold 24px sans-serif"
        ctx.textAlign = "center"
        ctx.fillText(gameOver ? "Game Over!" : "Soccer Juggle", canvas.width / 2, canvas.height / 2 - 20)
        ctx.font = "16px sans-serif"
        ctx.fillText("Click to " + (gameOver ? "restart" : "start"), canvas.width / 2, canvas.height / 2 + 20)

        if (gameOver && scoreRef.current >= 10) {
          const { level } = getDifficultySettings()
          const labels = ["EASY", "MEDIUM", "HARD", "EXPERT", "INSANE"]
          ctx.font = "bold 14px sans-serif"
          ctx.fillStyle = "#eab308"
          ctx.fillText(`Reached Level ${level}: ${labels[level - 1]}`, canvas.width / 2, canvas.height / 2 + 50)
        }
      }

      animationRef.current = requestAnimationFrame(gameLoop)
    }

    gameLoop()

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove)
      canvas.removeEventListener("click", handleClick)
      cancelAnimationFrame(animationRef.current)
    }
  }, [gameStarted, gameOver, handleMouseMove, handleClick, bestScore])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a1628]">
      <div className="relative">
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 text-center">
          <div className="text-6xl font-bold text-white tracking-wider" style={{ fontFamily: "monospace" }}>
            {score}
          </div>
          <div className="text-sm font-semibold text-cyan-400 tracking-widest">BEST: {bestScore}</div>
        </div>

        <canvas ref={canvasRef} width={400} height={600} className="border border-gray-800 rounded-lg cursor-none" />
      </div>

      <p className="mt-4 text-gray-400 text-sm">Move mouse to control the player and leg</p>
      <p className="text-gray-500 text-xs mt-1">Difficulty increases every 10+ juggles!</p>
    </div>
  )
}
