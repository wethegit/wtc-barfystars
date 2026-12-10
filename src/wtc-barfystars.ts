import { vector, type Vector } from "./dependencies.js";
import { fpsMeasure } from "./measure-fps.js";
import styles from "./wtc-barfystars.module.css";

export const barfyStarsClasses = {
  target: styles.target,
  layer: styles.layer,
} as const;

export interface BarfyStarsOptions {
  action?: "hover" | "click" | "callback" | false;
  momentum?: number;
  gravity?: number;
  friction?: number;
  numParticles?: number;
  numUniqueParticles?: number;
  scaleInitial?: number;
  scaleFactor?: number;
  removeAt?: number;
  additionalClasses?: string;
  respondToResize?: boolean;
  eventName?: string;
  /** Render particles here without wrapping or modifying the target's styles. */
  particleContainer?: HTMLElement;
}

type LiveOptions = Omit<BarfyStarsOptions, "particleContainer">;

const ACTIONS = {
  HOVER: 0,
  CLICK: 1,
  CALLBACK: 2,
} as const;

let activeEmitters = 0;

/**
 * The Particle class is responsible for undertaking the calculations based on properties
 * provided by the Simulation class.
 *
 * @class Particle
 * @author Liam Egan <liam@wethecollective.com>
 * @version 0.1.0
 * @created July 4th, 2017
 */
class Particle {
  element: HTMLSpanElement;
  emitter: BarfyStars<Element>;
  momentum: Vector;
  position: Vector;
  scale: number;
  opacity: number;
  gravity: Vector;
  rotation: number;
  private _momentumfactor?: number;
  private _friction?: number;

  /**
   * Creates an instance of Particle.
   *
   * @constructor
   * @param {BarfyStars} emitter         The emitter class that provides the properties.
   * @memberOf Particle
   */
  constructor(emitter: BarfyStars<Element>) {
    this.emitter = emitter;
    this.element =
      emitter.particleContainer.ownerDocument.createElement("span");
    const variant = selectParticleVariant(emitter.numUniqueParticles);
    this.element.className = this.emitter.getParticleClasses(variant);
    this.element.dataset.barfystarsParticle = String(variant);

    let randomFactorX = Math.random();
    this.momentum = new vector(
      this.momentumfactor * -1 + randomFactorX * (this.momentumfactor * 2),
      this.momentumfactor * -1 +
        Math.random() * (this.momentumfactor * (-1 - this.gravityFactor)),
    );
    this.position = this.momentum.multiplyScalarNew(10);
    this.position.y = 0;
    this.position.add(new vector(0, 0));
    this.position = new vector(0, 0);

    this.scale = this.scaleInitial + Math.random() * this.scaleFactor;
    this.opacity = 1;
    this.gravity = new vector(0, this.gravityFactor);
    this.rotation = this.momentum.x;

    this.run();
  }

  /**
   * Runs the simulation for the particle.
   *
   * @memberOf Particle
   */
  run() {
    let pos = this.position.clone();

    this.momentum.scale(this.friction).add(this.gravity);
    pos.add(this.momentum);
    this.rotation += this.momentum.x;
    this.scale *= this.friction - 0.04;
    this.opacity *= this.friction + 0.01;
    this.position = pos;

    this.element.style.transform = `translate(${this.position.x}px, ${this.position.y}px) scale(${this.scale}) rotate(${this.rotation}deg)`;
    this.element.style.opacity = String(this.opacity);

    if (this.scale < this.removeAt || fpsMeasure.average60 < 5)
      this.emitter.removeParticle(this);
  }

  /**
   * Getters and setters
   */

  /**
   * (getter/setter) The momentum factor for the particle.
   * If not provided, tries to find the value on the emitter.
   *
   * @memberOf Particle
   * @default 5.0
   */
  set momentumfactor(value: number | undefined) {
    if (!isNaN(value as number)) this._momentumfactor = value;
  }

  get momentumfactor(): number {
    return this._momentumfactor || this.emitter.momentum || 5.0;
  }

