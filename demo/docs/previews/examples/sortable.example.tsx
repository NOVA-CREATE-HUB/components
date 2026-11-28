import { z } from "zod";
import { catalogValue } from "../../../../src/utils/catalogValue";
import { useState } from "react";
import {
  Sortable,
  SortableHandle,
  SortableItem,
  SortableList,
} from "@nova-create-hub/components";

const labels = {
  alpha: "Review submissions",
  beta: "Approve grades",
  gamma: "Publish results",
  delta: "Send notifications",
};

export function SortableExample() {
  const [items, setItems] = useState(["alpha", "beta", "gamma", "delta"]);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 360,
        padding: 12,
        border: "1px dashed var(--nova-border)",
        borderRadius: "var(--nova-radius-base)",
        background: "var(--nova-surface-subtle)",
      }}
    >
      <Sortable items={items} onReorder={(ids) => setItems(z.array(z.string()).parse(ids))}>
        <SortableList>
          {items.map((id) => (
            <SortableItem key={id} id={id}>
              <SortableHandle aria-label={`Reorder ${catalogValue(labels, id)}`} />
              <span style={{ fontSize: 14 }}>{catalogValue(labels, id)}</span>
            </SortableItem>
          ))}
        </SortableList>
      </Sortable>
    </div>
  );
}
