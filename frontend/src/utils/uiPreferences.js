const KEY = "raveos_ui_preferences";

export const defaultPreferences = {
  density: "compact",
  reducedMotion: false,
};

export function loadPreferences() {
  try {
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return defaultPreferences;
  }
}

export function applyPreferences(preferences) {
  document.body.dataset.density = preferences.density;
  document.body.dataset.reducedMotion = String(preferences.reducedMotion);
}

export function savePreferences(preferences) {
  localStorage.setItem(KEY, JSON.stringify(preferences));
  applyPreferences(preferences);
}
