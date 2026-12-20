import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 44, fontWeight: 700, color: 'var(--primary)' }}>404</h1>
        <h2 style={{ fontSize: 18, marginTop: 8 }}>Page not found</h2>
        <p className="auth-subtitle">The page you requested doesn’t exist or has been moved.</p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
