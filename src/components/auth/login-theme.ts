const THEME_KEY = "shehrybiz-theme";
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeAppTheme(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** @deprecated Prefer subscribeAppTheme */
export const subscribeLoginTheme = subscribeAppTheme;

export function getAppThemeIsDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light") return false;
    if (saved === "dark") return true;
  } catch {
    // ignore
  }
  return true;
}

/** @deprecated Prefer getAppThemeIsDark */
export const getLoginThemeIsDark = getAppThemeIsDark;

export function getAppThemeServerSnapshot(): boolean {
  return true;
}

/** @deprecated Prefer getAppThemeServerSnapshot */
export const getLoginThemeServerSnapshot = getAppThemeServerSnapshot;

export function setAppThemeIsDark(next: boolean) {
  try {
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  } catch {
    // ignore
  }
  emit();
}

/** @deprecated Prefer setAppThemeIsDark */
export const setLoginThemeIsDark = setAppThemeIsDark;
