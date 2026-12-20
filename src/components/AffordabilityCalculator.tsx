import { useMemo, useState } from 'react';
import { IoCalculatorOutline } from 'react-icons/io5';
import { COLORS } from '../constants/theme';

interface AffordabilityCalculatorProps {
  initialRent?: number;
  initialBudget?: number;
  compact?: boolean;
}

export function AffordabilityCalculator({
  initialRent = 45000,
  initialBudget = 75000,
  compact = false,
}: AffordabilityCalculatorProps) {
  const [rent, setRent] = useState(String(initialRent));
  const [utilities, setUtilities] = useState('6500');
  const [internet, setInternet] = useState('4500');
  const [transport, setTransport] = useState('5000');
  const [food, setFood] = useState('15000');
  const [budget, setBudget] = useState(String(initialBudget));
  const [roommates, setRoommates] = useState(1);
  const [depositMonths, setDepositMonths] = useState(1);

  const calc = useMemo(() => {
    const r = Math.max(0, Number(rent) || 0);
    const u = Math.max(0, Number(utilities) || 0);
    const net = Math.max(0, Number(internet) || 0);
    const t = Math.max(0, Number(transport) || 0);
    const f = Math.max(0, Number(food) || 0);
    const b = Math.max(1, Number(budget) || 1);

    const sharedTotal = r + u + net;
    const housingShare = Math.round(sharedTotal / roommates);
    const totalMonthly = housingShare + t + f;
    const moveInCost = Math.round((r * (1 + depositMonths)) / roommates);
    const remaining = b - totalMonthly;
    const rentPct = Math.round((housingShare / b) * 100);
    const totalPct = Math.round((totalMonthly / b) * 100);

    let status: 'comfortable' | 'tight' | 'over' = 'comfortable';
    let statusText = 'Comfortable fit for your budget';
    if (totalMonthly > b) {
      status = 'over';
      statusText = 'Over budget — consider splitting rent or lowering utilities';
    } else if (rentPct > 55 || totalPct > 90) {
      status = 'tight';
      statusText = 'Tight budget — little cushion left for emergencies';
    }

    return {
      housingShare,
      totalMonthly,
      moveInCost,
      remaining,
      rentPct,
      totalPct,
      status,
      statusText,
    };
  }, [rent, utilities, internet, transport, food, budget, roommates, depositMonths]);

  return (
    <div className={`calc-card${compact ? ' compact' : ''}`}>
      <div className="calc-header">
        <IoCalculatorOutline size={20} color={COLORS.deepGreen} />
        <h3 className="calc-title">Rent & Affordability Calculator (JMD)</h3>
      </div>

      <div className="calc-grid">
        <label className="calc-field">
          <span>Monthly Rent</span>
          <input
            type="number"
            min="0"
            value={rent}
            onChange={(e) => setRent(e.target.value)}
          />
        </label>
        <label className="calc-field">
          <span>Monthly Budget / Allowance</span>
          <input
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>
        <label className="calc-field">
          <span>Utilities (JPS / Water)</span>
          <input
            type="number"
            min="0"
            value={utilities}
            onChange={(e) => setUtilities(e.target.value)}
          />
        </label>
        <label className="calc-field">
          <span>Internet / Wi-Fi</span>
          <input
            type="number"
            min="0"
            value={internet}
            onChange={(e) => setInternet(e.target.value)}
          />
        </label>
        <label className="calc-field">
          <span>Transport / Commute</span>
          <input
            type="number"
            min="0"
            value={transport}
            onChange={(e) => setTransport(e.target.value)}
          />
        </label>
        <label className="calc-field">
          <span>Food & Essentials</span>
          <input
            type="number"
            min="0"
            value={food}
            onChange={(e) => setFood(e.target.value)}
          />
        </label>
      </div>

      <div className="calc-splits">
        <div>
          <span className="calc-sub-label">Split Housing With</span>
          <div className="chip-row">
            {[1, 2, 3, 4].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setRoommates(count)}
                className={`chip${roommates === count ? ' active' : ''}`}
              >
                {count === 1 ? 'Solo' : `${count} ppl`}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="calc-sub-label">Security Deposit</span>
          <div className="chip-row">
            {[0, 1, 2].map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => setDepositMonths(months)}
                className={`chip${depositMonths === months ? ' active' : ''}`}
              >
                {months === 0 ? 'None' : `${months} mo`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`calc-summary ${calc.status}`}>
        <div className="calc-summary-grid">
          <div>
            <p className="calc-metric-label">Your Housing Share</p>
            <p className="calc-metric-val">${calc.housingShare.toLocaleString()}</p>
          </div>
          <div>
            <p className="calc-metric-label">Total Monthly Cost</p>
            <p className="calc-metric-val">${calc.totalMonthly.toLocaleString()}</p>
          </div>
          <div>
            <p className="calc-metric-label">Upfront Move-In</p>
            <p className="calc-metric-val">${calc.moveInCost.toLocaleString()}</p>
          </div>
          <div>
            <p className="calc-metric-label">Remaining</p>
            <p className="calc-metric-val">
              {calc.remaining >= 0 ? '+' : '-'}${Math.abs(calc.remaining).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="calc-bar-track">
          <div
            className={`calc-bar-fill ${calc.status}`}
            style={{ width: `${Math.min(100, calc.totalPct)}%` }}
          />
        </div>
        <p className="calc-status-line">
          <strong>{calc.totalPct}% of budget</strong> ({calc.rentPct}% housing) — {calc.statusText}
        </p>
      </div>
    </div>
  );
}
