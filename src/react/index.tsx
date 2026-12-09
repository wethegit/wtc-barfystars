"use client";

import {
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type JSX,
  type ReactElement,
  type RefCallback,
} from "react";
import Emitter, { type BarfyStarsOptions as EmitterOptions } from "../wtc-barfystars.js";

export type BarfyStarsOptions = Omit<EmitterOptions, "particleContainer">;
export type BarfyStarsTag = Exclude<
  keyof HTMLElementTagNameMap & keyof JSX.IntrinsicElements,
  "area" | "base" | "br" | "col" | "embed" | "hr" | "img" | "input" |
  "link" | "meta" | "param" | "source" | "track" | "wbr"
>;

export type BarfyStarsProps<T extends BarfyStarsTag = "div"> = {
  as?: T;
  options?: BarfyStarsOptions;
  enabled?: boolean;
} & Omit<ComponentPropsWithRef<NoInfer<T>>, "as" | "options" | "enabled">;

export function useBarfyStars<T extends HTMLElement = HTMLElement>(
  options: BarfyStarsOptions = {},
  enabled = true
): {
  ref: RefCallback<T>;
  containerRef: RefCallback<HTMLElement>;
  barf: () => void;
  element: T | null;
} {
  const [element, ref] = useState<T | null>(null);
  const [container, containerRef] = useState<HTMLElement | null>(null);
  const instance = useRef<Emitter | null>(null);
  const {
    action, momentum, gravity, friction, numParticles, numUniqueParticles,
    scaleInitial, scaleFactor, removeAt, additionalClasses, respondToResize,
    eventName,
  } = options;

  useEffect(() => {
    if (!element || !container || !enabled) return;
    const emitter = new Emitter(element, {
      action, momentum, gravity, friction, numParticles, numUniqueParticles,
      scaleInitial, scaleFactor, removeAt, additionalClasses, respondToResize,
      eventName, particleContainer: container,
    });
    instance.current = emitter;
    return () => {
      emitter.destroy();
      instance.current = null;
    };
  }, [
    element, container, enabled, action, momentum, gravity, friction,
    numParticles, numUniqueParticles, scaleInitial, scaleFactor, removeAt,
    additionalClasses, respondToResize, eventName,
  ]);

  const barf = useCallback(() => instance.current?.barf(), []);
  return { ref, containerRef, barf, element };
}

export const BarfyStars = forwardRef<HTMLElement, BarfyStarsProps<BarfyStarsTag>>(function BarfyStars(
  { as: Component = "div", options, enabled = true, children, className, ...props },
  forwardedRef
) {
  const { ref, containerRef } = useBarfyStars(options, enabled);
  const targetRef = useCallback((node: HTMLElement | null) => {
    ref(node);
    const cleanup = typeof forwardedRef === "function" ?
      (forwardedRef as RefCallback<HTMLElement>)(node) : undefined;
    if (forwardedRef && typeof forwardedRef !== "function") forwardedRef.current = node;
    return () => {
      ref(null);
      if (typeof cleanup === "function") cleanup();
      else if (typeof forwardedRef === "function") forwardedRef(null);
      else if (forwardedRef) forwardedRef.current = null;
    };
  }, [ref, forwardedRef]);

  return createElement(
    Component,
    {
      ...props,
      ref: targetRef,
      className: ["barfystars-target", className].filter(Boolean).join(" "),
    },
    children,
    createElement("span", {
      ref: containerRef,
      "aria-hidden": true,
      className: ["barfystars barfystars-layer", options?.additionalClasses].filter(Boolean).join(" "),
    })
  );
}) as <T extends BarfyStarsTag = "div">(props: BarfyStarsProps<T>) => ReactElement;

export default BarfyStars;
