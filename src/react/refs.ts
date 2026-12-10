import type { Ref, RefCallback } from "react";

/**
 * Share one React ref between the emitter and the caller. Passing the caller's
 * ref directly would leave the emitter without a target. The emitter only
 * accepts DOM elements (checked in the node's own window), but the caller still
 * receives whatever the component exposes, including an imperative handle.
 *
 * Returning a React 19 ref cleanup makes us responsible for detaching both
 * refs. Run the caller's cleanup if it provided one; otherwise clear its ref.
 */
export function attachTargetRef(
  node: unknown,
  targetRef: RefCallback<Element>,
  forwardedRef?: Ref<unknown>,
): () => void {
  const DOMElement = (node as Element | null)?.ownerDocument?.defaultView
    ?.Element;
  targetRef(DOMElement && node instanceof DOMElement ? node : null);

  const cleanup =
    typeof forwardedRef === "function" ? forwardedRef(node) : undefined;
  if (forwardedRef && typeof forwardedRef !== "function")
    forwardedRef.current = node;

  return () => {
    targetRef(null);
    if (typeof cleanup === "function") cleanup();
    else if (typeof forwardedRef === "function") forwardedRef(null);
    else if (forwardedRef) forwardedRef.current = null;
  };
}
