import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>UR</Text>
        </View>
        <Text style={styles.headerTitle}>Uncle Rami's Properties</Text>
        <Text style={styles.headerSubtitle}>Rental Management System</Text>
        <View style={styles.divider} />
        <Text style={styles.headerHint}>Select a property to manage billing</Text>
      </View>

      {/* Property Cards */}
      <View style={styles.cardsContainer}>
        {/* KUKU House Card */}
        <TouchableOpacity
          style={[styles.propertyCard, styles.kukuCard]}
          onPress={() => navigation.navigate('KukuHouse')}
          activeOpacity={0.85}
        >
          <View style={styles.cardIconContainer}>
            <Text style={styles.cardIcon}>🏠</Text>
          </View>
          <Text style={styles.cardTitle}>KUKU House</Text>
          <Text style={styles.cardSubtitle}>Small Apartment Complex</Text>
          <View style={styles.cardUnits}>
            <View style={styles.unitBadge}><Text style={styles.unitBadgeText}>House A</Text></View>
            <View style={styles.unitBadge}><Text style={styles.unitBadgeText}>House B</Text></View>
            <View style={styles.unitBadge}><Text style={styles.unitBadgeText}>House C</Text></View>
          </View>
          <Text style={styles.cardDescription}>
            Automated electricity calculation + manual billing
          </Text>
          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>Manage Bills →</Text>
          </View>
        </TouchableOpacity>

        {/* Inflamable House Card */}
        <TouchableOpacity
          style={[styles.propertyCard, styles.inflamableCard]}
          onPress={() => navigation.navigate('InflamableHouse')}
          activeOpacity={0.85}
        >
          <View style={styles.cardIconContainer}>
            <Text style={styles.cardIcon}>🏢</Text>
          </View>
          <Text style={styles.cardTitle}>Inflamable House</Text>
          <Text style={styles.cardSubtitle}>Multi-Tenant Building</Text>
          <View style={styles.cardUnits}>
            <View style={[styles.unitBadge, styles.inflamableBadge]}>
              <Text style={styles.unitBadgeText}>Dynamic Tenants</Text>
            </View>
          </View>
          <Text style={styles.cardDescription}>
            Fully manual billing for all utilities
          </Text>
          <View style={styles.arrowContainer}>
            <Text style={[styles.arrow, styles.inflamableArrow]}>Manage Bills →</Text>
          </View>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>
        Bills are sent directly to tenant phones via SMS
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1B4F72',
  },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E67E22',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#AED6F1',
    marginTop: 4,
    textAlign: 'center',
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: '#E67E22',
    marginVertical: 14,
    borderRadius: 2,
  },
  headerHint: {
    fontSize: 13,
    color: '#D6EAF8',
    fontStyle: 'italic',
  },
  cardsContainer: {
    flex: 1,
    paddingHorizontal: 16,
    gap: 16,
  },
  propertyCard: {
    borderRadius: 18,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  kukuCard: {
    backgroundColor: '#fff',
  },
  inflamableCard: {
    backgroundColor: '#fff',
  },
  cardIconContainer: {
    marginBottom: 8,
  },
  cardIcon: {
    fontSize: 36,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B4F72',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#7F8C8D',
    marginBottom: 12,
  },
  cardUnits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  unitBadge: {
    backgroundColor: '#D6EAF8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  inflamableBadge: {
    backgroundColor: '#FDEBD0',
  },
  unitBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1B4F72',
  },
  cardDescription: {
    fontSize: 13,
    color: '#5D6D7E',
    lineHeight: 18,
    marginBottom: 14,
  },
  arrowContainer: {
    alignSelf: 'flex-end',
  },
  arrow: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B4F72',
  },
  inflamableArrow: {
    color: '#E67E22',
  },
  footer: {
    textAlign: 'center',
    color: '#85C1E9',
    fontSize: 12,
    paddingVertical: 16,
    fontStyle: 'italic',
  },
});