  /**
   * (getter/setter) The friction of the particle.
   *
   * @memberOf Particle
   * @default 0.999
   */
  set friction(value: number | undefined) {
    if (value && typeof value === "number") this._friction = value;
  }
  get friction(): number {
    return this._friction || this.emitter.friction || 0.999;
  }

  /**
   * (getter) The scaleInitial property is the initial scale of the particle.
   * This property is derived from the emitter.
   *
   * @readonly
   * @memberOf Particle
   * @default 0.5
   */
  get scaleInitial(): number {
    return this.emitter.scaleInitial || 0.5;
  }

  /**
   * (getter) scaleFactor is the amount of scaling that happens on the particle initially.
   * This property is derived from the emitter.
   *
   * @readonly
   * @memberOf Particle
   * @default 0.8
   */
  get scaleFactor(): number {
    return this.emitter.scaleFactor || 0.8;
  }

  /**
   * (getter) removeAt determines the point, in scale, at which the particle is removed.
   * This property is derived from the emitter.
   *
   * @readonly
   * @memberOf Particle
   * @default 0.05
   */
  get removeAt(): number {
    return this.emitter.removeAt || 0.05;
  }

  /**
   * (getter) the gravity determines the speed at which the particle falls.
   * This property is derived from the emitter.
   *
   * @readonly
   * @memberOf Particle
   * @default 0.05
   */
  get gravityFactor(): number {
    return this.emitter.gravity || 0.4;
  }
}

/**
 * BarfyStars
 * Turn any element into a particle system fountain.
 *
 * @param {DOMNode} element
 * @param {object} options
 * @param {string | boolean} options.action - 'hover', 'click', 'callback' or false. Default is 'hover'
 * @param {number} options.momentum - The initial momentum for the particles.
 * @param {number} options.gravity - The gravity to apply to the particles.
 * @param {number} options.friction - The friction to apply to the particles' momentum.
 * @param {number} options.numParticles - The number of particles to spawn.
 * @param {number} options.numUniqueParticles - Number of unique particles to use.
 * @param {number} options.scaleInitial - The initial scale of the particles
 * @param {number} options.scaleFactor - A multiplier used to reduce the scale of the particles over time.
 * @param {number} options.removeAt - The point, in scale, at which the particles need to be removed.
 * @param {string} options.additionalClasses - Additional classes to be provided to the containing element.
 * @param {boolean} options.respondToResize - Whether the element should respond to resize events. This should happen when the positioning of the anchor also changes in response to resize
 * @param {string} options.eventName - This indicates the event to custom listen to on the window that causes the stars to barf if the controller is set to action:callback
 * @param {HTMLElement} options.particleContainer - Mount particles here without wrapping or restyling the target.
 */
class BarfyStars<T extends Element = HTMLElement> {
  element: T;
  particleContainer: HTMLElement | T;
  private readonly view: Window | null;
  private readonly readDataConfig: boolean;
  private readonly classContainer: Element;
  private readonly addedClasses = new Set<string>();
  private readonly pendingRemovals = new Set<Particle>();
  private animationFrame?: number;
  private cssTimeout?: ReturnType<typeof setTimeout>;
  private removalTimeout?: ReturnType<typeof setTimeout>;
  private destroyed = false;
  private listeningForResize = false;
  private originalInlineStyle?: string | null;
  private originalStyle?: CSSStyleDeclaration;
  private readonly onResize = () => this.updateWrapperStyles();
  private readonly onBarf = () => this.barf();
  private readonly onFrame = () => {
    this.animationFrame = undefined;
    if (this.running) this.run();
  };
  private eventTarget?: Element | Window;
  private eventType?: string;
  private _configured?: boolean;
  private _working?: boolean;
  private _running?: boolean;
  private _wrapper: HTMLDivElement | null = null;
  private _particles?: Particle[];
  private _numUniqueParticles?: number;
  private _particleBaseClassName?: string;
  private _action?: number | false;
  private _wrapperClassname?: string;
  private _momentum?: number;
  private _gravity?: number;
  private _friction?: number;
  private _numParticles?: number;
  private _scaleInitial?: number;
  private _scaleFactor?: number;
  private _removeAt?: number;
  private _additionalClasses?: string;
  private _respondToResize?: boolean;
  private _eventName?: string;

