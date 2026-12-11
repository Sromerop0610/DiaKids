import { afterEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../src/middlewares/errorHandler.js";

function createResponse() {
  const response = {
    status: vi.fn(),
    json: vi.fn(),
  };

  response.status.mockReturnValue(response);

  return response;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("errorHandler", () => {
  it("respeta el estado y el código de los errores 4xx", () => {
    const response = createResponse();
    const error = Object.assign(new Error("Código inválido"), {
      status: 400,
      code: "INVALID_LINK_CODE",
    });

    errorHandler(error, {}, response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      status: "error",
      message: "Código inválido",
      code: "INVALID_LINK_CODE",
    });
  });

  it("no filtra el mensaje ni los datos de un error 500", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const response = createResponse();

    errorHandler(new Error("dato sensible del menor"), {}, response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      status: "error",
      message: "Error interno del servidor",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Error interno del servidor (Error)",
    );
    expect(consoleError).not.toHaveBeenCalledWith(
      expect.stringContaining("dato sensible"),
    );
  });
});
