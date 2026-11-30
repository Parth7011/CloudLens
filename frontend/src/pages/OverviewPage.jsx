import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  PiggyBank,
  BarChart3,
  RefreshCw,
  AlertCircle,
  Activity,
  Pause,
  Play,
  Calendar
} from 'lucide-react';
import AppSidebar from '../components/AppSidebar.jsx';
import DashboardHeader from '../components/DashboardHeader.jsx';
import KPISummaryGrid from '../components/KPISummaryGrid.jsx';
import SpendTrendChart from '../components/SpendTrendChart.jsx';
import TopServicesCard from '../components/TopServicesCard.jsx';
import RecentAnomaliesCard from '../components/RecentAnomaliesCard.jsx';
import { getOverviewSummary, triggerServiceScan } from '../services/costRepository.js';
import { formatUSD } from '../utils/currency.js';

export default function OverviewPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState('123456789012');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [liveMonitoring, setLiveMonitoring] = useState(true);
  const [lastPolledAt, setLastPolledAt] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const loadData = async (silent = false, monthOverride = null) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const targetMonth = monthOverride !== null ? monthOverride : selectedMonth;
      const data = await getOverviewSummary(targetMonth || null);
      setKpis(data);
      if (!targetMonth && data.selectedMonth) {
        setSelectedMonth(data.selectedMonth);
      }
      setLastPolledAt(new Date());
    } catch (err) {
      if (!silent) {
        setError('Unable to load AWS overview telemetry. Please retry.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [selectedAccount, selectedMonth]);

  // Continuous service monitoring polling every 10 seconds
  useEffect(() => {
    if (!liveMonitoring) return undefined;
    const timer = setInterval(() => {
      loadData(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [liveMonitoring, selectedMonth, selectedAccount]);

  const handleManualScan = async () => {
    setScanning(true);
    try {
      const result = await triggerServiceScan();
      setScanResult(result);
      await loadData(true);
    } catch (err) {
      // ignore
    } finally {
      setScanning(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: '#f8f8fc',
        color: '#181824'
      }}
    >
      {/* Persistent App Sidebar */}
      <AppSidebar />

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header */}
        <DashboardHeader
          title="Executive Overview"
          subtitle="Synthetic AWS spending telemetry, budget pacing, and anomaly alerts"
          selectedAccount={selectedAccount}
          onAccountChange={setSelectedAccount}
          dateRange={kpis?.periodLabel || 'November 2026'}
          onRefresh={() => loadData(false)}
        />

        {/* Dashboard Canvas */}
        <main style={{ padding: 'clamp(16px, 2.5vw, 28px)', flex: 1 }}>
          {loading ? (
            <div
              style={{
                height: '400px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                color: '#575783'
              }}
            >
              <RefreshCw size={24} className="animate-spin" color="#2d62ff" />
              <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                Ingesting AWS telemetry for Account {selectedAccount}...
              </span>
            </div>
          ) : error ? (
            <div
              style={{
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '16px',
                padding: '24px',
                textAlign: 'center',
                maxWidth: '480px',
                margin: '40px auto',
                color: '#991b1b'
              }}
            >
              <AlertCircle size={28} style={{ margin: '0 auto 10px auto' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>Telemetry Error</h3>
              <p style={{ fontSize: '0.85rem', marginBottom: '16px' }}>{error}</p>
              <button
                onClick={loadData}
                style={{
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Retry Telemetry Ingestion
              </button>
            </div>
          ) : kpis?.isEmpty ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e0e0eb',
                borderRadius: '16px',
                padding: '36px 24px',
                textAlign: 'center',
                maxWidth: '520px',
                margin: '40px auto',
                color: '#181824'
              }}
            >
              <BarChart3 size={32} color="#2d62ff" style={{ margin: '0 auto 12px auto' }} />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '6px' }}>
                No Billing Records Found
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#575783', marginBottom: '18px' }}>
                This account does not have any imported AWS billing records yet. Connect an integration or upload a billing CSV to populate your overview.
              </p>
              <Link
                to="/integrations"
                style={{
                  display: 'inline-block',
                  backgroundColor: '#2d62ff',
                  color: '#ffffff',
                  padding: '9px 20px',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  textDecoration: 'none'
                }}
              >
                Go to Integrations
              </Link>
            </div>
          ) : (
            <>
              {/* Synthetic Dataset Transparency Banner */}
              {(kpis?.isDemo || kpis?.demoBanner) && (
                <div
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '12px',
                    padding: '12px 18px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    boxShadow: '0 2px 8px rgba(37, 99, 235, 0.04)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span
                      style={{
                        backgroundColor: '#2d62ff',
                        color: '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        letterSpacing: '0.04em'
                      }}
                    >
                      SYNTHETIC DEMO
                    </span>
                    <span style={{ fontSize: '0.85rem', color: '#1e40af', fontWeight: 600 }}>
                      {kpis.demoBanner || 'SYNTHETIC DEMO DATA – Illustrative AWS billing data, January 2023 – November 2026.'}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: '#3b82f6', fontWeight: 600 }}>
                    Account: {kpis?.account?.accountName || 'AWS Demo Account'} ({kpis?.account?.accountId || '123456789012'})
                  </span>
                </div>
              )}

              {/* Continuous Live Service Monitoring & Period Bar */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e0e0eb',
                  borderRadius: '14px',
                  padding: '12px 18px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  boxShadow: '0 2px 10px rgba(24, 24, 36, 0.03)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: liveMonitoring ? '#ebfff5' : '#f4f4f8',
                      color: liveMonitoring ? '#114e0b' : '#575783',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '9999px'
                    }}
                  >
                    <Activity size={13} />
                    {liveMonitoring ? 'Continuous Monitoring Active (10s)' : 'Monitoring Paused'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#575783' }}>
                    {kpis?.isLive ? 'Live Neon PostgreSQL' : 'Offline Fallback'} &bull;{' '}
                    {kpis?.activeServicesCount || kpis?.serviceMonitors?.length || 0} Web Services Watched
                    {lastPolledAt ? ` • Last synced ${lastPolledAt.toLocaleTimeString()}` : ''}
                  </span>
                  {scanResult && (
                    <span style={{ fontSize: '0.78rem', color: '#2d62ff', fontWeight: 600 }}>
                      Scan OK: {scanResult.recordsScanned.toLocaleString()} records checked, {scanResult.activeAlerts} active alert(s)
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {kpis?.availableMonths?.length > 0 && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} color="#575783" />
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        style={{
                          backgroundColor: '#f8f8fc',
                          border: '1px solid #e0e0eb',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          color: '#181824',
                          cursor: 'pointer'
                        }}
                      >
                        {kpis.availableMonths.map((m) => (
                          <option key={m} value={m}>
                            Billing Month: {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setLiveMonitoring(!liveMonitoring)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: '#f8f8fc',
                      border: '1px solid #e0e0eb',
                      borderRadius: '8px',
                      padding: '6px 11px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#181824',
                      cursor: 'pointer'
                    }}
                  >
                    {liveMonitoring ? <Pause size={13} /> : <Play size={13} />}
                    {liveMonitoring ? 'Pause' : 'Resume'}
                  </button>

                  <button
                    type="button"
                    onClick={handleManualScan}
                    disabled={scanning}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#181824',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '7px 12px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={13} className={scanning ? 'animate-spin' : ''} />
                    {scanning ? 'Scanning...' : 'Scan Services Now'}
                  </button>
                </div>
              </div>

              {/* Row 1: Primary KPI Summary Grid */}
              <KPISummaryGrid kpis={kpis} />

              {/* Live Web Services Monitor Panel */}
              {kpis?.serviceMonitors?.length > 0 && (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e0e0eb',
                    borderRadius: '16px',
                    padding: '20px 22px',
                    marginBottom: '24px',
                    boxShadow: '0 4px 14px rgba(24, 24, 36, 0.03)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#181824' }}>
                        Monitored Web Services &amp; Anomaly Watch ({kpis.periodLabel})
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#575783' }}>
                        Live service-level spend, usage volume, and anomaly health from Neon PostgreSQL
                      </p>
                    </div>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#181824' }}>
                      Lifetime Account Spend: {formatUSD(kpis?.meta?.lifetimeSpend || 0)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: '12px'
                    }}
                  >
                    {kpis.serviceMonitors.map((svc) => (
                      <div
                        key={svc.service}
                        style={{
                          backgroundColor: '#f8f8fc',
                          border: svc.status === 'anomaly' ? '1px solid #fcd34d' : '1px solid #e0e0eb',
                          borderRadius: '12px',
                          padding: '12px 14px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#181824' }}>{svc.service}</span>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: '9999px',
                              backgroundColor: svc.status === 'anomaly' ? '#fef3c7' : '#ebfff5',
                              color: svc.status === 'anomaly' ? '#b45309' : '#114e0b'
                            }}
                          >
                            {svc.status === 'anomaly' ? 'Spike Watch' : 'Normal'}
                          </span>
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#181824' }}>
                          {formatUSD(svc.spend)}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#575783', marginTop: '4px' }}>
                          {svc.percentage}% of spend &bull; {svc.recordCount.toLocaleString()} events
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Row 2: Spend Trend Chart & Top Services Breakdown */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
                  gap: '20px',
                  marginBottom: '24px'
                }}
              >
                <SpendTrendChart dailyTrend={kpis?.dailyTrend} />
                <TopServicesCard topServices={kpis?.topServices} />
              </div>

              {/* Row 3: Operational Triage & Cost Actions */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
                  gap: '20px'
                }}
              >
                {/* Recent Flagged Anomalies */}
                <RecentAnomaliesCard />

                {/* Quick Action & Cost Recommendations Hub */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e0e0eb',
                    padding: '24px',
                    boxShadow: '0 4px 14px rgba(24, 24, 36, 0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <div>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#181824' }}>
                          Cloud Cost Governance & Health
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: '#575783', marginTop: '2px' }}>
                          Deterministic health status across active policies
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          backgroundColor: '#ebfff5',
                          color: '#114e0b',
                          padding: '3px 8px',
                          borderRadius: '9999px'
                        }}
                      >
                        94% Compliant
                      </span>
                    </div>

                    {/* Policy List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <Link
                        to="/budgets"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          backgroundColor: '#f8f8fc',
                          border: '1px solid #e0e0eb',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2d62ff')}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e0e0eb')}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#e0e0ff', color: '#2d62ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <PiggyBank size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#181824' }}>Production Budget Target</div>
                            <div style={{ fontSize: '0.74rem', color: '#575783' }}>85.7% of $50,000 ceiling consumed</div>
                          </div>
                        </div>
                        <ArrowRight size={14} color="#575783" />
                      </Link>

                      <Link
                        to="/optimization"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          backgroundColor: '#f8f8fc',
                          border: '1px solid #e0e0eb',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2d62ff')}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e0e0eb')}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#ebfff5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Sparkles size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#181824' }}>Right-Sizing & Idle Resources</div>
                            <div style={{ fontSize: '0.74rem', color: '#575783' }}>$6,840/mo recoverable across 5 recommendations</div>
                          </div>
                        </div>
                        <ArrowRight size={14} color="#575783" />
                      </Link>

                      <Link
                        to="/costs"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          backgroundColor: '#f8f8fc',
                          border: '1px solid #e0e0eb',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2d62ff')}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e0e0eb')}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#f3f4f8', color: '#181824', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BarChart3 size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#181824' }}>Multidimensional Explorer</div>
                            <div style={{ fontSize: '0.74rem', color: '#575783' }}>Filter by Region, Service, and Environment tags</div>
                          </div>
                        </div>
                        <ArrowRight size={14} color="#575783" />
                      </Link>
                    </div>
                  </div>

                  {/* Trust Footer */}
                  <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #f0f0f5', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#575783' }}>
                    <ShieldCheck size={14} color="#10b981" />
                    <span>Deterministic telemetry synced with AWS Cost Explorer API</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
