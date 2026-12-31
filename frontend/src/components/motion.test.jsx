import { render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import FadeIn from "./FadeIn.jsx";
import Snow from "./Snow.jsx";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.body.dataset.reducedMotion;
});

test("a part is simply there when the browser cannot tell what is on screen", () => {
  const { container } = render(<FadeIn as="section" className="team" id="team">Team</FadeIn>);

  expect(container.innerHTML).toBe('<section class="fade-in team" id="team">Team</section>');
});

test("a part waits until it is on screen, then stays", () => {
  let look;
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback) {
      look = callback;
    }
    observe() {}
    disconnect = disconnect;
  });
  const { container } = render(<FadeIn>Team</FadeIn>);

  look([{ isIntersecting: false }]);
  expect(container.firstChild).toHaveAttribute("data-waiting");
  look([{ isIntersecting: true }]);
  expect(container.firstChild).not.toHaveAttribute("data-waiting");
  expect(disconnect).toHaveBeenCalled();
});

/** A browser that can draw. Returns the pen and the list of frames asked for. */
function drawingBrowser(reducedMotion) {
  const pen = {
    clearRect: vi.fn(), setTransform: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), fillRect: vi.fn(), drawImage: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  const nextFrame = vi.fn(() => 1);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen);
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", nextFrame);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  return { pen, nextFrame };
}

test("the particles fall, hidden from screen readers", () => {
  const { pen, nextFrame } = drawingBrowser(false);
  const { container } = render(<Snow />);

  expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  expect(pen.arc.mock.calls.length + pen.drawImage.mock.calls.length).toBe(100);
  expect(nextFrame).toHaveBeenCalled();
});

test("with less motion in the browser, the particles are drawn once and stand still", () => {
  const { pen, nextFrame } = drawingBrowser(true);
  render(<Snow />);

  expect(pen.clearRect).toHaveBeenCalledTimes(1);
  expect(nextFrame).not.toHaveBeenCalled();
});

test("the setting of the back office stops the particles too, at once", async () => {
  const { nextFrame } = drawingBrowser(false);
  render(<Snow />);
  nextFrame.mockClear();
  document.body.dataset.reducedMotion = "true";

  await vi.waitFor(() => expect(cancelAnimationFrame).toHaveBeenCalledTimes(2));
  expect(nextFrame).not.toHaveBeenCalled();
});
