import Emitter from "../wtc-barfystars.js";
import styles from "../wtc-barfystars.module.css";

/**
 * Find the dialog that should host the particle layer. A native modal and its
 * backdrop paint in the browser's top layer, above every ordinary page element.
 * Appending to the end of `body` (even with a high `z-index`) cannot put
 * particles above the modal, so the layer needs to render with the dialog.
 */
function findModal(element: Element): HTMLDialogElement | null {
  const supportsModal =
    element.ownerDocument.defaultView?.CSS?.supports("selector(:modal)");
  const selector = supportsModal ? "dialog:modal" : "dialog[open]";
  for (let node: Element | null = element; node;) {
    const dialog = node.closest<HTMLDialogElement>(selector);
    if (dialog) return dialog;
    const root = node.getRootNode();
    node = "host" in root ? (root as ShadowRoot).host : null;
  }
  return null;
}

export class OverlayEmitter extends Emitter<Element> {
  declare particleContainer: HTMLSpanElement;
  private modal: HTMLDialogElement | null = null;

  constructor(element: Element) {
    const layer = element.ownerDocument.createElement("span");
    layer.setAttribute("aria-hidden", "true");
    layer.className = `${styles.layer} ${styles.overlay}`;
    super(
      element,
      { action: false, particleContainer: layer },
      { readDataConfig: false },
    );
  }

  private readonly onDialogToggle = (event: ToggleEvent) => {
    if (
      event.target === this.modal &&
      event.newState === "closed" &&
      this.particleContainer.matches(":popover-open")
    ) {
      this.particleContainer.hidePopover();
    }
  };

  private watchModal(modal: HTMLDialogElement | null) {
    if (this.modal === modal) return;
    this.modal?.removeEventListener("beforetoggle", this.onDialogToggle);
    this.modal = modal;
    this.modal?.addEventListener("beforetoggle", this.onDialogToggle);
  }

  destroy() {
    this.watchModal(null);
    super.destroy();
    this.particleContainer.remove();
  }

  run() {
    const layer = this.particleContainer;
    const modal = findModal(this.element);
    const parent = modal ?? this.element.ownerDocument.body;
    if (parent && layer.parentNode !== parent) parent.append(layer);

    const popoverModal = typeof layer.showPopover === "function" ? modal : null;
    this.watchModal(popoverModal);
    if (popoverModal) {
      // A popover inherits the dialog's top-layer ordering without a transformed
      // dialog becoming the containing block for its fixed coordinates.
      if (layer.popover !== "manual") layer.popover = "manual";
      if (layer.isConnected && !layer.matches(":popover-open"))
        layer.showPopover();
    } else if (layer.hasAttribute("popover")) {
      layer.removeAttribute("popover");
    }

    const { left, top, width, height } = this.element.getBoundingClientRect();
    Object.assign(layer.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    super.run();
  }
}
