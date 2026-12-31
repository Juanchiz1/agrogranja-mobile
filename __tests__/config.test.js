import completar from '../app.config';
import { expo } from '../app.json';

const configuracion = (sinInternet) => {
  process.env.SIN_INTERNET = sinInternet;
  return completar({ config: expo });
};

test('la versión instalable no pide internet ni micrófono', () => {
  const { blockedPermissions, allowBackup } = configuracion('1').android;
  expect(blockedPermissions).toEqual(expect.arrayContaining(['android.permission.INTERNET', 'android.permission.RECORD_AUDIO']));
  expect(allowBackup).toBe(false);
});

test('en desarrollo sí hay internet, para conectarse a Metro', () => {
  expect(configuracion('').android.blockedPermissions).not.toContain('android.permission.INTERNET');
});
