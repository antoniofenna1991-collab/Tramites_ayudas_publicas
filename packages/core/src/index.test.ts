import { describe, expect, it } from "vitest";
import { NOMBRE_PRODUCTO } from "./index";

describe("core", () => {
  it("expone el nombre del producto", () => {
    expect(NOMBRE_PRODUCTO).toBe("GPS burocrático");
  });
});
