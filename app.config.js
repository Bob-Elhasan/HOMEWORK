// Everything about the app is in app.json. This file adds one thing for the
// web version at its own address: the path it lives under, such as /HOMEWORK
// on GitHub's free hosting. `npm run build:site` sets it. Unset, nothing changes.
module.exports = ({ config }) => {
  const base = process.env.EXPO_PUBLIC_WEB_BASE;
  return base ? { ...config, experiments: { ...config.experiments, baseUrl: base } } : config;
};
