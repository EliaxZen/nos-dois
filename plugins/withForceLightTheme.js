const { withAndroidStyles } = require('expo/config-plugins');

/**
 * Trava o app em tema claro (cream/rose), sem DayNight / force-dark do Android.
 */
function withForceLightTheme(config) {
  return withAndroidStyles(config, (cfg) => {
    const styles = cfg.modResults;
    styles.resources = styles.resources || {};
    const styleNodes = styles.resources.style || [];
    const list = Array.isArray(styleNodes) ? styleNodes : [styleNodes].filter(Boolean);

    list.forEach((style) => {
      if (!style || !style.$ || style.$.name !== 'AppTheme') return;
      style.$.parent = 'Theme.AppCompat.Light.NoActionBar';
      const items = Array.isArray(style.item) ? style.item : style.item ? [style.item] : [];
      const ensure = (name, value) => {
        const existing = items.find((it) => it && it.$ && it.$.name === name);
        if (existing) existing._ = value;
        else items.push({ $: { name, 'tools:targetApi': '29' }, _: value });
      };
      ensure('android:forceDarkAllowed', 'false');
      ensure('android:windowLightStatusBar', 'true');
      style.item = items;
    });

    styles.resources.style = list;
    cfg.modResults = styles;
    return cfg;
  });
}

module.exports = withForceLightTheme;
