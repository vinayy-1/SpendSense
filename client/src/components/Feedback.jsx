import React from 'react';
import { AlertCircle } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="center-state">
      <div className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="center-state">
      {Icon && <Icon size={36} strokeWidth={1.6} color="#94a3b8" />}
      <h3 style={{ color: 'var(--text)', fontSize: 15, fontWeight: 600 }}>{title}</h3>
      {description && <p style={{ maxWidth: 340, fontSize: 13 }}>{description}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-banner" role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertCircle size={17} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
