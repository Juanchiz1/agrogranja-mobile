// src/components/common/index.js
// Piezas básicas: tarjeta, botón, campo de texto, lista desplegable y pantalla vacía.
import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { FlorCompleta } from './Flor';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { Ionicons } from '@expo/vector-icons';

// ─── Card ─────────────────────────────────────────────────
export const Card = ({ children, style, onPress, padding = Spacing.base }) => {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      onPress={onPress}
      activeOpacity={0.75}
      style={[styles.card, { padding }, style]}
    >
      {children}
    </Container>
  );
};

// ─── Button ───────────────────────────────────────────────
export const Button = ({
  title, onPress, variant = 'primary', icon, loading,
  style, textStyle, disabled, size = 'md',
}) => {
  const isDisabled = disabled || loading;
  const btnStyle = [
    styles.btn,
    styles[`btn_${variant}`],
    styles[`btn_${size}`],
    isDisabled && styles.btn_disabled,
    style,
  ];
  const txtStyle = [
    styles.btnText,
    styles[`btnText_${variant}`],
    styles[`btnText_${size}`],
    textStyle,
  ];

  return (
    <TouchableOpacity
      onPress={onPress}
      style={btnStyle}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? Colors.white : Colors.primary}
        />
      ) : (
        <View style={styles.btnInner}>
          {icon && (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 16 : 20}
              color={variant === 'primary' ? Colors.white : variant === 'danger' ? Colors.white : Colors.primary}
              style={{ marginRight: 6 }}
            />
          )}
          <Text style={txtStyle}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ─── Input ────────────────────────────────────────────────
export const Input = ({
  label, value, onChangeText, placeholder, keyboardType, multiline,
  numberOfLines, style, inputStyle, error, rightIcon, onRightIconPress,
  editable = true, secureTextEntry,
}) => {
  return (
    <View style={[styles.inputWrapper, style]}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        error && styles.inputError,
        !editable && styles.inputDisabled,
      ]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          keyboardType={keyboardType || 'default'}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          secureTextEntry={secureTextEntry}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            inputStyle,
          ]}
        />
        {rightIcon && (
          <TouchableOpacity onPress={onRightIconPress} style={styles.inputIcon}>
            <Ionicons name={rightIcon} size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.inputErrorText}>{error}</Text>}
    </View>
  );
};

// ─── EmptyState ───────────────────────────────────────────
export const EmptyState = ({ title, subtitle, action, actionLabel }) => (
  <View style={styles.emptyState}>
    <FlorCompleta alto={170} />
    <Text style={styles.emptyTitle}>{title}</Text>
    {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
    {action && <Button title={actionLabel} onPress={action} icon="add" style={{ marginTop: Spacing.lg }} />}
  </View>
);

// ─── SelectField ──────────────────────────────────────────
export const SelectField = ({ label, value, options, onSelect, style }) => {
  const [open, setOpen] = React.useState(false);
  const selected = options.find(o => o.value === value);

  return (
    <View style={[styles.inputWrapper, style]}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <TouchableOpacity
        style={styles.selectTrigger}
        onPress={() => setOpen(!open)}
        activeOpacity={0.8}
      >
        <Text style={[styles.selectValue, !selected && { color: Colors.textMuted }]}>
          {selected?.label || 'Seleccionar...'}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
      </TouchableOpacity>
      {open && (
        <View style={styles.selectDropdown}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.selectOption,
                opt.value === value && styles.selectOptionActive,
              ]}
              onPress={() => {
                onSelect(opt.value);
                setOpen(false);
              }}
            >
              <Text style={[
                styles.selectOptionText,
                opt.value === value && styles.selectOptionTextActive,
              ]}>
                {opt.label}
              </Text>
              {opt.value === value && (
                <Ionicons name="checkmark" size={18} color={Colors.secondary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────
const styles = StyleSheet.create({
  // Card
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    ...Shadows.small,
  },

  // Button
  btn: {
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn_primary: {
    backgroundColor: Colors.secondary,
  },
  btn_secondary: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btn_danger: {
    backgroundColor: Colors.danger,
  },
  btn_outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.secondary,
  },
  btn_ghost: {
    backgroundColor: 'transparent',
  },
  btn_disabled: {
    opacity: 0.5,
  },
  btn_sm: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 14 },
  btn_md: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 20 },
  btn_lg: { paddingVertical: 16, paddingHorizontal: 24 },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  btnText: {
    fontWeight: '700',
  },
  btnText_primary: { color: Colors.white },
  btnText_secondary: { color: Colors.textPrimary },
  btnText_danger: { color: Colors.white },
  btnText_outline: { color: Colors.secondary },
  btnText_ghost: { color: Colors.textSecondary },
  btnText_sm: { fontSize: 13 },
  btnText_md: { fontSize: 15 },
  btnText_lg: { fontSize: 17 },

  // Input
  inputWrapper: { marginBottom: Spacing.md },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
  },
  input: {
    minWidth: 0,
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 12,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  inputError: { borderColor: Colors.danger },
  inputDisabled: { backgroundColor: Colors.surfaceAlt, opacity: 0.7 },
  inputIcon: { padding: 4 },
  inputErrorText: { fontSize: 12, color: Colors.danger, marginTop: 4 },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyTitle: {
    marginTop: Spacing.base,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Select
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectValue: { fontSize: 15, color: Colors.textPrimary },
  selectDropdown: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    marginTop: 4,
    ...Shadows.medium,
    zIndex: 999,
  },
  selectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    minHeight: 48,
  },
  selectOptionActive: { backgroundColor: Colors.secondary + '10' },
  selectOptionText: { fontSize: 15, color: Colors.textPrimary },
  selectOptionTextActive: { color: Colors.secondary, fontWeight: '600' },

});
