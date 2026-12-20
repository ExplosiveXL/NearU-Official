import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS } from '../constants/theme';

interface AffordabilityCalculatorProps {
  initialRent?: number;
  initialBudget?: number;
  currency?: 'JMD' | 'USD';
  compact?: boolean;
}

export function AffordabilityCalculator({
  initialRent = 45000,
  initialBudget = 60000,
  currency = 'JMD',
  compact = false,
}: AffordabilityCalculatorProps) {
  const [rentStr, setRentStr] = useState(String(initialRent));
  const [utilitiesStr, setUtilitiesStr] = useState(currency === 'USD' ? '80' : '8500');
  const [internetStr, setInternetStr] = useState(currency === 'USD' ? '40' : '4500');
  const [transportStr, setTransportStr] = useState(currency === 'USD' ? '50' : '6000');
  const [roommates, setRoommates] = useState(1);
  const [depositMonths, setDepositMonths] = useState(1);
  const [budgetStr, setBudgetStr] = useState(String(initialBudget));

  const calc = useMemo(() => {
    const num = (s: string) => Math.max(0, Number(s.replace(/[^0-9.]/g, '')) || 0);
    const rent = num(rentStr);
    const utilities = num(utilitiesStr);
    const internet = num(internetStr);
    const transport = num(transportStr);
    const budget = num(budgetStr);

    const sharedTotal = rent + utilities + internet;
    const yourHousingShare = sharedTotal / Math.max(roommates, 1);
    const totalMonthly = yourHousingShare + transport;
    const moveInCost = (rent / Math.max(roommates, 1)) * (1 + depositMonths);
    const semesterCost = yourHousingShare * 4 + transport * 4;
    const remaining = budget - totalMonthly;
    const pct = budget > 0 ? Math.min(100, Math.round((totalMonthly / budget) * 100)) : 0;

    return { yourHousingShare, totalMonthly, moveInCost, semesterCost, remaining, pct, budget };
  }, [rentStr, utilitiesStr, internetStr, transportStr, roommates, depositMonths, budgetStr]);

  const sym = currency === 'USD' ? 'USD $' : 'JMD $';
  const fmt = (n: number) => `${sym}${Math.round(n).toLocaleString()}`;
  const isOver = calc.budget > 0 && calc.remaining < 0;

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      {!compact ? <Text style={styles.title}>Rent & Affordability Calculator</Text> : null}

      <View style={styles.grid}>
        <View style={styles.field}>
          <Text style={styles.label}>Monthly Rent</Text>
          <TextInput
            style={styles.input}
            value={rentStr}
            onChangeText={setRentStr}
            keyboardType="numeric"
            placeholder="45000"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Your Budget / mo</Text>
          <TextInput
            style={styles.input}
            value={budgetStr}
            onChangeText={setBudgetStr}
            keyboardType="numeric"
            placeholder="60000"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Utilities (JPS/Water)</Text>
          <TextInput
            style={styles.input}
            value={utilitiesStr}
            onChangeText={setUtilitiesStr}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Wi-Fi / Internet</Text>
          <TextInput
            style={styles.input}
            value={internetStr}
            onChangeText={setInternetStr}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Transport / mo</Text>
          <TextInput
            style={styles.input}
            value={transportStr}
            onChangeText={setTransportStr}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.chipRow}>
        <Text style={styles.label}>Split rent with:</Text>
        <View style={styles.chips}>
          {[1, 2, 3, 4].map((count) => (
            <Pressable
              key={count}
              onPress={() => setRoommates(count)}
              style={[styles.chip, roommates === count && styles.chipActive]}
            >
              <Text style={[styles.chipText, roommates === count && styles.chipTextActive]}>
                {count === 1 ? 'Solo' : `${count} people`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.chipRow}>
        <Text style={styles.label}>Security deposit:</Text>
        <View style={styles.chips}>
          {[0, 1, 2].map((months) => (
            <Pressable
              key={months}
              onPress={() => setDepositMonths(months)}
              style={[styles.chip, depositMonths === months && styles.chipActive]}
            >
              <Text style={[styles.chipText, depositMonths === months && styles.chipTextActive]}>
                {months === 0 ? 'None' : `${months} mo`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Your housing share / mo</Text>
          <Text style={styles.summaryVal}>{fmt(calc.yourHousingShare)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total monthly (incl. transport)</Text>
          <Text style={styles.summaryTotal}>{fmt(calc.totalMonthly)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Upfront move-in cost</Text>
          <Text style={styles.summaryVal}>{fmt(calc.moveInCost)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Est. 4-month semester</Text>
          <Text style={styles.summaryVal}>{fmt(calc.semesterCost)}</Text>
        </View>

        {calc.budget > 0 ? (
          <View style={styles.barWrap}>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${calc.pct}%`,
                    backgroundColor: isOver ? COLORS.danger : COLORS.primaryGreen,
                  },
                ]}
              />
            </View>
            <Text style={[styles.barHint, isOver && { color: COLORS.danger }]}>
              {isOver
                ? `${fmt(Math.abs(calc.remaining))} over your monthly budget`
                : `${fmt(calc.remaining)} left over each month (${calc.pct}% used)`}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  cardCompact: { padding: 12 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  field: {
    width: '48%',
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.mutedInk,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  chipRow: { gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    backgroundColor: COLORS.softGreenBg,
    borderColor: COLORS.primaryGreen,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  chipTextActive: { color: COLORS.deepGreen, fontWeight: '700' },
  summary: {
    backgroundColor: COLORS.softGreenBg,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 12, color: COLORS.mutedInk, fontWeight: '600' },
  summaryVal: { fontSize: 13, color: COLORS.ink, fontWeight: '800' },
  summaryTotal: { fontSize: 15, color: COLORS.ink, fontWeight: '800' },
  barWrap: { marginTop: 6, gap: 4 },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.12)',
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 999 },
  barHint: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
});
