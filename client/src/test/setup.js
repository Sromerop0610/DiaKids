import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Node 26 expone un localStorage experimental sin --localstorage-file;
// usamos el de jsdom para que las pruebas compartan el almacenamiento del DOM.
const jsdomStorage = globalThis.jsdom?.window?.localStorage;

if (jsdomStorage) {
  Object.defineProperty(globalThis, "localStorage", {
    value: jsdomStorage,
    configurable: true,
  });
}

afterEach(cleanup);
