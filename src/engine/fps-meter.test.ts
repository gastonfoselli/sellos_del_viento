import { describe, expect, it } from "vitest";
import { FpsMeter } from "./fps-meter";

describe("FpsMeter", () => {
  it("calcula FPS y tiempo medio después de completar la ventana", () => {
    const meter = new FpsMeter();

    expect(meter.sample(0)).toBeUndefined();

    let result;
    for (let frame = 1; frame <= 32; frame += 1) {
      result = meter.sample(frame * 16);
    }

    expect(result).toBeDefined();
    expect(result?.average).toBeCloseTo(62.5, 5);
    expect(result?.frameTime).toBeCloseTo(16, 5);
  });

  it("ignora deltas negativos del reloj", () => {
    const meter = new FpsMeter();

    meter.sample(100);
    expect(meter.sample(90)).toBeUndefined();
    expect(meter.sample(590)).toEqual({ average: 4, frameTime: 250 });
  });
});

