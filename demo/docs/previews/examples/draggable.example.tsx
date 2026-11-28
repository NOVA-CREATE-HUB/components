import { Draggable, DraggableHandle } from "@nova-create-hub/components";

export function DraggableHandleExample() {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 360,
        height: 240,
        border: "1px dashed var(--nova-border)",
        borderRadius: "var(--nova-radius-base)",
        background: "var(--nova-surface-subtle)",
        overflow: "hidden",
      }}
    >
      <Draggable defaultPosition={{ x: 24, y: 24 }} bounds="parent">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 8,
            padding: 12,
            border: "1px solid var(--nova-border)",
            borderRadius: "var(--nova-radius-base)",
            background: "var(--nova-bg)",
            boxShadow: "0 1px 2px color-mix(in srgb, var(--nova-text) 8%, transparent)",
            maxWidth: 220,
          }}
        >
          <DraggableHandle aria-label="Drag card" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Draggable card</div>
            <div style={{ fontSize: 13, color: "var(--nova-text-secondary)" }}>
              Drag the handle to reposition within the canvas.
            </div>
          </div>
        </div>
      </Draggable>
    </div>
  );
}
