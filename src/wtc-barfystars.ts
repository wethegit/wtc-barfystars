import { vector, getFPSMeasure, type Vector, type FPSMeasure } from "./dependencies.js";
import "./wtc-barfystars.module.css";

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

const ACTIONS = {
  HOVER: 0,
  CLICK: 1,
  CALLBACK: 2,
} as const;

let fpsMeasure: FPSMeasure;
let activeEmitters = 0;
let fpsRestartFrame: number | null = null;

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
    this.element = document.createElement("span");
    this.element.className = this.emitter.particleClasses;
    if (this.emitter.particleContainer !== this.emitter.element) {
      Object.assign(this.element.style, {
        display: "block",
        position: "absolute",
        width: "1px",
        height: "1px",
        left: "50%",
        top: "50%",
        pointerEvents: "none",
        zIndex: "3",
      });
    }

    let randomFactorX = Math.random();
    this.momentum = new vector(
      this.momentumfactor * -1 + randomFactorX * (this.momentumfactor * 2),
      this.momentumfactor * -1 +
        Math.random() * (this.momentumfactor * (-1 - this.gravityFactor))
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
  private animationFrame?: number;
  private cssTimeout?: ReturnType<typeof setTimeout>;
  private measuringFPS = false;
  private originalInlineStyle?: string | null;
  private originalStyle?: CSSStyleDeclaration;
  private onResize?: () => void;
  private onBarf?: () => void;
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

  constructor(element: T, options?: BarfyStarsOptions) {
    this.element = element;
    this.particleContainer = options?.particleContainer || element;

    try {
      if (options && typeof options === 'object') {
        this.action = options.action;
        this.momentum = options.momentum;
        this.gravity = options.gravity;
        this.friction = options.friction;
        this.numParticles = options.numParticles;
        this.numUniqueParticles = options.numUniqueParticles;
        this.scaleInitial = options.scaleInitial;
        this.scaleFactor = options.scaleFactor;
        this.removeAt = options.removeAt;
        this.additionalClasses = options.additionalClasses;
        const respondToResize: unknown = options.respondToResize;
        this.respondToResize = respondToResize !== false && respondToResize !== "false";
        this.eventName = options.eventName;
      }

      // the config set on the element overwrites the options passed to the class
      const dataConfig = element.getAttribute("data-config");
      if (dataConfig) {
        let config: BarfyStarsOptions = JSON.parse(dataConfig);

        this.action = config.action;
        this.momentum = config.momentum;
        this.gravity = config.gravity;
        this.friction = config.friction;
        this.numParticles = config.numParticles;
        this.numUniqueParticles = config.numUniqueParticles;
        this.scaleInitial = config.scaleInitial;
        this.scaleFactor = config.scaleFactor;
        this.removeAt = config.removeAt;
        this.additionalClasses = config.additionalClasses;
        const respondToResize: unknown = config.respondToResize;
        this.respondToResize = respondToResize !== false && respondToResize !== "false";
        this.eventName = config.eventName;
      }

      this.working = true;
      this.configured = true;
    } catch (error) {
      console.log(error);
    }

    if (this.respondToResize && this.particleContainer === this.element) {
      this.onResize = () => {
        clearTimeout(this.cssTimeout);
        this.ammendCSS();
      };
      window.addEventListener("resize", this.onResize);
    }

    if (this.configured) {
      if (this.particleContainer === this.element) {
        this.originalInlineStyle = this.element.getAttribute("style");
        this.originalStyle = getComputedStyle(this.element);
        this.element.parentElement!.insertBefore(this.wrapper, this.element);
        this.wrapper.appendChild(this.element);
        this.ammendCSS(false);
      }

      activeEmitters++;
      this.measuringFPS = true;
      if (!fpsMeasure) {
        fpsMeasure = getFPSMeasure();
      } else if (!fpsMeasure.running && fpsRestartFrame === null) {
        // Let the stopped monitor's pending frame drain before restarting it.
        fpsRestartFrame = requestAnimationFrame(() => {
          fpsRestartFrame = null;
          if (activeEmitters > 0) fpsMeasure.start();
        });
      }

      this.onBarf = this.barf.bind(this);

      if (this.action !== false) {
        switch (this.action) {
          case ACTIONS.CLICK:
            this.eventTarget = this.element;
            this.eventType = "click";
            break;

          case ACTIONS.CALLBACK:
            this.eventTarget = window;
            this.eventType = this.eventName;
            break;

          // default is `hover`
          default:
            this.eventTarget = this.element;
            this.eventType = "pointerenter";
            break;
        }
        this.eventTarget.addEventListener(this.eventType, this.onBarf);
      }
    }
  }

  barf() {
    this.addParticles();
  }

  destroy() {
    this.working = false;
    this.running = false;
    if (this.animationFrame !== undefined) cancelAnimationFrame(this.animationFrame);
    if (this.measuringFPS) {
      this.measuringFPS = false;
      activeEmitters--;
      if (activeEmitters === 0) {
        fpsMeasure.stop();
        if (fpsRestartFrame !== null) cancelAnimationFrame(fpsRestartFrame);
        fpsRestartFrame = null;
      }
    }
    clearTimeout(this.cssTimeout);
    if (this.onResize) window.removeEventListener("resize", this.onResize);
    if (this.eventType && this.onBarf) {
      this.eventTarget?.removeEventListener(this.eventType, this.onBarf);
    }
    this.particles.forEach((particle) => particle.element.remove());
    this.particles.length = 0;
    if (this._wrapper) {
      if (this.element.parentNode === this._wrapper) {
        this._wrapper.replaceWith(this.element);
      } else {
        this._wrapper.remove();
      }
      if (this.originalInlineStyle === null) this.element.removeAttribute("style");
      else this.element.setAttribute("style", this.originalInlineStyle!);
      this._wrapper = null;
    }
  }

  ammendCSS(hasTimeout = true) {
    let w = this.wrapper;
    if (!("style" in this.element)) return;
    const e = this.element as T & ElementCSSInlineStyle;

    w.style.cssText = "";
    e.style.cssText = "";

    this.cssTimeout = setTimeout(
      () => {
        w.style.display = this.originalStyle!.display;
        w.style.position = this.originalStyle!.position;
        w.style.width = this.originalStyle!.width;
        w.style.height = this.originalStyle!.height;
        w.style.top = this.originalStyle!.top;
        w.style.right = this.originalStyle!.right;
        w.style.bottom = this.originalStyle!.bottom;
        w.style.left = this.originalStyle!.left;
        w.style.marginRight = this.originalStyle!.marginRight;
        w.style.pointerEvents = "none";

        e.style.position = "relative";
        e.style.top = "auto";
        e.style.right = "auto";
        e.style.bottom = "auto";
        e.style.left = "auto";
        e.style.marginRight = "auto";
        e.style.pointerEvents = "all";
      },
      hasTimeout ? 300 : 0
    );
  }

  run() {
    this.particles.forEach((particle) => {
      particle.run();
    });

    if (this.running) this.animationFrame = requestAnimationFrame(this.run.bind(this));
  }

  addParticles() {
    if (this.working) {
      for (let i = 0; i < this.numParticles; i++) {
        this.addParticle();
      }
      if (this.particles.length > 0) this.running = true;
    }
  }

  addParticle() {
    if (fpsMeasure.average60 > 20) {
      let particle = new Particle(this);
      if (particle.element) {
        this.particles.push(particle);
        this.particleContainer.appendChild(particle.element);
      }
    }
  }

  removeParticle(particle: Particle) {
    setTimeout(() => {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        if (this.particles[i] === particle) {
          this.particles.splice(i, 1);
        }
      }
      if (this.particles.length <= 0) {
        this.running = false;
      }
      try {
        this.particleContainer.removeChild(particle.element);
      } catch (error) {}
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
    let oldValue = this.running;
    this._running = value === true;
    if (this._running === true && oldValue === false) {
      this.run();
    }
  }
  get running(): boolean {
    return this._running === true;
  }

  get wrapper(): HTMLDivElement {
    if (!this._wrapper) {
      this._wrapper = document.createElement("div");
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
    let c = this.particleBaseClassName;
    return (
      c + " " + c + "--" + Math.ceil(Math.random() * this.numUniqueParticles)
    );
  }

  set numUniqueParticles(value: number | undefined) {
    if (!isNaN(value as number)) this._numUniqueParticles = value;
  }
  get numUniqueParticles(): number {
    return this._numUniqueParticles || 5;
  }

  set particleBaseClassName(value: string | undefined) {
    if (typeof value == "string") this._particleBaseClassName = value;
  }
  get particleBaseClassName(): string {
    return this._particleBaseClassName || "barfystars-particle";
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
    return `${this._wrapperClassname || "barfystars"} ${
      this.additionalClasses
    }`;
  }

  set momentum(value: number | undefined) {
    if (!isNaN(value as number)) this._momentum = value;
  }
  get momentum(): number | null {
    return this._momentum || null;
  }

  set gravity(value: number | undefined) {
    if (!isNaN(value as number)) this._gravity = value;
  }
  get gravity(): number | null {
    return this._gravity || null;
  }

  set friction(value: number | undefined) {
    if (!isNaN(value as number)) this._friction = value;
  }
  get friction(): number | null {
    return this._friction || null;
  }

  set numParticles(value: number | undefined) {
    if (!isNaN(value as number)) this._numParticles = value;
  }
  get numParticles(): number {
    return this._numParticles || 20;
  }

  set scaleInitial(value: number | undefined) {
    if (!isNaN(value as number)) this._scaleInitial = value;
  }
  get scaleInitial(): number | null {
    return this._scaleInitial || null;
  }

  set scaleFactor(value: number | undefined) {
    if (!isNaN(value as number)) this._scaleFactor = value;
  }
  get scaleFactor(): number | null {
    return this._scaleFactor || null;
  }

  set removeAt(value: number | undefined) {
    if (!isNaN(value as number)) this._removeAt = value;
  }
  get removeAt(): number | null {
    return this._removeAt || null;
  }

  set additionalClasses(value: string | undefined) {
    if (typeof value == "string") this._additionalClasses = value;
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
    if (typeof value === "string") this._eventName = value;
  }
  get eventName(): string {
    return this._eventName || "barf_stars";
  }
}

export { BarfyStars as default, Particle, ACTIONS };
