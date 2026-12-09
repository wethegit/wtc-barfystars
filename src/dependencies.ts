// These legacy dependencies do not publish TypeScript declarations.
// @ts-expect-error Missing declarations in wtc-vector.
import VectorConstructor from "wtc-vector";
// @ts-expect-error Missing declarations in wtc-measure-fps.
import fpsInitializer from "wtc-measure-fps";

export interface Vector {
  x: number;
  y: number;
  clone(): Vector;
  add(vector: Vector): Vector;
  scale(factor: number): Vector;
  multiplyScalarNew(factor: number): Vector;
}

export interface FPSMeasure {
  average60: number;
  running: boolean;
  start(): void;
  stop(): void;
}

export const vector = VectorConstructor as new (x: number, y: number) => Vector;
export const getFPSMeasure = fpsInitializer as () => FPSMeasure;
