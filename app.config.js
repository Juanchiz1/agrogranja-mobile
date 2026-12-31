// Completa app.json. La versión que se instala no pide permiso de internet: Android
// mismo impide que la app envíe datos. En desarrollo sí hace falta para conectarse a Metro.
module.exports = ({ config }) => {
  if (process.env.SIN_INTERNET !== '1') return config;
  const { blockedPermissions = [] } = config.android;
  return {
    ...config,
    android: {
      ...config.android,
      blockedPermissions: [...blockedPermissions, 'android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.ACCESS_WIFI_STATE'],
    },
  };
};
