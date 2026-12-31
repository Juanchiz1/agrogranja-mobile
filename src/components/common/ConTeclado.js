// src/components/common/ConTeclado.js
// Envuelve cada pantalla para que el teclado no tape el campo que se está llenando.
import React, { useContext } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { HeaderHeightContext } from '@react-navigation/elements';

const Contenido = ({ children }) => {
  const alturaTitulo = useContext(HeaderHeightContext) ?? 0;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={alturaTitulo}>
      {children}
    </KeyboardAvoidingView>
  );
};

export const ConTeclado = ({ children }) => <Contenido>{children}</Contenido>;
