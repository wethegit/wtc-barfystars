import Emitter = require("wtc-barfystars");
import ReactAPI = require("wtc-barfystars/react");
import React = require("react");

new Emitter.default(document.createElement("button"), { action: "click" }).destroy();
ReactAPI.BarfyStars({
  as: "button",
  ref: React.createRef<HTMLButtonElement>(),
  onClick: (event) => { event.currentTarget.disabled = true; },
});
ReactAPI.BarfyStars({ as: "a", href: "/celebrate" });

// @ts-expect-error Button props must not accept anchor attributes.
ReactAPI.BarfyStars({ as: "button", href: "/celebrate" });
