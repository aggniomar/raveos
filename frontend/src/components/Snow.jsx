import { useEffect, useRef } from "react";

const GREY = "200, 200, 200";
const FRAME = 1000 / 30;

const between = (min, max) => min + Math.random() * (max - min);

/** Positions go from 0 to 1, so the particles keep their place when the window changes. */
function newParticle() {
  const soft = Math.random() < 0.1;
  return {
    x: Math.random(),
    y: Math.random(),
    soft,
    radius: soft ? between(3, 6) : between(0.5, 1.3),
    speed: soft ? between(16, 30) : between(8, 20),
    alpha: soft ? between(0.15, 0.35) : between(0.3, 0.75),
    phase: between(0, 2 * Math.PI),
  };
}

/** One particle out of focus, drawn once and then copied. */
function softDot() {
  const dot = document.createElement("canvas");
  dot.width = 32;
  dot.height = 32;
  const pen = dot.getContext("2d");
  const light = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
  light.addColorStop(0, `rgb(${GREY})`);
  light.addColorStop(1, `rgba(${GREY}, 0)`);
  pen.fillStyle = light;
  pen.fillRect(0, 0, 32, 32);
  return dot;
}

/** Fine grey particles that fall slowly behind the whole site. They stand still when the visitor asks for less motion. */
export default function Snow() {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    // Without these, as in the test browser, the page is simply black.
    const pen = window.ResizeObserver && element.getContext("2d");
    if (!pen) {
      return undefined;
    }

    const dot = softDot();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const particles = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    function draw(time) {
      pen.clearRect(0, 0, width, height);
      for (const { x, y, soft, radius, alpha, phase } of particles) {
        const left = x * width + Math.sin(phase + time * 0.0003) * 8;
        const top = y * height;
        pen.globalAlpha = alpha;
        if (soft) {
          pen.drawImage(dot, left - radius, top - radius, 2 * radius, 2 * radius);
        } else {
          pen.fillStyle = `rgb(${GREY})`;
          pen.beginPath();
          pen.arc(left, top, radius, 0, 2 * Math.PI);
          pen.fill();
        }
      }
    }

    // The browser stops calling this while the tab is hidden. The limit on the step avoids a jump afterwards.
    function fall(time) {
      frame = requestAnimationFrame(fall);
      if (time - last < FRAME - 2) {
        return;
      }
      const step = Math.min((time - last) / 1000, 0.1);
      last = time;
      for (const particle of particles) {
        particle.y += (particle.speed * step) / height;
        if (particle.y > 1.02) {
          particle.y = -0.02;
          particle.x = Math.random();
        }
      }
      draw(time);
    }

    function startOrStop() {
      cancelAnimationFrame(frame);
      if (!calm.matches && document.body.dataset.reducedMotion !== "true") {
        frame = requestAnimationFrame(fall);
      }
    }

    function resize() {
      const sharpness = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = width * sharpness;
      element.height = height * sharpness;
      pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);

      const wanted = Math.min(220, Math.round((width * height) / 6000));
      while (particles.length < wanted) {
        particles.push(newParticle());
      }
      particles.length = wanted;
      draw(last);
    }

    const size = new ResizeObserver(resize);
    const settings = new MutationObserver(startOrStop);
    size.observe(element);
    settings.observe(document.body, { attributeFilter: ["data-reduced-motion"] });
    calm.addEventListener("change", startOrStop);
    resize();
    startOrStop();

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      settings.disconnect();
      calm.removeEventListener("change", startOrStop);
    };
  }, []);

  return <canvas className="snow" aria-hidden="true" ref={canvas} />;
}
