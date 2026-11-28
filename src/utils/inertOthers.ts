const locks = new WeakMap<HTMLElement, { count: number; initiallyInert: boolean }>();

export function inertOthers(content: HTMLElement): () => void {
  const elements: HTMLElement[] = [];
  let branch: HTMLElement = content;

  while (branch.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (!(sibling instanceof HTMLElement) || sibling === branch) continue;

      if (sibling.hasAttribute("data-radix-focus-guard") || sibling.hasAttribute("aria-live")) continue;
      const lock = locks.get(sibling) ?? { count: 0, initiallyInert: sibling.inert };

      lock.count += 1;
      locks.set(sibling, lock);
      sibling.inert = true;
      elements.push(sibling);
    }

    branch = branch.parentElement;

    if (branch === content.ownerDocument.body) break;
  }

  return () => {
    for (const element of elements) {
      const lock = locks.get(element);

      if (!lock) continue;
      lock.count -= 1;

      if (lock.count === 0) {
        element.inert = lock.initiallyInert;
        locks.delete(element);
      }
    }
  };
}
