import { useCallback, useEffect, useRef } from "react";

interface AnimatedVisualizerProps {
  audioRef: React.RefObject<HTMLAudioElement>;
  isPlaying: boolean;
  width?: number;
  height?: number;
  barCount?: number;
  barColor?: string;
  dotColor?: string;
}

export const AnimatedVisualizer = ({
  audioRef,
  isPlaying,
  width = 600,
  height = 120,
  barCount = 20,
  barColor = "#1890ff",
  dotColor = "#1890ff",
}: AnimatedVisualizerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const audioContextRef = useRef<AudioContext>();
  const analyzerRef = useRef<AnalyserNode>();
  const dataArrayRef = useRef<Uint8Array>();
  const sourceRef = useRef<MediaElementAudioSourceNode>();

  const setupAudioContext = useCallback(() => {
    if (!audioRef.current || audioContextRef.current) return;

    try {
      const audioContext = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
      const analyzer = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(audioRef.current);

      // Connect audio source to analyzer and destination
      source.connect(analyzer);
      analyzer.connect(audioContext.destination);

      // Configure analyzer
      analyzer.fftSize = 256;
      const bufferLength = analyzer.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      audioContextRef.current = audioContext;
      analyzerRef.current = analyzer;
      dataArrayRef.current = dataArray;
      sourceRef.current = source;
    } catch (error) {
      console.error("Error setting up audio context:", error);
    }
  }, [audioRef]);

  const drawDots = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = dotColor;
    const dotCount = 9; // Match the bar count
    const dotRadius = 4;
    const dotSpacing = 12;
    const totalDotsWidth = dotSpacing * (dotCount - 1);
    const startX = (width - totalDotsWidth) / 2;
    const centerY = height / 2;

    // Animated dots with wave effect
    const time = Date.now() * 0.002; // Slower animation
    for (let i = 0; i < dotCount; i++) {
      const x = startX + i * dotSpacing;
      const offset = Math.sin(time + i * 0.8) * 4; // More wave effect
      ctx.beginPath();
      ctx.arc(x, centerY + offset, dotRadius, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  // Helper function for rounded rectangles
  const drawRoundedRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  };

  const drawBars = (
    ctx: CanvasRenderingContext2D,
    frequencyData: Uint8Array
  ) => {
    const barWidth = 8; // Fixed bar width like in the image
    const barSpacing = 12; // Space between bars
    const totalBarsWidth = (barWidth + barSpacing) * barCount - barSpacing;
    const startX = (width - totalBarsWidth) / 2; // Center the bars

    ctx.fillStyle = barColor;

    for (let i = 0; i < barCount; i++) {
      // Get frequency data for this bar
      const dataIndex = Math.floor((i / barCount) * (frequencyData.length / 4)); // Use lower frequencies
      let barHeight = (frequencyData[dataIndex] / 255) * (height * 0.8); // Max 80% of canvas height

      // Minimum and maximum bar height
      barHeight = Math.max(barHeight, height * 0.2); // Minimum 20% height
      barHeight = Math.min(barHeight, height * 0.9); // Maximum 90% height

      const x = startX + i * (barWidth + barSpacing);
      const y = (height - barHeight) / 2;

      // Draw rounded rectangle bars like in the image
      const radius = barWidth / 2;
      drawRoundedRect(ctx, x, y, barWidth, barHeight, radius);
    }
  };

  const startAnimation = useCallback(() => {
    if (animationRef.current) return;

    const animate = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (!canvas || !ctx) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      if (!isPlaying) {
        // Always show animated dots when not playing
        drawDots(ctx);
      } else {
        // Get frequency data if available
        if (analyzerRef.current && dataArrayRef.current) {
          analyzerRef.current.getByteFrequencyData(dataArrayRef.current);
          drawBars(ctx, dataArrayRef.current);
        } else {
          // Fallback to animated dots if audio context is not ready
          drawDots(ctx);
        }
      }

      // Continue animation
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();
  }, [isPlaying, width, height, barCount, barColor, dotColor]);

  const stopAnimation = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = undefined;
    }
  }, []);

  useEffect(() => {
    if (isPlaying) {
      setupAudioContext();
    }
  }, [isPlaying, setupAudioContext]);

  useEffect(() => {
    // Always start animation when component mounts or when dependencies change
    startAnimation();

    return () => {
      stopAnimation();
    };
  }, [startAnimation, stopAnimation]);

  useEffect(() => {
    return () => {
      // Cleanup audio context
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg"
      style={{ display: "block" }}
    />
  );
};
