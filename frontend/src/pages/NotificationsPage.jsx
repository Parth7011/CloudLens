import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AppSidebar from '../components/AppSidebar.jsx';
import DashboardHeader from '../components/DashboardHeader.jsx';
import { getNotificationsFeed } from '../services/costRepository.js';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  X,
  ArrowRight,
  Info,
  XCircle,
  AlertCircle
} from 'lucide-react';

const READ_STORAGE_KEY = 'cloudlens_read_notifications';
const DISMISSED_STORAGE_KEY = 'cloudlens_dismissed_notifications';

function loadIdSet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveIdSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
}

const FILTER_TABS = ['All', 'Unread', 'Budget', 'Anomaly', 'Sync'];

function getIconForNotification(type, severity) {
  const iconProps = { size: 18 };
  if (type === 'anomaly') {
    if (severity === 'critical' || severity === 'high') return { el: <AlertOctagon {...iconProps} />, bg: '#fee2e2', color: '#dc2626' };
    return { el: <AlertTriangle {...iconProps} />, bg: '#fef3c7', color: '#d97706' };
  }
  if (type === 'budget') {
    if (severity === 'critical') return { el: <AlertOctagon {...iconProps} />, bg: '#fee2e2', color: '#dc2626' };
    return { el: <AlertTriangle {...iconProps} />, bg: '#fef3c7', color: '#d97706' };
  }
  if (type === 'sync') {
    if (severity === 'error') return { el: <XCircle {...iconProps} />, bg: '#fee2e2', color: '#dc2626' };
    return { el: <RefreshCw {...iconProps} />, bg: '#eef2ff', color: '#2d62ff' };
  }
  return { el: <Info {...iconProps} />, bg: '#f0fdf4', color: '#16a34a' };
}

function getTypeBadge(type, severity) {
  const labels = {
    anomaly: 'Anomaly',
    budget: 'Budget Alert',
    sync: severity === 'error' ? 'Sync Failed' : 'Sync Complete',
    system: 'System',
  };
  const styles = {
    anomaly: { bg: severity === 'critical' || severity === 'high' ? '#fee2e2' : '#fef3c7', color: severity === 'critical' || severity === 'high' ? '#dc2626' : '#d97706' },
    budget: { bg: severity === 'critical' ? '#fee2e2' : '#fef3c7', color: severity === 'critical' ? '#dc2626' : '#d97706' },
    sync: { bg: severity === 'error' ? '#fee2e2' : '#dcfce7', color: severity === 'error' ? '#dc2626' : '#16a34a' },
    system: { bg: '#f0f0f5', color: '#575783' },
  };
  const style = styles[type] || styles.system;
  return { label: labels[type] || type, ...style };
}

