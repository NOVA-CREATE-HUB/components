import { Card, CardHeader, CardTitle, CardActions } from "@nova-create-hub/components";

export function CardExample() {
  return (
    <div
      style={{
        background: "var(--nova-surface-subtle)",
        padding: 20,
        borderRadius: "var(--nova-radius-xl)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          maxWidth: 480,
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Profile summary</CardTitle>
            <CardActions>
              <button
                style={{
                  padding: "4px 12px",
                  fontSize: 12,
                  border: "1px solid var(--nova-border)",
                  borderRadius: "var(--nova-radius)",
                  background: "var(--nova-bg)",
                  cursor: "pointer",
                }}
              >
                Edit
              </button>
            </CardActions>
          </CardHeader>
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: "var(--nova-text-secondary)",
              lineHeight: 1.6,
            }}
          >
            Kwame Asante is an administrator with full system access.
          </p>
        </Card>
        <Card>
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: "var(--nova-text-secondary)",
              lineHeight: 1.6,
            }}
          >
            A card without a header, useful for wrapping standalone content like
            tables or text.
          </p>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: "var(--nova-text-secondary)",
              lineHeight: 1.6,
            }}
          >
            Header with title only, no actions. Use <code>className</code> for
            root overrides.
          </p>
        </Card>
      </div>
    </div>
  );
}
