'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Trophy, Play, RotateCcw } from 'lucide-react'

const CANVAS_WIDTH = 800
const CANVAS_HEIGHT = 600
const PADDLE_WIDTH = 20
const PADDLE_HEIGHT = 100
const BALL_SIZE = 15
const PADDLE_SPEED = 8
const BALL_SPEED = 6

interface Paddle {
  x: number
  y: number
  width: number
  height: number
  dy: number
}

interface Ball {
  x: number
  y: number
  dx: number
  dy: number
  size: number
}

export default function PingPongGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameStarted, setGameStarted] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const gameLoopRef = useRef<number>()
  const keysPressed = useRef<Set<string>>(new Set())
  const startTimeRef = useRef<number>(0)
  const lastScoreUpdateRef = useRef<number>(0)

  const playerPaddleRef = useRef<Paddle>({
    x: 30,
    y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    dy: 0,
  })

  const botPaddleRef = useRef<Paddle>({
    x: CANVAS_WIDTH - 30 - PADDLE_WIDTH,
    y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    dy: 0,
  })

  const ballRef = useRef<Ball>({
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    dx: BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
    dy: BALL_SPEED * (Math.random() * 0.5 + 0.5) * (Math.random() > 0.5 ? 1 : -1),
    size: BALL_SIZE,
  })

  useEffect(() => {
    const storedHighScore = localStorage.getItem('pingPongHighScore')
    if (storedHighScore) {
      setHighScore(parseInt(storedHighScore, 10))
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
      }
      keysPressed.current.add(e.key)
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const resetGame = () => {
    playerPaddleRef.current = {
      x: 30,
      y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      dy: 0,
    }

    botPaddleRef.current = {
      x: CANVAS_WIDTH - 30 - PADDLE_WIDTH,
      y: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      dy: 0,
    }

    ballRef.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      dx: BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
      dy: BALL_SPEED * (Math.random() * 0.5 + 0.5) * (Math.random() > 0.5 ? 1 : -1),
      size: BALL_SIZE,
    }

    setScore(0)
    setGameOver(false)
    startTimeRef.current = Date.now()
    lastScoreUpdateRef.current = Date.now()
  }

  const startGame = () => {
    resetGame()
    setGameStarted(true)
    startTimeRef.current = Date.now()
    lastScoreUpdateRef.current = Date.now()
  }

  const updatePlayerPaddle = () => {
    const paddle = playerPaddleRef.current

    if (keysPressed.current.has('ArrowUp')) {
      paddle.y = Math.max(0, paddle.y - PADDLE_SPEED)
    }
    if (keysPressed.current.has('ArrowDown')) {
      paddle.y = Math.min(CANVAS_HEIGHT - paddle.height, paddle.y + PADDLE_SPEED)
    }
  }

  const updateBotPaddle = () => {
    const paddle = botPaddleRef.current
    const ball = ballRef.current

    const paddleCenter = paddle.y + paddle.height / 2
    const ballCenter = ball.y

    const diff = ballCenter - paddleCenter

    if (Math.abs(diff) > 10) {
      if (diff > 0) {
        paddle.y = Math.min(CANVAS_HEIGHT - paddle.height, paddle.y + PADDLE_SPEED * 0.85)
      } else {
        paddle.y = Math.max(0, paddle.y - PADDLE_SPEED * 0.85)
      }
    }
  }

  const updateBall = () => {
    const ball = ballRef.current
    const playerPaddle = playerPaddleRef.current
    const botPaddle = botPaddleRef.current

    ball.x += ball.dx
    ball.y += ball.dy

    if (ball.y <= 0 || ball.y + ball.size >= CANVAS_HEIGHT) {
      ball.dy *= -1
    }

    if (
      ball.x <= playerPaddle.x + playerPaddle.width &&
      ball.x + ball.size >= playerPaddle.x &&
      ball.y + ball.size >= playerPaddle.y &&
      ball.y <= playerPaddle.y + playerPaddle.height
    ) {
      ball.dx = Math.abs(ball.dx)
      const relativeIntersectY = (playerPaddle.y + playerPaddle.height / 2) - ball.y
      const normalizedRelativeIntersectionY = relativeIntersectY / (playerPaddle.height / 2)
      ball.dy = -normalizedRelativeIntersectionY * BALL_SPEED * 0.8
    }

    if (
      ball.x + ball.size >= botPaddle.x &&
      ball.x <= botPaddle.x + botPaddle.width &&
      ball.y + ball.size >= botPaddle.y &&
      ball.y <= botPaddle.y + botPaddle.height
    ) {
      ball.dx = -Math.abs(ball.dx)
      const relativeIntersectY = (botPaddle.y + botPaddle.height / 2) - ball.y
      const normalizedRelativeIntersectionY = relativeIntersectY / (botPaddle.height / 2)
      ball.dy = -normalizedRelativeIntersectionY * BALL_SPEED * 0.8
    }

    if (ball.x < 0 || ball.x > CANVAS_WIDTH) {
      endGame()
    }
  }

  const updateScore = () => {
    const now = Date.now()
    if (now - lastScoreUpdateRef.current >= 1000) {
      setScore(prev => prev + 1)
      lastScoreUpdateRef.current = now
    }
  }

  const endGame = () => {
    setGameOver(true)
    setGameStarted(false)

    if (score > highScore) {
      setHighScore(score)
      localStorage.setItem('pingPongHighScore', score.toString())
    }

    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current)
    }
  }

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#1a3a2e'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    ctx.strokeStyle = '#4a7c59'
    ctx.lineWidth = 2
    ctx.setLineDash([10, 10])
    ctx.beginPath()
    ctx.moveTo(CANVAS_WIDTH / 2, 0)
    ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT)
    ctx.stroke()
    ctx.setLineDash([])

    const gradient1 = ctx.createLinearGradient(
      playerPaddleRef.current.x,
      0,
      playerPaddleRef.current.x + playerPaddleRef.current.width,
      0
    )
    gradient1.addColorStop(0, '#5a9a6f')
    gradient1.addColorStop(1, '#4a8a5f')
    ctx.fillStyle = gradient1
    ctx.fillRect(
      playerPaddleRef.current.x,
      playerPaddleRef.current.y,
      playerPaddleRef.current.width,
      playerPaddleRef.current.height
    )
    ctx.strokeStyle = '#6faa84'
    ctx.lineWidth = 2
    ctx.strokeRect(
      playerPaddleRef.current.x,
      playerPaddleRef.current.y,
      playerPaddleRef.current.width,
      playerPaddleRef.current.height
    )

    const gradient2 = ctx.createLinearGradient(
      botPaddleRef.current.x,
      0,
      botPaddleRef.current.x + botPaddleRef.current.width,
      0
    )
    gradient2.addColorStop(0, '#5a9a6f')
    gradient2.addColorStop(1, '#4a8a5f')
    ctx.fillStyle = gradient2
    ctx.fillRect(
      botPaddleRef.current.x,
      botPaddleRef.current.y,
      botPaddleRef.current.width,
      botPaddleRef.current.height
    )
    ctx.strokeStyle = '#6faa84'
    ctx.lineWidth = 2
    ctx.strokeRect(
      botPaddleRef.current.x,
      botPaddleRef.current.y,
      botPaddleRef.current.width,
      botPaddleRef.current.height
    )

    ctx.shadowBlur = 15
    ctx.shadowColor = '#7fba94'
    ctx.fillStyle = '#8fca9f'
    ctx.beginPath()
    ctx.arc(
      ballRef.current.x + ballRef.current.size / 2,
      ballRef.current.y + ballRef.current.size / 2,
      ballRef.current.size / 2,
      0,
      Math.PI * 2
    )
    ctx.fill()
    ctx.shadowBlur = 0
  }

  const gameLoop = () => {
    if (!gameStarted) return

    updatePlayerPaddle()
    updateBotPaddle()
    updateBall()
    updateScore()
    draw()

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }

  useEffect(() => {
    if (gameStarted) {
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameStarted])

  useEffect(() => {
    draw()
  }, [])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 gap-8">
      <div className="text-center space-y-2">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-[#5a9a6f] to-[#8fca9f] bg-clip-text text-transparent">
          Moss Pong
        </h1>
        <p className="text-muted-foreground">Use Arrow Keys to move your paddle</p>
      </div>

      <div className="flex gap-8 items-start">
        <Card className="w-[250px]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Current Score</p>
                <p className="text-4xl font-bold text-primary">{score}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">High Score</p>
                <p className="text-2xl font-semibold text-accent">{highScore}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-6">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="border-2 border-primary rounded-lg shadow-2xl"
            />
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-lg backdrop-blur-sm">
                <Button size="lg" onClick={startGame} className="gap-2">
                  <Play className="w-5 h-5" />
                  Start Game
                </Button>
              </div>
            )}
            {gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/90 rounded-lg backdrop-blur-sm">
                <Card className="w-[400px]">
                  <CardHeader>
                    <CardTitle className="text-center">Game Over!</CardTitle>
                    <CardDescription className="text-center">
                      {score > highScore ? 'New High Score!' : 'Try again to beat your high score!'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">Final Score</p>
                      <p className="text-5xl font-bold text-primary">{score}</p>
                    </div>
                    <Button size="lg" onClick={startGame} className="w-full gap-2">
                      <RotateCcw className="w-5 h-5" />
                      Play Again
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="w-full max-w-[1100px]">
        <CardHeader>
          <CardTitle>How to Play</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Use <kbd className="px-2 py-1 bg-muted rounded">↑</kbd> and <kbd className="px-2 py-1 bg-muted rounded">↓</kbd> arrow keys to move your paddle (left side)</li>
            <li>• Keep the ball in play to earn points - you get 1 point for every second the ball stays active</li>
            <li>• The bot controls the right paddle and will try to beat you</li>
            <li>• If the ball passes your paddle or the bot's paddle, the game ends</li>
            <li>• Try to beat your high score!</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
