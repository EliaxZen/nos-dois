export const Platform = {
  OS: 'web',
  select: (spec) => (spec && (spec.web ?? spec.default)),
};

export default { Platform };
