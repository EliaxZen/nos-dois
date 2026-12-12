export const Platform = {
  OS: 'web',
  select: (spec) => spec && (spec.web ?? spec.default),
};

export const AppState = {
  currentState: 'active',
  addEventListener: () => ({ remove() {} }),
};

export default { Platform, AppState };