function getLinkLabel(type) {
  if (type === 'anomaly') return '→ View Anomaly';
  if (type === 'budget') return '→ View Budget';
  if (type === 'sync') return '→ View Integrations';
  return '→ View Details';
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedAccount, setSelectedAccount] = useState('123456789012');
  const requestIdRef = useRef(0);

  const fetchNotifications = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const feed = await getNotificationsFeed();
      if (reqId !== requestIdRef.current) return;
      const readSet = loadIdSet(READ_STORAGE_KEY);
      const dismissedSet = loadIdSet(DISMISSED_STORAGE_KEY);
      const hydrated = feed
        .filter((n) => !dismissedSet.has(n.id))
        .map((n) => ({ ...n, read: n.read || readSet.has(n.id) }));
      setNotifications(hydrated);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error('Failed to load notifications:', err);
      setError(err.message || 'Unable to load notifications from backend telemetry. Please retry.');
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [selectedAccount]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (activeFilter === 'Unread') return !n.read;
      if (activeFilter === 'Budget') return n.type === 'budget';
      if (activeFilter === 'Anomaly') return n.type === 'anomaly';
      if (activeFilter === 'Sync') return n.type === 'sync';
      return true;
    });
  }, [notifications, activeFilter]);

  const markAllRead = () => {
    const readSet = loadIdSet(READ_STORAGE_KEY);
    notifications.forEach((n) => readSet.add(n.id));
    saveIdSet(READ_STORAGE_KEY, readSet);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id) => {
    const readSet = loadIdSet(READ_STORAGE_KEY);
    readSet.add(id);
    saveIdSet(READ_STORAGE_KEY, readSet);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const dismiss = (id) => {
    const dismissedSet = loadIdSet(DISMISSED_STORAGE_KEY);
    dismissedSet.add(id);
    saveIdSet(DISMISSED_STORAGE_KEY, dismissedSet);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8f8fc' }}>
      <AppSidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowY: 'auto' }}>
        <DashboardHeader
          title="Notification Center"
          subtitle="Live alerts derived from Neon PostgreSQL anomalies, budgets, and billing imports"
          selectedAccount={selectedAccount}
          onAccountChange={setSelectedAccount}
          onRefresh={fetchNotifications}
        />
        <main style={{ padding: '24px 28px', maxWidth: '1440px', width: '100%', margin: '0 auto' }}>

          {error && (
            <div style={{
              marginBottom: '20px', padding: '14px 18px', borderRadius: '10px',
              backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} /> {error}
              </span>
              <button
                onClick={fetchNotifications}
                style={{
                  padding: '5px 12px', borderRadius: '6px', border: '1px solid #fca5a5',
                  backgroundColor: '#ffffff', color: '#b91c1c', fontWeight: 600, cursor: 'pointer'
                }}
              >
                Retry
              </button>
            </div>
          )}

          {loading && notifications.length === 0 && (
            <div style={{
              backgroundColor: '#ffffff', border: '1px solid #e0e0eb', borderRadius: '12px',
              padding: '40px', textAlign: 'center', color: '#575783', marginBottom: '20px'
            }}>
              <RefreshCw size={20} style={{ animation: 'spin 1s linear infinite', display: 'block', margin: '0 auto 10px' }} />
              Loading live telemetry alerts...
            </div>
          )}

          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bell size={20} color="#181824" />
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#181824', fontFamily: 'var(--font-display)' }}>Alert Feed</span>
              </div>
              {unreadCount > 0 && (
                <span style={{
                  padding: '3px 10px', borderRadius: '9999px',
                  backgroundColor: '#2d62ff', color: '#ffffff',
                  fontSize: '0.75rem', fontWeight: 700,
                }}>
                  {unreadCount} Unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 16px', borderRadius: '9px',
                  backgroundColor: '#ffffff', border: '1px solid #e0e0eb',
                  color: '#181824', fontWeight: 700, fontSize: '0.82rem',
                  cursor: 'pointer', transition: 'all 0.15s ease',
                }}
              >
                <CheckCircle2 size={14} color="#16a34a" />
                Mark All as Read
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  style={{
                    padding: '7px 16px', borderRadius: '9px',
                    border: isActive ? '1.5px solid #2d62ff' : '1.5px solid #e0e0eb',
                    backgroundColor: isActive ? '#eef2ff' : '#ffffff',
                    color: isActive ? '#2d62ff' : '#575783',
                    fontWeight: 700, fontSize: '0.82rem',
                    cursor: 'pointer', transition: 'all 0.15s ease',
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Notification Feed */}
          {filtered.length === 0 ? (
            // Empty State
            <div style={{
              backgroundColor: '#ffffff', border: '1px solid #e0e0eb', borderRadius: '16px',
              padding: '60px 24px', textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <ShieldCheck size={26} color="#16a34a" />
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#181824', fontFamily: 'var(--font-display)', marginBottom: '6px' }}>All caught up!</div>
              <div style={{ fontSize: '0.85rem', color: '#575783' }}>No notifications to show for the selected filter.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filtered.map((notif) => {
                const icon = getIconForNotification(notif.type, notif.severity);
                const badge = getTypeBadge(notif.type, notif.severity);
                const linkLabel = getLinkLabel(notif.type);
                return (
                  <div
                    key={notif.id}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e0e0eb',
                      borderLeft: notif.read ? '1px solid #e0e0eb' : '3px solid #2d62ff',
                      borderRadius: '12px',
                      padding: '16px 18px',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.02)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '14px',
                      transition: 'box-shadow 0.15s ease',
                    }}
                  >
                    {/* Icon */}
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
                      backgroundColor: icon.bg, color: icon.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {icon.el}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#181824' }}>{notif.title}</span>
                          <span style={{
                            padding: '2px 8px', borderRadius: '9999px', fontSize: '0.7rem', fontWeight: 700,
                            backgroundColor: badge.bg, color: badge.color,
                          }}>{badge.label}</span>
                          {!notif.read && (
                            <span style={{
                              width: '7px', height: '7px', borderRadius: '50%',
                              backgroundColor: '#2d62ff', display: 'inline-block', flexShrink: 0,
                            }} />
                          )}
                        </div>
                        <span style={{ fontSize: '0.75rem', color: '#575783', fontWeight: 500, whiteSpace: 'nowrap' }}>{notif.time}</span>
                      </div>
                      <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: '#575783', lineHeight: '1.5' }}>{notif.desc}</p>

                      {/* Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <Link
                          to={notif.link}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '4px',
                            fontSize: '0.78rem', fontWeight: 700, color: '#2d62ff',
                            textDecoration: 'none',
                          }}
                        >
                          {linkLabel} <ArrowRight size={12} />
                        </Link>
                        {!notif.read && (
                          <button
                            onClick={() => markRead(notif.id)}
                            style={{
                              padding: '4px 10px', borderRadius: '7px',
                              border: '1px solid #e0e0eb', backgroundColor: '#f8f8fc',
                              color: '#575783', fontWeight: 600, fontSize: '0.75rem',
                              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                            }}
                          >
                            <CheckCircle2 size={11} />
                            Mark as Read
                          </button>
                        )}
                        <button
                          onClick={() => dismiss(notif.id)}
                          style={{
                            padding: '4px 8px', borderRadius: '7px',
                            border: '1px solid #e0e0eb', backgroundColor: '#f8f8fc',
                            color: '#575783', fontWeight: 600, fontSize: '0.75rem',
                            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                          }}
                        >
                          <X size={11} />
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
