import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";

export type DrawingCanvasHandle = {
  getImage: () => string;
  clear: () => void;
};

type Props = {
  disabled: boolean;
  color: string;
  isEraser: boolean;
  size: number;
  onDrawEnd: (image: string) => void;
};

const PAPER_COLOR = "#E7D9BD";

const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { disabled, color, isEraser, size, onDrawEnd },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  useImperativeHandle(
    ref,
    () => ({
      getImage: () => canvasRef.current?.toDataURL("image/jpeg", 0.65) ?? "",
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = PAPER_COLOR;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        onDrawEnd(canvas.toDataURL("image/jpeg", 0.65));
      },
    }),
    [onDrawEnd]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = 400;
    canvas.height = 500;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = PAPER_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // جلوگیری از scroll صفحه هنگام کشیدن روی canvas (مخصوص موبایل)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preventScroll = (e: TouchEvent) => {
      if (!disabled) e.preventDefault();
    };

    canvas.addEventListener("touchstart", preventScroll, { passive: false });
    canvas.addEventListener("touchmove", preventScroll, { passive: false });

    return () => {
      canvas.removeEventListener("touchstart", preventScroll);
      canvas.removeEventListener("touchmove", preventScroll);
    };
  }, [disabled]);

  const getCoordinates = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const startDrawing = (e: React.PointerEvent) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.PointerEvent) => {
    if (!isDrawingRef.current || disabled) return;
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.lineTo(x, y);
    if (isEraser) {
      ctx.strokeStyle = PAPER_COLOR;
      ctx.lineWidth = Math.max(size * 4, 20);
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
    }
    ctx.stroke();
  };

  const stopDrawing = (e: React.PointerEvent) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    onDrawEnd(canvasRef.current!.toDataURL("image/jpeg", 0.65));
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={startDrawing}
      onPointerMove={draw}
      onPointerUp={stopDrawing}
      onPointerCancel={stopDrawing}
      onContextMenu={(e) => e.preventDefault()}
      className="w-full h-full touch-none cursor-crosshair rounded-xl"
      style={{ opacity: disabled ? 0.95 : 1, touchAction: "none", WebkitUserSelect: "none", userSelect: "none" }}
    />
  );
});

export default DrawingCanvas;
