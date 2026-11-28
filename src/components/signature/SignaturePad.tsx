import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import type {
  SignatureCapture,
  SignaturePadProps,
  SignaturePoint,
} from "../../types/signature";
import { cn } from "../../utils/cn";
import { Button } from "../button/Button";
import { DEFAULT_SIGNATURE_STROKE_WIDTH, roundPoint, signatureToSvg } from "./signatureData";
import "./styles/signature.css";

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: readonly SignaturePoint[],
  penWidth: number,
) {
  const [first, ...rest] = stroke;

  if (!first) return;
  ctx.beginPath();

  if (rest.length === 0) {
    ctx.arc(first[0], first[1], penWidth / 2, 0, Math.PI * 2);
    ctx.fill();

    return;
  }

  ctx.moveTo(first[0], first[1]);

  for (const [x, y] of rest) ctx.lineTo(x, y);
  ctx.stroke();
}

function encodePng(canvas: HTMLCanvasElement): string | null {
  try {
    return canvas.toDataURL("image/png");
  } catch (error) {
    // A tainted or unsupported canvas cannot be encoded; the JSON and SVG still stand.
    console.warn("SignaturePad: the drawing could not be encoded as PNG.", error);

    return null;
  }
}

/**
 * A surface the signer draws on with a mouse, finger or stylus. Each finished
 * stroke reports the whole drawing as JSON, SVG and PNG. No capture library:
 * a signature is a legal act and the code that records it stays in reach.
 */
export const SignaturePad = /* @__PURE__ */ forwardRef<HTMLDivElement, SignaturePadProps>(
  function SignaturePad(
    {
      onChange,
      height = 180,
      penColor = "currentColor",
      penWidth = DEFAULT_SIGNATURE_STROKE_WIDTH,
      placeholder = "Draw the signature here",
      clearLabel = "Clear",
      "aria-label": ariaLabel = "Signature pad",
      disabled = false,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const strokes = useRef<SignaturePoint[][]>([]);
    const active = useRef<SignaturePoint[] | null>(null);
    const [hasInk, setHasInk] = useState(false);

    const prepare = useCallback(
      (ctx: CanvasRenderingContext2D) => {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = penWidth;
        const ink = penColor === "currentColor" ? getComputedStyle(ctx.canvas).color : penColor;

        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
      },
      [penColor, penWidth],
    );

    // Size the backing store to the CSS box times the pixel ratio so the ink is
    // crisp, and redraw what is already there whenever the box changes.
    useEffect(() => {
      const canvas = canvasRef.current;

      if (!canvas) return undefined;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * ratio));
        canvas.height = Math.max(1, Math.floor(rect.height * ratio));
        const ctx = canvas.getContext("2d");

        if (!ctx) return;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        prepare(ctx);

        for (const stroke of strokes.current) drawStroke(ctx, stroke, penWidth);
      };

      resize();
      window.addEventListener("resize", resize);

      // A theme change can arrive as a colour transition (reduced motion still runs one for 0.01ms), so the ink is read once it has settled.
      let frame = 0;

      const afterTheme = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(resize);
      };

      const theme = new MutationObserver(afterTheme);

      for (let ancestor = canvas.parentElement; ancestor; ancestor = ancestor.parentElement) {
        theme.observe(ancestor, { attributes: true });
      }

      canvas.addEventListener("transitionend", resize);

      return () => {
        window.removeEventListener("resize", resize);
        canvas.removeEventListener("transitionend", resize);
        cancelAnimationFrame(frame);
        theme.disconnect();
      };
    }, [prepare, penWidth]);

    const pointFrom = (event: PointerEvent<HTMLCanvasElement>): SignaturePoint => {
      const rect = event.currentTarget.getBoundingClientRect();

      return roundPoint(event.clientX - rect.left, event.clientY - rect.top);
    };

    const capture = (): SignatureCapture | null => {
      const canvas = canvasRef.current;

      if (!canvas || strokes.current.length === 0) return null;
      const rect = canvas.getBoundingClientRect();

      const data = {
        version: 1 as const,
        width: Math.round(rect.width) || canvas.width,
        height: Math.round(rect.height) || height,
        strokes: strokes.current.map((stroke) => [...stroke]),
        capturedAt: new Date().toISOString(),
      };

      return {
        data,
        svg: signatureToSvg(data, { color: canvas.getContext("2d")?.strokeStyle.toString(), strokeWidth: penWidth }),
        png: encodePng(canvas),
      };
    };

    const start = (event: PointerEvent<HTMLCanvasElement>) => {
      if (disabled || event.button > 0) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const point = pointFrom(event);
      active.current = [point];
      strokes.current.push(active.current);
      const ctx = canvasRef.current?.getContext("2d");

      if (ctx) drawStroke(ctx, [point], penWidth);

      if (!hasInk) setHasInk(true);
    };

    const move = (event: PointerEvent<HTMLCanvasElement>) => {
      const stroke = active.current;

      if (!stroke) return;
      const from = stroke[stroke.length - 1];
      const to = pointFrom(event);
      stroke.push(to);
      const ctx = canvasRef.current?.getContext("2d");

      if (ctx && from) drawStroke(ctx, [from, to], penWidth);
    };

    const end = () => {
      if (!active.current) return;
      active.current = null;
      onChange(capture());
    };

    const clear = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      strokes.current = [];
      active.current = null;
      setHasInk(false);
      onChange(null);
    };

    return (
      <div
        ref={ref}
        className={cn(
          "nova-signature-pad",
          disabled && "nova-signature-pad--disabled",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <div className={cn("nova-signature-pad__surface", classNames?.surface)}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={ariaLabel}
            aria-disabled={disabled || undefined}
            style={{ height }}
            className={cn("nova-signature-pad__canvas", classNames?.canvas)}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerLeave={end}
            onPointerCancel={end}
          />
          {hasInk ? null : (
            <span
              className={cn("nova-signature-pad__placeholder", classNames?.placeholder)}
              aria-hidden="true"
            >
              {placeholder}
            </span>
          )}
          <span
            className={cn("nova-signature-pad__baseline", classNames?.baseline)}
            aria-hidden="true"
          />
        </div>
        <div className={cn("nova-signature-pad__footer", classNames?.footer)}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || !hasInk}
            onClick={clear}
          >
            {clearLabel}
          </Button>
        </div>
      </div>
    );
  },
);
