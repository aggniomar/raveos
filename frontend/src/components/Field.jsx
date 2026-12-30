import { forwardRef } from "react";

/** A label, its field, and one line under it: the error when there is one, else the help. */
export const Field = forwardRef(function Field({ id, label, help, error, as: Control = "input", ...props }, ref) {
  const note = error || help;
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && <p className={error ? "form-error" : "form-help"} id={`${id}-note`}>{note}</p>}
    </div>
  );
});

/** A tick box with its sentence. */
export const Choice = forwardRef(function Choice({ id, error, children, ...props }, ref) {
  return (
    <div className="form-field">
      <label className="choice">
        <input
          id={id}
          ref={ref}
          type="checkbox"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-note` : undefined}
          {...props}
        />
        <span>{children}</span>
      </label>
      {error && <p className="form-error" id={`${id}-note`}>{error}</p>}
    </div>
  );
});
