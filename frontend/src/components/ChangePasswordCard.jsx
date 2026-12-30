import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../services/api.js";
import { changeMyPassword } from "../services/userService.js";

export default function ChangePasswordCard() {
  const { updateSession } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, reset, getValues, formState: { errors, isSubmitting } } = useForm();

  async function save({ currentPassword, newPassword }) {
    try {
      updateSession(await changeMyPassword({ currentPassword, newPassword }));
      reset();
      toast.success("Your password was changed. Your other devices were signed out.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not change your password"));
    }
  }

  return (
    <form className="card settings-card" onSubmit={handleSubmit(save)}>
      <div className="settings-card-head">
        <h2>Change password</h2>
        <p>Your other devices will have to sign in again.</p>
      </div>
      <div className="field privacy-field">
        <label htmlFor="currentPassword">Current password</label>
        <input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          {...register("currentPassword", { required: "Enter your current password" })}
        />
        {errors.currentPassword && <small className="error">{errors.currentPassword.message}</small>}
      </div>
      <div className="field privacy-field">
        <label htmlFor="newPassword">New password</label>
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          {...register("newPassword", {
            required: "Enter a new password",
            minLength: { value: 8, message: "Minimum 8 characters" },
            maxLength: { value: 72, message: "Maximum 72 characters" },
          })}
        />
        {errors.newPassword && <small className="error">{errors.newPassword.message}</small>}
      </div>
      <div className="field privacy-field">
        <label htmlFor="repeatPassword">Repeat the new password</label>
        <input
          id="repeatPassword"
          type="password"
          autoComplete="new-password"
          {...register("repeatPassword", {
            validate: (value) => value === getValues("newPassword") || "The two passwords are different",
          })}
        />
        {errors.repeatPassword && <small className="error">{errors.repeatPassword.message}</small>}
      </div>
      <button className="btn" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Change password"}
      </button>
    </form>
  );
}
