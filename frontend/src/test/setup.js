import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// The test browser has no scrolling.
window.scrollTo = vi.fn();

// The test browser has no windows over the page: these do the parts that the site relies on.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
  this.before = document.activeElement;
  this.onkeydown = (event) => {
    if (event.key === "Escape" && this.dispatchEvent(new Event("cancel", { cancelable: true }))) {
      this.close();
    }
  };
  if (!this.contains(document.activeElement)) {
    this.querySelector("button, input, select, textarea, a")?.focus();
  }
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
  this.before?.focus();
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