  constructor(
    element: T,
    options?: BarfyStarsOptions,
    { readDataConfig = true }: { readDataConfig?: boolean } = {},
  ) {
    this.element = element;
    this.view = element.ownerDocument.defaultView;
    this.readDataConfig = readDataConfig;
    this.particleContainer = options?.particleContainer || element;

    if (this.particleContainer !== element) {
      this.classContainer = this.particleContainer;
    } else {
      this.originalInlineStyle = element.getAttribute("style");
      this.originalStyle = this.view?.getComputedStyle(element);
      this.classContainer = this.wrapper;
      element.parentNode!.insertBefore(this.classContainer, element);
      this.classContainer.appendChild(element);
    }

    this.applyOptions(options ?? {});
    this.updateWrapperStyles(false);
    this.working = true;
    this.configured = true;
    if (++activeEmitters === 1) fpsMeasure.start();
  }

  /** Replace the live options without remounting the emitter or clearing particles. */
  updateOptions(options: LiveOptions) {
    if (!this.destroyed) this.applyOptions(options);
  }

  private applyOptions(options: LiveOptions) {
    const dataConfig = this.getDataConfig();
    const option = <Key extends keyof LiveOptions>(
      key: Key,
    ): LiveOptions[Key] => {
      if (dataConfig && Object.prototype.hasOwnProperty.call(dataConfig, key)) {
        const value = dataConfig[key];
        if (typeof value !== "object" || value === null) return value;
      }
      return options[key];
    };

    this.action = option("action");
    this.momentum = numericOption(option("momentum"));
    this.gravity = numericOption(option("gravity"));
    this.friction = numericOption(option("friction"));
    this.numParticles = numericOption(option("numParticles"));
    this.numUniqueParticles = numericOption(option("numUniqueParticles"));
    this.scaleInitial = numericOption(option("scaleInitial"));
    this.scaleFactor = numericOption(option("scaleFactor"));
    this.removeAt = numericOption(option("removeAt"));
    const additionalClasses = option("additionalClasses");
    this.additionalClasses =
      typeof additionalClasses === "string" ? additionalClasses : undefined;
    const respondToResize: unknown = option("respondToResize");
    this.respondToResize =
      respondToResize !== false && respondToResize !== "false";
    const eventName = option("eventName");
    this.eventName = typeof eventName === "string" ? eventName : undefined;

    switch (this.action) {
      case false:
        this.setActionListener();
        break;
      case ACTIONS.CLICK:
        this.setActionListener(this.element, "click");
        break;
      case ACTIONS.CALLBACK:
        this.setActionListener(this.view ?? undefined, this.eventName);
        break;
      default:
        this.setActionListener(this.element, "pointerenter");
        break;
    }

    this.syncAdditionalClasses(this.additionalClasses);
    this.setResizeListener(
      this.respondToResize && this.classContainer === this._wrapper,
    );
  }

  private getDataConfig(): LiveOptions | undefined {
    if (!this.readDataConfig) return;
    const attribute = this.element.getAttribute("data-config");
    if (!attribute) return;
    try {
      const config: unknown = JSON.parse(attribute);
      if (config && typeof config === "object" && !Array.isArray(config)) {
        return config as LiveOptions;
      }
    } catch (error) {
      console.warn("Ignoring invalid BarfyStars data-config:", error);
    }
  }

  private setActionListener(target?: Element | Window, type?: string) {
    if (target === this.eventTarget && type === this.eventType) return;
    if (this.eventType)
      this.eventTarget?.removeEventListener(this.eventType, this.onBarf);
    if (type) target?.addEventListener(type, this.onBarf);
    this.eventTarget = target;
    this.eventType = type;
  }

  private setResizeListener(listen: boolean) {
    if (!this.view || listen === this.listeningForResize) return;
    if (listen) this.view.addEventListener("resize", this.onResize);
    else this.view.removeEventListener("resize", this.onResize);
    this.listeningForResize = listen;
  }

