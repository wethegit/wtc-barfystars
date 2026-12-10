"use client";

import {
  createElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ElementType,
  type JSX,
  type ReactElement,
  type Ref,
  type RefCallback,
} from "react";
import Emitter, {
  type BarfyStarsOptions as EmitterOptions,
} from "../wtc-barfystars.js";
import { OverlayEmitter } from "./overlay-emitter.js";
import { attachTargetRef } from "./refs.js";

export type BarfyStarsOptions = Omit<EmitterOptions, "particleContainer">;
export type BarfyStarsTag = keyof JSX.IntrinsicElements;

type TargetProps<Props> = Props extends unknown
  ? Omit<Props, "as" | "options" | "enabled">
  : never;

export type BarfyStarsProps<T extends ElementType = "div"> = {
  as?: T;
  options?: BarfyStarsOptions;
  enabled?: boolean;
} & TargetProps<ComponentPropsWithRef<NoInfer<T>>>;

export interface UseBarfyStarsReturn<T extends Element = HTMLElement> {
  triggerRef: RefCallback<T>;
  containerRef: RefCallback<HTMLElement>;
  barf: () => void;
  element: T | null;
}

export function useBarfyStars<T extends Element = HTMLElement>(
  options: BarfyStarsOptions = {},
  enabled = true,
  overlay = false,
): UseBarfyStarsReturn<T> {
  const [element, triggerRef] = useState<T | null>(null);
  const [container, containerRef] = useState<HTMLElement | null>(null);
  const instance = useRef<Emitter<Element> | null>(null);
  const externalLayer = overlay ? null : container;

  // Disconnect before consumer layout effects (and before the next native event).
  useLayoutEffect(() => {
    if (!element || !enabled) return;
    let emitter: Emitter<Element>;
    if (overlay) {
      emitter = new OverlayEmitter(element);
    } else {
      if (!externalLayer || element.isSameNode(externalLayer)) return;
      emitter = new Emitter(
        element,
        { action: false, particleContainer: externalLayer },
        { readDataConfig: false },
      );
    }
    instance.current = emitter;
    return () => {
      instance.current = null;
      emitter.destroy();
    };
  }, [element, externalLayer, enabled, overlay]);

  useLayoutEffect(() => {
    instance.current?.updateOptions(options);
  });

  const barf = useCallback(() => instance.current?.barf(), []);
  return { triggerRef, containerRef, barf, element };
}

export function BarfyStars<T extends ElementType = "div">({
  as,
  options,
  enabled = true,
  ref: externalRef,
  ...props
}: BarfyStarsProps<T>): ReactElement {
  const Component: ElementType = as ?? "div";
  const forwardedRef = externalRef as Ref<unknown> | undefined;
  const { triggerRef } = useBarfyStars<Element>(options, enabled, true);
  const targetRef = useCallback(
    (node: unknown) => attachTargetRef(node, triggerRef, forwardedRef),
    [triggerRef, forwardedRef],
  );

  return createElement(Component, { ...props, ref: targetRef });
}
