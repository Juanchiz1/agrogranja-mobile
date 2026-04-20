// src/screens/perfil/PerfilScreen.js
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { Input, Button, Card, SelectField } from '../../components/common';
import { CameraButton } from '../../components/common/CameraModal';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';
import { formatDate, formatCurrency, nowISO } from '../../utils/helpers';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function PerfilScreen() {
  const { usuario, updateProfile, logout, setApiToken } = useAuth();
  const { online, pendingCount, handleSync, syncing, lastSync } = useSync();
  const [tab, setTab] = useState('perfil');
  const [form, setForm] = useState({
    nombre: usuario?.nombre || '',
    nombre_finca: usuario?.nombre_finca || '',
    departamento: usuario?.departamento || '',
    municipio: usuario?.municipio || '',
    telefono: usuario?.telefono || '',
    tipo_produccion: usuario?.tipo_produccion || '',
    hectareas_total: usuario?.hectareas_total ? String(usuario.hectareas_total) : '',
    descripcion_finca: usuario?.descripcion_finca || '',
    foto_perfil: usuario?.foto_perfil || null,
    foto_finca: usuario?.foto_finca || null,
    moneda: usuario?.moneda || 'COP',
  });
  const [serverUrl, setServerUrl] = useState('');
  const [apiToken, setApiTokenLocal] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  React.useEffect(() => {
    AsyncStorage.getItem('servidor_url').then(v => setServerUrl(v || 'http://192.168.1.100:8000'));
    AsyncStorage.getItem('api_token').then(v => setApiTokenLocal(v || ''));
  }, []);

  const handleSavePerfil = async () => {
    if (!form.nombre.trim()) { Alert.alert('Requerido', 'El nombre es requerido.'); return; }
    setSaving(true);
    try {
      await updateProfile({
        nombre: form.nombre.trim(),
        nombre_finca: form.nombre_finca.trim() || null,
        departamento: form.departamento.trim() || null,
        municipio: form.municipio.trim() || null,
        telefono: form.telefono.trim() || null,
        tipo_produccion: form.tipo_produccion.trim() || null,
        hectareas_total: form.hectareas_total ? parseFloat(form.hectareas_total) : null,
        descripcion_finca: form.descripcion_finca.trim() || null,
        foto_perfil: form.foto_perfil,
        foto_finca: form.foto_finca,
        moneda: form.moneda,
      });
      Alert.alert('Guardado', 'Perfil actualizado correctamente.');
    } catch { Alert.alert('Error', 'No se pudo guardar el perfil.'); }
    finally { setSaving(false); }
  };

  const handleSaveSync = async () => {
    await setApiToken(apiToken.trim(), serverUrl.trim());
    Alert.alert('Guardado', 'Configuración de sincronización guardada.');
  };

  const handleLogout = () => {
    Alert.alert('Cerrar sesión', '¿Confirmar cierre de sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
    ]);
  };

  const TABS = [['perfil', 'Perfil'], ['finca', 'Finca'], ['sync', 'Sincronización']];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarWrap}>
          <CameraButton currentPhoto={form.foto_perfil} onPhotoSelected={set('foto_perfil')} label="" style={styles.avatarCamera} />
        </View>
        <Text style={styles.headerNombre}>{usuario?.nombre}</Text>
        <Text style={styles.headerEmail}>{usuario?.email}</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(([k, l]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {tab === 'perfil' && (
          <>
            <Input label="Nombre *" value={form.nombre} onChangeText={set('nombre')} placeholder="Tu nombre completo" />
            <Input label="Teléfono" value={form.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" />
            <SelectField label="Moneda" value={form.moneda}
              options={[{ value: 'COP', label: '🇨🇴 Peso colombiano (COP)' }, { value: 'USD', label: '🇺🇸 Dólar (USD)' }]}
              onSelect={set('moneda')} />
            <Button title={saving ? 'Guardando...' : 'Guardar perfil'} onPress={handleSavePerfil} loading={saving} icon="save-outline" />
          </>
        )}

        {tab === 'finca' && (
          <>
            <CameraButton currentPhoto={form.foto_finca} onPhotoSelected={set('foto_finca')} label="Foto de la finca" />
            <Input label="Nombre de la finca" value={form.nombre_finca} onChangeText={set('nombre_finca')} placeholder="Mi finca feliz" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Input label="Departamento" value={form.departamento} onChangeText={set('departamento')} placeholder="Córdoba" style={{ flex: 1 }} />
              <Input label="Municipio" value={form.municipio} onChangeText={set('municipio')} placeholder="Montería" style={{ flex: 1 }} />
            </View>
            <Input label="Tipo de producción" value={form.tipo_produccion} onChangeText={set('tipo_produccion')} placeholder="Agrícola, Ganadera, Mixta..." />
            <Input label="Hectáreas totales" value={form.hectareas_total} onChangeText={set('hectareas_total')} keyboardType="decimal-pad" />
            <Input label="Descripción de la finca" value={form.descripcion_finca} onChangeText={set('descripcion_finca')} multiline numberOfLines={3} />
            <Button title={saving ? 'Guardando...' : 'Guardar finca'} onPress={handleSavePerfil} loading={saving} icon="save-outline" />
          </>
        )}

        {tab === 'sync' && (
          <>
            {/* Estado actual */}
            <Card style={{ marginBottom: Spacing.lg }}>
              <View style={styles.syncStatusRow}>
                <View style={[styles.syncDot, { backgroundColor: online ? Colors.success : Colors.offline }]} />
                <Text style={styles.syncStatusText}>{online ? 'Conectado a internet' : 'Sin conexión'}</Text>
              </View>
              {pendingCount > 0 && (
                <Text style={styles.syncPending}>{pendingCount} registro{pendingCount !== 1 ? 's' : ''} por sincronizar</Text>
              )}
              {lastSync && <Text style={styles.syncLast}>Última sync: {lastSync.toLocaleTimeString('es-CO')}</Text>}
              <Button title={syncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                onPress={handleSync} loading={syncing} icon="cloud-upload-outline"
                variant={online ? 'primary' : 'secondary'} disabled={!online}
                style={{ marginTop: Spacing.md }} />
            </Card>

            <Text style={styles.syncSectionTitle}>Configuración del servidor Laravel</Text>
            <Text style={styles.syncHelp}>Conecta con tu instancia de AgroGranja en Laravel para sincronizar datos automáticamente cuando tengas internet.</Text>

            <Input label="URL del servidor" value={serverUrl} onChangeText={setServerUrl}
              placeholder="http://192.168.1.100:8000" keyboardType="url" />
            <Input label="Token de autenticación (API Token)" value={apiToken} onChangeText={setApiTokenLocal}
              placeholder="Tu token de Laravel Sanctum" secureTextEntry />
            <Button title="Guardar configuración" onPress={handleSaveSync} icon="save-outline" />

            <Card style={{ marginTop: Spacing.lg, backgroundColor: Colors.primary + '10', borderColor: Colors.border, borderWidth: 1 }}>
              <Text style={styles.infoTitle}>💡 Cómo obtener el token</Text>
              <Text style={styles.infoText}>
                1. Inicia sesión en tu AgroGranja web{'\n'}
                2. Ve a Perfil → Configuración → API{'\n'}
                3. Copia tu token de Sanctum{'\n'}
                4. Pégalo aquí y presiona Guardar
              </Text>
            </Card>
          </>
        )}

        {/* Cerrar sesión siempre visible */}
        <Button title="Cerrar sesión" variant="danger" icon="log-out-outline"
          onPress={handleLogout} style={{ marginTop: Spacing.xxl }} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, alignItems: 'center', paddingTop: 24, paddingBottom: 20 },
  avatarWrap: { width: 80, height: 80, borderRadius: 40, overflow: 'hidden', marginBottom: 10, borderWidth: 3, borderColor: Colors.secondary },
  avatarCamera: { width: 80, height: 80, borderRadius: 40, margin: 0 },
  headerNombre: { fontSize: 20, fontWeight: '800', color: Colors.white },
  headerEmail: { fontSize: 13, color: Colors.secondaryLight, marginTop: 2 },
  tabs: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.secondary },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.secondary },
  scroll: { padding: Spacing.base, paddingTop: Spacing.lg },
  syncStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  syncDot: { width: 10, height: 10, borderRadius: 5 },
  syncStatusText: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  syncPending: { fontSize: 13, color: Colors.pendingSync, fontWeight: '600', marginBottom: 4 },
  syncLast: { fontSize: 12, color: Colors.textMuted },
  syncSectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 6 },
  syncHelp: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginBottom: Spacing.lg },
  infoTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 },
  infoText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 22 },
});
