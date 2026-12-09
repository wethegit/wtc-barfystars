"use client";

import {
  createElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ElementType,
  type JSX,
  type ReactElement,
  type Ref,
  type RefCallback,
} from "react";
import Emitter, { type BarfyStarsOptions as EmitterOptions } from "../wtc-barfystars.js";
import styles from "../wtc-barfystars.module.css";

export type BarfyStarsOptions = Omit<EmitterOptions, "particleContainer">;
export type BarfyStarsTag = keyof JSX.IntrinsicElements;

export type BarfyStarsProps<T extends ElementType = "div"> = {
  as?: T;
  options?: BarfyStarsOptions;
  enabled?: boolean;
} & Omit<ComponentPropsWithRef<NoInfer<T>>, "as" | "options" | "enabled" | "dangerouslySetInnerHTML">;

export interface UseBarfyStarsReturn<T extends HTMLElement = HTMLElement> {
  ref: RefCallback<T>;
  containerRef: RefCallback<HTMLElement>;
  barf: () => void;
  element: T | null;
}

export function useBarfyStars<T extends HTMLElement = HTMLElement>(
  options: BarfyStarsOptions = {},
  enabled = true
): UseBarfyStarsReturn<T> {
  return useEmitter<T>(options, enabled, false);
}

class OverlayEmitter extends Emitter<Element> {
  declare particleContainer: HTMLElement;

  constructor(element: Element, options: EmitterOptions & { particleContainer: HTMLElement }) {
    super(element, options);
  }

  run() {
    const { left, top, width, height } = this.element.getBoundingClientRect();
    Object.assign(this.particleContainer.style, {
      left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
    });
    super.run();
  }
}

function useEmitter<T extends Element>(
  options: BarfyStarsOptions = {},
  enabled: boolean,
  overlay: boolean
) {
  const [element, ref] = useState<T | null>(null);
  const [container, containerRef] = useState<HTMLElement | null>(null);
  const instance = useRef<Emitter<Element> | null>(null);
  const {
    action, momentum, gravity, friction, numParticles, numUniqueParticles,
    scaleInitial, scaleFactor, removeAt, additionalClasses, respondToResize,
    eventName,
  } = options;

  useEffect(() => {
    if (!element || !enabled) return;
    const layer = overlay ? element.ownerDocument.createElement("span") : container;
    if (!layer) return;
    if (overlay) {
      layer.setAttribute("aria-hidden", "true");
      layer.className = ["barfystars barfystars-layer barfystars-overlay", styles.overlay, additionalClasses]
        .filter(Boolean).join(" ");
      element.ownerDocument.body?.append(layer);
    }
    const Controller = overlay ? OverlayEmitter : Emitter;
    const emitter = new Controller(element, {
      action, momentum, gravity, friction, numParticles, numUniqueParticles,
      scaleInitial, scaleFactor, removeAt, additionalClasses, respondToResize,
      eventName, particleContainer: layer,
    });
    instance.current = emitter;
    return () => {
      emitter.destroy();
      if (overlay) layer.remove();
      instance.current = null;
    };
  }, [
    element, container, enabled, overlay, action, momentum, gravity, friction,
    numParticles, numUniqueParticles, scaleInitial, scaleFactor, removeAt,
    additionalClasses, respondToResize, eventName,
  ]);

  const barf = useCallback(() => instance.current?.barf(), []);
  return { ref, containerRef, barf, element };
}

export function BarfyStars<T extends ElementType = "div">(
  { as, options, enabled = true, ref: externalRef, ...props }: BarfyStarsProps<T>
): ReactElement {
  const Component: ElementType = as ?? "div";
  const forwardedRef = externalRef as Ref<unknown> | undefined;
  const { ref } = useEmitter<Element>(options, enabled, true);
  const targetRef = useCallback((node: unknown) => {
    const DOMElement = (node as Element | null)?.ownerDocument?.defaultView?.Element;
    ref(DOMElement && node instanceof DOMElement ? node : null);
    const cleanup = typeof forwardedRef === "function" ?
      forwardedRef(node) : undefined;
    if (forwardedRef && typeof forwardedRef !== "function") forwardedRef.current = node;
    return () => {
      ref(null);
      if (typeof cleanup === "function") cleanup();
      else if (typeof forwardedRef === "function") forwardedRef(null);
      else if (forwardedRef) forwardedRef.current = null;
    };
  }, [ref, forwardedRef]);

  return createElement(Component, { ...props, ref: targetRef });
}

export default BarfyStars;