  private syncAdditionalClasses(className: string) {
    const desired = new Set(className.split(/\s+/).filter(Boolean));
    const { classList } = this.classContainer;
    for (const name of this.addedClasses) {
      if (!desired.has(name)) {
        classList.remove(name);
        this.addedClasses.delete(name);
      }
    }
    for (const name of desired) {
      if (!classList.contains(name)) {
        classList.add(name);
        this.addedClasses.add(name);
      }
    }
  }

  barf() {
    this.addParticles();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.working = false;
    this.running = false;
    if (--activeEmitters === 0) fpsMeasure.stop();
    clearTimeout(this.cssTimeout);
    clearTimeout(this.removalTimeout);
    this.pendingRemovals.clear();
    this.setResizeListener(false);
    this.setActionListener();
    this.syncAdditionalClasses("");
    this.particles.forEach((particle) => particle.element.remove());
    this.particles.length = 0;
    if (this._wrapper) {
      if (this.element.parentNode === this._wrapper) {
        this._wrapper.replaceWith(this.element);
      } else {
        this._wrapper.remove();
      }
      if (this.originalInlineStyle === null)
        this.element.removeAttribute("style");
      else if (this.originalInlineStyle !== undefined) {
        this.element.setAttribute("style", this.originalInlineStyle);
      }
      this._wrapper = null;
    }
  }

  /** Legacy alias for refreshing the standalone wrapper's layout. */
  ammendCSS(hasTimeout = true) {
    this.updateWrapperStyles(hasTimeout);
  }

  private updateWrapperStyles(hasTimeout = true) {
    const wrapper = this._wrapper;
    const originalStyle = this.originalStyle;
    if (
      this.destroyed ||
      !wrapper ||
      !originalStyle ||
      !("style" in this.element)
    )
      return;
    const targetStyle = (this.element as T & ElementCSSInlineStyle).style;
    const wrapperStyle = wrapper.style;

    clearTimeout(this.cssTimeout);
    wrapperStyle.cssText = "";
    targetStyle.cssText = "";

    this.cssTimeout = setTimeout(
      () => {
        this.cssTimeout = undefined;
        wrapperStyle.display = originalStyle.display;
        wrapperStyle.position = originalStyle.position;
        wrapperStyle.width = originalStyle.width;
        wrapperStyle.height = originalStyle.height;
        wrapperStyle.top = originalStyle.top;
        wrapperStyle.right = originalStyle.right;
        wrapperStyle.bottom = originalStyle.bottom;
        wrapperStyle.left = originalStyle.left;
        wrapperStyle.marginRight = originalStyle.marginRight;
        wrapperStyle.pointerEvents = "none";

        targetStyle.position = "relative";
        targetStyle.top = "auto";
        targetStyle.right = "auto";
        targetStyle.bottom = "auto";
        targetStyle.left = "auto";
        targetStyle.marginRight = "auto";
        targetStyle.pointerEvents = "all";
      },
      hasTimeout ? 300 : 0,
    );
  }

  run() {
    if (this.destroyed) return;
    this.particles.forEach((particle) => {
      particle.run();
    });

    if (this.particles.length === 0) this.running = false;
    else if (this.running && this.animationFrame === undefined) {
      this.animationFrame = this.view?.requestAnimationFrame(this.onFrame);
    }
  }

  addParticles() {
    if (this.destroyed || !this.working) return;
    for (let i = 0; i < this.numParticles; i++) {
      this.addParticle();
    }
    if (this.particles.length > 0) this.running = true;
  }

  addParticle() {
    if (!this.destroyed && fpsMeasure.average60 > 20) {
      const particle = new Particle(this);
      this.particles.push(particle);
      this.particleContainer.appendChild(particle.element);
    }
  }

