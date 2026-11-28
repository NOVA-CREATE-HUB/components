/**
 * Spread onto the element a component animates (its root, or its portalled
 * panel) when the consumer passes `noAnimate`. The theme turns every animation
 * and transition off on that element and everything inside it.
 */
export function noAnimateProps(noAnimate: boolean | undefined) {
  return noAnimate ? { "data-nova-no-animate": "" } : undefined;
}
