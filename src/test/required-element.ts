export function requiredElement<T extends Element>(element: T | null): T {
  if (!element) {
    throw new Error("Expected element was not rendered.");
  }

  return element;
}

interface ElementConstructor<T extends Element> {
  new (): T;
}

export function requiredElementOfType<T extends Element>(node: Node | null, elementType: ElementConstructor<T>): T {
  if (!(node instanceof elementType)) {
    throw new Error("Expected element type was not rendered.");
  }

  return node;
}
