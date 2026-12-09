import { createElement, createRef, type RefCallback } from "react";
import Emitter, { type BarfyStarsOptions } from "wtc-barfystars";
import { BarfyStars, useBarfyStars } from "wtc-barfystars/react";

const options: BarfyStarsOptions = { action: "click", numParticles: 30 };
new Emitter(document.createElement("button"), options).destroy();

BarfyStars({
  as: "button",
  type: "submit",
  ref: createRef<HTMLButtonElement>(),
  onClick: (event) => { event.currentTarget.disabled = true; },
  options,
});
BarfyStars({ as: "a", href: "/celebrate", ref: createRef<HTMLAnchorElement>() });
createElement(BarfyStars, { as: "button" });

const hook = useBarfyStars<HTMLButtonElement>();
const ref: RefCallback<HTMLButtonElement> = hook.ref;
ref(document.createElement("button"));
hook.barf();

// @ts-expect-error Button props must not accept anchor attributes.
BarfyStars({ as: "button", href: "/celebrate" });
// @ts-expect-error The ref must match the selected element.
BarfyStars({ as: "button", ref: createRef<HTMLAnchorElement>() });
// @ts-expect-error Void elements cannot contain the particle layer.
BarfyStars({ as: "input" });
