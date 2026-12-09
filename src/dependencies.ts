// @ts-expect-error Missing declarations in wtc-vector.
import VectorConstructor from "wtc-vector";

export interface Vector {
  x: number;
  y: number;
  clone(): Vector;
  add(vector: Vector): Vector;
  scale(factor: number): Vector;
  multiplyScalarNew(factor: number): Vector;
}

export const vector = VectorConstructor as new (x: number, y: number) => Vector;
