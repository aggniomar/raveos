import { useLayoutEffect, useRef } from "react";

/** A part of a page that fades in once, when 15% of it is on screen. One part is never taller than six screens. */
export default function FadeIn({ as: Tag = "div", className = "", children, ...rest }) {
  const part = useRef(null);

  // Hidden only from here, and only on screen without reduced motion (base.css): in every other case the part is simply there.
  useLayoutEffect(() => {
    const element = part.current;
    if (!window.IntersectionObserver) {
      return undefined;
    }

    function show() {
      delete element.dataset.waiting;
      observer.disconnect();
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        show();
      }
    }, { threshold: 0.15 });

    element.dataset.waiting = "";
    observer.observe(element);
    return show;
  }, []);

  return <Tag ref={part} className={`fade-in ${className}`.trim()} {...rest}>{children}</Tag>;
}
