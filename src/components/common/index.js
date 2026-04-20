// src/components/common/index.js
import React from 'react';
import {
  View, Text, TouchableOpacity, TextInput, ActivityIndicator,
  StyleSheet, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../../utils/theme';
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

// ─── Badge / Chip ─────────────────────────────────────────
export const Badge = ({ label, color = Colors.primary, textColor = Colors.white, size = 'sm' }) => {
  return (
    <View style={[styles.badge, { backgroundColor: color + '20', borderColor: color + '40' }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
};

// ─── EmptyState ───────────────────────────────────────────
export const EmptyState = ({ icon, title, subtitle, action, actionLabel }) => {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon || 'leaf-outline'} size={48} color={Colors.secondary} />
      </View>
      <Text style={styles.emptyTitle}>{title || 'Sin registros'}</Text>
      {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
      {action && (
        <Button
          title={actionLabel || 'Agregar'}
          onPress={action}
          icon="add"
          style={{ marginTop: Spacing.lg }}
        />
      )}
    </View>
  );
};

// ─── LoadingScreen ────────────────────────────────────────
export const LoadingScreen = ({ message }) => {
  return (
    <View style={styles.loadingScreen}>
      <ActivityIndicator size="large" color={Colors.secondary} />
      {message && <Text style={styles.loadingText}>{message}</Text>}
    </View>
  );
};

// ─── SectionHeader ────────────────────────────────────────
export const SectionHeader = ({ title, action, actionLabel, actionIcon }) => {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={action} style={styles.sectionAction}>
          {actionIcon && (
            <Ionicons name={actionIcon} size={16} color={Colors.secondary} />
          )}
          {actionLabel && (
            <Text style={styles.sectionActionText}>{actionLabel}</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

// ─── StatBox ──────────────────────────────────────────────
export const StatBox = ({ label, value, icon, color = Colors.primary, subtitle }) => {
  return (
    <View style={[styles.statBox, { borderLeftColor: color }]}>
      <View style={styles.statRow}>
        {icon && (
          <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon} size={18} color={color} />
          </View>
        )}
        <View style={styles.statContent}>
          <Text style={styles.statValue}>{value}</Text>
          <Text style={styles.statLabel}>{label}</Text>
          {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
        </View>
      </View>
    </View>
  );
};

// ─── ListItem ─────────────────────────────────────────────
export const ListItem = ({ title, subtitle, badge, badgeColor, icon, onPress, right, meta }) => {
  return (
    <TouchableOpacity style={styles.listItem} onPress={onPress} activeOpacity={0.7}>
      {icon && (
        <View style={[styles.listIcon, { backgroundColor: (badgeColor || Colors.primary) + '15' }]}>
          <Text style={styles.listIconText}>{icon}</Text>
        </View>
      )}
      <View style={styles.listContent}>
        <View style={styles.listTitleRow}>
          <Text style={styles.listTitle} numberOfLines={1}>{title}</Text>
          {badge && (
            <View style={[styles.listBadge, { backgroundColor: (badgeColor || Colors.primary) + '20' }]}>
              <Text style={[styles.listBadgeText, { color: badgeColor || Colors.primary }]}>
                {badge}
              </Text>
            </View>
          )}
        </View>
        {subtitle && <Text style={styles.listSubtitle} numberOfLines={1}>{subtitle}</Text>}
        {meta && <Text style={styles.listMeta}>{meta}</Text>}
      </View>
      {right ? right : (
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      )}
    </TouchableOpacity>
  );
};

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

// ─── FormScreen wrapper ───────────────────────────────────
export const FormScreen = ({ children, onSave, saving, title, navigation }) => {
  return (
    <KeyboardAvoidingView
      style={styles.formScreen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.formScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
        <Button
          title={saving ? 'Guardando...' : 'Guardar'}
          onPress={onSave}
          loading={saving}
          icon="checkmark-circle"
          style={styles.saveBtn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
  btn_sm: { paddingVertical: 8, paddingHorizontal: 14 },
  btn_md: { paddingVertical: 13, paddingHorizontal: 20 },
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
    fontSize: 13,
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

  // Badge
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '700' },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
  },
  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: Colors.secondary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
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

  // Loading
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    gap: 14,
  },
  loadingText: {
    fontSize: 15,
    color: Colors.textMuted,
    marginTop: 12,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sectionActionText: {
    fontSize: 13,
    color: Colors.secondary,
    fontWeight: '600',
  },

  // StatBox
  statBox: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    flex: 1,
    ...Shadows.small,
  },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statContent: { flex: 1 },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statLabel: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  statSubtitle: { fontSize: 11, color: Colors.textMuted },

  // ListItem
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    paddingHorizontal: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    gap: 12,
  },
  listIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listIconText: { fontSize: 22 },
  listContent: { flex: 1 },
  listTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  listTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
  },
  listBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  listBadgeText: { fontSize: 11, fontWeight: '700' },
  listSubtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  listMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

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
  },
  selectOptionActive: { backgroundColor: Colors.secondary + '10' },
  selectOptionText: { fontSize: 15, color: Colors.textPrimary },
  selectOptionTextActive: { color: Colors.secondary, fontWeight: '600' },

  // FormScreen
  formScreen: { flex: 1, backgroundColor: Colors.background },
  formScroll: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  saveBtn: { marginTop: Spacing.lg },
});
