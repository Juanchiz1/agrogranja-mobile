// src/screens/lineas/LineasScreen.js
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dbQuery } from '../../database/db';
import { useAuth } from '../../context/AuthContext';
import { plural } from '../../utils/helpers';
import { Colors, Spacing, BorderRadius, Shadows } from '../../utils/theme';

const LINEAS_CONFIG = {
  cultivos:    { color:'#27AE60' },
  bovino:      { color:'#8B4513' },
  avicola:     { color:'#F39C12' },
  porcino:     { color:'#E67E22' },
  piscicola:   { color:'#3498DB' },
  caprino_ovino:{color:'#95A5A6' },
  apicola:     { color:'#F1C40F' },
  equino:      { color:'#7F8C8D' },
  cunicola:    { color:'#BDC3C7' },
};

const cantidadLinea = ({ linea_codigo: c, cantidad_aprox: n }) => {
  if (c === 'cultivos') return `${n} ha`;
  if (c === 'piscicola') return plural(n, 'estanque', 'estanques');
  if (c === 'apicola') return plural(n, 'colmena', 'colmenas');
  if (c === 'avicola') return plural(n, 'ave', 'aves');
  return plural(n, 'cabeza', 'cabezas');
};

export default function LineasScreen({ navigation }) {
  const { usuario } = useAuth();
  const isMounted = useRef(true);
  const [lineas, setLineas] = useState([]);

  useEffect(() => {
    isMounted.current = true;
    load();
    const unsub = navigation.addListener('focus', load);
    return () => { isMounted.current = false; unsub && unsub(); };
  }, []);

  const load = async () => {
    if (!usuario) return;
    try {
      const ul = await dbQuery(
        `SELECT ul.*,lp.nombre,lp.emoji,lp.descripcion FROM usuario_lineas ul
         JOIN lineas_productivas lp ON lp.codigo=ul.linea_codigo
         WHERE ul.usuario_id=? AND ul.activa=1 ORDER BY lp.orden`,
        [usuario.id]
      );
      setLineas(ul||[]);
    } catch(e) { setLineas([]); }
  };

  const navLinea = (linea) => {
    const cfg = LINEAS_CONFIG[linea.linea_codigo];
    if (!cfg) { navigation.navigate('Animales'); return; }
    // Navegar a la pantalla específica
    if (linea.linea_codigo === 'bovino') navigation.navigate('LineasBovino');
    else if (linea.linea_codigo === 'avicola') navigation.navigate('LineasAvicola');
    else if (linea.linea_codigo === 'porcino') navigation.navigate('LineasPorcino');
    else if (linea.linea_codigo === 'cultivos') navigation.navigate('Cultivos');
    else navigation.navigate('Animales');
  };

  if (lineas.length === 0) {
    return (
      <View style={s.empty}>
        <Text style={s.emptyEmoji}>🚜</Text>
        <Text style={s.emptyTit}>Sin líneas productivas</Text>
        <Text style={s.emptySub}>Entra a Mi perfil y elige tus líneas para configurar tu finca.</Text>
        <TouchableOpacity style={s.emptyBtn} onPress={()=>navigation.navigate('Perfil')}>
          <Text style={s.emptyBtnTxt}>Ir a Mi perfil</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={s.c} showsVerticalScrollIndicator={false}>
      <Text style={s.intro}>Tus líneas productivas configuradas</Text>

      {lineas.map(l => {
        const cfg = LINEAS_CONFIG[l.linea_codigo] || { color: Colors.primary };
        return (
          <TouchableOpacity key={l.id} style={[s.lineaCard, {borderLeftColor: cfg.color}]}
            onPress={() => navLinea(l)} activeOpacity={0.8}>
            <View style={[s.lineaEmojiWrap, {backgroundColor: cfg.color+'18'}]}>
              <Text style={s.lineaEmoji}>{l.emoji}</Text>
            </View>
            <View style={s.lineaBody}>
              <Text style={s.lineaNombre}>{l.nombre}</Text>
              <Text style={s.lineaDesc}>{l.descripcion}</Text>
              {l.cantidad_aprox > 0 && (
                <View style={[s.cantBadge, {backgroundColor: cfg.color+'20'}]}>
                  <Text style={[s.cantTxt, {color: cfg.color}]}>
                    {cantidadLinea(l)}
                  </Text>
                </View>
              )}
            </View>
            <Ionicons name="chevron-forward" size={20} color={cfg.color}/>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={s.editBtn} onPress={()=>navigation.navigate('Perfil')}>
        <Ionicons name="settings-outline" size={18} color={Colors.secondary}/>
        <Text style={s.editBtnTxt}>Editar líneas productivas</Text>
      </TouchableOpacity>

      <View style={{height:40}}/>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  c:{flex:1,backgroundColor:Colors.background},
  intro:{fontSize:14,color:Colors.textMuted,paddingHorizontal:Spacing.base,paddingTop:Spacing.lg,paddingBottom:Spacing.sm},
  lineaCard:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:Colors.surface,marginHorizontal:Spacing.base,marginBottom:Spacing.md,borderRadius:BorderRadius.xl,padding:Spacing.base,borderLeftWidth:4,...Shadows.small},
  lineaEmojiWrap:{width:50,height:50,borderRadius:25,alignItems:'center',justifyContent:'center'},
  lineaEmoji:{fontSize:26},
  lineaBody:{flex:1,gap:3},
  lineaNombre:{fontSize:16,fontWeight:'700',color:Colors.textPrimary},
  lineaDesc:{fontSize:12,color:Colors.textMuted},
  cantBadge:{alignSelf:'flex-start',paddingHorizontal:8,paddingVertical:3,borderRadius:999,marginTop:4},
  cantTxt:{fontSize:11,fontWeight:'700'},
  empty:{flex:1,alignItems:'center',justifyContent:'center',padding:40,gap:12},
  emptyEmoji:{fontSize:56},
  emptyTit:{fontSize:20,fontWeight:'800',color:Colors.textPrimary},
  emptySub:{fontSize:14,color:Colors.textMuted,textAlign:'center',lineHeight:20},
  emptyBtn:{backgroundColor:Colors.secondary,borderRadius:BorderRadius.xl,paddingHorizontal:24,paddingVertical:12,marginTop:8},
  emptyBtnTxt:{fontSize:15,fontWeight:'700',color:'#fff'},
  editBtn:{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'center',marginTop:8,padding:Spacing.base},
  editBtnTxt:{fontSize:14,color:Colors.secondary,fontWeight:'600'},
});