  removeParticle(particle: Particle) {
    if (this.destroyed) return;
    this.pendingRemovals.add(particle);
    if (this.removalTimeout !== undefined) return;

    // Defer until after particle construction and the current simulation pass.
    this.removalTimeout = setTimeout(() => {
      this.removalTimeout = undefined;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        if (this.pendingRemovals.has(this.particles[i]))
          this.particles.splice(i, 1);
      }
      for (const removed of this.pendingRemovals) {
        if (removed.element.parentNode === this.particleContainer)
          removed.element.remove();
      }
      this.pendingRemovals.clear();
      if (this.particles.length === 0) this.running = false;
    }, 0);
  }

  set configured(value: boolean) {
    this._configured = value === true;
  }
  get configured(): boolean {
    return this._configured === true;
  }

  set working(value: boolean) {
    this._working = value === true;
  }
  get working(): boolean {
    return this._working === true;
  }

  set running(value: boolean) {
    const wasRunning = this.running;
    this._running = value === true && !this.destroyed;
    if (!this._running) {
      if (this.animationFrame !== undefined)
        this.view?.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = undefined;
    } else if (!wasRunning) {
      this.run();
    }
  }
  get running(): boolean {
    return this._running === true;
  }

  get wrapper(): HTMLDivElement {
    if (!this._wrapper) {
      this._wrapper = this.element.ownerDocument.createElement("div");
      this._wrapper.className = this.wrapperClassname;
    }

    return this._wrapper;
  }

  get particles(): Particle[] {
    if (!this._particles) {
      this._particles = [];
    }
    return this._particles;
  }

  get particleClasses(): string {
    return this.getParticleClasses(
      selectParticleVariant(this.numUniqueParticles),
    );
  }

  getParticleClasses(variant: number): string {
    const base = this.particleBaseClassName;
    const classes = `${base} ${base}--${variant}`;
    return base === styles.particle ? classes : `${styles.particle} ${classes}`;
  }

  set numUniqueParticles(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._numUniqueParticles = value;
  }
  get numUniqueParticles(): number {
    return this._numUniqueParticles || 5;
  }

  set particleBaseClassName(value: string | undefined) {
    if (typeof value == "string") this._particleBaseClassName = value;
  }
  get particleBaseClassName(): string {
    return this._particleBaseClassName || styles.particle;
  }

  set action(value: BarfyStarsOptions["action"]) {
    if (value === false) this._action = value;
    else {
      this._action = ["hover", "click", "callback"].indexOf(value ?? "");
      if (this._action < 0) this._action = 0;
    }
  }
  get action(): number | false | undefined {
    return this._action;
  }

  set wrapperClassname(value: string | undefined) {
    if (typeof value == "string" && value.length > 3)
      this._wrapperClassname = value;
  }
  get wrapperClassname(): string {
    return `${this._wrapperClassname || styles.wrapper} ${this.additionalClasses}`;
  }

  set momentum(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._momentum = value;
  }
  get momentum(): number | null {
    return this._momentum || null;
  }

  set gravity(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._gravity = value;
  }
  get gravity(): number | null {
    return this._gravity || null;
  }

  set friction(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._friction = value;
  }
  get friction(): number | null {
    return this._friction || null;
  }

  set numParticles(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._numParticles = value;
  }
  get numParticles(): number {
    return this._numParticles || 20;
  }

  set scaleInitial(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._scaleInitial = value;
  }
  get scaleInitial(): number | null {
    return this._scaleInitial || null;
  }

  set scaleFactor(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._scaleFactor = value;
  }
  get scaleFactor(): number | null {
    return this._scaleFactor || null;
  }

  set removeAt(value: number | undefined) {
    if (value === undefined || !isNaN(value)) this._removeAt = value;
  }
  get removeAt(): number | null {
    return this._removeAt || null;
  }

  set additionalClasses(value: string | undefined) {
    if (value === undefined || typeof value === "string")
      this._additionalClasses = value;
  }
  get additionalClasses(): string {
    return this._additionalClasses || "";
  }

  set respondToResize(value: boolean) {
    this._respondToResize = value === true;
  }
  get respondToResize(): boolean {
    return this._respondToResize !== false;
  }

  set eventName(value: string | undefined) {
    if (value === undefined || typeof value === "string")
      this._eventName = value;
  }
  get eventName(): string {
    return this._eventName || "barf_stars";
  }
}

function numericOption(value: unknown): number | undefined {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim()))
    return;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function selectParticleVariant(numUniqueParticles: number): number {
  return Math.floor(Math.random() * numUniqueParticles) + 1;
}

export { BarfyStars as default, Particle, ACTIONS };
