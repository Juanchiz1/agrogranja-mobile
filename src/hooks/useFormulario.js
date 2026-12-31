// src/hooks/useFormulario.js
import { useCallback, useState } from 'react';

// const { form, set, cambiar } = useFormulario({ nombre: '' });
// <Input value={form.nombre} onChangeText={set('nombre')} />
export const useFormulario = (inicial) => {
  const [form, setForm] = useState(inicial);
  const cambiar = useCallback((cambios) => setForm(f => ({ ...f, ...(typeof cambios === 'function' ? cambios(f) : cambios) })), []);
  const set = useCallback((campo) => (valor) => cambiar({ [campo]: valor }), [cambiar]);
  return { form, set, cambiar, reiniciar: setForm };
};
