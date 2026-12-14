const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const axios = require('axios');
const os = require('os');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

const UPLOAD_DIR = path.join(__dirname, 'public', 'images', 'uploads');
try {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
} catch (_) { }

// Middleware
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve static flower images
app.use('/images', express.static(path.join(__dirname, 'public/images')));
app.use(express.static(path.join(__dirname, 'public/images')));

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Root Health Check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Petalio Blossom Backend REST API',
    database: 'petalio_blossom',
    time: new Date().toISOString()
  });
});

// Auto-initialize required tables and columns if they do not exist
async function initDatabaseTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS supplier_flowers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        supplier_user_id INT NOT NULL,
        flower_id INT NOT NULL,
        flower_name VARCHAR(120) NOT NULL,
        supply_capacity INT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('🌸 MySQL table supplier_flowers is ready');

    // Add columns if they do not exist on existing tables
    try {
      await pool.query('ALTER TABLE supplier_flowers ADD COLUMN supplier_user_id INT DEFAULT 3');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE order_items ADD COLUMN supplier_id INT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE notifications ADD COLUMN review_id INT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE notifications ADD COLUMN flower_id INT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE notifications ADD COLUMN order_code VARCHAR(40) NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE supplier_flowers ADD COLUMN flower_name VARCHAR(120) DEFAULT ""');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE supplier_flowers ADD COLUMN supply_capacity INT DEFAULT 100');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE supplier_flowers ADD COLUMN image_url TEXT NULL');
    } catch (_) { }
    try {
      await pool.query("ALTER TABLE supplier_flowers ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED'");
    } catch (_) { }
    try {
      await pool.query("ALTER TABLE flowers ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED'");
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE flowers ADD COLUMN rejection_reason VARCHAR(255) NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE supplier_flowers ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
    } catch (_) { }

    // Ensure notifications table exists with all required columns: (id, user_id, role, title, message, type, is_read, created_at)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        role VARCHAR(50) DEFAULT 'ALL',
        title VARCHAR(255) NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'SYSTEM',
        is_read TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    try { await pool.query('ALTER TABLE notifications ADD COLUMN id INT NULL'); } catch (_) { }
    try { await pool.query('UPDATE notifications SET id = notification_id WHERE id IS NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE notifications ADD COLUMN role VARCHAR(50) DEFAULT "ALL"'); } catch (_) { }
    try { await pool.query('ALTER TABLE notifications ADD COLUMN title VARCHAR(255) DEFAULT ""'); } catch (_) { }
    try { await pool.query('ALTER TABLE notifications ADD COLUMN message TEXT NOT NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE notifications ADD COLUMN type VARCHAR(50) DEFAULT "SYSTEM"'); } catch (_) { }
    try { await pool.query('ALTER TABLE notifications ADD COLUMN is_read TINYINT(1) DEFAULT 0'); } catch (_) { }
    try { await pool.query('UPDATE notifications SET is_read = 1 WHERE status = "READ"'); } catch (_) { }
    try { await pool.query('UPDATE notifications SET title = "Estate Alert" WHERE title IS NULL OR title = ""'); } catch (_) { }
    console.log('🌸 MySQL table notifications is ready');

    try {
      await pool.query('ALTER TABLE orders ADD COLUMN supplier_id INT DEFAULT NULL');
      await pool.query('UPDATE orders SET supplier_id = 3 WHERE supplier_id IS NULL');
    } catch (_) {
      try {
        const [supOrdCnt] = await pool.query('SELECT COUNT(*) AS c FROM orders WHERE supplier_id IS NOT NULL');
        if (Number(supOrdCnt[0]?.c || 0) === 0) {
          await pool.query('UPDATE orders SET supplier_id = 3 WHERE supplier_id IS NULL');
        }
      } catch (__) { }
    }
    try {
      await pool.query('ALTER TABLE orders ADD COLUMN fulfilment_status VARCHAR(50) DEFAULT "Preparing"');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE flowers ADD COLUMN supplier_id INT DEFAULT NULL');
      await pool.query('UPDATE flowers SET supplier_id = 3 WHERE supplier_id IS NULL');
    } catch (_) {
      try {
        const [supFlCnt] = await pool.query('SELECT COUNT(*) AS c FROM flowers WHERE supplier_id IS NOT NULL');
        if (Number(supFlCnt[0]?.c || 0) === 0) {
          await pool.query('UPDATE flowers SET supplier_id = 3 WHERE supplier_id IS NULL');
        }
      } catch (__) { }
    }
    try {
      await pool.query('ALTER TABLE flowers ADD COLUMN stock_quantity INT DEFAULT 100');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE flowers ADD COLUMN stock INT DEFAULT 100');
      await pool.query('UPDATE flowers SET stock = COALESCE(stock_quantity, 100) WHERE stock IS NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE supplier_payments ADD COLUMN supplier_id INT DEFAULT NULL');
      await pool.query('UPDATE supplier_payments SET supplier_id = 3 WHERE supplier_id IS NULL');
    } catch (_) {
      try {
        const [spCnt] = await pool.query('SELECT COUNT(*) AS c FROM supplier_payments WHERE supplier_id IS NOT NULL');
        if (Number(spCnt[0]?.c || 0) === 0) {
          await pool.query('UPDATE supplier_payments SET supplier_id = 3 WHERE supplier_id IS NULL');
        }
      } catch (__) { }
    }
    try { await pool.query('ALTER TABLE supplier_payments ADD COLUMN order_id INT NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE supplier_payments ADD COLUMN reference_note VARCHAR(120) NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE supplier_payments MODIFY COLUMN place_order_id INT NULL'); } catch (_) { }

    try {
      await pool.query('ALTER TABLE customers ADD COLUMN redeemed_points INT DEFAULT 0');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE customers ADD COLUMN bonus_wallet DECIMAL(10,2) DEFAULT 0');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE users ADD COLUMN redeemed_points INT DEFAULT 0');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE users ADD COLUMN bonus_wallet DECIMAL(10,2) DEFAULT 0');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255) NULL');
    } catch (_) {
      try {
        await pool.query('ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) NULL');
      } catch (__) { }
    }
    try {
      await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires DATETIME NULL');
    } catch (_) {
      try {
        await pool.query('ALTER TABLE users ADD COLUMN reset_token_expires DATETIME NULL');
      } catch (__) { }
    }

    try {
      await pool.query('ALTER TABLE suppliers ADD COLUMN supplier_code VARCHAR(30) DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query("UPDATE suppliers SET supplier_code = CONCAT('SUP-2026-', LPAD(supplier_id, 4, '0')) WHERE supplier_code IS NULL OR supplier_code = ''");
    } catch (_) { }

    try {
      await pool.query('ALTER TABLE rating_reviews ADD COLUMN flower_id INT DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE rating_reviews ADD COLUMN customer_id INT DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query(`
        UPDATE rating_reviews rr 
        JOIN order_items oi ON rr.order_id = oi.order_id 
        SET rr.flower_id = oi.flower_id 
        WHERE rr.flower_id IS NULL
      `);
    } catch (_) { }
    try {
      await pool.query(`
        UPDATE rating_reviews rr 
        JOIN orders o ON rr.order_id = o.order_id 
        SET rr.customer_id = o.customer_id 
        WHERE rr.customer_id IS NULL
      `);
    } catch (_) { }

    try {
      await pool.query('ALTER TABLE deliveries ADD COLUMN vehicle_number VARCHAR(50) DEFAULT "WP CAD-4521"');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE deliveries ADD COLUMN driver_name VARCHAR(100) DEFAULT "Sunil Shantha"');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE deliveries ADD COLUMN driver_phone VARCHAR(20) DEFAULT "+94 77 123 4567"');
    } catch (_) { }

    try {
      await pool.query('ALTER TABLE invoices ADD COLUMN customer_name VARCHAR(120) DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE invoices ADD COLUMN invoice_number VARCHAR(50) DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(100) NULL');
    } catch (_) {
      try {
        await pool.query('ALTER TABLE payments ADD COLUMN payment_reference VARCHAR(100) NULL');
      } catch (__) { }
    }
    try {
      await pool.query('ALTER TABLE deliveries ADD COLUMN destination_address VARCHAR(255) DEFAULT NULL');
    } catch (_) { }
    try {
      await pool.query('ALTER TABLE deliveries MODIFY COLUMN business_officer_id INT NULL DEFAULT 2');
    } catch (_) { }

    try {
      await pool.query("UPDATE orders SET fulfilment_status = 'Pending' WHERE UPPER(status) = 'PENDING'");
    } catch (_) { }
    try {
      await pool.query("UPDATE orders SET fulfilment_status = 'Delivered' WHERE UPPER(status) = 'DELIVERED' AND (fulfilment_status IS NULL OR UPPER(fulfilment_status) != 'DELIVERED')");
    } catch (_) { }
    try {
      await pool.query("UPDATE orders SET fulfilment_status = 'Cancelled' WHERE UPPER(status) = 'CANCELLED' AND (fulfilment_status IS NULL OR UPPER(fulfilment_status) != 'CANCELLED')");
    } catch (_) { }
    try {
      await pool.query("UPDATE orders SET fulfilment_status = 'Dispatched' WHERE UPPER(status) = 'SHIPPED' AND (fulfilment_status IS NULL OR UPPER(fulfilment_status) != 'DISPATCHED')");
    } catch (_) { }
    try {
      await pool.query("UPDATE deliveries d JOIN orders o ON d.order_id = o.order_id SET d.status = 'DELIVERED' WHERE UPPER(o.status) = 'DELIVERED' AND d.status != 'DELIVERED'");
    } catch (_) { }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS wishlists (
          wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          flower_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_user_flower (user_id, flower_id),
          INDEX idx_wishlist_user (user_id),
          INDEX idx_wishlist_flower (flower_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
      console.log('🌸 MySQL table wishlists is ready');
    } catch (_) { }

  } catch (err) {
    console.error('Error initializing tables:', err.message);
  }
}
initDatabaseTables();

/* ==========================================================
   1. AUTHENTICATION & USERS (Database Bcrypt Verification)
   ========================================================== */

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
const cleanPhoneDigits = (phone) => String(phone || '').replace(/[\s-]/g, '');
const isValidPhone = (phone) => /^(\+94|0)[0-9]{9}$/.test(cleanPhoneDigits(phone));

const escapeHtml = (val) => String(val || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function isStatusApproved(val) {
  if (val === 1 || val === '1' || val === true) return true;
  if (!val) return false;
  const s = String(val).trim().toUpperCase();
  return s === 'APPROVED' || s === 'ACTIVE' || s === '1' || s === 'TRUE';
}

function isStatusRejected(val) {
  if (!val) return false;
  const s = String(val).trim().toUpperCase();
  return s === 'REJECTED' || s === 'DECLINED' || s === 'BLOCKED';
}

function createSmtpTransporter() {
  const smtpUser = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  // Strip spaces so 16-char Google App Passwords pasted with spaces work seamlessly
  const smtpPass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) return null;

  const smtpHost = (process.env.SMTP_HOST || '').trim();
  if (smtpHost) {
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    return nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      auth: { user: smtpUser, pass: smtpPass }
    });
  }

  return nodemailer.createTransport({
    service: process.env.SMTP_SERVICE || 'gmail',
    auth: { user: smtpUser, pass: smtpPass }
  });
}

function resolveResetBaseUrl(req) {
  const explicit = (process.env.RESET_BASE_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;

  const reqHost = (req.get('host') || '').trim();
  const isLoopbackHost = /^(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/i.test(reqHost);
  if (reqHost && !isLoopbackHost) {
    return `${req.protocol}://${reqHost}`;
  }
  return `http://localhost:${PORT}`;
}

function buildResetEmailHtml({ name, resetLink }) {
  const displayName = escapeHtml(name || 'Valued Guest');
  const safeUrl = escapeHtml(resetLink);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your Petalio Blossom Password</title>
</head>
<body style="margin:0;padding:0;background:#FAF7F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E191B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#FFFFFF;border-radius:18px;border:1px solid #F0DCE2;overflow:hidden;box-shadow:0 8px 24px rgba(139,30,63,0.08);">
          <tr>
            <td style="background:#FDF2F5;padding:28px 32px;text-align:center;border-bottom:1px solid #F0DCE2;">
              <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:#8B1E3F;text-transform:uppercase;">PETALIO BLOSSOM</div>
              <h1 style="margin:8px 0 0;font-size:22px;font-weight:700;color:#1E191B;">Password Reset Request</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello <strong>${displayName}</strong>,</p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#6E6266;">
                We received a request to reset your Petalio Blossom account password. Tap the button below to choose a new password. This link will expire in <strong>15 minutes</strong>.
              </p>
              <div style="text-align:center;margin:28px 0;">
                <a href="${safeUrl}" style="display:inline-block;background:#8B1E3F;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:14px 32px;border-radius:12px;">
                  Reset My Password
                </a>
              </div>
              <p style="margin:24px 0 8px;font-size:12px;color:#6E6266;">If the button doesn't open automatically, copy and paste this URL into your browser:</p>
              <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#8B1E3F;">${safeUrl}</p>
              <hr style="border:none;border-top:1px solid #F0DCE2;margin:20px 0;" />
              <p style="margin:0;font-size:12px;color:#A89DA1;">If you did not request a password reset, you can safely ignore this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildResetPageHtml({ valid, email, token, errorMessage }) {
  const safeEmail = escapeHtml(email || '');
  const safeToken = JSON.stringify(String(token || ''));
  const safeErr = escapeHtml(errorMessage || 'This password reset link is invalid or has expired.');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Petalio Blossom — Reset Password</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: linear-gradient(160deg, #FDF2F5 0%, #FAF7F6 60%, #F7EBEE 100%);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1E191B;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: #FFFFFF;
      border-radius: 22px;
      border: 1px solid #F0DCE2;
      box-shadow: 0 18px 40px rgba(139, 30, 63, 0.10);
      overflow: hidden;
    }
    .header {
      background: #8B1E3F;
      color: #FFFFFF;
      padding: 28px 28px 24px;
      text-align: center;
    }
    .eyebrow {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 2px;
      text-transform: uppercase;
      opacity: 0.88;
    }
    .header h1 {
      margin: 8px 0 4px;
      font-size: 22px;
      font-weight: 700;
    }
    .header p {
      margin: 0;
      font-size: 13px;
      opacity: 0.9;
    }
    .body {
      padding: 28px;
    }
    .account-pill {
      background: #FDF2F5;
      border: 1px solid #F0DCE2;
      color: #8B1E3F;
      border-radius: 10px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 20px;
      word-break: break-all;
    }
    label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: #1E191B;
      margin-bottom: 6px;
    }
    input[type="password"] {
      width: 100%;
      padding: 13px 14px;
      border: 1.5px solid #E2CBD2;
      border-radius: 12px;
      font-size: 15px;
      outline: none;
      margin-bottom: 16px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    input[type="password"]:focus {
      border-color: #8B1E3F;
      box-shadow: 0 0 0 3px rgba(139, 30, 63, 0.12);
    }
    .btn {
      width: 100%;
      padding: 14px 20px;
      border: none;
      border-radius: 12px;
      background: #8B1E3F;
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease;
    }
    .btn:hover { background: #731733; }
    .btn:disabled { opacity: 0.65; cursor: not-allowed; }
    .alert {
      display: none;
      padding: 12px 14px;
      border-radius: 10px;
      font-size: 13px;
      margin-bottom: 16px;
      line-height: 1.45;
    }
    .alert.error {
      display: block;
      background: #FEF2F2;
      color: #B91C1C;
      border: 1px solid #FECACA;
    }
    .state-box {
      text-align: center;
      padding: 10px 4px;
    }
    .badge-icon {
      width: 56px;
      height: 56px;
      line-height: 56px;
      border-radius: 50%;
      margin: 0 auto 14px;
      font-size: 24px;
      font-weight: 700;
    }
    .badge-success { background: #DCFCE7; color: #15803D; }
    .badge-error { background: #FEF2F2; color: #DC2626; }
    .state-box h2 { margin: 0 0 8px; font-size: 20px; color: #1E191B; }
    .state-box p { margin: 0; font-size: 14px; color: #6E6266; line-height: 1.55; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="eyebrow">Petalio Blossom</div>
      <h1>Reset Your Password</h1>
      <p>Luxury Floriculture Account Security</p>
    </div>
    <div class="body">
      ${valid ? `
      <div id="formContainer">
        <div class="account-pill">Account: ${safeEmail}</div>
        <div id="errorBanner" class="alert"></div>
        <form id="resetForm">
          <label for="newPassword">New Password</label>
          <input type="password" id="newPassword" name="new_password" placeholder="At least 6 characters" minlength="6" required autocomplete="new-password" />

          <label for="confirmPassword">Confirm New Password</label>
          <input type="password" id="confirmPassword" name="confirm_password" placeholder="Re-enter your new password" minlength="6" required autocomplete="new-password" />

          <button type="submit" id="submitBtn" class="btn">Update Password</button>
        </form>
      </div>
      <div id="successContainer" class="state-box" style="display:none;">
        <div class="badge-icon badge-success">&#10003;</div>
        <h2>Password Updated</h2>
        <p>Your Petalio Blossom password has been reset successfully. You can now close this page and sign in from the mobile app.</p>
      </div>
      <script>
        (function() {
          var token = ${safeToken};
          var form = document.getElementById('resetForm');
          var errEl = document.getElementById('errorBanner');
          var btn = document.getElementById('submitBtn');
          function showError(msg) {
            errEl.textContent = msg;
            errEl.className = 'alert error';
          }
          form.addEventListener('submit', async function(e) {
            e.preventDefault();
            errEl.className = 'alert';
            var p1 = document.getElementById('newPassword').value.trim();
            var p2 = document.getElementById('confirmPassword').value.trim();
            if (p1.length < 6) {
              showError('New password must be at least 6 characters.');
              return;
            }
            if (p1 !== p2) {
              showError('Passwords do not match. Please check and try again.');
              return;
            }
            btn.disabled = true;
            btn.textContent = 'Updating Password...';
            try {
              var res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: token, new_password: p1 })
              });
              var data = await res.json();
              if (!res.ok || !data.success) {
                showError((data && data.message) || 'Could not reset password. The link may have expired.');
                btn.disabled = false;
                btn.textContent = 'Update Password';
                return;
              }
              document.getElementById('formContainer').style.display = 'none';
              document.getElementById('successContainer').style.display = 'block';
            } catch (err) {
              showError('Network error while contacting server. Please try again.');
              btn.disabled = false;
              btn.textContent = 'Update Password';
            }
          });
        })();
      </script>
      ` : `
      <div class="state-box">
        <div class="badge-icon badge-error">&#10005;</div>
        <h2>Invalid or Expired Link</h2>
        <p>${safeErr} Please return to the Petalio Blossom app and request a fresh password reset email.</p>
      </div>
      `}
    </div>
  </div>
</body>
</html>`;
}

// Unified Login (Customer or Supplier)
app.post('/api/auth/login', async (req, res) => {
  const { email, identifier, username, password, role } = req.body;
  const input = (email || identifier || username || '').trim();
  const inputPassword = (password || '').trim();
  const selectedRole = (role || '').trim().toUpperCase();

  if (!input || !inputPassword) {
    return res.status(400).json({
      success: false,
      message: 'Please enter your email/ID and password.'
    });
  }

  try {
    // 1. Try finding by email, phone, or name (preferring matching role if duplicate)
    let [rows] = await pool.query(
      'SELECT user_id, name, email, password_hash, phone, role, status FROM users WHERE (email = ? OR phone = ? OR name = ?) ORDER BY (UPPER(role) = ?) DESC LIMIT 1',
      [input, input, input, selectedRole || 'CUSTOMER']
    );

    // 2. Try matching supplier_code (e.g. SUP-2026-0003 or custom code)
    if (rows.length === 0) {
      const [supCodeRows] = await pool.query(
        `SELECT u.user_id, u.name, u.email, u.password_hash, u.phone, u.role, u.status
         FROM suppliers s
         JOIN users u ON s.supplier_id = u.user_id
         WHERE LOWER(s.supplier_code) = LOWER(?)
         LIMIT 1`,
        [input]
      );
      rows = supCodeRows;
    }

    // 3. Only if input explicitly looks like a numeric ID or SUP-YYYY-NNNN code
    if (rows.length === 0 && /^(\d+|sup-\d{4}-\d+)$/i.test(input)) {
      const supMatch = input.match(/(\d+)$/);
      const numericId = supMatch ? parseInt(supMatch[1], 10) : NaN;
      if (!isNaN(numericId) && numericId > 0) {
        [rows] = await pool.query(
          'SELECT user_id, name, email, password_hash, phone, role, status FROM users WHERE user_id = ? LIMIT 1',
          [numericId]
        );
      }
    }

    let user = rows.length > 0 ? rows[0] : null;

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `Account not found for "${input}". Please check your email or register.`
      });
    }

    // 4. Enforce role match when a role tab was explicitly selected
    if (selectedRole && user.role && user.role.toUpperCase() !== selectedRole) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as ${user.role}. Please switch to the ${user.role.toLowerCase()} login tab.`
      });
    }

    // 5. Verify Password (supports bcrypt hash and automatic plain-text upgrade)
    if (user.password_hash && user.password_hash.trim() !== '') {
      let isMatch = false;
      try {
        isMatch = bcrypt.compareSync(inputPassword, user.password_hash);
      } catch (err) {
        isMatch = false;
      }

      // If bcrypt comparison fails, also allow direct plain-text match and auto-upgrade to bcrypt
      if (!isMatch && (user.password_hash === inputPassword || user.password_hash.trim() === inputPassword)) {
        isMatch = true;
        try {
          const upgradedHash = bcrypt.hashSync(inputPassword, 10);
          pool.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [upgradedHash, user.user_id]).catch(() => { });
        } catch (_) { }
      }

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect password! Please check your credentials.'
        });
      }
    }

    // Attach Customer / Supplier specific details
    let profileDetails = {};
    if (user.role === 'SUPPLIER') {
      const [supplierRows] = await pool.query('SELECT * FROM suppliers WHERE supplier_id = ?', [user.user_id]);
      if (supplierRows.length > 0) {
        profileDetails = supplierRows[0];
        if (!profileDetails.supplier_code) {
          profileDetails.supplier_code = `SUP-2026-${String(user.user_id).padStart(4, '0')}`;
        }
      } else {
        profileDetails = {
          supplier_id: user.user_id,
          supplier_code: `SUP-2026-${String(user.user_id).padStart(4, '0')}`,
          is_approved: isStatusApproved(user.status) ? 1 : 0
        };
      }

      const approved = isStatusApproved(profileDetails.is_approved) || isStatusApproved(user.status);
      const rejected = isStatusRejected(profileDetails.is_approved) || isStatusRejected(user.status);

      if (approved) {
        profileDetails.is_approved = 1;
        profileDetails.approval_status = 'Approved';
        user.status = 'ACTIVE';
        pool.query('UPDATE suppliers SET is_approved = 1 WHERE supplier_id = ?', [user.user_id]).catch(() => { });
        pool.query('UPDATE users SET status = "ACTIVE" WHERE user_id = ?', [user.user_id]).catch(() => { });
      } else if (rejected) {
        profileDetails.is_approved = 0;
        profileDetails.approval_status = 'Rejected';
        user.status = 'REJECTED';
      } else {
        profileDetails.is_approved = 0;
        profileDetails.approval_status = 'Pending';
        user.status = 'PENDING';
      }
    } else {
      const [customerRows] = await pool.query('SELECT * FROM customers WHERE customer_id = ?', [user.user_id]);
      if (customerRows.length > 0) {
        profileDetails = customerRows[0];
      }
      if (!profileDetails.customer_id) {
        profileDetails.customer_id = user.user_id;
      }
    }

    const { password_hash: _omittedHash, ...safeUser } = user;
    const cleanUser = {
      ...safeUser,
      ...profileDetails,
      id: user.user_id,
      user_id: user.user_id,
      name: user.name || profileDetails.customer_name || profileDetails.supplier_name || '',
      email: user.email || '',
      phone: user.phone || profileDetails.contact_number || '',
      address: profileDetails.address || '',
      city: profileDetails.city || '',
      role: user.role || 'CUSTOMER',
      status: user.status || 'ACTIVE'
    };

    return res.json({
      success: true,
      message: 'Login successful',
      user: cleanUser
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
  }
});

// Helper: Handle Customer Registration
async function handleRegisterCustomer(req, res) {
  const { name, email, password, phone, address, city } = req.body || {};
  const userName = (name || '').trim();
  const userEmail = (email || '').trim().toLowerCase();
  const userPhone = (phone || '').trim();
  const userAddress = address !== undefined ? String(address).trim() : '';
  const userCity = city !== undefined ? String(city).trim() : '';
  const pass = (password || '').trim();

  if (userName.length < 2) {
    return res.status(400).json({ success: false, message: 'Full name (min 2 chars) is required' });
  }
  if (!isValidEmail(userEmail)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
  }
  if (!isValidPhone(userPhone)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Sri Lankan phone number' });
  }
  if (pass.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.query('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [userEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email is already registered.' });
    }

    const passwordHash = bcrypt.hashSync(pass, 10);
    await conn.beginTransaction();

    const [userRes] = await conn.query(
      'INSERT INTO users (name, email, password_hash, phone, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [userName, userEmail, passwordHash, userPhone, 'CUSTOMER', 'ACTIVE']
    );

    const userId = userRes.insertId;
    await conn.query(
      'INSERT INTO customers (customer_id, customer_name, contact_number, address, city) VALUES (?, ?, ?, ?, ?)',
      [userId, userName, userPhone, userAddress, userCity]
    );

    await conn.commit();
    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      id: userId,
      user_id: userId,
      customer_id: userId,
      role: 'CUSTOMER',
      name: userName,
      email: userEmail,
      phone: userPhone,
      address: userAddress,
      city: userCity,
      status: 'ACTIVE'
    });
  } catch (error) {
    try { await conn.rollback(); } catch (_) { }
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'An account with this email is already registered.' });
    }
    console.error('Customer Register Error:', error);
    return res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
  } finally {
    conn.release();
  }
}

// Helper: Handle Supplier Registration
async function handleRegisterSupplier(req, res) {
  const {
    farmName,
    contactPerson,
    password,
    phone,
    farmLocation,
    email,
    supplierId,
    monthly_capacity,
    reg_payment_ref,
    reg_payment_amount
  } = req.body || {};
  const name = (contactPerson || farmName || '').trim();
  const farmTitle = (farmName || name).trim();
  const supplierEmail = (email || '').trim().toLowerCase();
  const supplierPhone = (phone || '').trim();
  const location = (farmLocation || '').trim();
  const pass = (password || '').trim();
  const initialCapacity = Math.max(0, parseInt(monthly_capacity, 10) || 0);
  const regPayRef = reg_payment_ref ? String(reg_payment_ref).trim() : null;
  const parsedRegAmount = parseFloat(reg_payment_amount);
  const regPayAmount = regPayRef
    ? (Number.isFinite(parsedRegAmount) && parsedRegAmount > 0 ? parsedRegAmount : 2500)
    : null;
  const regPayDate = regPayRef ? new Date() : null;

  if (name.length < 2 || farmTitle.length < 2) {
    return res.status(400).json({ success: false, message: 'Farm name and contact name (min 2 chars) are required' });
  }
  if (!isValidEmail(supplierEmail)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
  }
  if (!isValidPhone(supplierPhone)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Sri Lankan phone number' });
  }
  if (pass.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.query('SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [supplierEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email is already registered.' });
    }

    const passwordHash = bcrypt.hashSync(pass, 10);
    await conn.beginTransaction();

    const [userRes] = await conn.query(
      'INSERT INTO users (name, email, password_hash, phone, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [name, supplierEmail, passwordHash, supplierPhone, 'SUPPLIER', 'PENDING']
    );

    const userId = userRes.insertId;
    let assignedCode = (supplierId && String(supplierId).trim())
      ? String(supplierId).trim()
      : `SUP-2026-${String(userId).padStart(4, '0')}`;

    const [dupCode] = await conn.query('SELECT supplier_id FROM suppliers WHERE LOWER(supplier_code) = LOWER(?) LIMIT 1', [assignedCode]);
    if (dupCode.length > 0) {
      assignedCode = `SUP-2026-${String(userId).padStart(4, '0')}`;
    }

    try {
      await conn.query(
        'INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, contact_number, city, address, monthly_capacity, is_approved, reg_payment_ref, reg_payment_amount, reg_payment_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, assignedCode, farmTitle, supplierPhone, location, location, initialCapacity, 0, regPayRef, regPayAmount, regPayDate]
      );
    } catch (insertErr) {
      if (insertErr && insertErr.code === 'ER_BAD_FIELD_ERROR') {
        await conn.query(
          'INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, contact_number, city, address, monthly_capacity, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [userId, assignedCode, farmTitle, supplierPhone, location, location, initialCapacity, 0]
        );
      } else {
        throw insertErr;
      }
    }

    await conn.commit();
    return res.status(201).json({
      success: true,
      message: 'Supplier registration submitted and awaiting Admin approval.',
      id: userId,
      user_id: userId,
      supplier_id: assignedCode,
      supplier_code: assignedCode,
      farmName: farmTitle,
      name: name,
      email: supplierEmail,
      phone: supplierPhone,
      city: location,
      address: location,
      role: 'SUPPLIER',
      is_approved: 0,
      approval_status: 'Pending',
      status: 'PENDING',
      reg_payment_ref: regPayRef,
      reg_payment_amount: regPayAmount
    });
  } catch (error) {
    try { await conn.rollback(); } catch (_) { }
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'An account with this email or supplier code already exists.' });
    }
    console.error('Supplier Register Error:', error);
    return res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
  } finally {
    conn.release();
  }
}

// Unified Registration endpoint
app.post('/api/auth/register', async (req, res) => {
  const role = String(req.body?.role || '').trim().toUpperCase();
  if (role === 'SUPPLIER') {
    return handleRegisterSupplier(req, res);
  }
  return handleRegisterCustomer(req, res);
});

// Customer Registration
app.post('/api/auth/register-customer', handleRegisterCustomer);

// Supplier Registration
app.post('/api/auth/register-supplier', handleRegisterSupplier);

// Forgot Password (Generate 32-byte token, 15m expiry, send Nodemailer reset email or console fallback)
app.post('/api/auth/forgot-password', async (req, res) => {
  const inputEmail = String(req.body?.email || '').trim().toLowerCase();

  if (!inputEmail || !isValidEmail(inputEmail)) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid registered email address.'
    });
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email FROM users WHERE LOWER(email) = ? LIMIT 1',
      [inputEmail]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No account found for "${inputEmail}". Please check your email or register.`
      });
    }

    const user = rows[0];
    const resetToken = crypto.randomBytes(32).toString('hex');

    await pool.query(
      'UPDATE users SET reset_token = ?, reset_token_expires = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE user_id = ?',
      [resetToken, user.user_id]
    );

    const resetLink = `${resolveResetBaseUrl(req)}/reset-password?token=${resetToken}`;
    const transporter = createSmtpTransporter();

    if (!transporter) {
      console.log('===================================================');
      console.log('📧 [SMTP NOT CONFIGURED] Password Reset Email Fallback');
      console.log(`   To:        ${user.email} (${user.name})`);
      console.log(`   Reset URL: ${resetLink}`);
      console.log('   Expires:   15 minutes');
      console.log('===================================================');
      return res.json({
        success: true,
        message: `Reset link sent to ${user.email}. Check your inbox and open the link to set a new password.`
      });
    }

    const fromAddress = process.env.SMTP_FROM || `"Petalio Blossom" <${process.env.SMTP_USER}>`;
    try {
      await transporter.sendMail({
        from: fromAddress,
        to: user.email,
        subject: 'Reset Your Petalio Blossom Password',
        text: `Hello ${user.name || ''},\n\nOpen this link to reset your Petalio Blossom password (valid for 15 minutes):\n${resetLink}\n\nIf you did not request this, please ignore this email.`,
        html: buildResetEmailHtml({ name: user.name, resetLink })
      });
      console.log(`📧 Password reset email sent via SMTP to ${user.email}`);
      return res.json({
        success: true,
        message: `Reset link sent to ${user.email}. Check your inbox and open the link to set a new password.`
      });
    } catch (mailError) {
      console.error('⚠️ SMTP delivery failed, logging fallback URL:', mailError.message);
      console.log(`📧 [SMTP FALLBACK] Reset URL for ${user.email}: ${resetLink}`);
      return res.status(500).json({
        success: false,
        message: 'Failed to send reset email via SMTP. Please check server SMTP configuration.'
      });
    }
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process forgot password request', error: error.message });
  }
});

// Hosted HTML Reset Password Form Page
app.get('/reset-password', async (req, res) => {
  const token = String(req.query.token || '').trim();
  if (!token) {
    return res.type('html').send(buildResetPageHtml({
      valid: false,
      errorMessage: 'Reset token is missing from the URL.'
    }));
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email FROM users WHERE reset_token = ? AND reset_token_expires IS NOT NULL AND reset_token_expires > NOW() LIMIT 1',
      [token]
    );

    if (rows.length === 0) {
      return res.type('html').send(buildResetPageHtml({
        valid: false,
        errorMessage: 'This password reset link is invalid or has expired (links expire after 15 minutes).'
      }));
    }

    return res.type('html').send(buildResetPageHtml({
      valid: true,
      email: rows[0].email,
      token
    }));
  } catch (error) {
    console.error('GET /reset-password Error:', error);
    return res.status(500).type('html').send(buildResetPageHtml({
      valid: false,
      errorMessage: 'A server error occurred while validating your reset link.'
    }));
  }
});

// Reset Password (Token-based email link flow, plus legacy email+phone compatibility)
app.post('/api/auth/reset-password', async (req, res) => {
  const { token, new_password, email, phone } = req.body || {};
  const cleanToken = String(token || '').trim();
  const newPass = String(new_password || '').trim();

  if (!newPass || newPass.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
  }

  // Primary email-link token flow
  if (token !== undefined || (!email && !phone)) {
    if (!cleanToken) {
      return res.status(400).json({ success: false, message: 'Reset token is required.' });
    }

    try {
      const [rows] = await pool.query(
        'SELECT user_id, name, email FROM users WHERE reset_token = ? AND reset_token_expires IS NOT NULL AND reset_token_expires > NOW() LIMIT 1',
        [cleanToken]
      );

      if (rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'This password reset link is invalid or has expired. Please request a new reset link.'
        });
      }

      const user = rows[0];
      const passwordHash = bcrypt.hashSync(newPass, 10);

      await pool.query(
        'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE user_id = ?',
        [passwordHash, user.user_id]
      );

      return res.json({
        success: true,
        message: 'Password reset successfully! You can now sign in with your new password.',
        email: user.email,
        name: user.name
      });
    } catch (error) {
      console.error('Reset Password Error:', error);
      return res.status(500).json({ success: false, message: 'Failed to reset password', error: error.message });
    }
  }

  // Legacy email + phone verification flow (e.g. SupplierLoginActivity dialog)
  const inputEmail = String(email || '').trim().toLowerCase();
  const inputPhone = String(phone || '').trim();
  if (!inputEmail) {
    return res.status(400).json({ success: false, message: 'Please enter your registered email address.' });
  }
  if (!inputPhone) {
    return res.status(400).json({ success: false, message: 'Please enter your registered phone number.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email, phone FROM users WHERE LOWER(email) = ? LIMIT 1',
      [inputEmail]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No account found for "${inputEmail}". Please check your email or create a new account.`
      });
    }

    const user = rows[0];
    const registeredPhoneDigits = (user.phone || '').replace(/\D/g, '').slice(-9);
    const inputPhoneDigits = inputPhone.replace(/\D/g, '').slice(-9);

    if (!registeredPhoneDigits || registeredPhoneDigits !== inputPhoneDigits) {
      return res.status(401).json({
        success: false,
        message: 'The phone number does not match our registered records for this email.'
      });
    }

    const passwordHash = bcrypt.hashSync(newPass, 10);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE user_id = ?',
      [passwordHash, user.user_id]
    );

    return res.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.',
      email: user.email,
      name: user.name
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password', error: error.message });
  }
});

// Get User Profile & Real Stats (Orders count, Total spend, Points)
app.get(['/api/users/:userId/profile', '/api/users/:userId', '/api/customers/:userId/profile', '/api/customers/:userId'], async (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  if (isNaN(userId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  try {
    const [userRows] = await pool.query(
      'SELECT user_id, name, email, phone, role, status, redeemed_points, bonus_wallet FROM users WHERE user_id = ? LIMIT 1',
      [userId]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = userRows[0];
    let address = '';
    let city = '';
    let redeemedPoints = parseInt(user.redeemed_points, 10) || 0;
    let bonusWallet = parseFloat(user.bonus_wallet) || 0;

    if (user.role === 'SUPPLIER') {
      const [supplierRows] = await pool.query('SELECT address, city FROM suppliers WHERE supplier_id = ?', [userId]);
      if (supplierRows.length > 0) {
        address = supplierRows[0].address || '';
        city = supplierRows[0].city || '';
      }
    } else {
      const [customerRows] = await pool.query('SELECT address, city, redeemed_points, bonus_wallet FROM customers WHERE customer_id = ?', [userId]);
      if (customerRows.length > 0) {
        address = customerRows[0].address || '';
        city = customerRows[0].city || '';
        redeemedPoints = parseInt(customerRows[0].redeemed_points, 10) || 0;
        bonusWallet = parseFloat(customerRows[0].bonus_wallet) || 0;
      }
    }

    // Orders Count & Total Spend from MySQL
    const [orderCountRows] = await pool.query(
      'SELECT COUNT(*) AS total_orders FROM orders WHERE customer_id = ?',
      [userId]
    );
    const totalOrders = orderCountRows[0]?.total_orders || 0;

    const [spendRows] = await pool.query(
      'SELECT COALESCE(SUM(i.total_amount), 0) AS total_spend FROM orders o JOIN invoices i ON o.order_id = i.order_id WHERE o.customer_id = ?',
      [userId]
    );
    const totalSpend = parseFloat(spendRows[0]?.total_spend || 0);

    const loyaltyPoints = Math.max(0, (totalOrders * 50) - redeemedPoints);
    const baseCashback = totalOrders > 0 ? Math.round(totalSpend * 0.05) : 0;
    const walletCredits = baseCashback + Math.round(bonusWallet);
    const savedAddressesCount = address && address.trim().length > 0 ? 1 : 0;

    const profileData = {
      ...user,
      full_name: user.name || '',
      name: user.name || '',
      address: address || '',
      city: city || '',
      saved_addresses_count: savedAddressesCount,
      total_orders: totalOrders,
      order_count: totalOrders,
      total_spend: totalSpend,
      total_spent: totalSpend,
      loyalty_points: loyaltyPoints,
      points: loyaltyPoints,
      wallet_credits: walletCredits,
      wallet_balance: walletCredits,
      redeemed_points: redeemedPoints,
      bonus_wallet: bonusWallet
    };

    return res.json({
      success: true,
      user: profileData,
      profile: profileData
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch user profile', error: error.message });
  }
});

// GET /api/customers/:customerId/profile - Customer specific profile with live stats
app.get('/api/customers/:customerId/profile', async (req, res) => {
  const customerId = parseInt(req.params.customerId, 10);
  if (isNaN(customerId)) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID' });
  }

  try {
    const [userRows] = await pool.query(
      'SELECT user_id, name, email, phone, role, status FROM users WHERE user_id = ? LIMIT 1',
      [customerId]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const user = userRows[0];
    let address = '';
    let city = '';
    let customerName = user.name || '';
    let customerPhone = user.phone || '';
    let redeemedPoints = 0;
    let bonusWallet = 0;

    const [customerRows] = await pool.query(
      'SELECT customer_name, contact_number, address, city, redeemed_points, bonus_wallet FROM customers WHERE customer_id = ?',
      [customerId]
    );
    if (customerRows.length > 0) {
      if (customerRows[0].customer_name) customerName = customerRows[0].customer_name;
      if (customerRows[0].contact_number) customerPhone = customerRows[0].contact_number;
      address = customerRows[0].address || '';
      city = customerRows[0].city || '';
      redeemedPoints = parseInt(customerRows[0].redeemed_points, 10) || 0;
      bonusWallet = parseFloat(customerRows[0].bonus_wallet) || 0;
    } else {
      redeemedPoints = parseInt(user.redeemed_points, 10) || 0;
      bonusWallet = parseFloat(user.bonus_wallet) || 0;
    }

    // Actual order_count from orders table
    const [orderCountRows] = await pool.query(
      'SELECT COUNT(*) AS order_count FROM orders WHERE customer_id = ?',
      [customerId]
    );
    const orderCount = orderCountRows[0]?.order_count || 0;

    // Total spend from invoices
    let totalSpend = 0;
    try {
      const [spendRows] = await pool.query(
        'SELECT COALESCE(SUM(i.total_amount), 0) AS total_spend FROM orders o JOIN invoices i ON o.order_id = i.order_id WHERE o.customer_id = ?',
        [customerId]
      );
      totalSpend = parseFloat(spendRows[0]?.total_spend || 0);
    } catch (_) { }

    // Dynamic loyalty points: Math.max(0, (order_count * 50) - redeemed_points)
    const loyaltyPoints = Math.max(0, (orderCount * 50) - redeemedPoints);
    // Wallet balance: Math.round(total_spend * 0.05) + bonus_wallet
    const baseCashback = orderCount > 0 ? Math.round(totalSpend * 0.05) : 0;
    const walletBalance = baseCashback + Math.round(bonusWallet);
    const savedAddressesCount = address && address.trim().length > 0 ? 1 : 0;

    const profileData = {
      user_id: user.user_id,
      customer_id: user.user_id,
      full_name: customerName,
      name: customerName,
      email: user.email || '',
      phone: customerPhone,
      address: address || '',
      city: city || '',
      saved_addresses_count: savedAddressesCount,
      order_count: orderCount,
      total_orders: orderCount,
      total_spent: totalSpend,
      total_spend: totalSpend,
      points: loyaltyPoints,
      loyalty_points: loyaltyPoints,
      wallet_balance: walletBalance,
      wallet_credits: walletBalance,
      redeemed_points: redeemedPoints,
      bonus_wallet: bonusWallet,
      role: user.role || 'CUSTOMER',
      status: user.status || 'ACTIVE'
    };

    return res.json({
      success: true,
      profile: profileData,
      user: profileData
    });
  } catch (error) {
    console.error('Get Customer Profile Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving customer profile', error: error.message });
  }
});

// POST /api/customers/:customerId/redeem-points - Redeem 500 Bloom Points for Rs. 500 Wallet Credit
app.post(['/api/customers/:customerId/redeem-points', '/api/users/:customerId/redeem-points'], async (req, res) => {
  const customerId = parseInt(req.params.customerId, 10);
  if (isNaN(customerId)) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID' });
  }

  try {
    // 1. Check user exists
    const [userRows] = await pool.query('SELECT user_id, name, email FROM users WHERE user_id = ? LIMIT 1', [customerId]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // 2. Fetch current orders count & existing redemptions
    const [orderCountRows] = await pool.query(
      'SELECT COUNT(*) AS order_count FROM orders WHERE customer_id = ?',
      [customerId]
    );
    const orderCount = orderCountRows[0]?.order_count || 0;

    const [customerRows] = await pool.query(
      'SELECT redeemed_points, bonus_wallet FROM customers WHERE customer_id = ?',
      [customerId]
    );
    let redeemedPoints = 0;
    let bonusWallet = 0;
    if (customerRows.length > 0) {
      redeemedPoints = parseInt(customerRows[0].redeemed_points, 10) || 0;
      bonusWallet = parseFloat(customerRows[0].bonus_wallet) || 0;
    }

    // Available points = Math.max(0, (order_count * 50) - redeemed_points)
    const availablePoints = Math.max(0, (orderCount * 50) - redeemedPoints);

    if (availablePoints < 500) {
      const needed = 500 - availablePoints;
      return res.status(400).json({
        success: false,
        message: `Insufficient Bloom Points. You have ${availablePoints} points. You need ${needed} more points to unlock Rs. 500.`,
        available_points: availablePoints,
        points: availablePoints,
        points_needed: needed
      });
    }

    // 3. Deduct 500 points and add Rs. 500 to bonus_wallet
    const newRedeemedPoints = redeemedPoints + 500;
    const newBonusWallet = bonusWallet + 500.00;

    // Update customers table
    await pool.query(
      'UPDATE customers SET redeemed_points = ?, bonus_wallet = ? WHERE customer_id = ?',
      [newRedeemedPoints, newBonusWallet, customerId]
    );

    // Update users table as well if column exists
    try {
      await pool.query(
        'UPDATE users SET redeemed_points = ?, bonus_wallet = ? WHERE user_id = ?',
        [newRedeemedPoints, newBonusWallet, customerId]
      );
    } catch (_) { }

    // Record in loyalty_redemptions table
    try {
      await pool.query(
        'INSERT INTO loyalty_redemptions (customer_id, points_redeemed, wallet_credited) VALUES (?, ?, ?)',
        [customerId, 500, 500.00]
      );
    } catch (_) { }

    // Calculate total spend for wallet balance
    let totalSpend = 0;
    try {
      const [spendRows] = await pool.query(
        'SELECT COALESCE(SUM(i.total_amount), 0) AS total_spend FROM orders o JOIN invoices i ON o.order_id = i.order_id WHERE o.customer_id = ?',
        [customerId]
      );
      totalSpend = parseFloat(spendRows[0]?.total_spend || 0);
    } catch (_) { }

    const newPoints = Math.max(0, (orderCount * 50) - newRedeemedPoints);
    const baseCashback = orderCount > 0 ? Math.round(totalSpend * 0.05) : 0;
    const newWalletBalance = baseCashback + Math.round(newBonusWallet);

    console.log(`[Loyalty] Customer #${customerId} redeemed 500 points. New Points: ${newPoints}, New Wallet: Rs. ${newWalletBalance}`);

    return res.json({
      success: true,
      message: 'Successfully redeemed 500 Bloom Points for Rs. 500 Wallet Credit!',
      points: newPoints,
      loyalty_points: newPoints,
      wallet_balance: newWalletBalance,
      wallet_credits: newWalletBalance,
      redeemed_points: newRedeemedPoints,
      bonus_wallet: newBonusWallet
    });
  } catch (error) {
    console.error('Redeem Points Error:', error);
    return res.status(500).json({ success: false, message: 'Server error during points redemption', error: error.message });
  }
});

// Update User Profile
app.put(['/api/users/:userId/profile', '/api/users/:userId', '/api/customers/:userId/profile', '/api/customers/:userId'], async (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  const { name, phone, address, city } = req.body;

  if (isNaN(userId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  try {
    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    }
    if (phone !== undefined && String(phone).trim() && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit phone number' });
    }

    const [userRows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [userId]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const currentUser = userRows[0];
    const newName = (name && name.trim()) || currentUser.name;
    const newPhone = (phone && phone.trim()) || currentUser.phone;
    const newAddress = address !== undefined ? address.trim() : '';
    const newCity = city !== undefined ? city.trim() : '';

    // Update users table
    await pool.query(
      'UPDATE users SET name = ?, phone = ? WHERE user_id = ?',
      [newName, newPhone, userId]
    );

    // Update customers table if customer
    if (currentUser.role !== 'SUPPLIER') {
      const [custRows] = await pool.query('SELECT * FROM customers WHERE customer_id = ?', [userId]);
      if (custRows.length > 0) {
        await pool.query(
          'UPDATE customers SET customer_name = ?, contact_number = ?, address = ?, city = ? WHERE customer_id = ?',
          [newName, newPhone, newAddress, newCity, userId]
        );
      } else {
        await pool.query(
          'INSERT INTO customers (customer_id, customer_name, contact_number, address, city) VALUES (?, ?, ?, ?, ?)',
          [userId, newName, newPhone, newAddress, newCity]
        );
      }
    } else {
      await pool.query(
        'UPDATE suppliers SET contact_number = ?, address = ?, city = ? WHERE supplier_id = ?',
        [newPhone, newAddress, newCity, userId]
      );
    }

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        user_id: userId,
        name: newName,
        email: currentUser.email,
        phone: newPhone,
        address: newAddress,
        city: newCity
      }
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile', error: error.message });
  }
});

// Floral Reminders: Get Reminders for User
app.get('/api/reminders/:userId', async (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  if (isNaN(userId)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT reminder_id, user_id, occasion_title, occasion_date, bouquet_preset, created_at FROM floral_reminders WHERE user_id = ? ORDER BY reminder_id DESC',
      [userId]
    );
    return res.json({
      success: true,
      reminders: rows
    });
  } catch (error) {
    console.error('Get Reminders Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch reminders', error: error.message });
  }
});

// Floral Reminders: Add/Save New Reminder
app.post('/api/reminders', async (req, res) => {
  const { user_id, occasion_title, occasion_date, bouquet_preset } = req.body;
  const userId = parseInt(user_id, 10);
  const title = (occasion_title || '').trim();
  const date = (occasion_date || '').trim();
  const preset = (bouquet_preset || '').trim();

  if (isNaN(userId) || !title) {
    return res.status(400).json({ success: false, message: 'User ID and occasion title are required' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO floral_reminders (user_id, occasion_title, occasion_date, bouquet_preset) VALUES (?, ?, ?, ?)',
      [userId, title, date, preset]
    );

    return res.json({
      success: true,
      message: 'Occasion reminder saved successfully!',
      reminder_id: result.insertId
    });
  } catch (error) {
    console.error('Save Reminder Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save reminder', error: error.message });
  }
});

// Change Password
app.post('/api/auth/change-password', async (req, res) => {
  const { user_id, current_password, new_password } = req.body;
  const userId = parseInt(user_id, 10);
  const currentPass = (current_password || '').trim();
  const newPass = (new_password || '').trim();

  if (isNaN(userId)) {
    return res.status(400).json({ success: false, message: 'Valid User ID is required' });
  }
  if (!currentPass) {
    return res.status(400).json({ success: false, message: 'Current password is required' });
  }
  if (!newPass || newPass.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, password_hash FROM users WHERE user_id = ? LIMIT 1',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = rows[0];

    // Verify current password
    if (user.password_hash) {
      const isMatch = bcrypt.compareSync(currentPass, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect. Please check and try again.'
        });
      }
    }

    const newHash = bcrypt.hashSync(newPass, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [newHash, userId]);

    return res.json({
      success: true,
      message: 'Password changed successfully! You can sign in with your new password.'
    });
  } catch (error) {
    console.error('Change Password Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to change password', error: error.message });
  }
});

// Shared per-supplier SQL scoping helpers
const buildSupplierFlowerPredicate = (flowerAlias, supplierId) => ({
  clause: `(${flowerAlias}.supplier_id = ? OR EXISTS (SELECT 1 FROM supplier_flowers sf_own WHERE sf_own.flower_id = ${flowerAlias}.flower_id AND (sf_own.supplier_user_id = ? OR sf_own.supplier_id = ?)))`,
  params: [supplierId, supplierId, supplierId]
});

const buildSupplierOrderPredicate = (orderAlias, supplierId) => {
  const fl = buildSupplierFlowerPredicate('f_own', supplierId);
  return {
    clause: `(EXISTS (SELECT 1 FROM order_items oi_sup WHERE oi_sup.order_id = ${orderAlias}.order_id AND oi_sup.supplier_id = ?) OR (NOT EXISTS (SELECT 1 FROM order_items oi_any WHERE oi_any.order_id = ${orderAlias}.order_id AND oi_any.supplier_id IS NOT NULL) AND (${orderAlias}.supplier_id = ? OR (${orderAlias}.supplier_id IS NULL AND EXISTS (SELECT 1 FROM order_items oi_own JOIN flowers f_own ON oi_own.flower_id = f_own.flower_id WHERE oi_own.order_id = ${orderAlias}.order_id AND ${fl.clause})))))`,
    params: [supplierId, supplierId, ...fl.params]
  };
};

// Helper: Build live combined supplier notifications feed from MySQL scoped per supplier
const getSupplierNotificationsFeed = async (rawSupplierId) => {
  const sid = await resolveSupplierIdFlexible(rawSupplierId);
  if (!sid || sid <= 0) return [];
  const notifications = [];
  const ordFilter = buildSupplierOrderPredicate('o', sid);
  const flFilter = buildSupplierFlowerPredicate('f', sid);

  // 1. Active / Pending Requests: orders assigned to THIS supplier NOT yet Dispatched, Delivered, or Cancelled
  const [activePendingOrders] = await pool.query(`
    SELECT
      o.order_id,
      CASE WHEN o.order_code LIKE '#%' THEN o.order_code ELSE CONCAT('#', COALESCE(o.order_code, CONCAT('PB-', o.order_id))) END AS order_number,
      o.order_date,
      o.status,
      COALESCE(NULLIF(o.fulfilment_status, ''), 'Pending') AS fulfilment_status,
      COALESCE(NULLIF(TRIM(c.customer_name), ''), NULLIF(TRIM(u.name), ''), NULLIF(TRIM(inv.customer_name), ''), 'Customer') AS customer_name,
      COALESCE(
        NULLIF(TRIM(
          CASE
            WHEN NULLIF(TRIM(o.delivery_address), '') IS NOT NULL AND NULLIF(TRIM(o.delivery_city), '') IS NOT NULL
              AND LOWER(o.delivery_address) NOT LIKE CONCAT('%', LOWER(TRIM(o.delivery_city)), '%')
            THEN CONCAT(TRIM(o.delivery_address), ', ', TRIM(o.delivery_city))
            ELSE COALESCE(NULLIF(TRIM(o.delivery_address), ''), NULLIF(TRIM(d.destination_address), ''), NULLIF(TRIM(c.address), ''), NULLIF(TRIM(o.delivery_city), ''), NULLIF(TRIM(c.city), ''), '')
          END
        ), ''),
        ''
      ) AS delivery_address,
      COALESCE(d.delivery_date, o.order_date) AS delivery_date,
      COALESCE(SUM(oi.quantity), 0) AS total_quantity,
      COALESCE(MAX(inv.total_amount), SUM(oi.quantity * oi.price), 0) AS total_amount,
      COALESCE(GROUP_CONCAT(CONCAT(oi.quantity, 'x ', f.name) ORDER BY oi.order_item_id ASC SEPARATOR ', '), '') AS items_summary
    FROM orders o
    LEFT JOIN users u ON o.customer_id = u.user_id
    LEFT JOIN customers c ON o.customer_id = c.customer_id
    LEFT JOIN (
      SELECT order_id, MAX(total_amount) AS total_amount, MAX(customer_name) AS customer_name
      FROM invoices
      GROUP BY order_id
    ) inv ON o.order_id = inv.order_id
    LEFT JOIN (
      SELECT order_id, MAX(destination_address) AS destination_address, MAX(delivery_date) AS delivery_date
      FROM deliveries
      GROUP BY order_id
    ) d ON o.order_id = d.order_id
    LEFT JOIN order_items oi ON o.order_id = oi.order_id
      AND (oi.supplier_id = ? OR (oi.supplier_id IS NULL AND (o.supplier_id = ? OR o.supplier_id IS NULL)))
    LEFT JOIN flowers f ON oi.flower_id = f.flower_id
    WHERE UPPER(COALESCE(o.status, '')) NOT IN ('PENDING', 'SHIPPED', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'REJECTED')
      AND UPPER(COALESCE(NULLIF(o.fulfilment_status, ''), 'PENDING')) NOT IN ('SHIPPED', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'REJECTED')
      AND ${ordFilter.clause}
    GROUP BY o.order_id
    ORDER BY o.order_id DESC
  `, [sid, sid, ...ordFilter.params]);

  for (const po of activePendingOrders) {
    const qty = Number(po.total_quantity || 0);
    const amt = parseFloat(po.total_amount || 0);
    const amtFormatted = 'Rs. ' + Math.round(amt).toLocaleString('en-US');
    const summaryText = po.items_summary || (qty > 0 ? `${qty} stems` : 'Order items');
    const addrPart = po.delivery_address ? ` • ${po.delivery_address}` : '';
    const fulStatus = po.fulfilment_status || 'Pending';
    const isPending = fulStatus.toUpperCase() === 'PENDING';
    notifications.push({
      id: `order-${po.order_id}`,
      type: 'ORDER_REQUEST',
      section: 'NEW_REQUESTS',
      is_dispatched: false,
      is_read_only: false,
      badge: isPending ? 'New' : fulStatus,
      title: isPending ? `New request ${po.order_number}` : `Active order ${po.order_number}`,
      subtitle: `${summaryText} • ${amtFormatted}${addrPart}`,
      action_hint: isPending ? 'Tap to review & accept request →' : `Status: ${fulStatus} • Tap to harvest & dispatch →`,
      order_id: po.order_id,
      order_number: po.order_number,
      items_summary: summaryText,
      total_quantity: qty,
      total_amount: amt,
      amount_formatted: amtFormatted,
      customer_name: po.customer_name,
      delivery_address: po.delivery_address,
      delivery_date: po.delivery_date,
      status: fulStatus,
      created_at: po.order_date
    });
  }

  // 1b. Dispatched / Completed History: orders assigned to THIS supplier that are already Dispatched or Delivered
  const [dispatchedOrders] = await pool.query(`
    SELECT
      o.order_id,
      CASE WHEN o.order_code LIKE '#%' THEN o.order_code ELSE CONCAT('#', COALESCE(o.order_code, CONCAT('PB-', o.order_id))) END AS order_number,
      o.order_date,
      o.status,
      CASE
        WHEN UPPER(COALESCE(o.status, '')) IN ('DELIVERED', 'COMPLETED')
          OR UPPER(COALESCE(o.fulfilment_status, '')) IN ('DELIVERED', 'COMPLETED') THEN 'Delivered'
        ELSE 'Dispatched'
      END AS fulfilment_status,
      COALESCE(NULLIF(TRIM(c.customer_name), ''), NULLIF(TRIM(u.name), ''), NULLIF(TRIM(inv.customer_name), ''), 'Customer') AS customer_name,
      COALESCE(
        NULLIF(TRIM(
          CASE
            WHEN NULLIF(TRIM(o.delivery_address), '') IS NOT NULL AND NULLIF(TRIM(o.delivery_city), '') IS NOT NULL
              AND LOWER(o.delivery_address) NOT LIKE CONCAT('%', LOWER(TRIM(o.delivery_city)), '%')
            THEN CONCAT(TRIM(o.delivery_address), ', ', TRIM(o.delivery_city))
            ELSE COALESCE(NULLIF(TRIM(o.delivery_address), ''), NULLIF(TRIM(d.destination_address), ''), NULLIF(TRIM(c.address), ''), NULLIF(TRIM(o.delivery_city), ''), NULLIF(TRIM(c.city), ''), '')
          END
        ), ''),
        ''
      ) AS delivery_address,
      COALESCE(d.delivery_date, o.order_date) AS delivery_date,
      COALESCE(SUM(oi.quantity), 0) AS total_quantity,
      COALESCE(MAX(inv.total_amount), SUM(oi.quantity * oi.price), 0) AS total_amount,
      COALESCE(GROUP_CONCAT(CONCAT(oi.quantity, 'x ', f.name) ORDER BY oi.order_item_id ASC SEPARATOR ', '), '') AS items_summary
    FROM orders o
    LEFT JOIN users u ON o.customer_id = u.user_id
    LEFT JOIN customers c ON o.customer_id = c.customer_id
    LEFT JOIN (
      SELECT order_id, MAX(total_amount) AS total_amount, MAX(customer_name) AS customer_name
      FROM invoices
      GROUP BY order_id
    ) inv ON o.order_id = inv.order_id
    LEFT JOIN (
      SELECT order_id, MAX(destination_address) AS destination_address, MAX(delivery_date) AS delivery_date
      FROM deliveries
      GROUP BY order_id
    ) d ON o.order_id = d.order_id
    LEFT JOIN order_items oi ON o.order_id = oi.order_id
      AND (oi.supplier_id = ? OR (oi.supplier_id IS NULL AND (o.supplier_id = ? OR o.supplier_id IS NULL)))
    LEFT JOIN flowers f ON oi.flower_id = f.flower_id
    WHERE (
        UPPER(COALESCE(o.status, '')) IN ('SHIPPED', 'DISPATCHED', 'DELIVERED', 'COMPLETED')
        OR UPPER(COALESCE(o.fulfilment_status, '')) IN ('DISPATCHED', 'SHIPPED', 'DELIVERED', 'COMPLETED')
      )
      AND ${ordFilter.clause}
    GROUP BY o.order_id
    ORDER BY o.order_id DESC
    LIMIT 30
  `, [sid, sid, ...ordFilter.params]);

  for (const dord of dispatchedOrders) {
    const qty = Number(dord.total_quantity || 0);
    const amt = parseFloat(dord.total_amount || 0);
    const amtFormatted = 'Rs. ' + Math.round(amt).toLocaleString('en-US');
    const summaryText = dord.items_summary || (qty > 0 ? `${qty} stems` : 'Order items');
    const addrPart = dord.delivery_address ? ` • ${dord.delivery_address}` : '';
    const isDelivered = String(dord.fulfilment_status || '').toUpperCase() === 'DELIVERED';
    const badgeLabel = isDelivered ? 'Delivered' : 'Dispatched';
    notifications.push({
      id: `dispatched-${dord.order_id}`,
      type: 'ORDER_DISPATCHED',
      section: 'RECENT_ACTIVITY',
      is_dispatched: true,
      is_read_only: true,
      badge: badgeLabel,
      title: `Order ${dord.order_number} · ${badgeLabel}`,
      subtitle: `${summaryText} • ${amtFormatted}${addrPart}`,
      action_hint: isDelivered
        ? 'Completed • Tap to view order summary (Read-only) →'
        : 'Dispatched • Tap to view dispatch summary (Read-only) →',
      order_id: dord.order_id,
      order_number: dord.order_number,
      items_summary: summaryText,
      total_quantity: qty,
      total_amount: amt,
      amount_formatted: amtFormatted,
      customer_name: dord.customer_name,
      delivery_address: dord.delivery_address,
      delivery_date: dord.delivery_date,
      status: badgeLabel,
      created_at: dord.order_date
    });
  }

  // 2. Low-Stock / Out-of-Stock Alerts: scoped to supplier's own declared capacity (supplier_flowers) first, then catalog fallback
  const [lowStockRows] = await pool.query(`
    SELECT
      f.flower_id,
      f.name AS flower_name,
      COALESCE(sf.supply_capacity, f.stock_quantity, i.stock_quantity, 0) AS stock_quantity,
      COALESCE(i.reorder_level, 30) AS reorder_level,
      COALESCE(sf.updated_at, i.last_restocked, f.created_at, '2026-12-01 00:00:00') AS alert_date
    FROM flowers f
    LEFT JOIN supplier_flowers sf
      ON f.flower_id = sf.flower_id AND (sf.supplier_user_id = ? OR sf.supplier_id = ?)
    LEFT JOIN inventory i ON f.flower_id = i.flower_id
    WHERE ${flFilter.clause}
      AND COALESCE(sf.supply_capacity, f.stock_quantity, i.stock_quantity, 0) <= GREATEST(COALESCE(i.reorder_level, 30), 49)
    ORDER BY COALESCE(sf.supply_capacity, f.stock_quantity, i.stock_quantity, 0) ASC
  `, [sid, sid, ...flFilter.params]);

  for (const ls of lowStockRows) {
    const qty = Math.max(0, Number(ls.stock_quantity));
    const reorder = Number(ls.reorder_level) || 30;
    const isOut = qty <= 0;
    notifications.push({
      id: `stock-${ls.flower_id}`,
      type: 'LOW_STOCK',
      section: 'RECENT_ACTIVITY',
      is_dispatched: false,
      badge: isOut ? 'Out of Stock' : 'Low Stock',
      title: isOut ? `Out of stock alert · ${ls.flower_name}` : `Low stock alert · ${ls.flower_name}`,
      subtitle: isOut
        ? `Out of stock (0 stems left) · Reorder level: ${reorder} stems`
        : `Stock: ${qty} left · Reorder level: ${reorder} stems`,
      action_hint: 'Tap to restock inventory →',
      flower_id: ls.flower_id,
      flower_name: ls.flower_name,
      stock_quantity: qty,
      reorder_level: reorder,
      status: isOut ? 'Out of Stock' : 'Low Stock',
      created_at: ls.alert_date ? new Date(ls.alert_date).toISOString() : new Date('2026-12-01T00:00:00Z').toISOString()
    });
  }

  // 3. Payment Received Alerts: real DELIVERED orders + completed supplier_payments scoped to this supplier
  const [paymentRows] = await pool.query(`
    SELECT * FROM (
      SELECT
        o.order_id AS ref_id,
        CASE WHEN o.order_code LIKE '#%' THEN o.order_code ELSE CONCAT('#', COALESCE(o.order_code, CONCAT('PB-', o.order_id))) END AS order_number,
        COALESCE(inv.total_amount, oi_totals.items_total, 0) AS amount,
        CASE UPPER(COALESCE(pay.payment_method, 'BANK_TRANSFER'))
          WHEN 'CARD' THEN 'Card Payment'
          WHEN 'CASH' THEN 'Cash Settlement'
          ELSE 'Bank Transfer'
        END AS payment_method,
        COALESCE(pay.payment_date, inv.issue_date, o.order_date) AS payment_date
      FROM orders o
      LEFT JOIN (
        SELECT order_id, MAX(invoice_id) AS invoice_id, MAX(total_amount) AS total_amount, MAX(COALESCE(date, created_at)) AS issue_date
        FROM invoices
        GROUP BY order_id
      ) inv ON o.order_id = inv.order_id
      LEFT JOIN (
        SELECT invoice_id, MAX(payment_method) AS payment_method, MAX(payment_date) AS payment_date
        FROM payments
        GROUP BY invoice_id
      ) pay ON inv.invoice_id = pay.invoice_id
      LEFT JOIN (
        SELECT order_id, SUM(quantity * price) AS items_total
        FROM order_items
        GROUP BY order_id
      ) oi_totals ON o.order_id = oi_totals.order_id
      WHERE (UPPER(COALESCE(o.status, '')) = 'DELIVERED'
         OR UPPER(COALESCE(o.fulfilment_status, '')) = 'DELIVERED')
        AND ${ordFilter.clause}

      UNION ALL

      SELECT
        (100000 + sp.supplier_payment_id) AS ref_id,
        CONCAT('#PB-BATCH-', sp.place_order_id) AS order_number,
        sp.amount,
        CASE UPPER(COALESCE(sp.payment_method, 'BANK_TRANSFER'))
          WHEN 'CASH' THEN 'Cash Settlement'
          ELSE 'Bank Transfer'
        END AS payment_method,
        sp.payment_date
      FROM supplier_payments sp
      WHERE UPPER(COALESCE(sp.status, '')) = 'COMPLETED'
        AND sp.supplier_id = ?
    ) payouts
    ORDER BY payment_date DESC, ref_id DESC
  `, [...ordFilter.params, sid]);

  for (const p of paymentRows) {
    const amt = parseFloat(p.amount || 0);
    const amtFormatted = 'Rs. ' + Math.round(amt).toLocaleString('en-US');
    const dateOnly = p.payment_date ? new Date(p.payment_date).toISOString().slice(0, 10) : '';
    notifications.push({
      id: `payment-${p.ref_id}`,
      type: 'PAYMENT',
      section: 'RECENT_ACTIVITY',
      is_dispatched: false,
      badge: 'Paid',
      title: 'Payment received',
      subtitle: `Order ${p.order_number} · ${amtFormatted}`,
      action_hint: `${p.payment_method}${dateOnly ? ' • ' + dateOnly : ''} • View payouts →`,
      order_number: p.order_number,
      total_amount: amt,
      amount_formatted: amtFormatted,
      payment_method: p.payment_method,
      payment_date: p.payment_date,
      status: 'Paid',
      created_at: p.payment_date
    });
  }

  return notifications;
};

// Dedicated and Unified Notifications endpoint
// Supports GET /api/notifications, GET /api/notifications/:userId,
// GET /api/suppliers/:supplierId/notifications, GET /api/supplier/notifications/:supplierId
app.get([
  '/api/notifications',
  '/api/notifications/:userId',
  '/api/suppliers/:supplierId/notifications',
  '/api/supplier/notifications/:supplierId'
], async (req, res) => {
  try {
    const rawUserId = req.query.user_id || req.query.userId || req.params.userId;
    const rawSupplierId = req.params.supplierId || req.query.supplier_id || req.query.supplierId;
    const rawRole = (req.query.role || '').toUpperCase().trim();

    const userId = rawUserId ? parseInt(rawUserId, 10) : null;
    let supplierId = rawSupplierId ? await resolveSupplierIdFlexible(rawSupplierId) : null;

    let userRole = rawRole;
    if (!userRole && userId && !isNaN(userId) && userId > 0) {
      try {
        const [uRows] = await pool.query('SELECT role FROM users WHERE user_id = ? LIMIT 1', [userId]);
        if (uRows.length > 0) userRole = String(uRows[0].role || '').toUpperCase();
      } catch (_) { }
    }

    if (!supplierId && (userRole === 'SUPPLIER' || (!userRole && userId))) {
      const resolvedSid = await resolveSupplierIdFlexible(userId);
      if (resolvedSid && resolvedSid > 0) {
        supplierId = resolvedSid;
        userRole = 'SUPPLIER';
      }
    }

    const notifications = [];
    const seenIds = new Set();
    const seenLowStockFlowerIds = new Set();

    // 1. Check MySQL notifications table (enriched with review & flower metadata for REVIEW alerts)
    let tableQuery = `
      SELECT
        n.id, n.notification_id, n.order_id, n.user_id, n.role, n.title, n.message, n.type, n.is_read, n.status, n.created_at,
        COALESCE(n.review_id, rr.review_id) AS review_id,
        COALESCE(n.flower_id, rr.flower_id) AS flower_id,
        COALESCE(NULLIF(TRIM(n.order_code), ''), o.order_code, '') AS order_code,
        COALESCE(f.name, '') AS flower_name,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u_c.name, '') AS customer_name,
        rr.rating AS review_rating,
        rr.comment AS review_comment,
        rr.review_date AS review_date
      FROM notifications n
      LEFT JOIN rating_reviews rr ON (n.review_id IS NOT NULL AND rr.review_id = n.review_id)
        OR (n.review_id IS NULL AND UPPER(COALESCE(n.type, '')) = 'REVIEW' AND n.order_id IS NOT NULL AND rr.order_id = n.order_id)
      LEFT JOIN flowers f ON f.flower_id = COALESCE(n.flower_id, rr.flower_id)
      LEFT JOIN orders o ON o.order_id = COALESCE(n.order_id, rr.order_id)
      LEFT JOIN users u_c ON u_c.user_id = COALESCE(rr.customer_id, o.customer_id)
      LEFT JOIN customers c ON c.customer_id = COALESCE(rr.customer_id, o.customer_id)
    `;
    const queryConds = [];
    const queryParams = [];

    if (userId && !isNaN(userId) && userId > 0) {
      const hasDistinctSid = supplierId && supplierId > 0 && supplierId !== userId;
      if (hasDistinctSid) {
        if (userRole) {
          queryConds.push('(n.user_id IN (?, ?) OR (n.user_id IS NULL AND (n.role = ? OR n.role = "ALL" OR n.role IS NULL)))');
          queryParams.push(userId, supplierId, userRole);
        } else {
          queryConds.push('(n.user_id IN (?, ?) OR (n.user_id IS NULL AND (n.role = "ALL" OR n.role IS NULL)))');
          queryParams.push(userId, supplierId);
        }
      } else if (userRole) {
        queryConds.push('(n.user_id = ? OR (n.user_id IS NULL AND (n.role = ? OR n.role = "ALL" OR n.role IS NULL)))');
        queryParams.push(userId, userRole);
      } else {
        queryConds.push('(n.user_id = ? OR (n.user_id IS NULL AND (n.role = "ALL" OR n.role IS NULL)))');
        queryParams.push(userId);
      }
    } else if (supplierId && supplierId > 0) {
      queryConds.push('(n.user_id = ? OR (n.user_id IS NULL AND (n.role = "SUPPLIER" OR n.role = "ALL" OR n.role IS NULL)))');
      queryParams.push(supplierId);
    } else if (userRole) {
      queryConds.push('(n.role = ? OR n.role = "ALL" OR n.role IS NULL)');
      queryParams.push(userRole);
    }

    if (queryConds.length > 0) {
      tableQuery += ' WHERE ' + queryConds.join(' AND ');
    }
    tableQuery += ' ORDER BY n.created_at DESC, COALESCE(n.notification_id, n.id) DESC LIMIT 40';

    try {
      const [dbRows] = await pool.query(tableQuery, queryParams);
      for (const row of dbRows) {
        const typeUpper = (row.type || 'SYSTEM').toUpperCase();
        // Live supplier ORDER_REQUEST and ORDER_DISPATCHED items are generated authoritatively
        // from orders scoped per supplier in getSupplierNotificationsFeed(sid) below so
        // dispatched/completed/cancelled/misrouted DB rows never reappear in New Requests.
        if ((userRole === 'SUPPLIER' || (supplierId && supplierId > 0)) && typeUpper === 'ORDER_REQUEST') {
          continue;
        }
        const notifId = String(row.id || row.notification_id || `db-${Math.random()}`);
        seenIds.add(notifId);
        if (typeUpper === 'LOW_STOCK' && row.flower_id) {
          seenLowStockFlowerIds.add(Number(row.flower_id));
        }
        const isRead = row.is_read === 1 || String(row.status || '').toUpperCase() === 'READ';
        let badgeLabel = 'Alert';
        let actionHint = 'Tap to review alert →';
        if (typeUpper === 'LOW_STOCK') {
          badgeLabel = /out of stock/i.test(String(row.title || '') + ' ' + String(row.message || ''))
            ? 'Out of Stock'
            : 'Low Stock';
          actionHint = 'Tap to manage stock →';
        } else if (typeUpper === 'REVIEW') {
          badgeLabel = row.review_rating ? `${row.review_rating}★ Review` : 'Review';
          actionHint = 'Tap to view customer review →';
        } else if (typeUpper === 'FORECAST') {
          badgeLabel = 'ML Forecast';
          actionHint = 'Tap to open demand forecast →';
        } else if (typeUpper === 'PAYOUT' || typeUpper === 'PAYMENT') {
          badgeLabel = 'Payout';
          actionHint = 'Tap to view payout history →';
        } else if (typeUpper === 'RESTOCK') {
          badgeLabel = 'Restocked';
          actionHint = 'Tap to view forecasting →';
        } else if (typeUpper === 'APPROVAL') {
          badgeLabel = 'Approved';
          actionHint = 'Account verified →';
        } else if (typeUpper === 'PROCUREMENT') {
          badgeLabel = 'Procurement';
          actionHint = 'Tap to view orders →';
        }
        notifications.push({
          id: notifId,
          notification_id: row.id || row.notification_id,
          order_id: row.order_id,
          order_code: row.order_code || '',
          order_number: row.order_code || '',
          review_id: row.review_id || null,
          flower_id: row.flower_id || null,
          flower_name: row.flower_name || '',
          customer_name: row.customer_name || '',
          rating: row.review_rating ? Number(row.review_rating) : 0,
          review_comment: row.review_comment || '',
          review_date: row.review_date ? new Date(row.review_date).toISOString() : (row.created_at ? new Date(row.created_at).toISOString() : ''),
          user_id: row.user_id,
          role: row.role || userRole || 'ALL',
          title: row.title || 'Estate Alert',
          message: row.message || '',
          subtitle: row.message || '',
          type: typeUpper,
          section: 'RECENT_ACTIVITY',
          is_dispatched: false,
          badge: badgeLabel,
          action_hint: actionHint,
          is_read: isRead ? 1 : 0,
          status: isRead ? 'READ' : 'UNREAD',
          created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
        });
      }
    } catch (err) {
      console.warn('Notifications table query fallback:', err.message);
    }

    // 2. If supplier, dynamically include live supplier feed (active requests first, then dispatched history & alerts)
    if (userRole === 'SUPPLIER' || (supplierId && supplierId > 0)) {
      const sid = supplierId;
      if (sid && sid > 0) {
        const supplierFeed = await getSupplierNotificationsFeed(sid);
        const supItems = [];
        for (const item of supplierFeed) {
          if (item.type === 'LOW_STOCK' && item.flower_id && seenLowStockFlowerIds.has(Number(item.flower_id))) {
            continue;
          }
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            supItems.push({
              ...item,
              notification_id: item.order_id || item.flower_id || 1,
              user_id: userId || sid,
              role: 'SUPPLIER',
              message: item.subtitle || item.title || '',
              is_read: item.is_dispatched ? 1 : 0,
              status: item.status || (item.is_dispatched ? 'Dispatched' : 'Pending')
            });
          }
        }
        // Place live active NEW_REQUESTS at top, followed by ALL RECENT_ACTIVITY (reviews, forecasts, dispatched history, payouts) sorted newest first
        const feedNewRequests = supItems.filter(x => x.section === 'NEW_REQUESTS');
        const feedRecentActivity = supItems.filter(x => x.section !== 'NEW_REQUESTS');
        const combinedRecent = [...notifications, ...feedRecentActivity];
        combinedRecent.sort((a, b) => {
          const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
          const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
          if (tb !== ta) return tb - ta;
          if (a.type === 'REVIEW' && b.type !== 'REVIEW') return -1;
          if (b.type === 'REVIEW' && a.type !== 'REVIEW') return 1;
          return 0;
        });
        notifications.splice(0, notifications.length, ...feedNewRequests, ...combinedRecent);
      }
    } else if (notifications.length === 0 && userId && !isNaN(userId) && userId > 0) {
      // Customer order status updates
      try {
        const [ordRows] = await pool.query(
          `SELECT order_id, order_code, status, COALESCE(fulfilment_status, status) AS fulfilment_status, order_date
           FROM orders
           WHERE customer_id = ?
           ORDER BY order_id DESC
           LIMIT 15`,
          [userId]
        );
        for (const o of ordRows) {
          const notifId = `ord-${o.order_id}`;
          if (!seenIds.has(notifId)) {
            seenIds.add(notifId);
            const statusLabel = o.fulfilment_status || o.status || 'Update';
            notifications.push({
              id: notifId,
              notification_id: o.order_id,
              order_id: o.order_id,
              user_id: userId,
              role: 'CUSTOMER',
              title: `Order ${statusLabel}`,
              subtitle: `Your floral order ${o.order_code || ('#PB-' + o.order_id)} is currently ${statusLabel}.`,
              message: `Your floral order ${o.order_code || ('#PB-' + o.order_id)} is currently ${statusLabel}.`,
              type: 'ORDER_UPDATE',
              badge: statusLabel,
              action_hint: 'Tap to track order →',
              is_read: 0,
              status: 'UNREAD',
              created_at: o.order_date ? new Date(o.order_date).toISOString() : new Date().toISOString()
            });
          }
        }
      } catch (ordErr) {
        console.warn('Customer orders feed error:', ordErr.message);
      }
    }

    const newRequestsList = notifications.filter(n => n.section === 'NEW_REQUESTS');
    const recentActivityList = notifications.filter(n => n.section !== 'NEW_REQUESTS');

    return res.json({
      success: true,
      count: notifications.length,
      new_requests_count: newRequestsList.length,
      recent_activity_count: recentActivityList.length,
      notifications,
      new_requests: newRequestsList,
      recent_activity: recentActivityList
    });
  } catch (error) {
    console.error('Unified Notifications Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message, notifications: [] });
  }
});

/* ==========================================================
   2. FLOWERS CATALOG & INVENTORY
   ========================================================== */

// Get all flowers with live stock, sales & ratings (optionally scoped by supplier_id)
app.get('/api/flowers', async (req, res) => {
  try {
    const rawSup = req.query.supplier_id || req.query.user_id || req.query.supplierId;
    const includePending = req.query.include_pending === 'true' || req.query.include_pending === '1';
    let scopedSupplierId = null;
    let whereSql = includePending ? '' : "WHERE UPPER(COALESCE(f.approval_status, 'APPROVED')) = 'APPROVED'";
    let queryParams = [];
    if (rawSup !== undefined && String(rawSup).trim() !== '') {
      const sid = await resolveSupplierIdFlexible(rawSup);
      if (!sid || sid <= 0) {
        return res.json({ success: true, count: 0, flowers: [] });
      }
      scopedSupplierId = sid;
      const flFilter = buildSupplierFlowerPredicate('f', sid);
      whereSql = `WHERE ${flFilter.clause}`;
      queryParams = flFilter.params;
    }

    const query = `
      SELECT 
        f.flower_id,
        f.name,
        f.category,
        f.color,
        f.unit_price,
        f.image_url,
        f.description,
        COALESCE(f.approval_status, 'APPROVED') AS approval_status,
        COALESCE(f.rejection_reason, '') AS rejection_reason,
        f.created_at,
        f.supplier_id,
        COALESCE(NULLIF(TRIM(s.supplier_name), ''), u_sup.name, 'Petalio Partner Farm') AS supplier_name,
        COALESCE(NULLIF(TRIM(s.city), ''), 'Sri Lanka') AS supplier_city,
        COALESCE(s.supplier_code, '') AS supplier_code,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock_quantity,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock,
        COALESCE(MAX(i.reorder_level), 30) AS reorder_level,
        COALESCE(sales.sold_count, 0) AS sold_count,
        COALESCE(reviews.avg_rating, 5.0) AS avg_rating,
        COALESCE(reviews.review_count, 0) AS review_count
      FROM flowers f
      LEFT JOIN suppliers s ON f.supplier_id = s.supplier_id
      LEFT JOIN users u_sup ON f.supplier_id = u_sup.user_id
      LEFT JOIN inventory i ON f.flower_id = i.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(SUM(quantity), 0) AS sold_count
        FROM order_items
        GROUP BY flower_id
      ) sales ON f.flower_id = sales.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(ROUND(AVG(rating), 1), 5.0) AS avg_rating, COUNT(review_id) AS review_count
        FROM rating_reviews
        GROUP BY flower_id
      ) reviews ON f.flower_id = reviews.flower_id
      ${whereSql}
      GROUP BY f.flower_id
      ORDER BY f.flower_id ASC
    `;
    const [flowers] = await pool.query(query, queryParams);
    let declaredMap = new Map();
    let offersMap = new Map();
    try {
      const [sfRows] = await pool.query(`
        SELECT
          sf.flower_id,
          COALESCE(sf.supplier_id, sf.supplier_user_id) AS supplier_id,
          COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'Petalio Partner Farm') AS supplier_name,
          COALESCE(NULLIF(TRIM(s.city), ''), 'Sri Lanka') AS supplier_city,
          sf.supply_price,
          sf.supply_capacity,
          COALESCE(sf.approval_status, 'APPROVED') AS sf_approval_status,
          COALESCE(NULLIF(sf.image_url, ''), f_img.image_url, '') AS effective_image_url,
          sf.image_url AS raw_sf_image_url
        FROM supplier_flowers sf
        LEFT JOIN flowers f_img ON f_img.flower_id = sf.flower_id
        LEFT JOIN suppliers s ON s.supplier_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        LEFT JOIN users u ON u.user_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        ORDER BY sf.supplier_flower_id ASC
      `);
      for (const r of sfRows) {
        const fid = Number(r.flower_id);
        const sid = Number(r.supplier_id);
        if (!declaredMap.has(fid)) declaredMap.set(fid, new Set());
        if (!offersMap.has(fid)) offersMap.set(fid, new Map());
        if (sid > 0) {
          declaredMap.get(fid).add(sid);
          offersMap.get(fid).set(sid, {
            supplier_id: sid,
            supplier_name: r.supplier_name || 'Petalio Partner Farm',
            supplier_city: r.supplier_city || 'Sri Lanka',
            supply_price: Number(r.supply_price) || 0,
            supply_capacity: Math.max(0, parseInt(r.supply_capacity, 10) || 0),
            approval_status: r.sf_approval_status || 'APPROVED',
            image_url: r.effective_image_url || '',
            _raw_sf_img: r.raw_sf_image_url !== undefined ? r.raw_sf_image_url : null
          });
        }
      }
    } catch (_) { }

    const flowersFormatted = flowers.map(f => {
      const fid = Number(f.flower_id);
      const st = Math.max(0, parseInt(f.stock !== undefined ? f.stock : f.stock_quantity, 10) || 0);
      const supSet = new Set(declaredMap.get(fid) || []);
      const offerBySup = new Map(offersMap.get(fid) || []);
      if (f.supplier_id) {
        const ownSid = Number(f.supplier_id);
        supSet.add(ownSid);
        if (!offerBySup.has(ownSid)) {
          offerBySup.set(ownSid, {
            supplier_id: ownSid,
            supplier_name: f.supplier_name || 'Petalio Partner Farm',
            supplier_city: f.supplier_city || 'Sri Lanka',
            supply_price: Number(f.unit_price) || 0,
            supply_capacity: st,
            approval_status: f.approval_status || 'APPROVED',
            image_url: f.image_url || '',
            _raw_sf_img: null
          });
        }
      }
      let resolvedPrice = Number(f.unit_price) || 0;
      let resolvedStock = st;
      let resolvedImageUrl = f.image_url || '';
      let resolvedApprovalStatus = (f.approval_status || 'APPROVED').toUpperCase();
      if (scopedSupplierId && offerBySup.has(scopedSupplierId)) {
        const supOffer = offerBySup.get(scopedSupplierId);
        if (supOffer.supply_price > 0) {
          resolvedPrice = supOffer.supply_price;
        }
        resolvedStock = supOffer.supply_capacity;
        if (supOffer._raw_sf_img !== null && supOffer._raw_sf_img !== undefined) {
          resolvedImageUrl = supOffer._raw_sf_img;
        }
        if (supOffer.approval_status && resolvedApprovalStatus === 'APPROVED') {
          resolvedApprovalStatus = String(supOffer.approval_status).toUpperCase();
        }
      } else {
        const ownerOffer = f.supplier_id ? offerBySup.get(Number(f.supplier_id)) : null;
        if (ownerOffer && ownerOffer.image_url && String(ownerOffer.image_url).trim() !== '') {
          resolvedImageUrl = ownerOffer.image_url;
        } else if (offerBySup.size === 1) {
          const singleOffer = Array.from(offerBySup.values())[0];
          if (singleOffer && singleOffer.image_url && String(singleOffer.image_url).trim() !== '') {
            resolvedImageUrl = singleOffer.image_url;
          }
        }
      }
      const cleanOffers = Array.from(offerBySup.values())
        .filter(o => scopedSupplierId || includePending || String(o.approval_status || 'APPROVED').toUpperCase() === 'APPROVED')
        .map(({ _raw_sf_img, ...o }) => ({
          ...o,
          image_url: (o.image_url && String(o.image_url).trim() !== '') ? o.image_url : (f.image_url || '')
        }));
      return {
        ...f,
        id: f.flower_id,
        flower_id: f.flower_id,
        supplier_ids: Array.from(supSet),
        supplier_offers: cleanOffers,
        price: resolvedPrice,
        unit_price: resolvedPrice,
        stock_quantity: resolvedStock,
        stock: resolvedStock,
        rating: Number(f.avg_rating) || 0,
        avg_rating: Number(f.avg_rating) || 0,
        review_count: Number(f.review_count) || 0,
        sold_count: Number(f.sold_count) || 0,
        image_url: resolvedImageUrl,
        approval_status: resolvedApprovalStatus,
        rejection_reason: f.rejection_reason || '',
        created_at: f.created_at || ''
      };
    });
    return res.json({ success: true, count: flowersFormatted.length, flowers: flowersFormatted });
  } catch (error) {
    console.error('Get Flowers Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch flowers', error: error.message });
  }
});

// Dynamic flower categories auto-synced from MySQL approved flowers
app.get(['/api/categories', '/api/flowers/categories'], async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT DISTINCT TRIM(category) AS category FROM flowers WHERE UPPER(COALESCE(approval_status, 'APPROVED')) = 'APPROVED' AND category IS NOT NULL AND TRIM(category) != '' ORDER BY category ASC"
    );
    const categories = rows.map(r => r.category).filter(Boolean);
    return res.json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    console.error('Get Categories Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch categories', error: error.message });
  }
});

// Get supplier-proposed flowers awaiting Officer / Admin approval (registered BEFORE /api/flowers/:id)
app.get(['/api/flowers/pending', '/api/admin/flowers/pending'], async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        f.flower_id,
        f.name,
        f.category,
        f.color,
        f.unit_price,
        f.stock_quantity,
        f.image_url,
        f.description,
        f.created_at,
        COALESCE(f.approval_status, 'PENDING') AS approval_status,
        COALESCE(f.rejection_reason, '') AS rejection_reason,
        COALESCE(f.supplier_id, sf.supplier_user_id, sf.supplier_id) AS supplier_id,
        COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'Partner Grower') AS supplier_name,
        COALESCE(NULLIF(TRIM(s.city), ''), 'Sri Lanka') AS supplier_city,
        COALESCE(sf.supply_price, f.unit_price, 0) AS supply_price,
        COALESCE(sf.supply_capacity, f.stock_quantity, 0) AS supply_capacity,
        COALESCE(NULLIF(sf.image_url, ''), f.image_url, '') AS effective_image_url
      FROM flowers f
      LEFT JOIN supplier_flowers sf ON sf.flower_id = f.flower_id
      LEFT JOIN suppliers s ON s.supplier_id = COALESCE(f.supplier_id, sf.supplier_user_id, sf.supplier_id)
      LEFT JOIN users u ON u.user_id = COALESCE(f.supplier_id, sf.supplier_user_id, sf.supplier_id)
      WHERE UPPER(COALESCE(f.approval_status, 'APPROVED')) IN ('PENDING', 'REJECTED')
      GROUP BY f.flower_id
      ORDER BY FIELD(UPPER(COALESCE(f.approval_status, 'PENDING')), 'PENDING', 'REJECTED'), f.created_at DESC, f.flower_id DESC
    `);

    const formatted = rows.map(r => ({
      ...r,
      unit_price: Number(r.supply_price || r.unit_price || 0),
      stock_quantity: Math.max(0, parseInt(r.supply_capacity !== undefined ? r.supply_capacity : r.stock_quantity, 10) || 0),
      image_url: r.effective_image_url || r.image_url || '',
      approval_status: String(r.approval_status || 'PENDING').toUpperCase()
    }));

    return res.json({
      success: true,
      count: formatted.length,
      pending_count: formatted.filter(x => x.approval_status === 'PENDING').length,
      pending_flowers: formatted
    });
  } catch (error) {
    console.error('Get Pending Flowers Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load pending flower requests', error: error.message });
  }
});

// Approve or Reject a supplier-proposed new flower variety (Officer & Admin Web Portal)
async function handleFlowerApproval(req, res) {
  const flowerId = parseInt(req.params.id, 10);
  if (isNaN(flowerId) || flowerId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid flower ID' });
  }
  const { action, name, category, unit_price, description, rejection_reason } = req.body || {};
  const cleanAction = String(action || '').trim().toUpperCase();
  if (!['APPROVE', 'APPROVED', 'REJECT', 'REJECTED', 'DECLINE'].includes(cleanAction)) {
    return res.status(400).json({ success: false, message: 'Action must be APPROVE or REJECT' });
  }
  const nextStatus = (cleanAction === 'APPROVE' || cleanAction === 'APPROVED') ? 'APPROVED' : 'REJECTED';

  try {
    const [existing] = await pool.query('SELECT * FROM flowers WHERE flower_id = ? LIMIT 1', [flowerId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Flower request not found' });
    }
    const cur = existing[0];
    const finalName = (name && String(name).trim()) ? String(name).trim() : cur.name;
    const finalCat = (category && String(category).trim()) ? String(category).trim() : (cur.category || 'Seasonal');
    const parsedPrice = unit_price !== undefined ? parseFloat(unit_price) : NaN;
    const finalPrice = (!isNaN(parsedPrice) && parsedPrice > 0) ? parsedPrice : Number(cur.unit_price || 0);
    const finalDesc = (description !== undefined && String(description).trim()) ? String(description).trim() : cur.description;
    const finalReason = nextStatus === 'REJECTED'
      ? ((rejection_reason && String(rejection_reason).trim()) || 'Did not meet catalogue standards')
      : null;

    await pool.query(
      `UPDATE flowers
       SET name = ?, category = ?, unit_price = ?, description = ?, approval_status = ?, rejection_reason = ?
       WHERE flower_id = ?`,
      [finalName, finalCat, finalPrice, finalDesc, nextStatus, finalReason, flowerId]
    );
    await pool.query(
      'UPDATE supplier_flowers SET approval_status = ?, flower_name = ?, updated_at = CURRENT_TIMESTAMP WHERE flower_id = ?',
      [nextStatus, finalName, flowerId]
    );
    if (nextStatus === 'APPROVED' && finalPrice > 0) {
      await pool.query(
        'UPDATE supplier_flowers SET supply_price = CASE WHEN supply_price <= 0 THEN ? ELSE supply_price END WHERE flower_id = ?',
        [finalPrice, flowerId]
      );
    }

    // Notify owning / requesting supplier
    try {
      const [supRows] = await pool.query(
        'SELECT COALESCE(supplier_user_id, supplier_id) AS sid FROM supplier_flowers WHERE flower_id = ? LIMIT 1',
        [flowerId]
      );
      const targetSid = supRows.length > 0 ? supRows[0].sid : cur.supplier_id;
      if (targetSid && targetSid > 0) {
        const title = nextStatus === 'APPROVED'
          ? 'New Flower Variety Approved'
          : 'New Flower Request Declined';
        const msg = nextStatus === 'APPROVED'
          ? `Your proposed variety "${finalName}" has been approved and is now live for customers!`
          : `Your proposed variety "${finalName}" was declined (${finalReason}). You can edit or remove it in Stock.`;
        await pool.query(
          "INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read) VALUES (?, ?, 'SUPPLIER', ?, ?, 'SYSTEM', 'UNREAD', 0)",
          [flowerId, targetSid, title, msg]
        );
      }
    } catch (_) { }

    return res.json({
      success: true,
      flower_id: flowerId,
      name: finalName,
      approval_status: nextStatus,
      message: nextStatus === 'APPROVED'
        ? `"${finalName}" approved and published to customer catalogue!`
        : `"${finalName}" marked as rejected.`
    });
  } catch (error) {
    console.error('Flower Approval Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update approval status' });
  }
}
app.patch(['/api/flowers/:id/approval', '/api/admin/flowers/:id/approval'], handleFlowerApproval);
app.put(['/api/flowers/:id/approval', '/api/admin/flowers/:id/approval'], handleFlowerApproval);

// Get single flower detail + latest customer reviews
app.get('/api/flowers/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        f.*,
        COALESCE(NULLIF(TRIM(s.supplier_name), ''), u_sup.name, 'Petalio Partner Farm') AS supplier_name,
        COALESCE(NULLIF(TRIM(s.city), ''), 'Sri Lanka') AS supplier_city,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock_quantity,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock,
        COALESCE(MAX(i.reorder_level), 30) AS reorder_level,
        COALESCE(sales.sold_count, 0) AS sold_count,
        COALESCE(reviews.avg_rating, 0.0) AS avg_rating,
        COALESCE(reviews.review_count, 0) AS review_count
      FROM flowers f
      LEFT JOIN suppliers s ON f.supplier_id = s.supplier_id
      LEFT JOIN users u_sup ON f.supplier_id = u_sup.user_id
      LEFT JOIN inventory i ON f.flower_id = i.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(SUM(quantity), 0) AS sold_count
        FROM order_items
        GROUP BY flower_id
      ) sales ON f.flower_id = sales.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(ROUND(AVG(rating), 1), 0.0) AS avg_rating, COUNT(review_id) AS review_count
        FROM rating_reviews
        GROUP BY flower_id
      ) reviews ON f.flower_id = reviews.flower_id
      WHERE f.flower_id = ?
      GROUP BY f.flower_id
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Flower not found' });
    }

    const [reviewRows] = await pool.query(`
      SELECT
        rr.review_id,
        rr.order_id,
        rr.customer_id,
        rr.flower_id,
        rr.rating,
        rr.comment,
        rr.review_date AS created_at,
        COALESCE(NULLIF(TRIM(u.name), ''), NULLIF(TRIM(c.customer_name), ''), 'Verified Buyer') AS reviewer_name
      FROM rating_reviews rr
      LEFT JOIN users u ON rr.customer_id = u.user_id
      LEFT JOIN customers c ON rr.customer_id = c.customer_id
      WHERE rr.flower_id = ?
      ORDER BY rr.review_date DESC, rr.review_id DESC
      LIMIT 100
    `, [req.params.id]);

    const flRow = rows[0];
    let sfOfferRows = [];
    try {
      const [sfRows] = await pool.query(`
        SELECT
          COALESCE(sf.supplier_id, sf.supplier_user_id) AS supplier_id,
          COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'Petalio Partner Farm') AS supplier_name,
          COALESCE(NULLIF(TRIM(s.city), ''), 'Sri Lanka') AS supplier_city,
          sf.supply_price,
          sf.supply_capacity,
          COALESCE(NULLIF(sf.image_url, ''), f.image_url, '') AS image_url
        FROM supplier_flowers sf
        JOIN flowers f ON f.flower_id = sf.flower_id
        LEFT JOIN suppliers s ON s.supplier_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        LEFT JOIN users u ON u.user_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        WHERE sf.flower_id = ?
        ORDER BY sf.supplier_flower_id ASC
      `, [flRow.flower_id]);
      sfOfferRows = sfRows.map(r => ({
        supplier_id: Number(r.supplier_id),
        supplier_name: r.supplier_name || 'Petalio Partner Farm',
        supplier_city: r.supplier_city || 'Sri Lanka',
        supply_price: Number(r.supply_price) || Number(flRow.unit_price) || 0,
        supply_capacity: Math.max(0, parseInt(r.supply_capacity, 10) || 0),
        image_url: r.image_url || flRow.image_url || ''
      }));
    } catch (_) { }

    const st = Math.max(0, parseInt(flRow.stock !== undefined ? flRow.stock : flRow.stock_quantity, 10) || 0);
    if (flRow.supplier_id && !sfOfferRows.some(o => Number(o.supplier_id) === Number(flRow.supplier_id))) {
      sfOfferRows.push({
        supplier_id: Number(flRow.supplier_id),
        supplier_name: flRow.supplier_name || 'Petalio Partner Farm',
        supplier_city: flRow.supplier_city || 'Sri Lanka',
        supply_price: Number(flRow.unit_price) || 0,
        supply_capacity: st,
        image_url: flRow.image_url || ''
      });
    }
    const preferredOffer = sfOfferRows.find(o => flRow.supplier_id && Number(o.supplier_id) === Number(flRow.supplier_id))
      || (sfOfferRows.length === 1 ? sfOfferRows[0] : null);
    const resolvedDetailImg = (preferredOffer && preferredOffer.image_url) ? preferredOffer.image_url : (flRow.image_url || '');

    return res.json({
      success: true,
      flower: {
        ...flRow,
        id: flRow.flower_id,
        flower_id: flRow.flower_id,
        supplier_offers: sfOfferRows,
        supplier_ids: sfOfferRows.map(o => o.supplier_id).filter(id => id > 0),
        price: Number(flRow.unit_price) || 0,
        unit_price: Number(flRow.unit_price) || 0,
        stock_quantity: st,
        stock: st,
        rating: Number(flRow.avg_rating) || 0,
        avg_rating: Number(flRow.avg_rating) || 0,
        review_count: Number(flRow.review_count) || 0,
        sold_count: Number(flRow.sold_count) || 0,
        image_url: resolvedDetailImg,
        approval_status: flRow.approval_status || 'APPROVED',
        rejection_reason: flRow.rejection_reason || '',
        created_at: flRow.created_at || '',
        reviews: reviewRows
      },
      reviews: reviewRows
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Add new flower (Supplier Portal & Admin)
app.post(['/api/suppliers/flowers', '/api/flowers'], async (req, res) => {
  const { name, category, unit_price, price, stock, stock_quantity, color, description, image_url, supplier_id, user_id } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'Flower name is required' });
  }
  const cleanName = String(name).trim();
  const cleanCat = (category && String(category).trim()) || 'Bouquet';
  const cleanColor = (color && String(color).trim()) || 'Multicolor';
  const finalPrice = Math.max(0, parseFloat(unit_price !== undefined ? unit_price : price) || 0);
  const finalStock = Math.max(0, parseInt(stock !== undefined ? stock : stock_quantity, 10) || 0);
  const cleanImg = (image_url && String(image_url).trim()) || '';
  const cleanDesc = (description && String(description).trim()) || `Fresh Highland ${cleanName} blooms harvested daily.`;
  const resolvedSid = parseInt(supplier_id || user_id, 10) || null;

  try {
    const [insRes] = await pool.query(
      `INSERT INTO flowers (name, category, color, unit_price, stock_quantity, stock, image_url, description, supplier_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cleanName, cleanCat, cleanColor, finalPrice, finalStock, finalStock, cleanImg, cleanDesc, resolvedSid]
    );
    const flowerId = insRes.insertId;

    // Sync inventory table
    try {
      await pool.query(
        'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30) ON DUPLICATE KEY UPDATE stock_quantity = VALUES(stock_quantity)',
        [flowerId, finalStock]
      );
    } catch (_) { }

    // Sync supplier_flowers table if supplier resolved
    if (resolvedSid) {
      try {
        await pool.query(
          'INSERT INTO supplier_flowers (flower_id, supplier_id, supplier_user_id, flower_name, supply_price, supply_capacity, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [flowerId, resolvedSid, resolvedSid, cleanName, finalPrice, finalStock, cleanImg || null]
        );
      } catch (_) { }
    }

    return res.status(201).json({
      success: true,
      message: 'Flower created successfully',
      flower_id: flowerId,
      flower: {
        id: flowerId,
        flower_id: flowerId,
        name: cleanName,
        category: cleanCat,
        color: cleanColor,
        unit_price: finalPrice,
        price: finalPrice,
        stock: finalStock,
        stock_quantity: finalStock,
        image_url: cleanImg,
        description: cleanDesc
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to add flower', error: error.message });
  }
});

// Bulk update flower stock quantities (must be registered BEFORE /api/flowers/:id)
app.route('/api/flowers/bulk-stock').put(handleBulkStockUpdate).post(handleBulkStockUpdate);

// Update flower details & stock (Supplier Portal & Admin)
app.put(['/api/flowers/:id', '/api/suppliers/flowers/:id'], async (req, res) => {
  const flowerId = parseInt(req.params.id, 10);
  if (isNaN(flowerId) || flowerId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid flower ID' });
  }

  const { name, category, unit_price, price, stock, stock_quantity, color, description, image_url } = req.body;
  try {
    const [existing] = await pool.query('SELECT * FROM flowers WHERE flower_id = ?', [flowerId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Flower not found' });
    }
    const cur = existing[0];
    const newName = name !== undefined ? String(name).trim() : cur.name;
    const newCat = category !== undefined ? String(category).trim() : cur.category;
    const newColor = color !== undefined ? String(color).trim() : cur.color;
    const newPrice = (unit_price !== undefined || price !== undefined)
      ? Math.max(0, parseFloat(unit_price !== undefined ? unit_price : price) || 0)
      : parseFloat(cur.unit_price || 0);
    const newStock = (stock !== undefined || stock_quantity !== undefined)
      ? Math.max(0, parseInt(stock !== undefined ? stock : stock_quantity, 10) || 0)
      : (parseInt(cur.stock !== undefined ? cur.stock : cur.stock_quantity, 10) || 0);
    const newImg = image_url !== undefined ? String(image_url).trim() : (cur.image_url || '');
    const newDesc = description !== undefined ? String(description).trim() : (cur.description || '');

    await pool.query(
      `UPDATE flowers 
       SET name = ?, category = ?, color = ?, unit_price = ?, stock_quantity = ?, stock = ?, image_url = ?, description = ?
       WHERE flower_id = ?`,
      [newName, newCat, newColor, newPrice, newStock, newStock, newImg, newDesc, flowerId]
    );

    // Sync inventory table
    try {
      const [invCheck] = await pool.query('SELECT inventory_id FROM inventory WHERE flower_id = ?', [flowerId]);
      if (invCheck.length > 0) {
        await pool.query(
          'UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?',
          [newStock, flowerId]
        );
      } else {
        await pool.query('INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)', [flowerId, newStock]);
      }
    } catch (_) { }

    return res.json({
      success: true,
      message: 'Flower updated successfully',
      flower_id: flowerId,
      flower: {
        id: flowerId,
        flower_id: flowerId,
        name: newName,
        category: newCat,
        color: newColor,
        unit_price: newPrice,
        price: newPrice,
        stock: newStock,
        stock_quantity: newStock,
        image_url: newImg,
        description: newDesc
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update flower', error: error.message });
  }
});

// Get user wishlist
app.get('/api/wishlist', async (req, res) => {
  try {
    const rawUid = req.query.user_id || req.query.userId || req.query.customer_id;
    const userId = parseInt(rawUid, 10);
    if (!userId || isNaN(userId)) {
      return res.status(400).json({ success: false, message: 'Valid user_id is required.' });
    }

    const query = `
      SELECT 
        w.wishlist_id,
        w.user_id,
        w.flower_id,
        w.flower_id AS id,
        w.created_at AS wishlisted_at,
        f.name,
        f.category,
        f.color,
        f.unit_price,
        f.unit_price AS price,
        f.image_url,
        f.description,
        f.created_at,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock_quantity,
        COALESCE(f.stock_quantity, MAX(i.stock_quantity), 0) AS stock,
        COALESCE(sales.sold_count, 0) AS sold_count,
        COALESCE(reviews.avg_rating, 5.0) AS avg_rating,
        COALESCE(reviews.avg_rating, 5.0) AS rating,
        COALESCE(reviews.review_count, 0) AS review_count
      FROM wishlists w
      JOIN flowers f ON w.flower_id = f.flower_id
      LEFT JOIN inventory i ON f.flower_id = i.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(SUM(quantity), 0) AS sold_count
        FROM order_items
        GROUP BY flower_id
      ) sales ON f.flower_id = sales.flower_id
      LEFT JOIN (
        SELECT flower_id, COALESCE(ROUND(AVG(rating), 1), 5.0) AS avg_rating, COUNT(review_id) AS review_count
        FROM rating_reviews
        GROUP BY flower_id
      ) reviews ON f.flower_id = reviews.flower_id
      WHERE w.user_id = ?
      GROUP BY w.wishlist_id, f.flower_id
      ORDER BY w.created_at DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    const flowerIds = rows.map(r => r.flower_id);
    const flowerNames = rows.map(r => r.name);
    return res.json({
      success: true,
      count: rows.length,
      flowers: rows,
      items: rows,
      flower_ids: flowerIds,
      flower_names: flowerNames
    });
  } catch (error) {
    console.error('Get Wishlist Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch wishlist', error: error.message });
  }
});

// Add / Remove / Toggle user wishlist item
app.post('/api/wishlist', async (req, res) => {
  try {
    const { user_id, userId, customer_id, flower_id, flowerId, flower_name, flowerName, is_favorite, action } = req.body || {};
    const resolvedUserId = parseInt(user_id || userId || customer_id, 10);
    let resolvedFlowerId = parseInt(flower_id || flowerId, 10);
    const name = String(flower_name || flowerName || '').trim();

    if (!resolvedUserId || isNaN(resolvedUserId)) {
      return res.status(400).json({ success: false, message: 'Valid user_id is required.' });
    }

    if ((!resolvedFlowerId || isNaN(resolvedFlowerId)) && name) {
      const [lookupRows] = await pool.query('SELECT flower_id FROM flowers WHERE LOWER(name) = LOWER(?) LIMIT 1', [name]);
      if (lookupRows.length > 0) {
        resolvedFlowerId = lookupRows[0].flower_id;
      }
    }

    if (!resolvedFlowerId || isNaN(resolvedFlowerId)) {
      return res.status(400).json({ success: false, message: 'Valid flower_id or flower_name is required.' });
    }

    const shouldRemove = action === 'remove' || action === 'delete' || is_favorite === false || is_favorite === 0 || is_favorite === 'false';
    const shouldAdd = action === 'add' || is_favorite === true || is_favorite === 1 || is_favorite === 'true';

    if (shouldRemove) {
      await pool.query('DELETE FROM wishlists WHERE user_id = ? AND flower_id = ?', [resolvedUserId, resolvedFlowerId]);
      return res.json({
        success: true,
        action: 'removed',
        is_favorite: false,
        user_id: resolvedUserId,
        flower_id: resolvedFlowerId,
        message: 'Flower removed from wishlist'
      });
    }

    if (shouldAdd) {
      await pool.query(
        'INSERT INTO wishlists (user_id, flower_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE created_at = CURRENT_TIMESTAMP',
        [resolvedUserId, resolvedFlowerId]
      );
      return res.json({
        success: true,
        action: 'added',
        is_favorite: true,
        user_id: resolvedUserId,
        flower_id: resolvedFlowerId,
        message: 'Flower added to wishlist'
      });
    }

    // Default: Toggle!
    const [existing] = await pool.query('SELECT wishlist_id FROM wishlists WHERE user_id = ? AND flower_id = ? LIMIT 1', [resolvedUserId, resolvedFlowerId]);
    if (existing.length > 0) {
      await pool.query('DELETE FROM wishlists WHERE user_id = ? AND flower_id = ?', [resolvedUserId, resolvedFlowerId]);
      return res.json({
        success: true,
        action: 'removed',
        is_favorite: false,
        user_id: resolvedUserId,
        flower_id: resolvedFlowerId,
        message: 'Flower removed from wishlist'
      });
    } else {
      await pool.query(
        'INSERT INTO wishlists (user_id, flower_id) VALUES (?, ?)',
        [resolvedUserId, resolvedFlowerId]
      );
      return res.json({
        success: true,
        action: 'added',
        is_favorite: true,
        user_id: resolvedUserId,
        flower_id: resolvedFlowerId,
        message: 'Flower added to wishlist'
      });
    }
  } catch (error) {
    console.error('Wishlist Toggle Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update wishlist', error: error.message });
  }
});

// Delete flower from wishlist
app.delete(['/api/wishlist/:flowerId', '/api/wishlist'], async (req, res) => {
  try {
    const flowerId = parseInt(req.params.flowerId || req.query.flower_id || req.body?.flower_id, 10);
    const userId = parseInt(req.query.user_id || req.query.userId || req.body?.user_id, 10);
    if (!userId || !flowerId) {
      return res.status(400).json({ success: false, message: 'Both user_id and flower_id are required' });
    }
    await pool.query('DELETE FROM wishlists WHERE user_id = ? AND flower_id = ?', [userId, flowerId]);
    return res.json({ success: true, message: 'Removed from wishlist' });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

/* ==========================================================
   3. ORDERS & CHECKOUT
   ========================================================== */

// Place a new customer order (atomic MySQL transaction with stock locking & server pricing)
app.post('/api/orders', async (req, res) => {
  const {
    customer_id,
    user_id,
    delivery_address,
    delivery_city,
    payment_method,
    payment_reference,
    reference_no,
    items,
    order_code,
    delivery_date,
    total_amount
  } = req.body;

  const custId = parseInt(customer_id || user_id, 10);
  if (isNaN(custId) || custId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid customer_id or user_id is required' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Order must include at least one flower item' });
  }

  // Consolidate & validate item quantities up-front (scoped by flower_id + optional supplier_id)
  const qtyByItemKey = new Map();
  for (const item of items) {
    const fId = parseInt(item && (item.flower_id || item.id), 10);
    const qty = parseInt(item && (item.quantity || item.qty), 10);
    const sId = parseInt(item && (item.supplier_id || item.supplierId), 10) || 0;
    if (isNaN(fId) || fId <= 0 || isNaN(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Each item must have a valid flower_id and quantity >= 1' });
    }
    const key = `${fId}_${sId}`;
    const prev = qtyByItemKey.get(key);
    if (prev) {
      prev.qty += qty;
    } else {
      qtyByItemKey.set(key, { flower_id: fId, supplier_id: sId, qty });
    }
  }
  if (qtyByItemKey.size === 0) {
    return res.status(400).json({ success: false, message: 'Order must include at least one valid flower item' });
  }

  const payMethod = (payment_method && String(payment_method).trim()) ? String(payment_method).trim().toUpperCase() : 'CARD';
  const payRef = (payment_reference || reference_no || (payMethod === 'CARD' ? `CARD-${Date.now()}` : 'BANK-TRANSFER')).trim();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Look up customer profile from MySQL for delivery defaults & invoice customer_name
    const [custRows] = await conn.query(
      `SELECT u.user_id,
              COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name, '') AS customer_name,
              COALESCE(NULLIF(TRIM(c.address), ''), '') AS address,
              COALESCE(NULLIF(TRIM(c.city), ''), '') AS city
       FROM users u
       LEFT JOIN customers c ON u.user_id = c.customer_id
       WHERE u.user_id = ?
       LIMIT 1`,
      [custId]
    );
    if (custRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Customer account not found' });
    }

    const customerRec = custRows[0];
    const address = (delivery_address && String(delivery_address).trim()) || customerRec.address || '';
    const city = (delivery_city && String(delivery_city).trim()) || customerRec.city || '';
    const customerName = customerRec.customer_name || null;

    // Verify & lock flower rows + check stock before creating order
    const verifiedItems = [];
    let subtotal = 0;
    let resolvedOrderSupplierId = null;
    for (const entry of qtyByItemKey.values()) {
      const fId = entry.flower_id;
      const qty = entry.qty;
      const reqSupId = entry.supplier_id;
      const [flRows] = await conn.query(
        'SELECT flower_id, name, unit_price, stock_quantity, stock, supplier_id FROM flowers WHERE flower_id = ? LIMIT 1 FOR UPDATE',
        [fId]
      );
      if (flRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: `Flower #${fId} was not found` });
      }
      const fl = flRows[0];
      let itemSupplierId = reqSupId > 0 ? reqSupId : (fl.supplier_id && Number(fl.supplier_id) > 0 ? Number(fl.supplier_id) : 0);
      if (!itemSupplierId) {
        const [sfOwner] = await conn.query(
          'SELECT COALESCE(supplier_user_id, supplier_id) AS sid FROM supplier_flowers WHERE flower_id = ? ORDER BY supplier_flower_id ASC LIMIT 1',
          [fId]
        );
        itemSupplierId = (sfOwner.length > 0 && sfOwner[0].sid) ? Number(sfOwner[0].sid) : 3;
      }
      if (!resolvedOrderSupplierId) {
        resolvedOrderSupplierId = itemSupplierId;
      }

      // Check supplier-specific offer in supplier_flowers if available
      let itemPrice = parseFloat(fl.unit_price) || 0;
      let available = 0;
      const [sfRows] = await conn.query(
        'SELECT supplier_flower_id, supply_price, supply_capacity FROM supplier_flowers WHERE flower_id = ? AND (supplier_id = ? OR supplier_user_id = ?) LIMIT 1 FOR UPDATE',
        [fId, itemSupplierId, itemSupplierId]
      );
      if (sfRows.length > 0 && reqSupId > 0) {
        if (parseFloat(sfRows[0].supply_price) > 0) {
          itemPrice = parseFloat(sfRows[0].supply_price);
        }
        available = Math.max(0, parseInt(sfRows[0].supply_capacity, 10) || 0);
      } else {
        let rawStock = (fl.stock !== undefined && fl.stock !== null) ? fl.stock : fl.stock_quantity;
        if (rawStock === null || rawStock === undefined) {
          const [invRows] = await conn.query('SELECT MAX(stock_quantity) AS stock_quantity FROM inventory WHERE flower_id = ?', [fId]);
          rawStock = invRows.length > 0 ? invRows[0].stock_quantity : 0;
        }
        available = Math.max(0, parseInt(rawStock, 10) || 0);
      }

      if (qty > available) {
        await conn.rollback();
        return res.status(409).json({
          success: false,
          message: `Requested quantity for ${fl.name} (${qty}) exceeds available stock (${available}).`
        });
      }
      subtotal += (itemPrice * qty);
      verifiedItems.push({ flower_id: fId, supplier_id: itemSupplierId, qty, itemPrice });
    }

    const baseOrderCode = (order_code && String(order_code).trim()) || `PB-${Math.floor(1000 + Math.random() * 9000)}`;

    // Group verified items by supplier_id so each supplier gets an independent order + status lifecycle
    const supplierGroups = new Map();
    for (const vi of verifiedItems) {
      const sid = vi.supplier_id || resolvedOrderSupplierId || 3;
      if (!supplierGroups.has(sid)) {
        supplierGroups.set(sid, { supplier_id: sid, items: [], subtotal: 0 });
      }
      const grp = supplierGroups.get(sid);
      grp.items.push(vi);
      grp.subtotal += (vi.itemPrice * vi.qty);
    }

    // Parse target delivery date once
    let targetDeliveryDateParam = null;
    let deliveryDateStr = 'Tomorrow';
    if (delivery_date && typeof delivery_date === 'string' && delivery_date.trim()) {
      const rawD = delivery_date.replace(/delivery\s*/i, '').trim();
      if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(rawD)) {
        const [d, m, y] = rawD.split('/');
        targetDeliveryDateParam = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
        deliveryDateStr = rawD;
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(rawD)) {
        targetDeliveryDateParam = rawD;
        deliveryDateStr = rawD;
      }
    }

    const deliveryFee = 200.00;
    const isMultiSupplier = supplierGroups.size > 1;
    const createdOrders = [];
    let groupIdx = 0;

    for (const grp of supplierGroups.values()) {
      groupIdx += 1;
      const subOrderCode = isMultiSupplier ? `${baseOrderCode}-${groupIdx}` : baseOrderCode;

      // 1. Create independent order scoped to this supplier
      const [orderRes] = await conn.query(
        `INSERT INTO orders (order_code, customer_id, supplier_id, delivery_address, delivery_city, payment_status, status, fulfilment_status)
         VALUES (?, ?, ?, ?, ?, 'PAID', 'PENDING', 'Pending')`,
        [subOrderCode, custId, grp.supplier_id, address, city]
      );
      const subOrderId = orderRes.insertId;

      // 2. Insert this supplier's order items & decrement flowers + inventory + supplier_flowers atomically
      for (const vi of grp.items) {
        await conn.query(
          'INSERT INTO order_items (order_id, flower_id, supplier_id, quantity, price) VALUES (?, ?, ?, ?, ?)',
          [subOrderId, vi.flower_id, grp.supplier_id, vi.qty, vi.itemPrice]
        );
        await conn.query(
          'UPDATE inventory SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - ?) WHERE flower_id = ?',
          [vi.qty, vi.flower_id]
        );
        await conn.query(
          'UPDATE flowers SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - ?) WHERE flower_id = ?',
          [vi.qty, vi.flower_id]
        );
        try {
          await conn.query(
            'UPDATE flowers SET stock = GREATEST(0, COALESCE(stock, 0) - ?) WHERE flower_id = ?',
            [vi.qty, vi.flower_id]
          );
        } catch (_) { }
        try {
          await conn.query(
            'UPDATE supplier_flowers SET supply_capacity = GREATEST(0, COALESCE(supply_capacity, 0) - ?), updated_at = CURRENT_TIMESTAMP WHERE flower_id = ? AND (supplier_id = ? OR supplier_user_id = ?)',
            [vi.qty, vi.flower_id, grp.supplier_id, grp.supplier_id]
          );
          const [sfSumRows] = await conn.query(
            'SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(supply_capacity, 0)), 0) AS tot FROM supplier_flowers WHERE flower_id = ?',
            [vi.flower_id]
          );
          if ((sfSumRows[0]?.cnt || 0) > 0) {
            const exactTotal = Math.max(0, parseInt(sfSumRows[0].tot, 10) || 0);
            await conn.query('UPDATE flowers SET stock_quantity = ?, stock = ? WHERE flower_id = ?', [exactTotal, exactTotal, vi.flower_id]);
            await conn.query('UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [exactTotal, vi.flower_id]);
          }
        } catch (_) { }

        // Check supplier's remaining stock and notify if out-of-stock or low-stock
        try {
          let supRemainingQty = null;
          let flAlertName = vi.name || vi.flower_name || 'Flower';
          const [sfCheck] = await conn.query(
            'SELECT supply_capacity, flower_name FROM supplier_flowers WHERE flower_id = ? AND (supplier_id = ? OR supplier_user_id = ?) LIMIT 1',
            [vi.flower_id, grp.supplier_id, grp.supplier_id]
          );
          if (sfCheck.length > 0 && sfCheck[0].supply_capacity !== null && sfCheck[0].supply_capacity !== undefined) {
            supRemainingQty = Math.max(0, parseInt(sfCheck[0].supply_capacity, 10) || 0);
            if (sfCheck[0].flower_name) flAlertName = sfCheck[0].flower_name;
          } else {
            const [flRem] = await conn.query('SELECT name, COALESCE(stock_quantity, stock, 0) AS qty FROM flowers WHERE flower_id = ? LIMIT 1', [vi.flower_id]);
            if (flRem.length > 0) {
              if (flRem[0].name) flAlertName = flRem[0].name;
              supRemainingQty = Math.max(0, parseInt(flRem[0].qty, 10) || 0);
            }
          }
          if (supRemainingQty !== null) {
            await notifySupplierLowStockIfNeeded(conn, grp.supplier_id, vi.flower_id, flAlertName, supRemainingQty, null);
          }
        } catch (_) { }
      }

      // Apply single delivery fee on the first sub-order so customer pays Rs. 200 once
      const subTotalWithFee = grp.subtotal + (groupIdx === 1 ? deliveryFee : 0);

      // 3. Create invoice for this sub-order
      const invoiceNum = `INV-${subOrderId}-${Date.now().toString().slice(-4)}`;
      const [invRes] = await conn.query(
        `INSERT INTO invoices (invoice_number, order_id, customer_name, total_amount, status)
         VALUES (?, ?, ?, ?, 'PAID')`,
        [invoiceNum, subOrderId, customerName, subTotalWithFee]
      );

      // 4. Record payment
      try {
        await conn.query(
          `INSERT INTO payments (invoice_id, amount_paid, payment_method, payment_reference, status)
           VALUES (?, ?, ?, ?, 'SUCCESS')`,
          [invRes.insertId, subTotalWithFee, payMethod, payRef]
        );
      } catch (_) {
        await conn.query(
          `INSERT INTO payments (invoice_id, amount_paid, payment_method, status)
           VALUES (?, ?, ?, 'SUCCESS')`,
          [invRes.insertId, subTotalWithFee, payMethod]
        );
      }

      // 5. Schedule independent delivery for this sub-order
      const subDeliveryCode = `DEL-${subOrderId}-${Math.floor(100 + Math.random() * 900)}`;
      const delQuery = targetDeliveryDateParam
        ? `INSERT INTO deliveries (delivery_code, order_id, business_officer_id, vehicle_number, driver_name, driver_phone, destination_address, delivery_date, status)
           VALUES (?, ?, 2, 'WP CAD-4521', 'Sunil Shantha', '+94 77 123 4567', ?, ?, 'SCHEDULED')`
        : `INSERT INTO deliveries (delivery_code, order_id, business_officer_id, vehicle_number, driver_name, driver_phone, destination_address, delivery_date, status)
           VALUES (?, ?, 2, 'WP CAD-4521', 'Sunil Shantha', '+94 77 123 4567', ?, DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'SCHEDULED')`;
      const delParams = targetDeliveryDateParam
        ? [subDeliveryCode, subOrderId, address, targetDeliveryDateParam]
        : [subDeliveryCode, subOrderId, address];
      await conn.query(delQuery, delParams);

      createdOrders.push({
        order_id: subOrderId,
        order_code: subOrderCode,
        supplier_id: grp.supplier_id,
        total_amount: subTotalWithFee,
        delivery_code: subDeliveryCode
      });
    }

    const finalTotal = subtotal + deliveryFee;
    const primaryOrder = createdOrders[0];

    await conn.commit();
    return res.status(201).json({
      success: true,
      message: isMultiSupplier
        ? `Order split into ${createdOrders.length} separate supplier orders!`
        : 'Order created successfully!',
      order_id: primaryOrder.order_id,
      order_code: primaryOrder.order_code,
      total_amount: finalTotal,
      delivery_address: address,
      status: 'PENDING',
      split_orders: createdOrders,
      tracking: {
        delivery_code: primaryOrder.delivery_code,
        delivery_date: deliveryDateStr,
        driver_name: 'Sunil Shantha',
        driver_phone: '+94 77 123 4567',
        vehicle_number: 'WP CAD-4521',
        status: 'SCHEDULED'
      }
    });
  } catch (error) {
    try { await conn.rollback(); } catch (_) { }
    console.error('Place Order Error:', error);
    return res.status(500).json({ success: false, message: 'Order placement failed', error: error.message });
  } finally {
    conn.release();
  }
});

// Get orders for a specific customer
app.get(['/api/orders/customer/:customerId', '/api/customers/:customerId/orders'], async (req, res) => {
  try {
    const custId = parseInt(req.params.customerId, 10);
    if (isNaN(custId) || custId <= 0) {
      return res.status(400).json({ success: false, message: 'Valid customer_id is required', count: 0, orders: [] });
    }
    const query = `
      SELECT 
        o.order_id,
        o.order_code,
        o.order_date,
        o.delivery_address,
        o.delivery_city,
        o.payment_status,
        COALESCE(p.payment_method, 'CARD') AS payment_method,
        COALESCE(p.payment_reference, '') AS payment_reference,
        COALESCE(o.fulfilment_status, o.status) AS fulfilment_status,
        o.status,
        COALESCE(i.total_amount, 0) AS total_amount,
        GROUP_CONCAT(DISTINCT CONCAT(oi.quantity, 'x ', f.name) SEPARATOR ', ') AS items_summary,
        d.delivery_code,
        COALESCE(d.status, 'IN_TRANSIT') AS delivery_status,
        d.delivery_date,
        d.vehicle_number,
        COALESCE(d.driver_name, 'Sunil Shantha') AS driver_name,
        COALESCE(d.driver_phone, '+94 77 123 4567') AS driver_phone,
        COALESCE(u_bo.name, 'Chaminda Silva') AS officer_name,
        COALESCE(u_bo.phone, '+94 71 889 9001') AS officer_phone
      FROM orders o
      LEFT JOIN invoices i ON o.order_id = i.order_id
      LEFT JOIN payments p ON i.invoice_id = p.invoice_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN flowers f ON oi.flower_id = f.flower_id
      LEFT JOIN deliveries d ON o.order_id = d.order_id
      LEFT JOIN users u_bo ON d.business_officer_id = u_bo.user_id
      WHERE o.customer_id = ?
      GROUP BY o.order_id, d.delivery_id, p.payment_id
      ORDER BY o.order_date DESC, o.order_id DESC
    `;
    const [orders] = await pool.query(query, [custId]);

    const active_orders = [];
    const history_orders = [];

    for (const o of orders) {
      const st = (o.status || '').toUpperCase();
      const fst = (o.fulfilment_status || '').toUpperCase();
      const dst = (o.delivery_status || '').toUpperCase();
      if (st === 'DELIVERED' || fst === 'DELIVERED' || dst === 'DELIVERED' || st === 'CANCELLED' || fst === 'CANCELLED') {
        history_orders.push(o);
      } else {
        active_orders.push(o);
      }
    }

    return res.json({
      success: true,
      count: orders.length,
      orders,
      active_orders,
      history_orders
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Get detailed breakdown of a single order
app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const rawParam = String(req.params.orderId || '').trim();
    const cleanCode = rawParam.replace(/^#/, '');
    const numericId = parseInt(cleanCode, 10);

    const [orderRows] = await pool.query(
      `SELECT o.*,
              COALESCE(NULLIF(TRIM(c.customer_name), ''), NULLIF(TRIM(u.name), ''), NULLIF(TRIM(inv.customer_name), ''), 'Customer') AS customer_name,
              COALESCE(NULLIF(TRIM(c.contact_number), ''), NULLIF(TRIM(u.phone), ''), '') AS customer_phone,
              COALESCE(
                NULLIF(TRIM(
                  CASE
                    WHEN NULLIF(TRIM(o.delivery_address), '') IS NOT NULL AND NULLIF(TRIM(o.delivery_city), '') IS NOT NULL
                      AND LOWER(o.delivery_address) NOT LIKE CONCAT('%', LOWER(TRIM(o.delivery_city)), '%')
                    THEN CONCAT(TRIM(o.delivery_address), ', ', TRIM(o.delivery_city))
                    ELSE COALESCE(NULLIF(TRIM(o.delivery_address), ''), NULLIF(TRIM(c.address), ''), NULLIF(TRIM(o.delivery_city), ''), NULLIF(TRIM(c.city), ''), '')
                  END
                ), ''),
                ''
              ) AS resolved_delivery_address
       FROM orders o
       LEFT JOIN users u ON o.customer_id = u.user_id
       LEFT JOIN customers c ON o.customer_id = c.customer_id
       LEFT JOIN (
         SELECT order_id, MAX(customer_name) AS customer_name
         FROM invoices
         GROUP BY order_id
       ) inv ON o.order_id = inv.order_id
       WHERE o.order_id = ? OR o.order_code = ? OR o.order_code = ?
       LIMIT 1`,
      [isNaN(numericId) ? -1 : numericId, rawParam, cleanCode]
    );

    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const order = orderRows[0];
    if ((!order.delivery_address || !order.delivery_address.trim()) && order.resolved_delivery_address) {
      order.delivery_address = order.resolved_delivery_address;
    } else if (order.resolved_delivery_address) {
      order.delivery_address = order.resolved_delivery_address;
    }

    const [items] = await pool.query(`
      SELECT oi.*, f.name, f.category, f.image_url 
      FROM order_items oi
      JOIN flowers f ON oi.flower_id = f.flower_id
      WHERE oi.order_id = ?
      ORDER BY oi.order_item_id ASC
    `, [order.order_id]);

    const [invoice] = await pool.query('SELECT * FROM invoices WHERE order_id = ?', [order.order_id]);
    const [payment] = await pool.query('SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_id DESC LIMIT 1', [invoice[0] ? invoice[0].invoice_id : 0]);
    const [deliveries] = await pool.query(`
      SELECT d.*,
             COALESCE(u_bo.name, 'Chaminda Silva') AS officer_name,
             COALESCE(u_bo.phone, '+94 71 889 9001') AS officer_phone
      FROM deliveries d
      LEFT JOIN users u_bo ON d.business_officer_id = u_bo.user_id
      WHERE d.order_id = ?
      ORDER BY d.delivery_id DESC
      LIMIT 1
    `, [order.order_id]);

    const activePayment = payment[0] || null;
    const activeDelivery = deliveries[0] || null;

    // Resolve supplier estate dynamically from MySQL suppliers/supplier_flowers
    let supplierInfo = null;
    try {
      const flowerIds = items.map(it => it.flower_id).filter(Boolean);
      if (flowerIds.length > 0) {
        const [sfRows] = await pool.query(
          `SELECT s.supplier_id, s.supplier_code, s.supplier_name, s.city, s.address, s.contact_number
           FROM supplier_flowers sf
           JOIN suppliers s ON COALESCE(sf.supplier_user_id, sf.supplier_id) = s.supplier_id
           WHERE sf.flower_id IN (?)
           LIMIT 1`,
          [flowerIds]
        );
        if (sfRows.length > 0) supplierInfo = sfRows[0];
      }
      if (!supplierInfo) {
        const [supRows] = await pool.query(
          'SELECT supplier_id, supplier_code, supplier_name, city, address, contact_number FROM suppliers WHERE is_approved = 1 ORDER BY supplier_id ASC LIMIT 1'
        );
        if (supRows.length > 0) supplierInfo = supRows[0];
      }
    } catch (_) { }

    const itemsSubtotal = items.reduce((sum, it) => sum + ((parseFloat(it.price) || 0) * (parseInt(it.quantity, 10) || 0)), 0);
    const invoiceTotal = invoice[0] ? (parseFloat(invoice[0].total_amount) || 0) : itemsSubtotal;
    const deliveryFee = invoiceTotal > itemsSubtotal ? (invoiceTotal - itemsSubtotal) : 0;

    return res.json({
      success: true,
      order: {
        ...order,
        items,
        subtotal: itemsSubtotal,
        delivery_fee: deliveryFee,
        invoice: invoice[0] || null,
        payment: activePayment,
        delivery: activeDelivery,
        payment_method: activePayment ? (activePayment.payment_method || 'CARD') : 'CARD',
        payment_reference: activePayment ? (activePayment.payment_reference || '') : '',
        supplier: supplierInfo
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

/* ==========================================================
   4. SUPPLIER PORTAL (Harvests, Stock, Demand)
   ========================================================= */

// Get supplier inventory & stock (optionally scoped by supplier_id)
app.get('/api/supplier/stock', async (req, res) => {
  try {
    const rawSup = req.query.supplier_id || req.query.user_id || req.query.supplierId;
    let whereSql = '';
    let queryParams = [];
    if (rawSup !== undefined && String(rawSup).trim() !== '') {
      const sid = await resolveSupplierIdFlexible(rawSup);
      if (!sid || sid <= 0) {
        return res.json({ success: true, stock: [], flowers: [] });
      }
      const flFilter = buildSupplierFlowerPredicate('f', sid);
      whereSql = `WHERE ${flFilter.clause}`;
      queryParams = flFilter.params;
    }

    const [rows] = await pool.query(`
      SELECT f.flower_id, f.name, f.category, f.unit_price, f.supplier_id,
             COALESCE(f.stock_quantity, i.stock_quantity, 0) AS stock_quantity,
             COALESCE(i.reorder_level, 30) AS reorder_level,
             i.last_restocked
      FROM flowers f
      LEFT JOIN suppliers s ON f.supplier_id = s.supplier_id
      LEFT JOIN users u_sup ON f.supplier_id = u_sup.user_id
      LEFT JOIN inventory i ON f.flower_id = i.flower_id
      ${whereSql}
      ORDER BY f.name ASC
    `, queryParams);
    return res.json({ success: true, stock: rows, flowers: rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Update supplier stock
app.post('/api/supplier/stock-update', async (req, res) => {
  const { flower_id, stock_quantity } = req.body;
  const flowerId = parseInt(flower_id, 10);
  const rawQty = Number(stock_quantity);
  if (isNaN(flowerId) || flowerId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid flower_id is required' });
  }
  if (!Number.isFinite(rawQty) || !Number.isInteger(rawQty) || rawQty < 0) {
    return res.status(400).json({ success: false, message: 'Stock quantity cannot be negative' });
  }
  const stockQty = rawQty;
  try {
    const [flRes] = await pool.query('UPDATE flowers SET stock_quantity = ? WHERE flower_id = ?', [stockQty, flowerId]);
    if (flRes.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Flower not found' });
    }
    const [invCheck] = await pool.query('SELECT inventory_id FROM inventory WHERE flower_id = ?', [flowerId]);
    if (invCheck.length > 0) {
      await pool.query(
        'UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?',
        [stockQty, flowerId]
      );
    } else {
      await pool.query(
        'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)',
        [flowerId, stockQty]
      );
    }
    return res.json({ success: true, message: 'Stock updated successfully!' });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Real Supplier Orders scoped by supplier_id (Query MySQL orders, order_items, flowers, invoices, deliveries, customers, and users)
app.get(['/api/suppliers/orders', '/api/supplier/orders'], async (req, res) => {
  try {
    const rawSup = req.query.supplier_id || req.query.user_id || req.query.supplierId;
    let whereSql = "WHERE UPPER(COALESCE(o.status,'')) != 'PENDING'";
    let queryParams = [];
    let scopedSupplierId = null;
    if (rawSup !== undefined && String(rawSup).trim() !== '') {
      const sid = await resolveSupplierIdFlexible(rawSup);
      if (!sid || sid <= 0) {
        return res.json({ success: true, count: 0, orders: [], requests: [] });
      }
      scopedSupplierId = sid;
      const ordFilter = buildSupplierOrderPredicate('o', sid);
      whereSql = `WHERE UPPER(COALESCE(o.status,'')) != 'PENDING' AND ${ordFilter.clause}`;
      queryParams = [sid, ...ordFilter.params];
    }

    const oiJoinSql = scopedSupplierId
      ? 'LEFT JOIN order_items oi ON o.order_id = oi.order_id AND COALESCE(oi.supplier_id, o.supplier_id, 3) = ?'
      : 'LEFT JOIN order_items oi ON o.order_id = oi.order_id';
    const amountSql = scopedSupplierId
      ? 'COALESCE(SUM(oi.quantity * oi.price), 0) AS total_amount'
      : 'COALESCE(MAX(inv.total_amount), SUM(oi.quantity * oi.price), 0) AS total_amount';

    const query = `
      SELECT 
        o.order_id,
        CASE
          WHEN o.order_code LIKE '#%' THEN o.order_code
          ELSE CONCAT('#', COALESCE(o.order_code, CONCAT('PB-', o.order_id)))
        END AS order_code,
        o.customer_id,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), NULLIF(TRIM(u.name), ''), NULLIF(TRIM(inv.customer_name), ''), 'Customer') AS customer_name,
        COALESCE(NULLIF(TRIM(c.contact_number), ''), NULLIF(TRIM(u.phone), ''), '') AS customer_phone,
        COALESCE(
          NULLIF(TRIM(
            CASE
              WHEN NULLIF(TRIM(o.delivery_address), '') IS NOT NULL AND NULLIF(TRIM(o.delivery_city), '') IS NOT NULL
                AND LOWER(o.delivery_address) NOT LIKE CONCAT('%', LOWER(TRIM(o.delivery_city)), '%')
              THEN CONCAT(TRIM(o.delivery_address), ', ', TRIM(o.delivery_city))
              ELSE COALESCE(NULLIF(TRIM(o.delivery_address), ''), NULLIF(TRIM(d.destination_address), ''), NULLIF(TRIM(c.address), ''), NULLIF(TRIM(o.delivery_city), ''), NULLIF(TRIM(c.city), ''), '')
            END
          ), ''),
          ''
        ) AS delivery_address,
        COALESCE(o.delivery_city, c.city, '') AS delivery_city,
        o.status,
        CASE 
          WHEN UPPER(COALESCE(o.status, '')) = 'DELIVERED' THEN 'Delivered'
          WHEN UPPER(COALESCE(o.status, '')) = 'CANCELLED' THEN 'Cancelled'
          WHEN UPPER(COALESCE(o.status, '')) = 'PENDING' THEN 'Pending'
          WHEN UPPER(COALESCE(o.status, '')) = 'SHIPPED' THEN 'Dispatched'
          ELSE COALESCE(NULLIF(o.fulfilment_status, ''),
            CASE 
              WHEN UPPER(COALESCE(o.status, '')) = 'CONFIRMED' THEN 'Pending'
              ELSE 'Preparing'
            END
          )
        END AS fulfilment_status,
        COALESCE(d.delivery_date, o.order_date) AS created_at,
        COALESCE(SUM(oi.quantity), 0) AS total_quantity,
        ${amountSql},
        COALESCE(GROUP_CONCAT(CONCAT(oi.quantity, 'x ', f.name) ORDER BY oi.order_item_id ASC SEPARATOR ', '), '') AS flower_summary
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.user_id
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN (
        SELECT order_id, MAX(total_amount) AS total_amount, MAX(customer_name) AS customer_name
        FROM invoices
        GROUP BY order_id
      ) inv ON o.order_id = inv.order_id
      LEFT JOIN (
        SELECT order_id, MAX(destination_address) AS destination_address, MAX(delivery_date) AS delivery_date
        FROM deliveries
        GROUP BY order_id
      ) d ON o.order_id = d.order_id
      ${oiJoinSql}
      LEFT JOIN flowers f ON oi.flower_id = f.flower_id
      ${whereSql}
      GROUP BY o.order_id
      ORDER BY o.order_id DESC
    `;
    const [rows] = await pool.query(query, queryParams);
    return res.json({ success: true, count: rows.length, orders: rows, requests: rows });
  } catch (error) {
    console.error('Get Supplier Orders Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Update order status & fulfilment status in MySQL orders table (transactional with cancellation stock restore)
app.put(['/api/orders/:orderId/status', '/api/supplier/orders/:orderId/status'], async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  const { status, fulfilment_status } = req.body;
  if (isNaN(orderId) || orderId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid order ID' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.query(
      'SELECT order_id, customer_id, order_code, status, fulfilment_status FROM orders WHERE order_id = ? LIMIT 1 FOR UPDATE',
      [orderId]
    );
    if (existingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: `Order #${orderId} not found` });
    }

    const prevStatus = String(existingRows[0].status || '').toUpperCase();
    let resolvedStatus = 'CONFIRMED';
    let resolvedFulfilment = fulfilment_status || status || 'Preparing';

    const lower = (fulfilment_status || status || '').toLowerCase();
    if (lower.includes('deliver')) {
      resolvedStatus = 'DELIVERED';
      resolvedFulfilment = 'Delivered';
    } else if (lower.includes('dispatch') || lower.includes('ship')) {
      resolvedStatus = 'SHIPPED';
      resolvedFulfilment = 'Dispatched';
    } else if (lower.includes('ready')) {
      resolvedStatus = 'CONFIRMED';
      resolvedFulfilment = 'Ready';
    } else if (lower.includes('accept') || lower.includes('prepar') || lower.includes('confirm')) {
      resolvedStatus = 'CONFIRMED';
      resolvedFulfilment = 'Preparing';
    } else if (lower.includes('pend')) {
      resolvedStatus = (status && String(status).toUpperCase() === 'CONFIRMED') ? 'CONFIRMED' : 'PENDING';
      resolvedFulfilment = 'Pending';
    } else if (lower.includes('cancel') || lower.includes('reject')) {
      resolvedStatus = 'CANCELLED';
      resolvedFulfilment = 'Cancelled';
    }

    // Prevent already Dispatched / Delivered / Cancelled orders from reverting back to Pending/Preparing/Ready
    if (['DELIVERED', 'CANCELLED'].includes(prevStatus) && resolvedStatus !== prevStatus) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Order #${orderId} is already ${existingRows[0].fulfilment_status || prevStatus} (read-only) and cannot be modified.`
      });
    }
    if (prevStatus === 'SHIPPED' && !['SHIPPED', 'DELIVERED'].includes(resolvedStatus)) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Order #${orderId} has already been Dispatched and cannot revert to ${resolvedFulfilment}.`
      });
    }

    await conn.query(
      'UPDATE orders SET status = ?, fulfilment_status = ? WHERE order_id = ?',
      [resolvedStatus, resolvedFulfilment, orderId]
    );

    // Restore stock when an order transitions to CANCELLED for the first time
    if (prevStatus !== 'CANCELLED' && resolvedStatus === 'CANCELLED') {
      const [orderItems] = await conn.query('SELECT flower_id, quantity FROM order_items WHERE order_id = ?', [orderId]);
      for (const oi of orderItems) {
        const qty = parseInt(oi.quantity, 10) || 0;
        if (qty > 0 && oi.flower_id) {
          await conn.query('UPDATE flowers SET stock_quantity = COALESCE(stock_quantity, 0) + ? WHERE flower_id = ?', [qty, oi.flower_id]);
          await conn.query('UPDATE inventory SET stock_quantity = COALESCE(stock_quantity, 0) + ? WHERE flower_id = ?', [qty, oi.flower_id]);
        }
      }
      try {
        await conn.query(`UPDATE deliveries SET status = 'CANCELLED' WHERE order_id = ?`, [orderId]);
      } catch (_) { }
    }

    // Sync deliveries & settlement tables
    const { vehicle_number, driver_name, driver_phone } = req.body;
    if (resolvedStatus === 'SHIPPED') {
      try {
        await conn.query(
          `UPDATE deliveries
           SET status = 'IN_TRANSIT',
               vehicle_number = COALESCE(?, vehicle_number),
               driver_name = COALESCE(?, driver_name),
               driver_phone = COALESCE(?, driver_phone)
           WHERE order_id = ?`,
          [vehicle_number || null, driver_name || null, driver_phone || null, orderId]
        );
      } catch (_) { }
    } else if (resolvedStatus === 'DELIVERED') {
      try {
        await conn.query(`UPDATE deliveries SET status = 'DELIVERED' WHERE order_id = ?`, [orderId]);
        await conn.query(`UPDATE orders SET payment_status = 'PAID' WHERE order_id = ?`, [orderId]);
        await conn.query(`UPDATE invoices SET status = 'PAID' WHERE order_id = ?`, [orderId]);
      } catch (_) { }
    }

    // Mark supplier ORDER_REQUEST notification rows as read once order moves past pending/active into dispatched/delivered/cancelled
    if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(resolvedStatus)) {
      try {
        await conn.query(
          `UPDATE notifications SET is_read = 1, status = 'READ' WHERE order_id = ? AND UPPER(COALESCE(type, '')) = 'ORDER_REQUEST'`,
          [orderId]
        );
      } catch (_) { }
    }

    // Add customer notification
    try {
      const code = existingRows[0].order_code || `#PB-${orderId}`;
      const custId = existingRows[0].customer_id;
      await conn.query(
        'INSERT INTO notifications (user_id, order_id, title, message, status) VALUES (?, ?, ?, ?, "UNREAD")',
        [custId, orderId, `Order ${resolvedFulfilment}`, `Your floral order ${code} is now ${resolvedFulfilment}.`]
      );
    } catch (_) { }

    await conn.commit();
    return res.json({
      success: true,
      message: `Order #${orderId} status updated to ${resolvedFulfilment}`,
      status: resolvedStatus,
      fulfilment_status: resolvedFulfilment
    });
  } catch (error) {
    try { await conn.rollback(); } catch (_) { }
    console.error('Update Order Status Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  } finally {
    conn.release();
  }
});

// Create/refresh or clear persistent supplier notification when flower stock drops to out-of-stock (0) or low-stock (<= max(reorder_level, 49))
async function notifySupplierLowStockIfNeeded(connOrPool, supplierId, flowerId, flowerName, qty, reorderLevel) {
  try {
    const sid = parseInt(supplierId, 10);
    const fid = parseInt(flowerId, 10);
    if (!sid || sid <= 0 || !fid || fid <= 0) return;

    const cleanQty = Math.max(0, parseInt(qty, 10) || 0);
    let reorder = Number(reorderLevel);
    if (!Number.isFinite(reorder) || reorder <= 0) {
      const [invRows] = await connOrPool.query(
        'SELECT COALESCE(MAX(reorder_level), 30) AS r FROM inventory WHERE flower_id = ?',
        [fid]
      );
      reorder = Number(invRows[0]?.r) || 30;
    }
    const lowThreshold = Math.max(reorder, 49);

    if (cleanQty <= lowThreshold) {
      const isOut = cleanQty <= 0;
      const safeName = flowerName || 'Flower Variety';
      const title = isOut ? `Out of Stock Alert · ${safeName}` : `Low Stock Alert · ${safeName}`;
      const message = isOut
        ? `${safeName} is now OUT OF STOCK (0 stems remaining). Please restock promptly to avoid missed orders.`
        : `${safeName} stock dropped to ${cleanQty} stems (reorder level: ${reorder}). Please replenish stock.`;

      const [existingUnread] = await connOrPool.query(
        `SELECT COALESCE(notification_id, id) AS nid
         FROM notifications
         WHERE user_id = ? AND flower_id = ? AND UPPER(COALESCE(type, '')) = 'LOW_STOCK'
           AND (COALESCE(is_read, 0) = 0 OR UPPER(COALESCE(status, '')) = 'UNREAD')
         ORDER BY COALESCE(notification_id, id) DESC
         LIMIT 1`,
        [sid, fid]
      );
      if (existingUnread.length > 0 && existingUnread[0].nid) {
        await connOrPool.query(
          'UPDATE notifications SET title = ?, message = ?, is_read = 0, status = "UNREAD", created_at = CURRENT_TIMESTAMP WHERE notification_id = ? OR id = ?',
          [title, message, existingUnread[0].nid, existingUnread[0].nid]
        );
      } else {
        const [ins] = await connOrPool.query(
          `INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read)
           VALUES (?, ?, 'SUPPLIER', ?, ?, 'LOW_STOCK', 'UNREAD', 0)`,
          [fid, sid, title, message]
        );
        if (ins && ins.insertId) {
          await connOrPool.query('UPDATE notifications SET id = ? WHERE notification_id = ?', [ins.insertId, ins.insertId]).catch(() => { });
        }
      }
    } else {
      // Restocked comfortably above threshold: clear any prior unread LOW_STOCK alerts for this variety
      await connOrPool.query(
        `UPDATE notifications
         SET is_read = 1, status = 'READ'
         WHERE user_id = ? AND flower_id = ? AND UPPER(COALESCE(type, '')) = 'LOW_STOCK'
           AND (COALESCE(is_read, 0) = 0 OR UPPER(COALESCE(status, '')) = 'UNREAD')`,
        [sid, fid]
      );
    }
  } catch (err) {
    console.warn('Low stock notification helper warning:', err.message);
  }
}

// Notify Business Officer when a supplier restocks / updates stock so Forecasting & Bell stay live
async function notifyOfficerOfSupplierRestock(connOrPool, supplierId, flowerId, flowerName, updatedQty) {
  try {
    const sid = parseInt(supplierId, 10);
    const fid = parseInt(flowerId, 10);
    if (!fid || fid <= 0) return;

    const cleanQty = Math.max(0, parseInt(updatedQty, 10) || 0);
    let supName = 'Partner Supplier';
    if (sid > 0) {
      const [sRows] = await connOrPool.query(
        `SELECT COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'Partner Supplier') AS sname
         FROM users u
         LEFT JOIN suppliers s ON s.supplier_id = u.user_id
         WHERE u.user_id = ?
         LIMIT 1`,
        [sid]
      );
      if (sRows.length > 0 && sRows[0].sname) {
        supName = sRows[0].sname;
      }
    }

    const [flRows] = await connOrPool.query('SELECT name, stock_quantity FROM flowers WHERE flower_id = ? LIMIT 1', [fid]);
    const safeName = flowerName || flRows[0]?.name || 'Flower Variety';
    const catalogStock = flRows.length > 0 ? Math.max(0, parseInt(flRows[0].stock_quantity, 10) || 0) : cleanQty;

    const [dfRows] = await connOrPool.query(
      'SELECT predicted_demand FROM demand_forecasts WHERE flower_id = ? ORDER BY forecast_id DESC LIMIT 1',
      [fid]
    );
    const predDemand = dfRows.length > 0 ? Math.max(0, parseInt(dfRows[0].predicted_demand, 10) || 0) : 0;
    const recStock = predDemand > 0 ? Math.round(predDemand * 1.15) : 0;

    const meetsForecast = recStock > 0 && catalogStock >= recStock;
    const title = meetsForecast ? `Restock Completed · ${safeName}` : `Supplier Stock Updated · ${safeName}`;
    const message = meetsForecast
      ? `${supName} restocked ${safeName} to ${cleanQty} stems (Catalog: ${catalogStock} stems — covers ${recStock} stem ML target).`
      : `${supName} updated ${safeName} stock to ${cleanQty} stems (Catalog total: ${catalogStock} stems).`;

    const [ins] = await connOrPool.query(
      `INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read)
       VALUES (?, NULL, 'OFFICER', ?, ?, 'RESTOCK', 'UNREAD', 0)`,
      [fid, title, message]
    );
    if (ins && ins.insertId) {
      await connOrPool.query('UPDATE notifications SET id = ? WHERE notification_id = ?', [ins.insertId, ins.insertId]).catch(() => { });
    }

    if (sid > 0 && meetsForecast) {
      await connOrPool.query(
        `UPDATE notifications
         SET is_read = 1, status = 'READ'
         WHERE user_id = ? AND UPPER(COALESCE(type, '')) = 'FORECAST'
           AND (flower_id = ? OR message LIKE ?)
           AND (COALESCE(is_read, 0) = 0 OR UPPER(COALESCE(status, '')) = 'UNREAD')`,
        [sid, fid, `%${safeName}%`]
      ).catch(() => { });
    }
  } catch (err) {
    console.warn('Officer restock notification warning:', err.message);
  }
}

// Bulk update flower stock quantities (rejects negative counts, runs atomically, and syncs supplier_flowers when scoped by supplier_id)
async function handleBulkStockUpdate(req, res) {
  const updates = req.body && req.body.updates ? req.body.updates : req.body;
  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ success: false, message: 'Expected a non-empty array of { flower_id, stock_quantity }' });
  }

  const rootSupRaw = (req.body && !Array.isArray(req.body) ? (req.body.supplier_id || req.body.user_id) : null)
    || req.query.supplier_id
    || req.query.user_id
    || null;
  let rootSupplierId = null;
  if (rootSupRaw) {
    rootSupplierId = await resolveSupplierIdFlexible(rootSupRaw).catch(() => null);
  }

  const parsedUpdates = [];
  for (const item of updates) {
    const flowerId = parseInt(item && item.flower_id, 10);
    const rawQty = Number(item && item.stock_quantity);
    const rawPriceVal = item && (item.supply_price !== undefined ? item.supply_price : item.unit_price);
    const hasPrice = rawPriceVal !== undefined && rawPriceVal !== null && String(rawPriceVal).trim() !== '';
    const parsedPrice = hasPrice ? Number(rawPriceVal) : null;
    if (isNaN(flowerId) || flowerId <= 0) {
      return res.status(400).json({ success: false, message: 'Every stock item must have a valid positive flower_id' });
    }
    if (!Number.isFinite(rawQty) || !Number.isInteger(rawQty) || rawQty < 0) {
      return res.status(400).json({ success: false, message: 'Stock quantity cannot be negative' });
    }
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return res.status(400).json({ success: false, message: 'Supply price must be greater than zero' });
    }
    let itemSupId = rootSupplierId;
    if (!itemSupId && item && (item.supplier_id || item.user_id)) {
      itemSupId = await resolveSupplierIdFlexible(item.supplier_id || item.user_id).catch(() => null);
    }
    parsedUpdates.push({ flowerId, stockQty: rawQty, supplierId: itemSupId, supplyPrice: parsedPrice });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let updatedCount = 0;
    for (const { flowerId, stockQty, supplierId, supplyPrice } of parsedUpdates) {
      const [flMeta] = await conn.query('SELECT flower_id, name, unit_price, supplier_id FROM flowers WHERE flower_id = ? LIMIT 1', [flowerId]);
      if (flMeta.length === 0) continue;
      const flowerRow = flMeta[0];

      if (supplierId && supplierId > 0) {
        const [sfRows] = await conn.query(
          'SELECT supplier_flower_id FROM supplier_flowers WHERE flower_id = ? AND (supplier_user_id = ? OR supplier_id = ?) LIMIT 1',
          [flowerId, supplierId, supplierId]
        );
        if (sfRows.length > 0) {
          if (supplyPrice !== null) {
            await conn.query(
              'UPDATE supplier_flowers SET supply_capacity = ?, supply_price = ?, updated_at = CURRENT_TIMESTAMP WHERE supplier_flower_id = ?',
              [stockQty, supplyPrice, sfRows[0].supplier_flower_id]
            );
          } else {
            await conn.query(
              'UPDATE supplier_flowers SET supply_capacity = ?, updated_at = CURRENT_TIMESTAMP WHERE supplier_flower_id = ?',
              [stockQty, sfRows[0].supplier_flower_id]
            );
          }
        } else {
          const fallbackPrice = supplyPrice !== null ? supplyPrice : (Number(flowerRow.unit_price) || 280);
          await conn.query(
            'INSERT INTO supplier_flowers (supplier_id, supplier_user_id, flower_id, flower_name, supply_price, supply_capacity) VALUES (?, ?, ?, ?, ?, ?)',
            [supplierId, supplierId, flowerId, flowerRow.name || 'Flower', fallbackPrice, stockQty]
          );
        }

        // Sync catalog total stock across all suppliers declaring this flower
        const [sumRows] = await conn.query(
          'SELECT COALESCE(SUM(COALESCE(supply_capacity, 0)), 0) AS total_cap FROM supplier_flowers WHERE flower_id = ?',
          [flowerId]
        );
        const totalCatalogStock = Math.max(0, parseInt(sumRows[0]?.total_cap, 10) || 0);
        if (supplyPrice !== null && Number(flowerRow.supplier_id) === Number(supplierId)) {
          await conn.query('UPDATE flowers SET stock_quantity = ?, unit_price = ? WHERE flower_id = ?', [totalCatalogStock, supplyPrice, flowerId]);
        } else {
          await conn.query('UPDATE flowers SET stock_quantity = ? WHERE flower_id = ?', [totalCatalogStock, flowerId]);
        }
        const [invCheck] = await conn.query('SELECT inventory_id FROM inventory WHERE flower_id = ?', [flowerId]);
        if (invCheck.length > 0) {
          await conn.query('UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [totalCatalogStock, flowerId]);
        } else {
          await conn.query('INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)', [flowerId, totalCatalogStock]);
        }
        await notifySupplierLowStockIfNeeded(conn, supplierId, flowerId, flowerRow.name, stockQty, null);
        updatedCount++;
      } else {
        const [flRes] = await conn.query('UPDATE flowers SET stock_quantity = ? WHERE flower_id = ?', [stockQty, flowerId]);
        if (flRes.affectedRows > 0) {
          const [invCheck] = await conn.query('SELECT inventory_id FROM inventory WHERE flower_id = ?', [flowerId]);
          if (invCheck.length > 0) {
            await conn.query('UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [stockQty, flowerId]);
          } else {
            await conn.query('INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)', [flowerId, stockQty]);
          }
          if (flowerRow.supplier_id && Number(flowerRow.supplier_id) > 0) {
            await notifySupplierLowStockIfNeeded(conn, flowerRow.supplier_id, flowerId, flowerRow.name, stockQty, null);
          }
          updatedCount++;
        }
      }
    }
    await conn.commit();
    return res.json({ success: true, message: `Successfully updated ${updatedCount} flower stock quantities`, updated_count: updatedCount });
  } catch (error) {
    try { await conn.rollback(); } catch (_) { }
    console.error('Bulk Stock Update Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  } finally {
    conn.release();
  }
}

// Resolve supplier_id from numeric supplier_id / user_id, email, or supplier_code
async function resolveSupplierIdFlexible(rawIdentifier) {
  if (rawIdentifier === undefined || rawIdentifier === null) return null;
  const raw = String(rawIdentifier).trim();
  if (!raw) return null;
  const numeric = parseInt(raw, 10);

  if (!isNaN(numeric) && String(numeric) === raw && numeric > 0) {
    const [sRows] = await pool.query('SELECT supplier_id FROM suppliers WHERE supplier_id = ? LIMIT 1', [numeric]);
    if (sRows.length > 0) return sRows[0].supplier_id;
    const [uRows] = await pool.query('SELECT user_id FROM users WHERE user_id = ? AND UPPER(role) = "SUPPLIER" LIMIT 1', [numeric]);
    if (uRows.length > 0) return uRows[0].user_id;
    return numeric;
  }

  const [byCodeOrEmail] = await pool.query(
    `SELECT COALESCE(s.supplier_id, u.user_id) AS sid
     FROM users u
     LEFT JOIN suppliers s ON s.supplier_id = u.user_id
     WHERE LOWER(COALESCE(u.email, '')) = LOWER(?)
        OR LOWER(COALESCE(s.supplier_code, '')) = LOWER(?)
     LIMIT 1`,
    [raw, raw]
  );
  if (byCodeOrEmail.length > 0 && byCodeOrEmail[0].sid) {
    return byCodeOrEmail[0].sid;
  }
  return null;
}

// Helper: Save uploaded base64 image or resolve explicit image_url / removal
function resolveFlowerImageInput({ image_base64, image_url, remove_image, filename }) {
  if (remove_image === true || remove_image === 'true' || remove_image === 1) {
    return '';
  }
  if (image_base64 && String(image_base64).trim()) {
    let raw = String(image_base64).trim();
    let ext = 'jpg';
    const dataUrlMatch = raw.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/s);
    if (dataUrlMatch) {
      const subtype = dataUrlMatch[1].toLowerCase();
      if (subtype.includes('png')) ext = 'png';
      else if (subtype.includes('webp')) ext = 'webp';
      raw = dataUrlMatch[2];
    } else if (filename && String(filename).toLowerCase().endsWith('.png')) {
      ext = 'png';
    }
    const buf = Buffer.from(raw, 'base64');
    if (!buf || buf.length === 0) {
      throw new Error('Empty image data');
    }
    if (buf.length > 10 * 1024 * 1024) {
      throw new Error('Image exceeds 10MB limit');
    }
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const fileName = `flower_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, fileName), buf);
    return `/images/uploads/${fileName}`;
  }
  if (image_url !== undefined && image_url !== null) {
    return String(image_url).trim();
  }
  return undefined;
}

// Helper: Sync flowers & inventory after supplier_flowers mutations (including deletes)
async function syncCatalogFlowerAfterSupplierChange(flowerId, actingSupplierId, updatedPrice = null, updatedImageUrl = undefined) {
  if (!flowerId || flowerId <= 0) return;
  const [sfAll] = await pool.query(
    `SELECT COALESCE(supplier_user_id, supplier_id) AS sid, supply_price, supply_capacity, image_url
     FROM supplier_flowers
     WHERE flower_id = ?
     ORDER BY supplier_flower_id ASC`,
    [flowerId]
  );

  if (sfAll.length === 0) {
    // No suppliers remaining for this flower
    const [flRows] = await pool.query('SELECT supplier_id FROM flowers WHERE flower_id = ? LIMIT 1', [flowerId]);
    if (flRows.length > 0 && actingSupplierId && Number(flRows[0].supplier_id) === Number(actingSupplierId)) {
      await pool.query('UPDATE flowers SET supplier_id = NULL, stock_quantity = 0, stock = 0 WHERE flower_id = ?', [flowerId]);
    } else {
      await pool.query('UPDATE flowers SET stock_quantity = 0, stock = 0 WHERE flower_id = ?', [flowerId]);
    }
    await pool.query('UPDATE inventory SET stock_quantity = 0, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [flowerId]);

    // If unreferenced in orders/reviews/forecasts, remove orphan catalog item cleanly
    try {
      const [[oiCnt]] = await pool.query('SELECT COUNT(*) AS cnt FROM order_items WHERE flower_id = ?', [flowerId]);
      if ((oiCnt?.cnt || 0) === 0) {
        await pool.query('DELETE FROM inventory WHERE flower_id = ?', [flowerId]);
        await pool.query('DELETE FROM flowers WHERE flower_id = ?', [flowerId]);
      }
    } catch (_) { }
    return;
  }

  const totalStock = sfAll.reduce((acc, r) => acc + Math.max(0, parseInt(r.supply_capacity, 10) || 0), 0);
  const [flRows] = await pool.query('SELECT supplier_id, image_url FROM flowers WHERE flower_id = ? LIMIT 1', [flowerId]);
  if (flRows.length > 0) {
    const fl = flRows[0];
    const hasCurrentOwner = fl.supplier_id && sfAll.some(r => Number(r.sid) === Number(fl.supplier_id));
    const nextOwnerSid = hasCurrentOwner ? fl.supplier_id : sfAll[0].sid;
    const isActingOwner = actingSupplierId && Number(fl.supplier_id) === Number(actingSupplierId);

    const updates = ['stock_quantity = ?', 'stock = ?', 'supplier_id = ?'];
    const params = [totalStock, totalStock, nextOwnerSid];

    if (updatedPrice !== null && updatedPrice > 0 && isActingOwner) {
      updates.push('unit_price = ?');
      params.push(updatedPrice);
    } else if (!hasCurrentOwner && Number(sfAll[0].supply_price) > 0) {
      updates.push('unit_price = ?');
      params.push(Number(sfAll[0].supply_price));
    }

    if (updatedImageUrl !== undefined) {
      if (updatedImageUrl === '' && (isActingOwner || sfAll.length === 1)) {
        updates.push('image_url = ?');
        params.push('');
      } else if (updatedImageUrl && (isActingOwner || sfAll.length === 1 || !fl.image_url || !String(fl.image_url).trim())) {
        updates.push('image_url = ?');
        params.push(updatedImageUrl);
      }
    }

    params.push(flowerId);
    await pool.query(`UPDATE flowers SET ${updates.join(', ')} WHERE flower_id = ?`, params);
  }

  const [invCheck] = await pool.query('SELECT inventory_id FROM inventory WHERE flower_id = ?', [flowerId]);
  if (invCheck.length > 0) {
    await pool.query('UPDATE inventory SET stock_quantity = ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [totalStock, flowerId]);
  } else {
    await pool.query('INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)', [flowerId, totalStock]);
  }
}

// Upload flower image (base64 JSON) -> returns static /images/uploads/... path
app.post(['/api/uploads/flower-image', '/api/flowers/upload-image'], async (req, res) => {
  try {
    const { image_base64, filename } = req.body || {};
    if (!image_base64 || !String(image_base64).trim()) {
      return res.status(400).json({ success: false, message: 'image_base64 is required' });
    }
    const savedPath = resolveFlowerImageInput({ image_base64, filename });
    return res.json({
      success: true,
      message: 'Image uploaded successfully',
      image_url: savedPath
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Image upload failed' });
  }
});

// Declared flowers endpoints (GET, POST, PUT, DELETE)
app.get([
  '/api/suppliers/declared-flowers',
  '/api/suppliers/:userId/declared-flowers',
  '/api/supplier/declared-flowers/:userId'
], async (req, res) => {
  const identifier = req.params.userId || req.query.supplier_id || req.query.user_id || req.query.email || req.query.supplier_code;
  const userId = await resolveSupplierIdFlexible(identifier);
  if (!userId || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT 
         sf.supplier_flower_id AS id,
         COALESCE(sf.supplier_user_id, sf.supplier_id) AS supplier_user_id,
         sf.flower_id,
         COALESCE(NULLIF(sf.flower_name, ''), f.name) AS flower_name,
         COALESCE(sf.supply_capacity, 0) AS supply_capacity,
         sf.updated_at,
         COALESCE(f.category, 'Highland Stems') AS category,
         COALESCE(NULLIF(sf.supply_price, 0), f.unit_price, 0) AS unit_price,
         COALESCE(NULLIF(sf.supply_price, 0), f.unit_price, 0) AS supply_price,
         CASE WHEN sf.image_url IS NOT NULL THEN sf.image_url ELSE COALESCE(f.image_url, '') END AS image_url
       FROM supplier_flowers sf
       LEFT JOIN flowers f ON sf.flower_id = f.flower_id
       WHERE sf.supplier_user_id = ? OR sf.supplier_id = ?
       ORDER BY sf.supplier_flower_id DESC`,
      [userId, userId]
    );

    return res.json({ success: true, supplier_id: userId, count: rows.length, flowers: rows });
  } catch (error) {
    console.error('Get Declared Flowers Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.post([
  '/api/suppliers/declared-flowers',
  '/api/suppliers/:userId/declared-flowers',
  '/api/supplier/declared-flowers/:userId'
], async (req, res) => {
  const { supplier_id, user_id, email, flower_id, flower_name, category, supply_capacity, capacity: rawCapAlt, supply_price, image_url, image_base64, filename, remove_image } = req.body;
  const identifier = req.params.userId || supplier_id || user_id || email || req.query.supplier_id || req.query.email;
  const userId = await resolveSupplierIdFlexible(identifier);
  if (!userId || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID' });
  }

  const parsedCapacity = parseInt(supply_capacity !== undefined ? supply_capacity : rawCapAlt, 10);
  if (isNaN(parsedCapacity) || parsedCapacity <= 0) {
    return res.status(400).json({ success: false, message: 'Supply capacity must be a positive number' });
  }

  let resolvedFlowerId = flower_id ? parseInt(flower_id, 10) : null;
  let resolvedName = (flower_name || '').trim();
  const cleanCategory = (category && String(category).trim()) ? String(category).trim() : 'Seasonal';
  if (!resolvedFlowerId && !resolvedName) {
    return res.status(400).json({ success: false, message: 'Flower variety name or ID is required' });
  }

  let resolvedImage;
  try {
    resolvedImage = resolveFlowerImageInput({ image_base64, image_url, remove_image, filename });
  } catch (imgErr) {
    return res.status(400).json({ success: false, message: imgErr.message || 'Invalid image payload' });
  }

  try {
    const parsedPrice = parseFloat(supply_price);
    const fallbackPrice = (!isNaN(parsedPrice) && parsedPrice > 0) ? parsedPrice : 280.00;
    const initialImage = resolvedImage !== undefined ? resolvedImage : '';
    let isBrandNewCatalogFlower = false;
    let itemApprovalStatus = 'APPROVED';

    if (!resolvedFlowerId && resolvedName) {
      const [fRows] = await pool.query(
        'SELECT flower_id, name, COALESCE(approval_status, "APPROVED") AS approval_status FROM flowers WHERE LOWER(TRIM(name)) = LOWER(?) LIMIT 1',
        [resolvedName]
      );
      if (fRows.length > 0) {
        resolvedFlowerId = fRows[0].flower_id;
        resolvedName = fRows[0].name;
        itemApprovalStatus = String(fRows[0].approval_status || 'APPROVED').toUpperCase();
      } else {
        isBrandNewCatalogFlower = true;
        itemApprovalStatus = 'PENDING';
        const [insF] = await pool.query(
          'INSERT INTO flowers (name, category, unit_price, color, description, image_url, stock_quantity, stock, supplier_id, approval_status) VALUES (?, ?, ?, "Multi", ?, ?, ?, ?, ?, "PENDING")',
          [resolvedName, cleanCategory, fallbackPrice, `Supplier-proposed ${resolvedName} blooms awaiting Officer approval`, initialImage, parsedCapacity, parsedCapacity, userId]
        );
        resolvedFlowerId = insF.insertId;
        await pool.query(
          'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)',
          [resolvedFlowerId, parsedCapacity]
        );
      }
    } else if (resolvedFlowerId && !resolvedName) {
      const [fRows] = await pool.query('SELECT name, COALESCE(approval_status, "APPROVED") AS approval_status FROM flowers WHERE flower_id = ? LIMIT 1', [resolvedFlowerId]);
      if (fRows.length > 0) {
        resolvedName = fRows[0].name;
        itemApprovalStatus = String(fRows[0].approval_status || 'APPROVED').toUpperCase();
      }
    }

    const [existing] = await pool.query(
      'SELECT supplier_flower_id AS id FROM supplier_flowers WHERE (supplier_user_id = ? OR supplier_id = ?) AND flower_id = ?',
      [userId, userId, resolvedFlowerId]
    );
    const [ownerMatch] = await pool.query(
      'SELECT flower_id FROM flowers WHERE flower_id = ? AND supplier_id = ? LIMIT 1',
      [resolvedFlowerId, userId]
    );

    if (!isBrandNewCatalogFlower && (existing.length > 0 || ownerMatch.length > 0)) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_DECLARED',
        message: `${resolvedName} is already declared in your Stock list. Please edit or update it from your Stock tab.`
      });
    }

    await pool.query(
      'INSERT INTO supplier_flowers (supplier_id, supplier_user_id, flower_id, flower_name, supply_price, supply_capacity, image_url, approval_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, userId, resolvedFlowerId, resolvedName, fallbackPrice, parsedCapacity, resolvedImage !== undefined ? resolvedImage : null, itemApprovalStatus]
    );

    await syncCatalogFlowerAfterSupplierChange(
      resolvedFlowerId,
      userId,
      (!isNaN(parsedPrice) && parsedPrice > 0) ? parsedPrice : null,
      resolvedImage
    );

    // Notify Business Officer & Admin when a brand-new custom flower requires approval
    if (isBrandNewCatalogFlower) {
      try {
        const [supInfo] = await pool.query(
          `SELECT COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'A Supplier') AS sname
           FROM users u LEFT JOIN suppliers s ON s.supplier_id = u.user_id
           WHERE u.user_id = ? LIMIT 1`,
          [userId]
        );
        const sname = supInfo[0]?.sname || 'Partner Supplier';
        const notifMsg = `${sname} submitted new flower "${resolvedName}" (${cleanCategory}, ${parsedCapacity} stems @ Rs. ${Math.round(fallbackPrice)}/stem) for approval.`;
        await pool.query(
          "INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read) VALUES (?, NULL, 'OFFICER', 'New Flower Approval Request', ?, 'SYSTEM', 'UNREAD', 0)",
          [resolvedFlowerId, notifMsg]
        );
        await pool.query(
          "INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read) VALUES (?, NULL, 'ADMIN', 'New Flower Approval Request', ?, 'SYSTEM', 'UNREAD', 0)",
          [resolvedFlowerId, notifMsg]
        );
      } catch (_) { }
    }

    return res.json({
      success: true,
      requires_approval: isBrandNewCatalogFlower,
      approval_status: itemApprovalStatus,
      message: isBrandNewCatalogFlower
        ? `${resolvedName} submitted for Officer/Admin approval! Customers will see it once approved.`
        : `Successfully declared ${parsedCapacity} stems of ${resolvedName}`,
      image_url: resolvedImage !== undefined ? resolvedImage : '',
      declared: {
        supplier_user_id: userId,
        flower_id: resolvedFlowerId,
        flower_name: resolvedName,
        supply_capacity: parsedCapacity,
        approval_status: itemApprovalStatus,
        image_url: resolvedImage !== undefined ? resolvedImage : ''
      }
    });
  } catch (error) {
    console.error('Post Declared Flowers Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Update supplier-specific variety (by flower_id) -> stock, price, image add/update/remove
app.put(['/api/suppliers/:userId/flowers/:flowerId', '/api/suppliers/flowers/:flowerId'], async (req, res) => {
  const flowerId = parseInt(req.params.flowerId, 10);
  const identifier = req.params.userId || req.body?.supplier_id || req.body?.user_id || req.query.supplier_id;
  const userId = await resolveSupplierIdFlexible(identifier);
  if (!userId || userId <= 0 || isNaN(flowerId) || flowerId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid supplier ID and flower ID are required' });
  }

  const { stock_quantity, stock, supply_capacity, capacity, supply_price, unit_price, price, image_url, image_base64, filename, remove_image } = req.body || {};
  const rawQty = stock_quantity !== undefined ? stock_quantity : (supply_capacity !== undefined ? supply_capacity : (capacity !== undefined ? capacity : stock));
  const newQty = rawQty !== undefined && rawQty !== null && String(rawQty).trim() !== '' ? parseInt(rawQty, 10) : null;
  const rawPrice = supply_price !== undefined ? supply_price : (unit_price !== undefined ? unit_price : price);
  const newPrice = rawPrice !== undefined && rawPrice !== null && String(rawPrice).trim() !== '' ? parseFloat(rawPrice) : null;

  if (newQty !== null && (isNaN(newQty) || newQty < 0)) {
    return res.status(400).json({ success: false, message: 'Stock quantity cannot be negative' });
  }
  if (newPrice !== null && (isNaN(newPrice) || newPrice <= 0)) {
    return res.status(400).json({ success: false, message: 'Supply price must be greater than zero' });
  }

  let resolvedImage;
  try {
    resolvedImage = resolveFlowerImageInput({ image_base64, image_url, remove_image, filename });
  } catch (imgErr) {
    return res.status(400).json({ success: false, message: imgErr.message || 'Invalid image payload' });
  }

  try {
    const [flMeta] = await pool.query('SELECT flower_id, name, unit_price, stock_quantity, image_url FROM flowers WHERE flower_id = ? LIMIT 1', [flowerId]);
    if (flMeta.length === 0) {
      return res.status(404).json({ success: false, message: 'Flower not found' });
    }
    const flRow = flMeta[0];

    const [sfRows] = await pool.query(
      'SELECT supplier_flower_id, supply_capacity, supply_price, image_url FROM supplier_flowers WHERE flower_id = ? AND (supplier_user_id = ? OR supplier_id = ?) LIMIT 1',
      [flowerId, userId, userId]
    );

    let finalQty = newQty;
    let finalPrice = newPrice;
    let finalImg = resolvedImage;

    if (sfRows.length > 0) {
      const curSf = sfRows[0];
      const setParts = ['updated_at = CURRENT_TIMESTAMP'];
      const params = [];
      if (newQty !== null) {
        setParts.push('supply_capacity = ?');
        params.push(newQty);
      } else {
        finalQty = Math.max(0, parseInt(curSf.supply_capacity, 10) || 0);
      }
      if (newPrice !== null) {
        setParts.push('supply_price = ?');
        params.push(newPrice);
      } else {
        finalPrice = Number(curSf.supply_price) || Number(flRow.unit_price) || 0;
      }
      if (resolvedImage !== undefined) {
        setParts.push('image_url = ?');
        params.push(resolvedImage);
      } else {
        finalImg = curSf.image_url !== null && curSf.image_url !== undefined ? curSf.image_url : (flRow.image_url || '');
      }
      params.push(curSf.supplier_flower_id);
      await pool.query(`UPDATE supplier_flowers SET ${setParts.join(', ')} WHERE supplier_flower_id = ?`, params);
    } else {
      finalQty = newQty !== null ? newQty : Math.max(0, parseInt(flRow.stock_quantity, 10) || 0);
      finalPrice = newPrice !== null ? newPrice : (Number(flRow.unit_price) || 280);
      await pool.query(
        'INSERT INTO supplier_flowers (supplier_id, supplier_user_id, flower_id, flower_name, supply_price, supply_capacity, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [userId, userId, flowerId, flRow.name || 'Flower', finalPrice, finalQty, resolvedImage !== undefined ? resolvedImage : null]
      );
      if (finalImg === undefined) finalImg = flRow.image_url || '';
    }

    await syncCatalogFlowerAfterSupplierChange(flowerId, userId, newPrice, resolvedImage);
    await notifySupplierLowStockIfNeeded(pool, userId, flowerId, flRow.name, finalQty, null);
    if (newQty !== null) {
      await notifyOfficerOfSupplierRestock(pool, userId, flowerId, flRow.name, finalQty);
    }

    return res.json({
      success: true,
      message: `${flRow.name} updated successfully`,
      flower_id: flowerId,
      stock_quantity: finalQty,
      supply_price: finalPrice,
      image_url: finalImg !== undefined ? finalImg : ''
    });
  } catch (error) {
    console.error('Update Supplier Flower Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update flower variety' });
  }
});

// Delete declared variety by flower_id for a supplier (Main Stock tab Delete)
app.delete(['/api/suppliers/:userId/flowers/:flowerId', '/api/suppliers/flowers/:flowerId'], async (req, res) => {
  const flowerId = parseInt(req.params.flowerId, 10);
  const identifier = req.params.userId || req.query.supplier_id || req.query.user_id;
  const userId = await resolveSupplierIdFlexible(identifier);
  if (!userId || userId <= 0 || isNaN(flowerId) || flowerId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid supplier ID and flower ID are required' });
  }
  try {
    const [result] = await pool.query(
      'DELETE FROM supplier_flowers WHERE flower_id = ? AND (supplier_user_id = ? OR supplier_id = ?)',
      [flowerId, userId, userId]
    );
    const [ownerCheck] = await pool.query('SELECT flower_id FROM flowers WHERE flower_id = ? AND supplier_id = ? LIMIT 1', [flowerId, userId]);
    if (result.affectedRows === 0 && ownerCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Declared flower variety not found for this supplier' });
    }
    await syncCatalogFlowerAfterSupplierChange(flowerId, userId);
    return res.json({ success: true, message: 'Variety removed from your stock list' });
  } catch (error) {
    console.error('Delete Supplier Flower Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to remove variety' });
  }
});

// Update declared variety capacity, optional supply_price & image
app.put(['/api/suppliers/declared-flowers/:id', '/api/suppliers/:userId/declared-flowers/:id'], async (req, res) => {
  const declId = parseInt(req.params.id, 10);
  const { supply_capacity, capacity, supply_price, unit_price, image_url, image_base64, filename, remove_image } = req.body;
  const newCap = parseInt(supply_capacity !== undefined ? supply_capacity : capacity, 10);
  const rawPrice = supply_price !== undefined ? supply_price : unit_price;
  const newPrice = rawPrice !== undefined && rawPrice !== null && String(rawPrice).trim() !== '' ? parseFloat(rawPrice) : null;
  if (isNaN(declId) || declId <= 0 || isNaN(newCap) || newCap <= 0) {
    return res.status(400).json({ success: false, message: 'Valid declaration ID and positive capacity are required' });
  }
  if (newPrice !== null && (isNaN(newPrice) || newPrice <= 0)) {
    return res.status(400).json({ success: false, message: 'Supply price must be a positive number' });
  }
  let resolvedImage;
  try {
    resolvedImage = resolveFlowerImageInput({ image_base64, image_url, remove_image, filename });
  } catch (imgErr) {
    return res.status(400).json({ success: false, message: imgErr.message || 'Invalid image payload' });
  }
  try {
    const userId = req.params.userId ? await resolveSupplierIdFlexible(req.params.userId) : null;
    const whereClause = userId ? 'WHERE supplier_flower_id = ? AND (supplier_user_id = ? OR supplier_id = ?)' : 'WHERE supplier_flower_id = ?';
    const setParts = ['supply_capacity = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const params = [newCap];
    if (newPrice !== null) {
      setParts.push('supply_price = ?');
      params.push(newPrice);
    }
    if (resolvedImage !== undefined) {
      setParts.push('image_url = ?');
      params.push(resolvedImage);
    }
    params.push(declId);
    if (userId) params.push(userId, userId);

    const [result] = await pool.query(`UPDATE supplier_flowers SET ${setParts.join(', ')} ${whereClause}`, params);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Declared flower variety not found' });
    }
    try {
      const [sfRow] = await pool.query(
        'SELECT flower_id, flower_name, COALESCE(supplier_user_id, supplier_id) AS sid FROM supplier_flowers WHERE supplier_flower_id = ? LIMIT 1',
        [declId]
      );
      if (sfRow.length > 0 && sfRow[0].flower_id) {
        await syncCatalogFlowerAfterSupplierChange(sfRow[0].flower_id, sfRow[0].sid, newPrice, resolvedImage);
        await notifySupplierLowStockIfNeeded(pool, sfRow[0].sid, sfRow[0].flower_id, sfRow[0].flower_name, newCap, null);
        await notifyOfficerOfSupplierRestock(pool, sfRow[0].sid, sfRow[0].flower_id, sfRow[0].flower_name, newCap);
      }
    } catch (_) { }
    return res.json({ success: true, message: 'Supply updated successfully', image_url: resolvedImage !== undefined ? resolvedImage : '' });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Remove declared variety from supplier_flowers
app.delete(['/api/suppliers/declared-flowers/:id', '/api/suppliers/:userId/declared-flowers/:id'], async (req, res) => {
  const declId = parseInt(req.params.id, 10);
  if (isNaN(declId) || declId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid declaration ID' });
  }
  try {
    const userId = req.params.userId ? await resolveSupplierIdFlexible(req.params.userId) : null;
    const whereClause = userId ? 'WHERE supplier_flower_id = ? AND (supplier_user_id = ? OR supplier_id = ?)' : 'WHERE supplier_flower_id = ?';
    const params = userId ? [declId, userId, userId] : [declId];
    const [existing] = await pool.query(`SELECT flower_id, COALESCE(supplier_user_id, supplier_id) AS sid FROM supplier_flowers ${whereClause} LIMIT 1`, params);
    const [result] = await pool.query(`DELETE FROM supplier_flowers ${whereClause}`, params);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Declared flower variety not found' });
    }
    if (existing.length > 0 && existing[0].flower_id) {
      await syncCatalogFlowerAfterSupplierChange(existing[0].flower_id, existing[0].sid);
    }
    return res.json({ success: true, message: 'Declared variety removed' });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Real Supplier Demand, Low Stock Insights & Completed Orders/Payments (scoped per supplier_id)
// Endpoints: GET /api/suppliers/demand, GET /api/suppliers/demand-summary, GET /api/supplier/demand, GET /api/supplier/demand-summary
app.get([
  '/api/suppliers/demand',
  '/api/suppliers/demand-summary',
  '/api/supplier/demand',
  '/api/supplier/demand-summary'
], async (req, res) => {
  try {
    const rawSup = req.query.supplier_id || req.query.user_id || req.query.supplierId || req.query.userId;
    let flWhere = '';
    let flParams = [];
    let ordWhere = '';
    let ordParams = [];
    let spWhere = '';
    let spParams = [];

    if (rawSup !== undefined && String(rawSup).trim() !== '') {
      const sid = await resolveSupplierIdFlexible(rawSup);
      if (!sid || sid <= 0) {
        return res.json({
          success: true,
          low_stock_count: 0,
          low_stock_summary: 'All declared varieties are well stocked',
          low_stock_alerts: [],
          alerts: [],
          top_demanded: [],
          shortfall_count: 0,
          shortfall_summary: 'No seasonal shortfalls projected',
          seasonal_forecasts: [],
          forecasts: [],
          settled_orders_count: 0,
          total_payouts: 0,
          total_payouts_formatted: 'Rs. 0',
          payouts_summary: 'No settled payouts recorded yet',
          completed_payouts: [],
          completed_payments: []
        });
      }
      const flFilter = buildSupplierFlowerPredicate('f', sid);
      flWhere = `WHERE ${flFilter.clause}`;
      flParams = flFilter.params;

      const ordFilter = buildSupplierOrderPredicate('o', sid);
      ordWhere = `AND ${ordFilter.clause}`;
      ordParams = ordFilter.params;

      spWhere = 'AND sp.supplier_id = ?';
      spParams = [sid];
    }

    const demandSid = (typeof rawSup !== 'undefined' && rawSup !== undefined && String(rawSup).trim() !== '')
      ? await resolveSupplierIdFlexible(rawSup)
      : null;

    const sfJoinClause = (demandSid && demandSid > 0)
      ? 'LEFT JOIN supplier_flowers sf ON f.flower_id = sf.flower_id AND (sf.supplier_user_id = ? OR sf.supplier_id = ?)'
      : '';
    const sfStockExpr = (demandSid && demandSid > 0)
      ? 'COALESCE(sf.supply_capacity, f.stock_quantity, inv.stock_quantity, f.stock, 0)'
      : 'COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0)';
    const sfPriceExpr = (demandSid && demandSid > 0)
      ? 'COALESCE(sf.supply_price, f.unit_price, 0)'
      : 'COALESCE(f.unit_price, 0)';
    const alertQueryParams = (demandSid && demandSid > 0)
      ? [demandSid, demandSid, ...flParams]
      : flParams;

    const [inventoryAlerts] = await pool.query(`
      SELECT 
        f.flower_id, 
        f.name AS flower_name, 
        f.category, 
        ${sfStockExpr} AS stock_quantity, 
        COALESCE(inv.reorder_level, 30) AS reorder_level,
        ${sfPriceExpr} AS unit_price
      FROM flowers f
      ${sfJoinClause}
      LEFT JOIN (
        SELECT flower_id, MAX(stock_quantity) AS stock_quantity, MAX(reorder_level) AS reorder_level
        FROM inventory
        GROUP BY flower_id
      ) inv ON f.flower_id = inv.flower_id
      ${flWhere}
      ORDER BY (${sfStockExpr} - COALESCE(inv.reorder_level, 30)) ASC,
               ${sfStockExpr} ASC
    `, alertQueryParams);

    // Out-of-stock (0) or low stock (<= max(reorder_level, 49), matching Stock tab threshold)
    const criticalAlerts = inventoryAlerts
      .filter(item => Number(item.stock_quantity) <= Math.max(Number(item.reorder_level), 49))
      .map(item => {
        const stock = Math.max(0, Number(item.stock_quantity));
        const reorder = Number(item.reorder_level);
        const isOut = stock <= 0;
        return {
          ...item,
          stock_quantity: stock,
          reorder_level: reorder,
          alert_status: isOut ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          alert_label: isOut ? 'Out of Stock' : 'Low Stock'
        };
      });

    let lowStock = criticalAlerts;
    if (lowStock.length === 0) {
      // Check if any flower is approaching reorder
      const approaching = inventoryAlerts
        .filter(item => {
          const stock = Number(item.stock_quantity);
          const reorder = Number(item.reorder_level);
          return stock <= Math.max(reorder + 20, 60);
        })
        .slice(0, 2)
        .map(item => ({
          ...item,
          stock_quantity: Number(item.stock_quantity),
          reorder_level: Number(item.reorder_level),
          alert_status: 'NEAR_REORDER',
          alert_label: 'Near Reorder'
        }));
      lowStock = approaching;
    }

    const lowStockCount = lowStock.length;
    const lowStockSummary = lowStockCount > 0
      ? `${lowStockCount} ${lowStockCount === 1 ? 'variety requires' : 'varieties require'} grower attention`
      : 'All declared varieties are well stocked';

    const [topDemanded] = await pool.query(`
      SELECT 
        f.flower_id, 
        f.name AS flower_name, 
        f.category, 
        COALESCE(SUM(oi.quantity), 0) AS total_ordered_stems,
        COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0) AS current_stock
      FROM flowers f
      LEFT JOIN order_items oi ON f.flower_id = oi.flower_id
      LEFT JOIN (
        SELECT flower_id, MAX(stock_quantity) AS stock_quantity
        FROM inventory
        GROUP BY flower_id
      ) inv ON f.flower_id = inv.flower_id
      ${flWhere}
      GROUP BY f.flower_id, f.name, f.category, f.stock_quantity, inv.stock_quantity, f.stock
      ORDER BY total_ordered_stems DESC
      LIMIT 6
    `, flParams);

    const [completedPayments] = await pool.query(`
      SELECT * FROM (
        SELECT
          o.order_id AS supplier_payment_id,
          o.order_id AS place_order_id,
          CASE WHEN o.order_code LIKE '#%' THEN o.order_code ELSE CONCAT('#', COALESCE(o.order_code, CONCAT('PB-', o.order_id))) END AS order_code,
          COALESCE(inv.total_amount, oi_totals.items_total, 0) AS amount,
          CONCAT('Rs. ', FORMAT(COALESCE(inv.total_amount, oi_totals.items_total, 0), 0)) AS amount_formatted,
          CASE UPPER(COALESCE(pay.payment_method, 'BANK_TRANSFER'))
            WHEN 'CARD' THEN 'Card Payment'
            WHEN 'CASH' THEN 'Cash Settlement'
            ELSE 'Bank Transfer'
          END AS payment_method,
          COALESCE(inv.invoice_number, CONCAT('PAY-', pay.payment_id), CONCAT('ORD-', o.order_id)) AS payment_reference,
          COALESCE(pay.payment_date, inv.issue_date, o.order_date) AS payment_date,
          'COMPLETED' AS status
        FROM orders o
        LEFT JOIN (
          SELECT order_id, MAX(invoice_id) AS invoice_id, MAX(invoice_number) AS invoice_number, MAX(total_amount) AS total_amount, MAX(COALESCE(date, created_at)) AS issue_date
          FROM invoices
          GROUP BY order_id
        ) inv ON o.order_id = inv.order_id
        LEFT JOIN (
          SELECT invoice_id, MAX(payment_id) AS payment_id, MAX(payment_method) AS payment_method, MAX(payment_date) AS payment_date
          FROM payments
          GROUP BY invoice_id
        ) pay ON inv.invoice_id = pay.invoice_id
        LEFT JOIN (
          SELECT order_id, SUM(quantity * price) AS items_total
          FROM order_items
          GROUP BY order_id
        ) oi_totals ON o.order_id = oi_totals.order_id
        WHERE (UPPER(COALESCE(o.status, '')) = 'DELIVERED'
           OR UPPER(COALESCE(o.fulfilment_status, '')) = 'DELIVERED')
          ${ordWhere}

        UNION ALL

        SELECT
          (100000 + sp.supplier_payment_id) AS supplier_payment_id,
          sp.place_order_id,
          CONCAT('#PB-BATCH-', COALESCE(sp.place_order_id, sp.supplier_payment_id)) AS order_code,
          sp.amount,
          CONCAT('Rs. ', FORMAT(sp.amount, 0)) AS amount_formatted,
          CASE UPPER(COALESCE(sp.payment_method, 'BANK_TRANSFER'))
            WHEN 'CASH' THEN 'Cash Settlement'
            ELSE 'Bank Transfer'
          END AS payment_method,
          CONCAT('BATCH-', sp.supplier_payment_id) AS payment_reference,
          sp.payment_date,
          sp.status
        FROM supplier_payments sp
        WHERE UPPER(COALESCE(sp.status, '')) = 'COMPLETED'
          ${spWhere}
      ) combined_payouts
      ORDER BY payment_date DESC, supplier_payment_id DESC
    `, [...ordParams, ...spParams]);

    const totalPayouts = completedPayments.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const totalPayoutsFormatted = 'Rs. ' + Math.round(totalPayouts).toLocaleString('en-US');
    const payoutsSummary = completedPayments.length > 0
      ? `Total settled payouts: ${totalPayoutsFormatted} across ${completedPayments.length} orders`
      : 'No settled payouts recorded yet';

    // Dynamically calculate latest ML seasonal demand forecasts alongside live current stock scoped by supplier
    const [forecasts] = await pool.query(`
      SELECT
        COALESCE(df.forecast_id, f.flower_id) AS forecast_id,
        f.flower_id,
        f.name AS flower_name,
        COALESCE(df.season_event, 'Next 30 Days') AS season_event,
        COALESCE(df.predicted_demand, COALESCE(SUM(oi.quantity), 0)) AS predicted_demand,
        ROUND(COALESCE(df.predicted_demand, COALESCE(SUM(oi.quantity), 0)) * 1.15) AS recommended_stock,
        COALESCE(SUM(oi.quantity), 0) AS live_ordered_stems,
        MAX(${sfStockExpr}) AS current_stock,
        MAX(${sfPriceExpr}) AS unit_price,
        COALESCE(df.forecast_date, NOW()) AS forecast_date
      FROM flowers f
      ${sfJoinClause}
      LEFT JOIN order_items oi ON f.flower_id = oi.flower_id
      LEFT JOIN (
        SELECT df1.*
        FROM demand_forecasts df1
        INNER JOIN (
          SELECT flower_id, MAX(forecast_id) AS max_id
          FROM demand_forecasts
          GROUP BY flower_id
        ) latest ON df1.forecast_id = latest.max_id
      ) df ON f.flower_id = df.flower_id
      LEFT JOIN (
        SELECT flower_id, MAX(stock_quantity) AS stock_quantity
        FROM inventory
        GROUP BY flower_id
      ) inv ON f.flower_id = inv.flower_id
      ${flWhere}
      GROUP BY f.flower_id, f.name, df.forecast_id, df.season_event, df.predicted_demand, df.forecast_date
      HAVING predicted_demand > 0
      ORDER BY df.forecast_id DESC, live_ordered_stems DESC, predicted_demand DESC
      LIMIT 15
    `, alertQueryParams);

    const shortfallCount = forecasts.filter(f => Number(f.current_stock) < Number(f.recommended_stock || f.predicted_demand)).length;
    const shortfallSummary = shortfallCount > 0
      ? `${shortfallCount} ${shortfallCount === 1 ? 'variety with projected shortfall' : 'varieties with projected shortfalls'} in next 30 days`
      : 'No seasonal shortfalls projected';

    return res.json({
      success: true,
      low_stock_count: lowStockCount,
      low_stock_summary: lowStockSummary,
      low_stock_alerts: lowStock,
      alerts: lowStock,
      shortfall_count: shortfallCount,
      shortfall_summary: shortfallSummary,
      seasonal_forecasts: forecasts,
      forecasts: forecasts,
      top_demanded: topDemanded,
      settled_orders_count: completedPayments.length,
      total_payouts: totalPayouts,
      total_payouts_formatted: totalPayoutsFormatted,
      payouts_summary: payoutsSummary,
      completed_payouts: completedPayments,
      completed_payments: completedPayments
    });
  } catch (error) {
    console.error('Get Supplier Demand Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Check supplier approval status (supporting path :id or query params supplier_code, user_id, email)
app.get(['/api/suppliers/status', '/api/supplier/status', '/api/supplier/status/:id', '/api/suppliers/status/:id'], async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');

  const idParam = (req.params.id || '').trim();
  const codeQuery = (req.query.supplier_code || req.query.code || '').trim();
  const uidQuery = (req.query.user_id || req.query.id || '').trim();
  const emailQuery = (req.query.email || '').trim();
  const lookup = idParam || codeQuery || uidQuery || emailQuery;

  if (!lookup) {
    return res.status(400).json({ success: false, message: 'Supplier identifier (supplier_code, user_id, or email) is required.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT s.supplier_id, s.supplier_code, s.supplier_name, s.city, s.address, s.monthly_capacity, s.is_approved, u.user_id, u.status, u.name, u.email, u.phone
       FROM suppliers s
       LEFT JOIN users u ON s.supplier_id = u.user_id
       WHERE s.supplier_id = ? OR u.user_id = ? OR LOWER(COALESCE(s.supplier_code, '')) = LOWER(?) OR LOWER(u.email) = LOWER(?) OR s.supplier_name = ?
       LIMIT 1`,
      [lookup, lookup, lookup, lookup, lookup]
    );

    if (rows.length === 0) {
      const [userRows] = await pool.query(
        'SELECT user_id, name, email, phone, status, role FROM users WHERE (user_id = ? OR LOWER(email) = LOWER(?)) AND role = "SUPPLIER" LIMIT 1',
        [lookup, lookup]
      );
      if (userRows.length > 0) {
        const u = userRows[0];
        const approved = isStatusApproved(u.status);
        const rejected = isStatusRejected(u.status);
        const finalStatus = approved ? 'APPROVED' : (rejected ? 'REJECTED' : 'PENDING');
        const finalIsApproved = approved ? 1 : 0;
        const supCode = `SUP-2026-${String(u.user_id).padStart(4, '0')}`;

        return res.json({
          success: true,
          status: finalStatus,
          is_approved: finalIsApproved,
          id: u.user_id,
          user_id: u.user_id,
          supplier_id: u.user_id,
          supplier_code: supCode,
          supplier_name: u.name,
          farm_name: u.name,
          city: '',
          address: '',
          monthly_capacity: 0
        });
      }
      return res.status(404).json({ success: false, message: 'Supplier record not found.' });
    }

    const s = rows[0];
    const approved = isStatusApproved(s.is_approved) || isStatusApproved(s.status);
    const rejected = isStatusRejected(s.is_approved) || isStatusRejected(s.status);
    const finalStatus = approved ? 'APPROVED' : (rejected ? 'REJECTED' : 'PENDING');
    const finalIsApproved = approved ? 1 : 0;
    const supCode = s.supplier_code || `SUP-2026-${String(s.supplier_id).padStart(4, '0')}`;

    if (approved && (Number(s.is_approved) !== 1 || String(s.status || '').toUpperCase() !== 'ACTIVE')) {
      pool.query('UPDATE suppliers SET is_approved = 1 WHERE supplier_id = ?', [s.supplier_id]).catch(() => { });
      pool.query('UPDATE users SET status = "ACTIVE" WHERE user_id = ?', [s.supplier_id]).catch(() => { });
    }

    return res.json({
      success: true,
      status: finalStatus,
      is_approved: finalIsApproved,
      id: s.supplier_id,
      user_id: s.supplier_id,
      supplier_id: s.supplier_id,
      supplier_code: supCode,
      supplier_name: s.supplier_name || s.name,
      farm_name: s.supplier_name || s.name,
      city: s.city || '',
      address: s.address || '',
      monthly_capacity: s.monthly_capacity || 0
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error retrieving status', error: error.message });
  }
});

// Declare flower types & quantities / capacity
app.post('/api/supplier/declare-flowers', async (req, res) => {
  const { supplier_id, flower_id, flower_name, supply_price, capacity } = req.body;
  try {
    const suppId = parseInt(supplier_id, 10);
    if (isNaN(suppId) || suppId <= 0) {
      return res.status(400).json({ success: false, message: 'Valid supplier_id is required' });
    }

    let resolvedFlowerId = flower_id;
    let resolvedPrice = parseFloat(supply_price) || 0;
    const capInt = Math.max(0, parseInt(capacity, 10) || 0);

    // If flower_name is passed, match or insert into flowers
    if (!resolvedFlowerId && flower_name) {
      const [fRows] = await pool.query('SELECT flower_id, unit_price FROM flowers WHERE LOWER(name) = LOWER(?) OR name LIKE ? LIMIT 1', [flower_name.trim(), `%${flower_name.trim()}%`]);
      if (fRows.length > 0) {
        resolvedFlowerId = fRows[0].flower_id;
        if (!supply_price) resolvedPrice = parseFloat(fRows[0].unit_price) || 0;
        if (capInt > 0) {
          await pool.query('UPDATE flowers SET stock_quantity = COALESCE(stock_quantity, 0) + ? WHERE flower_id = ?', [capInt, resolvedFlowerId]);
          await pool.query('UPDATE inventory SET stock_quantity = COALESCE(stock_quantity, 0) + ?, last_restocked = CURRENT_TIMESTAMP WHERE flower_id = ?', [capInt, resolvedFlowerId]);
        }
      } else {
        const initialStock = capInt;
        const [insF] = await pool.query(
          'INSERT INTO flowers (name, category, color, unit_price, description, stock_quantity, supplier_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [flower_name.trim(), flower_name.trim(), 'Multi', resolvedPrice, 'Locally declared farm blossom', initialStock, suppId]
        );
        resolvedFlowerId = insF.insertId;
        await pool.query(
          'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, 30)',
          [resolvedFlowerId, initialStock]
        );
      }
    }

    if (!resolvedFlowerId) {
      return res.status(400).json({ success: false, message: 'Flower name or flower_id is required' });
    }

    // Check if supplier_flowers row exists
    const [existing] = await pool.query(
      'SELECT * FROM supplier_flowers WHERE (supplier_id = ? OR supplier_user_id = ?) AND flower_id = ?',
      [suppId, suppId, resolvedFlowerId]
    );

    if (existing.length > 0) {
      await pool.query(
        'UPDATE supplier_flowers SET supply_price = ?, supply_capacity = COALESCE(supply_capacity, 0) + ? WHERE supplier_flower_id = ?',
        [resolvedPrice, capInt, existing[0].supplier_flower_id]
      );
    } else {
      await pool.query(
        'INSERT INTO supplier_flowers (supplier_id, supplier_user_id, flower_id, flower_name, supply_price, supply_capacity) VALUES (?, ?, ?, ?, ?, ?)',
        [suppId, suppId, resolvedFlowerId, flower_name || '', resolvedPrice, capInt]
      );
    }

    if (capInt > 0) {
      await pool.query(
        'UPDATE suppliers SET monthly_capacity = COALESCE(monthly_capacity, 0) + ? WHERE supplier_id = ?',
        [capInt, suppId]
      );
    }

    return res.json({
      success: true,
      message: 'Flower type declared successfully in your farm catalog!',
      flower_id: resolvedFlowerId
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Helper function to query real supplier dashboard & profile data from MySQL
const getSupplierDashboardData = async (rawSupplierId) => {
  const idParam = String(rawSupplierId || '').trim();
  const numericId = parseInt(idParam, 10);

  let [rows] = await pool.query(
    `SELECT u.user_id, u.name AS user_name, u.email, u.phone AS user_phone, u.status AS user_status, u.role AS user_role,
            s.supplier_id, s.supplier_code, s.supplier_name, s.contact_number, s.city, s.address, s.monthly_capacity, s.is_approved
     FROM users u
     LEFT JOIN suppliers s ON s.supplier_id = u.user_id
     WHERE UPPER(u.role) = 'SUPPLIER'
       AND (u.user_id = ? OR s.supplier_id = ? OR LOWER(COALESCE(s.supplier_code, '')) = LOWER(?))
     LIMIT 1`,
    [isNaN(numericId) ? -1 : numericId, isNaN(numericId) ? -1 : numericId, idParam]
  );

  // Fallback only if a suppliers row exists without a linked users row
  if (rows.length === 0 && !isNaN(numericId) && numericId > 0) {
    const [supOnly] = await pool.query(
      `SELECT s.supplier_id AS user_id, s.supplier_name AS user_name, '' AS email, s.contact_number AS user_phone,
              CASE WHEN s.is_approved = 1 THEN 'ACTIVE' ELSE 'PENDING' END AS user_status, 'SUPPLIER' AS user_role,
              s.supplier_id, s.supplier_code, s.supplier_name, s.contact_number, s.city, s.address, s.monthly_capacity, s.is_approved
       FROM suppliers s
       LEFT JOIN users u ON s.supplier_id = u.user_id
       WHERE s.supplier_id = ? AND (u.role IS NULL OR UPPER(u.role) = 'SUPPLIER')
       LIMIT 1`,
      [numericId]
    );
    rows = supOnly;
  }

  if (rows.length === 0) {
    return null;
  }

  const supplier = rows[0];
  const resolvedSupplierId = supplier.supplier_id || supplier.user_id;
  const isApproved = supplier.supplier_id != null
    ? (Number(supplier.is_approved) === 1)
    : (String(supplier.user_status || '').toUpperCase() === 'ACTIVE');
  const statusStr = isApproved ? 'Approved' : (String(supplier.user_status || '').toUpperCase() === 'REJECTED' ? 'Rejected' : 'Pending');
  const supplierCode = (supplier.supplier_code && supplier.supplier_code.trim())
    ? supplier.supplier_code.trim()
    : `SUP-2026-${String(resolvedSupplierId).padStart(4, '0')}`;

  const ordFilter = buildSupplierOrderPredicate('o', resolvedSupplierId);
  const flFilter = buildSupplierFlowerPredicate('f', resolvedSupplierId);

  // 1. Real New Requests count scoped to this supplier (sent by Business Officer, awaiting supplier acceptance)
  const [newReqRows] = await pool.query(
    `SELECT COUNT(*) AS c FROM orders o
     WHERE UPPER(COALESCE(o.status, '')) = 'CONFIRMED'
       AND UPPER(COALESCE(NULLIF(o.fulfilment_status, ''), 'PENDING')) = 'PENDING'
       AND ${ordFilter.clause}`,
    ordFilter.params
  );
  const newRequestsCount = Number(newReqRows[0]?.c || 0);

  // 2. Real Active Orders count scoped to this supplier (accepted & currently in fulfilment)
  const [activeOrdRows] = await pool.query(
    `SELECT COUNT(*) AS c FROM orders o
     WHERE UPPER(COALESCE(o.status, '')) IN ('ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED', 'SHIPPED', 'IN_PROGRESS', 'IN PROGRESS')
       AND UPPER(COALESCE(NULLIF(o.fulfilment_status, ''), 'PENDING')) NOT IN ('PENDING', 'DELIVERED', 'CANCELLED')
       AND ${ordFilter.clause}`,
    ordFilter.params
  );
  const activeOrdersCount = Number(activeOrdRows[0]?.c || 0);

  // 3. Real Supplied Varieties count scoped to this supplier's flowers / declared varieties
  const [varietyRows] = await pool.query(
    `SELECT COUNT(DISTINCT f.flower_id) AS c FROM flowers f WHERE ${flFilter.clause}`,
    flFilter.params
  );
  let suppliedVarieties = Number(varietyRows[0]?.c || 0);
  try {
    const [declRows] = await pool.query(
      `SELECT COUNT(DISTINCT COALESCE(NULLIF(TRIM(flower_name), ''), CAST(flower_id AS CHAR))) AS c
       FROM supplier_flowers
       WHERE (supplier_id = ? OR supplier_user_id = ?)`,
      [resolvedSupplierId, resolvedSupplierId]
    );
    const declCount = Number(declRows[0]?.c || 0);
    if (declCount > suppliedVarieties) {
      suppliedVarieties = declCount;
    }
  } catch (_) { }

  // 4. Real Total Payouts scoped to this supplier: DELIVERED orders + completed batch settlements
  const [deliveredEarnRows] = await pool.query(`
    SELECT COALESCE(SUM(COALESCE(inv.total_amount, oi_totals.items_total, 0)), 0) AS delivered_total
    FROM orders o
    LEFT JOIN (
      SELECT order_id, MAX(total_amount) AS total_amount
      FROM invoices
      GROUP BY order_id
    ) inv ON o.order_id = inv.order_id
    LEFT JOIN (
      SELECT order_id, SUM(quantity * price) AS items_total
      FROM order_items
      GROUP BY order_id
    ) oi_totals ON o.order_id = oi_totals.order_id
    WHERE (UPPER(COALESCE(o.status, '')) = 'DELIVERED'
       OR UPPER(COALESCE(o.fulfilment_status, '')) = 'DELIVERED')
      AND ${ordFilter.clause}
  `, ordFilter.params);
  const deliveredOrdersTotal = parseFloat(deliveredEarnRows[0]?.delivered_total || 0);

  let batchSettlementTotal = 0;
  try {
    const [batchEarnRows] = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS batch_total FROM supplier_payments WHERE UPPER(COALESCE(status, '')) = 'COMPLETED' AND supplier_id = ?`,
      [resolvedSupplierId]
    );
    batchSettlementTotal = parseFloat(batchEarnRows[0]?.batch_total || 0);
  } catch (err) {
    console.warn('Batch settlement payout query warning:', err.message);
  }
  const totalPayouts = Math.max(0, deliveredOrdersTotal + batchSettlementTotal);
  const formattedPayouts = totalPayouts > 0
    ? 'Rs. ' + Math.round(totalPayouts).toLocaleString('en-US')
    : 'Rs. 0';

  // 5. Latest live supplier notification summary, recent alerts (top 2), & exact count from MySQL feed
  let latestNotification = `${newRequestsCount} pending request(s) and ${activeOrdersCount} active order(s) in queue.`;
  let alertsCount = 0;
  let recentAlerts = [];
  try {
    const feed = await getSupplierNotificationsFeed(resolvedSupplierId);
    const [dbAlertRows] = await pool.query(`
      SELECT
        n.id, n.notification_id, n.order_id, n.user_id, n.title, n.message, n.type, n.created_at,
        COALESCE(n.review_id, rr.review_id) AS review_id,
        COALESCE(n.flower_id, rr.flower_id) AS flower_id,
        COALESCE(NULLIF(TRIM(n.order_code), ''), o.order_code, '') AS order_code,
        COALESCE(f.name, '') AS flower_name,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u_c.name, '') AS customer_name,
        rr.rating AS review_rating,
        rr.comment AS review_comment,
        rr.review_date AS review_date
      FROM notifications n
      LEFT JOIN rating_reviews rr ON n.review_id = rr.review_id
      LEFT JOIN flowers f ON f.flower_id = COALESCE(n.flower_id, rr.flower_id)
      LEFT JOIN orders o ON o.order_id = COALESCE(n.order_id, rr.order_id)
      LEFT JOIN users u_c ON u_c.user_id = COALESCE(rr.customer_id, o.customer_id)
      LEFT JOIN customers c ON c.customer_id = COALESCE(rr.customer_id, o.customer_id)
      WHERE n.user_id = ? AND UPPER(COALESCE(n.type, '')) != 'ORDER_REQUEST'
      ORDER BY n.created_at DESC
      LIMIT 15
    `, [resolvedSupplierId]);

    const dbMapped = dbAlertRows.map(row => {
      const tUpper = String(row.type || 'SYSTEM').toUpperCase();
      let badge = 'Alert';
      if (tUpper === 'REVIEW') badge = row.review_rating ? `${row.review_rating}★ Review` : 'Review';
      else if (tUpper === 'FORECAST') badge = 'ML Forecast';
      else if (tUpper === 'LOW_STOCK') badge = 'Low Stock';
      else if (tUpper === 'PAYOUT' || tUpper === 'PAYMENT') badge = 'Payout';
      else if (tUpper === 'APPROVAL') badge = 'Approved';
      return {
        id: String(row.id || row.notification_id || `db-${Math.random()}`),
        type: tUpper,
        badge,
        title: row.title || 'Estate Alert',
        subtitle: row.message || '',
        message: row.message || '',
        order_id: row.order_id,
        order_number: row.order_code || '',
        order_code: row.order_code || '',
        review_id: row.review_id || null,
        flower_id: row.flower_id || null,
        flower_name: row.flower_name || '',
        customer_name: row.customer_name || '',
        rating: row.review_rating ? Number(row.review_rating) : 0,
        review_comment: row.review_comment || '',
        review_date: row.review_date ? new Date(row.review_date).toISOString() : (row.created_at ? new Date(row.created_at).toISOString() : ''),
        created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
      };
    });

    const newReqs = feed.filter(x => x.section === 'NEW_REQUESTS');
    const restCombined = [...dbMapped, ...feed.filter(x => x.section !== 'NEW_REQUESTS')].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
    const combinedFeed = [...newReqs, ...restCombined];
    alertsCount = combinedFeed.length;
    recentAlerts = combinedFeed.slice(0, 2);
    if (combinedFeed.length > 0) {
      const top = combinedFeed[0];
      latestNotification = `${top.title} · ${top.subtitle}`;
    }
  } catch (_) { }

  return {
    success: true,
    supplier_id: resolvedSupplierId,
    supplier_code: supplierCode,
    supplier_name: supplier.supplier_name || supplier.user_name || '',
    contact_person: supplier.user_name || supplier.supplier_name || '',
    email: supplier.email || '',
    phone: supplier.contact_number || supplier.user_phone || '',
    city: supplier.city || '',
    address: supplier.address || '',
    is_approved: isApproved,
    status: statusStr,
    new_requests_count: newRequestsCount,
    active_orders_count: activeOrdersCount,
    supplied_varieties_count: suppliedVarieties,
    total_payouts: totalPayouts,
    total_payouts_formatted: formattedPayouts,
    monthly_capacity: Number(supplier.monthly_capacity || 0),
    latest_notification: latestNotification,
    recent_alerts: recentAlerts,
    alerts_count: alertsCount,
    notifications_count: alertsCount,
    unread_notifications: alertsCount
  };
};

// Supplier Dashboard metrics (supports both /api/supplier/dashboard/:id and /api/suppliers/:id/dashboard)
app.get(['/api/supplier/dashboard/:supplierId', '/api/suppliers/:supplierId/dashboard'], async (req, res) => {
  try {
    const data = await getSupplierDashboardData(req.params.supplierId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }
    return res.json(data);
  } catch (error) {
    console.error('Supplier Dashboard Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Supplier Profile endpoints (GET and PUT)
app.get(['/api/supplier/profile/:supplierId', '/api/suppliers/:supplierId/profile'], async (req, res) => {
  try {
    const data = await getSupplierDashboardData(req.params.supplierId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Supplier profile not found' });
    }
    return res.json({
      success: true,
      profile: {
        user_id: data.supplier_id,
        supplier_id: data.supplier_id,
        supplier_code: data.supplier_code,
        supplier_name: data.supplier_name,
        contact_person: data.contact_person,
        email: data.email,
        phone: data.phone,
        city: data.city,
        address: data.address,
        is_approved: data.is_approved,
        status: data.status,
        monthly_capacity: data.monthly_capacity,
        total_payouts: data.total_payouts,
        total_payouts_formatted: data.total_payouts_formatted,
        active_orders: data.active_orders_count,
        supplied_varieties: data.supplied_varieties_count
      }
    });
  } catch (error) {
    console.error('Supplier Profile Get Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.put(['/api/supplier/profile/:supplierId', '/api/suppliers/:supplierId/profile'], async (req, res) => {
  const supplierId = parseInt(req.params.supplierId, 10);
  const { supplier_name, contact_person, phone, city, address, monthly_capacity } = req.body;
  if (isNaN(supplierId) || supplierId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID' });
  }
  try {
    const [uCheck] = await pool.query('SELECT user_id, role FROM users WHERE user_id = ? LIMIT 1', [supplierId]);
    const [sCheck] = await pool.query('SELECT * FROM suppliers WHERE supplier_id = ? LIMIT 1', [supplierId]);

    if (uCheck.length > 0 && String(uCheck[0].role || '').toUpperCase() !== 'SUPPLIER' && sCheck.length === 0) {
      return res.status(403).json({ success: false, message: 'User is not a registered supplier' });
    }
    if (uCheck.length === 0 && sCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    if (phone !== undefined && String(phone).trim() && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit phone number' });
    }
    const cleanName = contact_person !== undefined ? String(contact_person).trim() : null;
    const cleanPhone = phone !== undefined ? String(phone).trim() : null;
    const cleanFarm = supplier_name !== undefined ? String(supplier_name).trim() : null;
    const cleanCity = city !== undefined ? String(city).trim() : null;
    const cleanAddress = address !== undefined ? String(address).trim() : null;
    const cleanCapacity = (monthly_capacity !== undefined && monthly_capacity !== null && !isNaN(parseInt(monthly_capacity, 10)))
      ? Math.max(0, parseInt(monthly_capacity, 10))
      : null;

    // Update users table
    if (uCheck.length > 0) {
      await pool.query(
        'UPDATE users SET name = COALESCE(NULLIF(?, ""), name), phone = COALESCE(?, phone) WHERE user_id = ?',
        [cleanName, cleanPhone, supplierId]
      );
    }

    // Update or insert suppliers table
    if (sCheck.length > 0) {
      await pool.query(
        `UPDATE suppliers 
         SET supplier_name = COALESCE(NULLIF(?, ""), supplier_name),
             contact_number = COALESCE(?, contact_number),
             city = COALESCE(?, city),
             address = COALESCE(?, address),
             monthly_capacity = COALESCE(?, monthly_capacity)
         WHERE supplier_id = ?`,
        [cleanFarm, cleanPhone, cleanCity, cleanAddress, cleanCapacity, supplierId]
      );
    } else {
      const code = `SUP-2026-${String(supplierId).padStart(4, '0')}`;
      await pool.query(
        `INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, contact_number, city, address, monthly_capacity, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [supplierId, code, cleanFarm || cleanName || '', cleanPhone || '', cleanCity || '', cleanAddress || '', cleanCapacity || 0]
      );
    }

    const updated = await getSupplierDashboardData(supplierId);
    return res.json({ success: true, message: 'Supplier profile updated successfully', profile: updated });
  } catch (error) {
    console.error('Supplier Profile Update Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Sourcing orders for supplier
app.get('/api/supplier/orders/:supplierId', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT po.place_order_id, po.inventory_id, po.quantity, po.unit_price, po.order_date, po.status,
             f.flower_id, f.name AS flower_name, f.category, f.color, f.image_url
      FROM place_orders po
      JOIN inventory i ON po.inventory_id = i.inventory_id
      JOIN flowers f ON i.flower_id = f.flower_id
      ORDER BY po.order_date DESC
    `);
    return res.json({ success: true, requests: rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Update sourcing order status (Accept / Reject)
app.put('/api/supplier/orders/:placeOrderId/status', async (req, res) => {
  const { placeOrderId } = req.params;
  const { status } = req.body;
  try {
    const validStatuses = ['PENDING', 'ACCEPTED', 'RECEIVED', 'REJECTED'];
    const newStatus = (status || '').toUpperCase();
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid order status' });
    }

    await pool.query('UPDATE place_orders SET status = ? WHERE place_order_id = ?', [newStatus, placeOrderId]);
    return res.json({ success: true, message: `Order #${placeOrderId} updated to ${newStatus}` });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Harvest record & Fulfilment
app.post('/api/supplier/harvest-fulfilment', async (req, res) => {
  const { place_order_id, harvested_qty, notes } = req.body;
  try {
    const pId = place_order_id || 1;
    const qty = parseInt(harvested_qty, 10) || 0;

    const [poRows] = await pool.query('SELECT inventory_id, quantity FROM place_orders WHERE place_order_id = ?', [pId]);
    if (poRows.length > 0 && qty > 0) {
      const invId = poRows[0].inventory_id;
      await pool.query('UPDATE place_orders SET status = "RECEIVED" WHERE place_order_id = ?', [pId]);
      await pool.query('UPDATE inventory SET stock_quantity = stock_quantity + ?, last_restocked = CURRENT_TIMESTAMP WHERE inventory_id = ?', [qty, invId]);
      await pool.query(
        'UPDATE flowers f JOIN inventory i ON f.flower_id = i.flower_id SET f.stock_quantity = COALESCE(f.stock_quantity, 0) + ? WHERE i.inventory_id = ?',
        [qty, invId]
      );
      await pool.query('UPDATE supplier_payments SET status = "COMPLETED" WHERE place_order_id = ?', [pId]);
    }

    return res.json({
      success: true,
      message: `Harvest of ${qty} stems recorded and inventory synced!`
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Demand forecasts endpoint
app.get('/api/demand-forecasts', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT df.forecast_id, df.flower_id, df.season_event, df.predicted_demand, df.unit_price, df.forecast_date,
             f.name AS flower_name, f.category, f.color
      FROM demand_forecasts df
      JOIN flowers f ON df.flower_id = f.flower_id
      ORDER BY df.forecast_date DESC
    `);
    return res.json({ success: true, forecasts: rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Customer Payment History & Methods from MySQL
app.get('/api/customers/:customerId/payment-methods', async (req, res) => {
  const customerId = parseInt(req.params.customerId, 10);
  if (isNaN(customerId) || customerId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID' });
  }
  try {
    const [payments] = await pool.query(
      `SELECT p.payment_id, p.amount_paid, p.payment_method, p.payment_date, p.status,
              i.invoice_number, o.order_id, o.order_code
       FROM payments p
       JOIN invoices i ON p.invoice_id = i.invoice_id
       JOIN orders o ON i.order_id = o.order_id
       WHERE o.customer_id = ?
       ORDER BY p.payment_date DESC, p.payment_id DESC
       LIMIT 15`,
      [customerId]
    );
    const [custRows] = await pool.query(
      'SELECT COALESCE(bonus_wallet, 0) AS bonus_wallet FROM customers WHERE customer_id = ? LIMIT 1',
      [customerId]
    );
    return res.json({
      success: true,
      bonus_wallet: parseFloat(custRows[0]?.bonus_wallet || 0),
      payments
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load payment records', error: error.message });
  }
});

/* ==========================================================
   5. REVIEWS & RATINGS
   ========================================================== */
app.post('/api/reviews', async (req, res) => {
  const { order_id, order_code, customer_id, flower_id, rating, comment } = req.body;
  const custId = parseInt(customer_id, 10);
  const ratingVal = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
  const cleanComment = (comment || '').trim();

  if (isNaN(custId) || custId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid customer_id is required' });
  }
  if (!cleanComment) {
    return res.status(400).json({ success: false, message: 'Review comment is required' });
  }

  try {
    let resolvedOrderId = parseInt(order_id, 10);
    if (isNaN(resolvedOrderId) || resolvedOrderId <= 0) {
      resolvedOrderId = 0;
    }

    // Resolve matching order from MySQL by order_id or order_code
    const rawCode = String(order_code || order_id || '').replace(/^#/, '').trim();
    const [ordRows] = await pool.query(
      'SELECT order_id FROM orders WHERE order_id = ? OR order_code = ? OR order_code = ? LIMIT 1',
      [resolvedOrderId, rawCode, `PB-${rawCode}`]
    );
    if (ordRows.length > 0) {
      resolvedOrderId = ordRows[0].order_id;
    }

    if (resolvedOrderId <= 0) {
      return res.status(404).json({ success: false, message: 'Matching order not found in MySQL' });
    }

    let resolvedFlowerId = parseInt(flower_id, 10);
    if (isNaN(resolvedFlowerId) || resolvedFlowerId <= 0) {
      const [itemRows] = await pool.query(
        'SELECT flower_id FROM order_items WHERE order_id = ? ORDER BY order_item_id ASC LIMIT 1',
        [resolvedOrderId]
      );
      if (itemRows.length > 0) {
        resolvedFlowerId = itemRows[0].flower_id;
      }
    }

    if (!resolvedFlowerId || resolvedFlowerId <= 0) {
      return res.status(400).json({ success: false, message: 'No flower item found for this order' });
    }

    const [revIns] = await pool.query(
      'INSERT INTO rating_reviews (order_id, customer_id, flower_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [resolvedOrderId, custId, resolvedFlowerId, ratingVal, cleanComment]
    );
    const insertedReviewId = revIns ? revIns.insertId : null;

    // Notify all relevant supplier(s) about the new customer rating & review (with review_id, flower_id & order_code metadata)
    try {
      const [metaRows] = await pool.query(`
        SELECT DISTINCT
          o.order_code,
          COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, sf.supplier_user_id, sf.supplier_id) AS raw_supplier_id,
          COALESCE(f.name, 'Flower') AS flower_name,
          COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name, 'A customer') AS customer_name
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.order_id AND (oi.flower_id = ? OR ? <= 0)
        LEFT JOIN flowers f ON f.flower_id = COALESCE(NULLIF(?, 0), oi.flower_id)
        LEFT JOIN supplier_flowers sf ON sf.flower_id = f.flower_id
        LEFT JOIN users u ON u.user_id = ?
        LEFT JOIN customers c ON c.customer_id = ?
        WHERE o.order_id = ?
      `, [resolvedFlowerId, resolvedFlowerId, resolvedFlowerId, custId, custId, resolvedOrderId]);

      const notifiedUserIds = new Set();
      for (const row of metaRows) {
        const rawSupId = Number(row.raw_supplier_id);
        if (!rawSupId || rawSupId <= 0) continue;

        // Resolve canonical user_id for this supplier (handles supplier_id vs user_id mapping cleanly)
        let targetUserId = rawSupId;
        try {
          const [supUserRows] = await pool.query(
            `SELECT u.user_id
             FROM users u
             LEFT JOIN suppliers s ON s.supplier_id = u.user_id
             WHERE (u.user_id = ? OR s.supplier_id = ?) AND UPPER(COALESCE(u.role, '')) = 'SUPPLIER'
             LIMIT 1`,
            [rawSupId, rawSupId]
          );
          if (supUserRows.length > 0 && supUserRows[0].user_id) {
            targetUserId = Number(supUserRows[0].user_id);
          }
        } catch (_) { }

        if (notifiedUserIds.has(targetUserId)) continue;
        notifiedUserIds.add(targetUserId);

        const ordCode = row.order_code || `PB-${resolvedOrderId}`;
        const fName = row.flower_name || 'Flower';
        const cName = row.customer_name || 'A customer';
        const commentPart = cleanComment ? ` — "${cleanComment}"` : '';
        const notifMsg = `${cName} rated ${fName} (${ordCode}) ${ratingVal}/5 ★${commentPart}`;

        try {
          const [nIns] = await pool.query(
            "INSERT INTO notifications (order_id, review_id, flower_id, order_code, user_id, role, title, message, type, status, is_read) VALUES (?, ?, ?, ?, ?, 'SUPPLIER', 'New Customer Review', ?, 'REVIEW', 'UNREAD', 0)",
            [resolvedOrderId, insertedReviewId, resolvedFlowerId, ordCode, targetUserId, notifMsg]
          );
          if (nIns && nIns.insertId) {
            await pool.query('UPDATE notifications SET id = ? WHERE notification_id = ?', [nIns.insertId, nIns.insertId]).catch(() => { });
          }
        } catch (insErr) {
          console.error('Review notification insert error:', insErr.message);
        }
      }
    } catch (metaErr) {
      console.error('Review notification supplier resolution error:', metaErr.message);
    }

    return res.json({ success: true, message: 'Review recorded successfully', review_id: insertedReviewId, order_id: resolvedOrderId, flower_id: resolvedFlowerId });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// BUSINESS OFFICER WEB PORTAL ENDPOINTS (Orders, Suppliers & Payouts)
// ============================================================

// List all customer orders with per-supplier share breakdown
app.get('/api/orders', async (req, res) => {
  try {
    const [orders] = await pool.query(`
      SELECT
        o.order_id,
        o.order_code,
        o.customer_id,
        o.officer_id,
        o.supplier_id,
        o.order_date,
        o.delivery_address,
        o.delivery_city,
        o.payment_status,
        o.status,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name, inv.customer_name, 'Customer') AS customer_name,
        COALESCE(NULLIF(TRIM(c.contact_number), ''), u.phone, '') AS customer_phone,
        COALESCE(inv.total_amount, 0) AS total_amount,
        d.delivery_date,
        d.driver_name,
        d.vehicle_number,
        d.driver_phone
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.user_id
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN invoices inv ON o.order_id = inv.order_id
      LEFT JOIN deliveries d ON o.order_id = d.order_id
      ORDER BY o.order_date DESC, o.order_id DESC
    `);

    const [allItems] = await pool.query(`
      SELECT
        oi.order_id,
        oi.flower_id,
        oi.quantity,
        oi.price,
        f.name AS flower_name,
        COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, 3) AS supplier_id,
        COALESCE(NULLIF(TRIM(s.supplier_name), ''), su.name, 'Partner Farm') AS supplier_name
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.order_id
      JOIN flowers f ON oi.flower_id = f.flower_id
      LEFT JOIN suppliers s ON COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, 3) = s.supplier_id
      LEFT JOIN users su ON COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, 3) = su.user_id
      ORDER BY oi.order_item_id ASC
    `);

    const [spRows] = await pool.query(`
      SELECT supplier_payment_id, order_id, supplier_id, amount, payment_method, payment_date, status
      FROM supplier_payments
      WHERE order_id IS NOT NULL AND UPPER(COALESCE(status, '')) = 'COMPLETED'
    `);

    const paidMap = new Map();
    for (const sp of spRows) {
      paidMap.set(`${sp.order_id}_${sp.supplier_id}`, sp);
    }

    const itemsByOrder = new Map();
    for (const it of allItems) {
      if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
      itemsByOrder.get(it.order_id).push(it);
    }

    const data = orders.map((o) => {
      const oItems = itemsByOrder.get(o.order_id) || [];
      const shareMap = new Map();
      let itemsSubtotal = 0;
      let totalOfficerCommission = 0;

      for (const it of oItems) {
        const lineTotal = (parseFloat(it.price) || 0) * (parseInt(it.quantity, 10) || 0);
        const commission = +(lineTotal * 0.15).toFixed(2);
        const supplierNet = +(lineTotal - commission).toFixed(2);
        itemsSubtotal += lineTotal;
        totalOfficerCommission += commission;
        const sid = Number(it.supplier_id) || 3;
        if (!shareMap.has(sid)) {
          const paidRec = paidMap.get(`${o.order_id}_${sid}`);
          shareMap.set(sid, {
            supplier_id: sid,
            supplier_name: it.supplier_name || 'Partner Farm',
            gross_amount: 0,
            commission_amount: 0,
            share_amount: 0,
            item_count: 0,
            items_summary: [],
            is_paid: Boolean(paidRec),
            paid_at: paidRec ? paidRec.payment_date : null,
            payment_method: paidRec ? paidRec.payment_method : null
          });
        }
        const entry = shareMap.get(sid);
        entry.gross_amount = +(entry.gross_amount + lineTotal).toFixed(2);
        entry.commission_amount = +(entry.commission_amount + commission).toFixed(2);
        entry.share_amount = +(entry.share_amount + supplierNet).toFixed(2);
        entry.item_count += parseInt(it.quantity, 10) || 0;
        entry.items_summary.push(`${it.quantity}x ${it.flower_name}`);
      }

      const computedTotal = parseFloat(o.total_amount) > 0 ? parseFloat(o.total_amount) : itemsSubtotal;
      return {
        order_id: o.order_id,
        order_code: o.order_code,
        customer_id: o.customer_id,
        officer_id: o.officer_id,
        order_date: o.order_date,
        delivery_preference_date: o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : null,
        delivery_address: o.delivery_address || o.delivery_city || 'Colombo',
        payment_status: o.payment_status || 'PAID',
        status: o.status || 'PENDING',
        total_amount: computedTotal,
        officer_commission: +totalOfficerCommission.toFixed(2),
        customer: {
          name: o.customer_name,
          phone: o.customer_phone
        },
        driver: o.driver_name
          ? (o.vehicle_number ? `${o.driver_name} (${o.vehicle_number})` : o.driver_name)
          : 'Unassigned',
        driver_name: o.driver_name || null,
        vehicle_number: o.vehicle_number || null,
        driver_phone: o.driver_phone || null,
        items: oItems.map((it) => ({
          flower_id: it.flower_id,
          quantity: it.quantity,
          price: it.price,
          supplier_id: it.supplier_id,
          supplier_name: it.supplier_name,
          flower: { name: it.flower_name }
        })),
        supplier_shares: Array.from(shareMap.values())
      };
    });

    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    console.error('Get All Orders Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch orders', error: error.message });
  }
});

// Update order status (PATCH for Business Officer web portal)
app.patch('/api/orders/:orderId/status', async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId, 10);
    const { status, driver_name, vehicle_number, driver_phone } = req.body || {};
    if (isNaN(orderId) || orderId <= 0 || !status) {
      return res.status(400).json({ success: false, message: 'Valid orderId and status are required' });
    }
    const rawUpper = String(status).trim().toUpperCase();
    // Normalize IN_TRANSIT / DISPATCHED -> SHIPPED (matches orders.status ENUM)
    const cleanStatus = (rawUpper === 'IN_TRANSIT' || rawUpper === 'DISPATCHED') ? 'SHIPPED' : rawUpper;

    let fulfilmentLabel = 'Preparing';
    if (cleanStatus === 'PENDING') fulfilmentLabel = 'Pending';
    else if (cleanStatus === 'CONFIRMED') {
      fulfilmentLabel = (req.body && req.body.fulfilment_status && String(req.body.fulfilment_status).trim())
        ? String(req.body.fulfilment_status).trim()
        : 'Pending';
    }
    else if (cleanStatus === 'SHIPPED') fulfilmentLabel = 'Dispatched';
    else if (cleanStatus === 'DELIVERED') fulfilmentLabel = 'Delivered';
    else if (cleanStatus === 'CANCELLED') fulfilmentLabel = 'Cancelled';

    try {
      await pool.query('UPDATE orders SET status = ?, fulfilment_status = ? WHERE order_id = ?', [cleanStatus, fulfilmentLabel, orderId]);
    } catch (_) {
      await pool.query('UPDATE orders SET status = ? WHERE order_id = ?', [cleanStatus, orderId]);
    }

    if (cleanStatus === 'DELIVERED') {
      try {
        await pool.query("UPDATE deliveries SET status = 'DELIVERED' WHERE order_id = ?", [orderId]);
        await pool.query("UPDATE orders SET payment_status = 'PAID' WHERE order_id = ?", [orderId]);
        await pool.query("UPDATE invoices SET status = 'PAID' WHERE order_id = ?", [orderId]);
      } catch (_) { }
    } else if (cleanStatus === 'SHIPPED') {
      const assignedDriver = (driver_name && String(driver_name).trim()) || 'Kamal Bandara';
      const assignedVehicle = (vehicle_number && String(vehicle_number).trim()) || 'WP PB-04';
      const assignedPhone = (driver_phone && String(driver_phone).trim()) || '+94 77 123 4567';
      try {
        const [delRows] = await pool.query('SELECT delivery_id FROM deliveries WHERE order_id = ? LIMIT 1', [orderId]);
        if (delRows.length > 0) {
          await pool.query(
            `UPDATE deliveries
             SET status = 'IN_TRANSIT',
                 driver_name = ?,
                 vehicle_number = ?,
                 driver_phone = ?
             WHERE order_id = ?`,
            [assignedDriver, assignedVehicle, assignedPhone, orderId]
          );
        } else {
          const [oInfo] = await pool.query(
            'SELECT order_code, officer_id, delivery_address, delivery_city FROM orders WHERE order_id = ? LIMIT 1',
            [orderId]
          );
          const info = oInfo[0] || {};
          const delCode = `DEL-${String(info.order_code || orderId).replace(/^PB-|^ORD-/, '')}`;
          const destAddr = info.delivery_address || info.delivery_city || 'Colombo';
          await pool.query(
            `INSERT INTO deliveries (delivery_code, order_id, business_officer_id, vehicle_number, driver_name, driver_phone, destination_address, delivery_date, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE(), 'IN_TRANSIT')`,
            [delCode, orderId, info.officer_id || 2, assignedVehicle, assignedDriver, assignedPhone, destAddr]
          );
        }
      } catch (_) {
        try {
          await pool.query("UPDATE deliveries SET status = 'IN_TRANSIT' WHERE order_id = ?", [orderId]);
        } catch (__) { }
      }
    } else if (cleanStatus === 'CANCELLED') {
      try {
        await pool.query("UPDATE deliveries SET status = 'FAILED' WHERE order_id = ?", [orderId]);
      } catch (_) { }
    }

    // Notify customer on Dispatch or Delivery
    if (cleanStatus === 'SHIPPED' || cleanStatus === 'DELIVERED') {
      try {
        const [custRows] = await pool.query('SELECT customer_id, order_code FROM orders WHERE order_id = ? LIMIT 1', [orderId]);
        if (custRows.length > 0 && custRows[0].customer_id) {
          const cid = custRows[0].customer_id;
          const code = custRows[0].order_code || `#${orderId}`;
          const title = cleanStatus === 'SHIPPED' ? 'Order Dispatched' : 'Order Delivered';
          const msg = cleanStatus === 'SHIPPED'
            ? `Your order #${code} has been dispatched with ${(driver_name && String(driver_name).trim()) || 'our delivery van'} (${(vehicle_number && String(vehicle_number).trim()) || 'WP PB-04'}).`
            : `Your order #${code} has been delivered! You can now rate & review your flowers.`;
          try {
            await pool.query(
              `INSERT INTO notifications (order_id, user_id, role, title, message, type, status, is_read)
               VALUES (?, ?, 'CUSTOMER', ?, ?, 'ORDER_STATUS', 'UNREAD', 0)`,
              [orderId, cid, title, msg]
            );
          } catch (_) {
            await pool.query(
              `INSERT INTO notifications (order_id, user_id, message, status) VALUES (?, ?, ?, 'UNREAD')`,
              [orderId, cid, msg]
            );
          }
        }
      } catch (_) { }
    }

    // ── When Business Officer CONFIRMs order → notify all involved Suppliers ──────
    if (cleanStatus === 'CONFIRMED') {
      try {
        const [orderRow] = await pool.query(
          `SELECT o.order_code, o.delivery_address, o.delivery_city,
                  d.delivery_date
           FROM orders o
           LEFT JOIN deliveries d ON o.order_id = d.order_id
           WHERE o.order_id = ? LIMIT 1`,
          [orderId]
        );
        const orderCode = orderRow.length > 0 ? orderRow[0].order_code : `#${orderId}`;
        const deliveryDateRaw = orderRow.length > 0 ? orderRow[0].delivery_date : null;
        const deliveryDateStr = deliveryDateRaw
          ? new Date(deliveryDateRaw).toISOString().split('T')[0]
          : 'as scheduled';

        // Find distinct supplier_ids from order_items / orders first, falling back to flower/declared supplier
        const [itemRows] = await pool.query(
          `SELECT DISTINCT COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, sf.supplier_id, sf.supplier_user_id) AS supplier_id,
                  GROUP_CONCAT(CONCAT(oi.quantity, 'x ', f.name) ORDER BY oi.order_item_id SEPARATOR ', ') AS items_summary
           FROM order_items oi
           JOIN orders o ON oi.order_id = o.order_id
           JOIN flowers f ON oi.flower_id = f.flower_id
           LEFT JOIN supplier_flowers sf ON f.flower_id = sf.flower_id
           WHERE oi.order_id = ?
           GROUP BY COALESCE(oi.supplier_id, o.supplier_id, f.supplier_id, sf.supplier_id, sf.supplier_user_id)`,
          [orderId]
        );

        for (const row of itemRows) {
          const sid = Number(row.supplier_id);
          if (!sid || sid <= 0) continue;
          const title = `New request ${orderCode}`;
          const msg = `Business Officer confirmed order #${orderCode}. Please prepare: ${row.items_summary}. Delivery date: ${deliveryDateStr}.`;
          try {
            await pool.query(
              `INSERT INTO notifications (order_id, user_id, role, title, message, type, status, is_read)
               VALUES (?, ?, 'SUPPLIER', ?, ?, 'ORDER_REQUEST', 'UNREAD', 0)`,
              [orderId, sid, title, msg]
            );
          } catch (_) {
            try {
              await pool.query(
                `INSERT INTO notifications (order_id, user_id, message, status) VALUES (?, ?, ?, 'UNREAD')`,
                [orderId, sid, msg]
              );
            } catch (__) { }
          }
        }
      } catch (_) { }
    }

    return res.json({ success: true, message: 'Order status updated', order_id: orderId, status: cleanStatus });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Deliveries & Dispatch Management (Business Officer Web Portal) ──────────
app.get('/api/deliveries', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        d.delivery_id,
        d.delivery_code,
        d.order_id,
        d.business_officer_id,
        d.delivery_date,
        d.status,
        d.vehicle_number,
        d.driver_name,
        d.driver_phone,
        COALESCE(NULLIF(TRIM(d.destination_address), ''), o.delivery_address, o.delivery_city, 'Colombo') AS destination_address,
        o.order_code,
        o.status AS order_status,
        o.fulfilment_status,
        o.payment_status,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u_cust.name, 'Customer') AS customer_name,
        COALESCE(NULLIF(TRIM(c.contact_number), ''), u_cust.phone, '') AS customer_phone,
        COALESCE(u_off.name, 'Business Officer') AS officer_name,
        COALESCE(inv.total_amount, 0) AS total_amount
      FROM deliveries d
      LEFT JOIN orders o ON d.order_id = o.order_id
      LEFT JOIN users u_cust ON o.customer_id = u_cust.user_id
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN users u_off ON d.business_officer_id = u_off.user_id
      LEFT JOIN invoices inv ON d.order_id = inv.order_id
      WHERE UPPER(COALESCE(o.status, '')) IN ('SHIPPED', 'DELIVERED')
         OR UPPER(COALESCE(o.fulfilment_status, '')) IN ('DISPATCHED', 'IN TRANSIT', 'DELIVERED')
         OR UPPER(COALESCE(d.status, '')) IN ('IN_TRANSIT', 'DELIVERED')
      ORDER BY d.delivery_id DESC
    `);

    const data = rows.map((d) => ({
      delivery_id: d.delivery_id,
      delivery_code: d.delivery_code || `DEL-${100 + d.delivery_id}`,
      order_id: d.order_id,
      business_officer_id: d.business_officer_id,
      delivery_date: d.delivery_date ? new Date(d.delivery_date).toISOString().split('T')[0] : null,
      status: d.status || 'SCHEDULED',
      vehicle_number: d.vehicle_number || 'WP PB-04',
      driver_name: d.driver_name || 'Unassigned',
      driver_phone: d.driver_phone || '+94 77 123 4567',
      destination_address: d.destination_address || 'Colombo',
      order_status: d.order_status || 'PENDING',
      fulfilment_status: d.fulfilment_status || 'Pending',
      payment_status: d.payment_status || 'PAID',
      total_amount: parseFloat(d.total_amount) || 0,
      order: {
        order_id: d.order_id,
        order_code: d.order_code || `ORD-${1000 + (d.order_id || 0)}`,
        customer_name: d.customer_name,
        customer_phone: d.customer_phone
      },
      officer: {
        name: d.officer_name
      }
    }));

    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    console.error('Get Deliveries Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch deliveries', error: error.message });
  }
});

app.post('/api/deliveries', async (req, res) => {
  try {
    const {
      delivery_code,
      order_id,
      order_code,
      business_officer_id,
      delivery_date,
      driver_name,
      vehicle_number,
      driver_phone,
      destination_address,
      status
    } = req.body || {};

    let resolvedOrderId = parseInt(order_id, 10);
    if ((isNaN(resolvedOrderId) || resolvedOrderId <= 0) && order_code) {
      const clean = String(order_code).replace(/^#/, '').trim();
      const [oRows] = await pool.query(
        'SELECT order_id, delivery_address, delivery_city FROM orders WHERE order_code = ? OR order_id = ? LIMIT 1',
        [clean, parseInt(clean.replace(/\D+/g, ''), 10) || -1]
      );
      if (oRows.length > 0) resolvedOrderId = oRows[0].order_id;
    }

    if (isNaN(resolvedOrderId) || resolvedOrderId <= 0) {
      return res.status(400).json({ success: false, message: 'Valid order_id or order_code is required' });
    }

    const [orderMeta] = await pool.query(
      'SELECT order_code, officer_id, delivery_address, delivery_city FROM orders WHERE order_id = ? LIMIT 1',
      [resolvedOrderId]
    );
    const meta = orderMeta[0] || {};
    const finalCode = delivery_code || `DEL-${String(meta.order_code || resolvedOrderId).replace(/^PB-|^ORD-/, '')}`;
    const finalDest = destination_address || meta.delivery_address || meta.delivery_city || 'Colombo';
    const finalStatus = ['SCHEDULED', 'IN_TRANSIT', 'DELIVERED', 'FAILED'].includes(String(status || '').toUpperCase())
      ? String(status).toUpperCase()
      : 'SCHEDULED';
    const officerId = parseInt(business_officer_id, 10) || meta.officer_id || 2;
    const dDate = delivery_date || new Date().toISOString().split('T')[0];

    const [existing] = await pool.query('SELECT delivery_id FROM deliveries WHERE order_id = ? LIMIT 1', [resolvedOrderId]);
    let deliveryId;
    if (existing.length > 0) {
      deliveryId = existing[0].delivery_id;
      await pool.query(
        `UPDATE deliveries
         SET delivery_date = ?, driver_name = COALESCE(NULLIF(?, ''), driver_name),
             vehicle_number = COALESCE(NULLIF(?, ''), vehicle_number),
             driver_phone = COALESCE(NULLIF(?, ''), driver_phone),
             destination_address = ?, status = ?
         WHERE delivery_id = ?`,
        [dDate, driver_name || '', vehicle_number || '', driver_phone || '', finalDest, finalStatus, deliveryId]
      );
    } else {
      const [ins] = await pool.query(
        `INSERT INTO deliveries (delivery_code, order_id, business_officer_id, vehicle_number, driver_name, driver_phone, destination_address, delivery_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [finalCode, resolvedOrderId, officerId, vehicle_number || 'WP PB-04', driver_name || 'Kamal Bandara', driver_phone || '+94 77 123 4567', finalDest, dDate, finalStatus]
      );
      deliveryId = ins.insertId;
    }

    return res.status(201).json({
      success: true,
      message: 'Delivery scheduled successfully',
      data: { delivery_id: deliveryId, delivery_code: finalCode, order_id: resolvedOrderId, delivery_date: dDate, status: finalStatus }
    });
  } catch (error) {
    console.error('Create Delivery Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to schedule delivery', error: error.message });
  }
});

app.patch('/api/deliveries/:deliveryId/status', async (req, res) => {
  try {
    const deliveryId = parseInt(req.params.deliveryId, 10);
    const { status, driver_name, vehicle_number, driver_phone } = req.body || {};
    if (isNaN(deliveryId) || deliveryId <= 0 || !status) {
      return res.status(400).json({ success: false, message: 'Valid deliveryId and status are required' });
    }

    const cleanDelStatus = String(status).trim().toUpperCase();
    if (!['SCHEDULED', 'IN_TRANSIT', 'DELIVERED', 'FAILED'].includes(cleanDelStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid delivery status' });
    }

    await pool.query(
      `UPDATE deliveries
       SET status = ?,
           driver_name = COALESCE(NULLIF(?, ''), driver_name),
           vehicle_number = COALESCE(NULLIF(?, ''), vehicle_number),
           driver_phone = COALESCE(NULLIF(?, ''), driver_phone)
       WHERE delivery_id = ?`,
      [cleanDelStatus, driver_name || '', vehicle_number || '', driver_phone || '', deliveryId]
    );

    const [delRows] = await pool.query('SELECT order_id, driver_name, vehicle_number FROM deliveries WHERE delivery_id = ? LIMIT 1', [deliveryId]);
    if (delRows.length > 0 && delRows[0].order_id) {
      const orderId = delRows[0].order_id;
      let orderStatus = null;
      let fulfilment = null;
      if (cleanDelStatus === 'IN_TRANSIT') {
        orderStatus = 'SHIPPED';
        fulfilment = 'Dispatched';
      } else if (cleanDelStatus === 'DELIVERED') {
        orderStatus = 'DELIVERED';
        fulfilment = 'Delivered';
      } else if (cleanDelStatus === 'FAILED') {
        orderStatus = 'CANCELLED';
        fulfilment = 'Cancelled';
      }

      if (orderStatus) {
        await pool.query('UPDATE orders SET status = ?, fulfilment_status = ? WHERE order_id = ?', [orderStatus, fulfilment, orderId]);
        if (orderStatus === 'DELIVERED') {
          try {
            await pool.query("UPDATE orders SET payment_status = 'PAID' WHERE order_id = ?", [orderId]);
            await pool.query("UPDATE invoices SET status = 'PAID' WHERE order_id = ?", [orderId]);
          } catch (_) { }
        }

        if (orderStatus === 'SHIPPED' || orderStatus === 'DELIVERED') {
          try {
            const [custRows] = await pool.query('SELECT customer_id, order_code FROM orders WHERE order_id = ? LIMIT 1', [orderId]);
            if (custRows.length > 0 && custRows[0].customer_id) {
              const code = custRows[0].order_code || `#${orderId}`;
              const title = orderStatus === 'SHIPPED' ? 'Order Dispatched' : 'Order Delivered';
              const msg = orderStatus === 'SHIPPED'
                ? `Your order #${code} is out for delivery with ${delRows[0].driver_name || 'our delivery van'} (${delRows[0].vehicle_number || 'WP PB-04'}).`
                : `Your order #${code} has been delivered! You can now rate & review your flowers.`;
              try {
                await pool.query(
                  `INSERT INTO notifications (order_id, user_id, role, title, message, type, status, is_read)
                   VALUES (?, ?, 'CUSTOMER', ?, ?, 'ORDER_STATUS', 'UNREAD', 0)`,
                  [orderId, custRows[0].customer_id, title, msg]
                );
              } catch (_) {
                await pool.query(
                  `INSERT INTO notifications (order_id, user_id, message, status) VALUES (?, ?, ?, 'UNREAD')`,
                  [orderId, custRows[0].customer_id, msg]
                );
              }
            }
          } catch (_) { }
        }

        // Notify involved Suppliers when Officer marks order DELIVERED
        if (orderStatus === 'DELIVERED') {
          try {
            const [ordInfo] = await pool.query('SELECT order_code FROM orders WHERE order_id = ? LIMIT 1', [orderId]);
            const code = (ordInfo[0] && ordInfo[0].order_code) || `#${orderId}`;
            const [supRows] = await pool.query(
              `SELECT DISTINCT COALESCE(f.supplier_id, sf.supplier_id, sf.supplier_user_id) AS supplier_id
               FROM order_items oi
               JOIN flowers f ON oi.flower_id = f.flower_id
               LEFT JOIN supplier_flowers sf ON f.flower_id = sf.flower_id
               WHERE oi.order_id = ?`,
              [orderId]
            );
            for (const sr of supRows) {
              const sid = Number(sr.supplier_id);
              if (!sid || sid <= 0) continue;
              const supMsg = `Order ${code} has been delivered to the customer! Payout is ready for settlement.`;
              try {
                await pool.query(
                  `INSERT INTO notifications (order_id, user_id, role, title, message, type, status, is_read)
                   VALUES (?, ?, 'SUPPLIER', 'Order Delivered', ?, 'PAYMENT', 'UNREAD', 0)`,
                  [orderId, sid, supMsg]
                );
              } catch (_) { }
            }
          } catch (_) { }
        }
      }
    }

    return res.json({ success: true, message: 'Delivery status updated', delivery_id: deliveryId, status: cleanDelStatus });
  } catch (error) {
    console.error('Update Delivery Status Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update delivery status', error: error.message });
  }
});

// List suppliers for Business Officer / Admin web portal
app.get('/api/suppliers', async (req, res) => {
  try {
    try { await pool.query('ALTER TABLE suppliers ADD COLUMN reg_payment_ref VARCHAR(120) DEFAULT NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE suppliers ADD COLUMN reg_payment_amount DECIMAL(10,2) DEFAULT NULL'); } catch (_) { }
    try { await pool.query('ALTER TABLE suppliers ADD COLUMN reg_payment_date DATETIME DEFAULT NULL'); } catch (_) { }

    const [rows] = await pool.query(`
      SELECT
        s.supplier_id,
        s.supplier_code,
        COALESCE(NULLIF(TRIM(s.supplier_name), ''), u.name, 'Partner Farm') AS supplier_name,
        u.name AS owner_name,
        u.email,
        COALESCE(s.contact_number, u.phone, '') AS contact_number,
        COALESCE(s.city, 'Sri Lanka') AS city,
        COALESCE(s.address, '') AS address,
        COALESCE(s.monthly_capacity, 15000) AS monthly_capacity,
        COALESCE(s.is_approved, 0) AS is_approved,
        u.status AS user_status,
        s.reg_payment_ref,
        s.reg_payment_amount,
        s.reg_payment_date,
        s.registered_date,
        COALESCE(sf_agg.declared_stems, 0) AS declared_stems,
        COALESCE(comb_agg.total_varieties, sf_agg.flower_variety_count, fl_agg.flower_count, 0) AS flower_variety_count,
        COALESCE(comb_agg.total_varieties, fl_agg.flower_count, sf_agg.flower_variety_count, 0) AS flower_count
      FROM suppliers s
      JOIN users u ON s.supplier_id = u.user_id
      LEFT JOIN (
        SELECT supplier_id, COUNT(*) AS flower_count
        FROM flowers
        WHERE UPPER(COALESCE(approval_status, 'APPROVED')) = 'APPROVED'
        GROUP BY supplier_id
      ) fl_agg ON fl_agg.supplier_id = s.supplier_id
      LEFT JOIN (
        SELECT supplier_user_id,
               SUM(supply_capacity) AS declared_stems,
               COUNT(DISTINCT flower_id) AS flower_variety_count
        FROM supplier_flowers
        GROUP BY supplier_user_id
      ) sf_agg ON sf_agg.supplier_user_id = s.supplier_id
      LEFT JOIN (
        SELECT sid, COUNT(DISTINCT flower_id) AS total_varieties
        FROM (
          SELECT supplier_id AS sid, flower_id
          FROM flowers
          WHERE supplier_id IS NOT NULL AND UPPER(COALESCE(approval_status, 'APPROVED')) = 'APPROVED'
          UNION
          SELECT COALESCE(supplier_user_id, supplier_id) AS sid, flower_id
          FROM supplier_flowers
          WHERE COALESCE(supplier_user_id, supplier_id) IS NOT NULL
        ) sup_union
        GROUP BY sid
      ) comb_agg ON comb_agg.sid = s.supplier_id
      WHERE UPPER(u.role) = 'SUPPLIER'
      ORDER BY s.supplier_id DESC
    `);
    return res.json({ success: true, count: rows.length, data: rows, suppliers: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Approve or Decline Supplier Registration (after verifying registration payment ref)
app.patch('/api/suppliers/:supplierId/approval', async (req, res) => {
  const sid = parseInt(req.params.supplierId, 10);
  const { action } = req.body || {};
  const cleanAction = String(action || '').trim().toUpperCase();

  if (isNaN(sid) || sid <= 0 || !['APPROVE', 'DECLINE'].includes(cleanAction)) {
    return res.status(400).json({ success: false, message: 'Valid supplierId and action (APPROVE or DECLINE) are required' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT s.supplier_id, s.supplier_name, s.reg_payment_ref FROM suppliers s WHERE s.supplier_id = ? LIMIT 1',
      [sid]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    if (cleanAction === 'APPROVE') {
      await pool.query('UPDATE suppliers SET is_approved = 1 WHERE supplier_id = ?', [sid]);
      await pool.query("UPDATE users SET status = 'ACTIVE' WHERE user_id = ?", [sid]);

      const msg = `Your supplier registration (${rows[0].supplier_name}) has been approved! You can now log in to Petalio Blossom.`;
      try {
        await pool.query(
          "INSERT INTO notifications (user_id, role, title, message, type, status, is_read) VALUES (?, 'SUPPLIER', 'Account Approved', ?, 'APPROVAL', 'UNREAD', 0)",
          [sid, msg]
        );
      } catch (_) {
        try {
          await pool.query("INSERT INTO notifications (user_id, message, status) VALUES (?, ?, 'UNREAD')", [sid, msg]);
        } catch (__) { }
      }

      return res.json({ success: true, message: 'Supplier approved and activated', supplier_id: sid, is_approved: 1, user_status: 'ACTIVE' });
    } else {
      await pool.query('UPDATE suppliers SET is_approved = 0 WHERE supplier_id = ?', [sid]);
      await pool.query("UPDATE users SET status = 'REJECTED' WHERE user_id = ?", [sid]);

      return res.json({ success: true, message: 'Supplier registration declined', supplier_id: sid, is_approved: 0, user_status: 'REJECTED' });
    }
  } catch (error) {
    console.error('Supplier Approval Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update supplier approval', error: error.message });
  }
});

// Record Business Officer payout to a Supplier for a Customer Order (or Place Order)
app.post('/api/supplier-payments', async (req, res) => {
  const { order_id, place_order_id, supplier_id, amount, payment_method, reference_note } = req.body || {};
  const sid = parseInt(supplier_id, 10);
  const oid = order_id ? parseInt(order_id, 10) : null;
  const poid = place_order_id ? parseInt(place_order_id, 10) : null;
  const payAmount = parseFloat(amount);

  if (isNaN(sid) || sid <= 0) {
    return res.status(400).json({ success: false, message: 'Valid supplier_id is required' });
  }
  if (!Number.isFinite(payAmount) || payAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Valid positive amount is required' });
  }

  const method = String(payment_method || 'BANK_TRANSFER').trim().toUpperCase() === 'CASH'
    ? 'CASH'
    : 'BANK_TRANSFER';

  try {
    if (oid) {
      const [existing] = await pool.query(
        "SELECT supplier_payment_id FROM supplier_payments WHERE order_id = ? AND supplier_id = ? AND UPPER(COALESCE(status, '')) = 'COMPLETED' LIMIT 1",
        [oid, sid]
      );
      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Supplier share for this order is already settled.' });
      }
    }

    const [ins] = await pool.query(
      `INSERT INTO supplier_payments (place_order_id, order_id, supplier_id, amount, payment_method, reference_note, status)
       VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED')`,
      [poid || null, oid || null, sid, payAmount, method, reference_note || null]
    );

    let orderLabel = oid ? `Order #${oid}` : 'Procurement Batch';
    if (oid) {
      const [oRows] = await pool.query('SELECT order_code FROM orders WHERE order_id = ? LIMIT 1', [oid]);
      if (oRows.length > 0 && oRows[0].order_code) {
        orderLabel = `Order #${oRows[0].order_code}`;
      }
    }

    const msg = `Business Officer settled Rs. ${Math.round(payAmount).toLocaleString('en-US')} via ${method === 'CASH' ? 'Cash' : 'Bank Transfer'} for ${orderLabel}.`;
    try {
      await pool.query(
        `INSERT INTO notifications (order_id, user_id, role, title, message, type, status, is_read)
         VALUES (?, ?, 'SUPPLIER', 'Payout Received', ?, 'PAYOUT', 'UNREAD', 0)`,
        [oid || null, sid, msg]
      );
    } catch (_) {
      try {
        await pool.query(
          `INSERT INTO notifications (order_id, user_id, message, status) VALUES (?, ?, ?, 'UNREAD')`,
          [oid || null, sid, msg]
        );
      } catch (__) { }
    }

    return res.status(201).json({
      success: true,
      message: 'Supplier payment recorded successfully!',
      supplier_payment_id: ins.insertId,
      supplier_id: sid,
      order_id: oid,
      amount: payAmount,
      payment_method: method,
      status: 'COMPLETED'
    });
  } catch (error) {
    console.error('Supplier Payment Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to record supplier payment', error: error.message });
  }
});

// ============================================================
// ADMIN PORTAL ENDPOINTS (Users, Staff, Customers, Reviews)
// ============================================================

// List all users with role/status filters and profile details
app.get('/api/users', async (req, res) => {
  try {
    const { role, status } = req.query;
    const conditions = [];
    const params = [];

    if (role && role !== 'ALL') {
      conditions.push('UPPER(u.role) = ?');
      params.push(String(role).trim().toUpperCase());
    }
    if (status && status !== 'ALL') {
      conditions.push('UPPER(u.status) = ?');
      params.push(String(status).trim().toUpperCase());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT
        u.user_id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.status,
        COALESCE(u.redeemed_points, 0) AS redeemed_points,
        COALESCE(u.bonus_wallet, 0) AS bonus_wallet,
        u.created_at,
        bo.contact_number AS officer_contact,
        bo.assigned_date,
        s.supplier_name,
        s.city AS supplier_city,
        s.is_approved,
        c.customer_name,
        c.city AS customer_city
      FROM users u
      LEFT JOIN business_officers bo ON bo.officer_id = u.user_id
      LEFT JOIN suppliers s ON s.supplier_id = u.user_id
      LEFT JOIN customers c ON c.customer_id = u.user_id
      ${whereClause}
      ORDER BY u.created_at DESC, u.user_id DESC`,
      params
    );

    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Users Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch users', error: error.message });
  }
});

// Create Admin user (Business Officer is single-seat and does not register here)
app.post('/api/users', async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body || {};
    const cleanRole = String(role || 'ADMIN').trim().toUpperCase();

    if (cleanRole === 'BUSINESS_OFFICER') {
      const [existingBo] = await pool.query("SELECT user_id FROM users WHERE role = 'BUSINESS_OFFICER' LIMIT 1");
      if (existingBo.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Only one Business Officer is allowed in the system.'
        });
      }
    }

    if (!['ADMIN'].includes(cleanRole)) {
      return res.status(400).json({
        success: false,
        message: 'Only ADMIN accounts can be created from the Admin portal.'
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const [dup] = await pool.query('SELECT user_id FROM users WHERE email = ? LIMIT 1', [String(email).trim()]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [ins] = await pool.query(
      `INSERT INTO users (name, email, password_hash, phone, role, status)
       VALUES (?, ?, ?, ?, 'ADMIN', 'ACTIVE')`,
      [String(name).trim(), String(email).trim(), passwordHash, phone ? String(phone).trim() : null]
    );

    return res.status(201).json({
      success: true,
      message: 'Admin account created successfully.',
      data: {
        user_id: ins.insertId,
        name: String(name).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : null,
        role: 'ADMIN',
        status: 'ACTIVE'
      }
    });
  } catch (error) {
    console.error('Create User Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create user', error: error.message });
  }
});

// Update user status (ACTIVE, PENDING, REJECTED)
app.patch('/api/users/:id/status', async (req, res) => {
  const uid = parseInt(req.params.id, 10);
  const cleanStatus = String(req.body?.status || '').trim().toUpperCase();
  const validStatuses = ['ACTIVE', 'PENDING', 'REJECTED'];

  if (isNaN(uid) || uid <= 0 || !validStatuses.includes(cleanStatus)) {
    return res.status(400).json({ success: false, message: 'Valid user id and status (ACTIVE, PENDING, REJECTED) are required.' });
  }

  try {
    const [rows] = await pool.query('SELECT user_id, role, status FROM users WHERE user_id = ? LIMIT 1', [uid]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await pool.query('UPDATE users SET status = ? WHERE user_id = ?', [cleanStatus, uid]);

    if (String(rows[0].role).toUpperCase() === 'SUPPLIER') {
      await pool.query('UPDATE suppliers SET is_approved = ? WHERE supplier_id = ?', [cleanStatus === 'ACTIVE' ? 1 : 0, uid]);
    }

    return res.json({ success: true, message: `User status updated to ${cleanStatus}.`, user_id: uid, status: cleanStatus });
  } catch (error) {
    console.error('Update User Status Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update user status', error: error.message });
  }
});

// Delete user
app.delete('/api/users/:id', async (req, res) => {
  const uid = parseInt(req.params.id, 10);
  if (isNaN(uid) || uid <= 0) {
    return res.status(400).json({ success: false, message: 'Valid user id is required.' });
  }

  try {
    const [rows] = await pool.query('SELECT user_id, role FROM users WHERE user_id = ? LIMIT 1', [uid]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (String(rows[0].role).toUpperCase() === 'BUSINESS_OFFICER') {
      return res.status(400).json({ success: false, message: 'The sole Business Officer account cannot be deleted.' });
    }

    await pool.query('DELETE FROM users WHERE user_id = ?', [uid]);
    return res.json({ success: true, message: 'User deleted successfully.', user_id: uid });
  } catch (error) {
    console.error('Delete User Error:', error);
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete this user because they have linked orders, invoices, or deliveries. Set status to REJECTED instead.'
      });
    }
    return res.status(500).json({ success: false, message: 'Failed to delete user', error: error.message });
  }
});

// List all customers registered via mobile app with loyalty & order summary
app.get('/api/customers', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        u.user_id AS customer_id,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name) AS customer_name,
        u.name AS account_name,
        u.email,
        COALESCE(c.contact_number, u.phone, '') AS contact_number,
        COALESCE(c.address, '') AS address,
        COALESCE(c.city, 'Colombo') AS city,
        GREATEST(COALESCE(c.redeemed_points, 0), COALESCE(u.redeemed_points, 0)) AS redeemed_points,
        GREATEST(COALESCE(c.bonus_wallet, 0), COALESCE(u.bonus_wallet, 0)) AS bonus_wallet,
        COALESCE(c.registered_date, u.created_at) AS registered_date,
        u.status,
        COALESCE(ord_agg.total_orders, 0) AS total_orders,
        COALESCE(ord_agg.total_spent, 0) AS total_spent,
        COALESCE(rev_agg.review_count, 0) AS review_count,
        rev_agg.avg_rating
      FROM users u
      LEFT JOIN customers c ON c.customer_id = u.user_id
      LEFT JOIN (
        SELECT
          o.customer_id,
          COUNT(DISTINCT o.order_id) AS total_orders,
          COALESCE(SUM(inv.total_amount), 0) AS total_spent
        FROM orders o
        LEFT JOIN invoices inv ON inv.order_id = o.order_id
        GROUP BY o.customer_id
      ) ord_agg ON ord_agg.customer_id = u.user_id
      LEFT JOIN (
        SELECT
          COALESCE(r.customer_id, o.customer_id) AS cust_id,
          COUNT(*) AS review_count,
          ROUND(AVG(r.rating), 1) AS avg_rating
        FROM rating_reviews r
        LEFT JOIN orders o ON o.order_id = r.order_id
        GROUP BY COALESCE(r.customer_id, o.customer_id)
      ) rev_agg ON rev_agg.cust_id = u.user_id
      WHERE UPPER(u.role) = 'CUSTOMER'
      ORDER BY COALESCE(c.registered_date, u.created_at) DESC, u.user_id DESC
    `);

    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Customers Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch customers', error: error.message });
  }
});

// List all customer ratings & reviews for Admin oversight
app.get('/api/reviews', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        r.review_id,
        r.order_id,
        o.order_code,
        r.flower_id,
        COALESCE(f.name, 'Flower Arrangement') AS flower_name,
        COALESCE(r.customer_id, o.customer_id) AS customer_id,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name, 'Customer') AS customer_name,
        u.email AS customer_email,
        r.rating,
        r.comment,
        r.review_date
      FROM rating_reviews r
      LEFT JOIN orders o ON o.order_id = r.order_id
      LEFT JOIN users u ON u.user_id = COALESCE(r.customer_id, o.customer_id)
      LEFT JOIN customers c ON c.customer_id = u.user_id
      LEFT JOIN flowers f ON f.flower_id = r.flower_id
      ORDER BY r.review_date DESC, r.review_id DESC
    `);

    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Reviews Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch reviews', error: error.message });
  }
});

// Admin Overview & Reports Analytics (100% Real DB)
app.get('/api/admin/overview', async (req, res) => {
  try {
    const [[userStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        SUM(CASE WHEN UPPER(role) IN ('ADMIN', 'BUSINESS_OFFICER') THEN 1 ELSE 0 END) AS staff_count,
        SUM(CASE WHEN UPPER(role) = 'CUSTOMER' THEN 1 ELSE 0 END) AS customer_count,
        SUM(CASE WHEN UPPER(role) = 'SUPPLIER' THEN 1 ELSE 0 END) AS supplier_count,
        SUM(CASE WHEN UPPER(status) = 'ACTIVE' THEN 1 ELSE 0 END) AS active_users
      FROM users
    `);

    const [[supplierStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_suppliers,
        SUM(CASE WHEN is_approved = 1 THEN 1 ELSE 0 END) AS approved_suppliers,
        SUM(CASE WHEN COALESCE(is_approved, 0) = 0 THEN 1 ELSE 0 END) AS pending_suppliers
      FROM suppliers
    `);

    const [[orderStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_orders,
        SUM(CASE WHEN UPPER(status) = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_orders,
        SUM(CASE WHEN UPPER(status) = 'PENDING' THEN 1 ELSE 0 END) AS pending_orders
      FROM orders
    `);

    const [[financeStats]] = await pool.query(`
      SELECT
        COALESCE((SELECT SUM(total_amount) FROM invoices WHERE UPPER(status) != 'CANCELLED'), 0) AS total_invoiced,
        COALESCE((SELECT SUM(total_amount) FROM invoices WHERE UPPER(status) = 'PAID'), 0) AS total_paid_revenue,
        COALESCE((SELECT SUM(amount) FROM expenses), 0) AS total_expenses,
        COALESCE((SELECT SUM(amount) FROM supplier_payments WHERE UPPER(COALESCE(status, 'COMPLETED')) = 'COMPLETED'), 0) AS total_supplier_payouts
    `);

    const [[reviewStats]] = await pool.query(`
      SELECT COUNT(*) AS review_count, ROUND(AVG(rating), 1) AS avg_rating FROM rating_reviews
    `);

    const [monthlySeries] = await pool.query(`
      SELECT
        DATE_FORMAT(o.order_date, '%Y-%m') AS ym,
        DATE_FORMAT(o.order_date, '%b %Y') AS month_label,
        COUNT(DISTINCT o.order_id) AS orders,
        ROUND(COALESCE(SUM(inv.total_amount), 0), 2) AS revenue
      FROM orders o
      LEFT JOIN invoices inv ON inv.order_id = o.order_id AND UPPER(inv.status) != 'CANCELLED'
      GROUP BY DATE_FORMAT(o.order_date, '%Y-%m'), DATE_FORMAT(o.order_date, '%b %Y')
      ORDER BY ym ASC
      LIMIT 12
    `);

    const [pendingSuppliers] = await pool.query(`
      SELECT
        s.supplier_id,
        s.supplier_code,
        s.supplier_name,
        u.name AS owner_name,
        s.city,
        s.monthly_capacity,
        s.reg_payment_ref,
        s.reg_payment_amount,
        s.registered_date
      FROM suppliers s
      JOIN users u ON u.user_id = s.supplier_id
      WHERE COALESCE(s.is_approved, 0) = 0 AND UPPER(u.status) != 'REJECTED'
      ORDER BY s.registered_date DESC
      LIMIT 6
    `);

    const [topSuppliers] = await pool.query(`
      SELECT
        s.supplier_id,
        s.supplier_name,
        s.city,
        s.monthly_capacity,
        s.is_approved,
        COALESCE(sp.total_paid, 0) AS total_payout,
        COALESCE(sf.variety_count, 0) AS variety_count
      FROM suppliers s
      LEFT JOIN (
        SELECT supplier_id, SUM(amount) AS total_paid
        FROM supplier_payments
        GROUP BY supplier_id
      ) sp ON sp.supplier_id = s.supplier_id
      LEFT JOIN (
        SELECT supplier_user_id, COUNT(DISTINCT flower_id) AS variety_count
        FROM supplier_flowers
        GROUP BY supplier_user_id
      ) sf ON sf.supplier_user_id = s.supplier_id
      ORDER BY s.is_approved DESC, s.monthly_capacity DESC
      LIMIT 10
    `);

    const [recentOrders] = await pool.query(`
      SELECT
        o.order_id,
        o.order_code,
        o.status,
        o.order_date,
        COALESCE(NULLIF(TRIM(c.customer_name), ''), u.name, 'Customer') AS customer_name,
        COALESCE(inv.total_amount, 0) AS total_amount
      FROM orders o
      LEFT JOIN users u ON u.user_id = o.customer_id
      LEFT JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN invoices inv ON inv.order_id = o.order_id
      ORDER BY o.order_date DESC
      LIMIT 8
    `);

    return res.json({
      success: true,
      data: {
        users: userStats,
        suppliers: supplierStats,
        orders: orderStats,
        finance: financeStats,
        reviews: reviewStats,
        monthlySeries,
        pendingSuppliers,
        topSuppliers,
        recentOrders
      }
    });
  } catch (error) {
    console.error('Admin Overview Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load admin overview', error: error.message });
  }
});

// ============================================================
// ML DEMAND FORECASTING ENDPOINTS (Business Officer <-> Flask ML <-> Supplier)
// ============================================================
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:5002';

// Run live ML prediction via Python Flask service (single or full flower catalogue)
app.post('/api/forecasts/predict', async (req, res) => {
  const {
    flower_type = 'Rose',
    flower_variety = 'Standard',
    flower_color = 'White',
    season_event = 'Normal',
    price_per_unit = 300,
    date,
    horizon = 7,
    include_all_flowers = true
  } = req.body || {};

  const targetDate = date || new Date().toISOString().slice(0, 10);

  try {
    const mlRes = await axios.post(`${ML_SERVICE_URL}/api/predict`, {
      flower_type,
      flower_variety,
      flower_color,
      season_event,
      price_per_unit: Number(price_per_unit) || 300,
      date: targetDate,
      horizon: Number(horizon) || 7
    }, { timeout: 10000 });

    let items = [];
    if (include_all_flowers) {
      const [flowers] = await pool.query(`
        SELECT
          f.flower_id,
          f.name,
          f.category,
          f.color,
          f.unit_price,
          f.supplier_id,
          COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0) AS current_stock,
          COALESCE(NULLIF(sf_sup.all_suppliers, ''), s.supplier_name, u.name, 'Partner Farm') AS supplier_name
        FROM flowers f
        LEFT JOIN (
          SELECT flower_id, MAX(stock_quantity) AS stock_quantity
          FROM inventory
          GROUP BY flower_id
        ) inv ON inv.flower_id = f.flower_id
        LEFT JOIN (
          SELECT
            sf.flower_id,
            GROUP_CONCAT(DISTINCT COALESCE(NULLIF(TRIM(s2.supplier_name), ''), u2.name) ORDER BY sf.supplier_flower_id ASC SEPARATOR ', ') AS all_suppliers
          FROM supplier_flowers sf
          LEFT JOIN suppliers s2 ON s2.supplier_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
          LEFT JOIN users u2 ON u2.user_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
          GROUP BY sf.flower_id
        ) sf_sup ON sf_sup.flower_id = f.flower_id
        LEFT JOIN suppliers s ON s.supplier_id = f.supplier_id
        LEFT JOIN users u ON u.user_id = f.supplier_id
        ORDER BY f.flower_id ASC
      `);

      const batchPayload = flowers.map((fl) => ({
        flower_id: fl.flower_id,
        flower_type: fl.name || fl.category || 'Rose',
        flower_variety: fl.category || 'Standard',
        flower_color: fl.color || 'White',
        price_per_unit: Number(fl.unit_price) || 300
      }));

      let predById = new Map();
      try {
        const batchRes = await axios.post(`${ML_SERVICE_URL}/api/predict-batch`, {
          season_event,
          date: targetDate,
          horizon: Number(horizon) || 7,
          flowers: batchPayload
        }, { timeout: 20000 });
        for (const r of (batchRes.data?.results || [])) {
          predById.set(Number(r.flower_id), r);
        }
      } catch (batchErr) {
        console.error('ML Batch Predict fallback:', batchErr.message);
      }

      items = flowers.map((fl) => {
        const pred = predById.get(Number(fl.flower_id));
        const currentStock = Number(fl.current_stock || 0);
        const predictedDemand = pred ? Number(pred.predicted_demand_quantity || 0) : currentStock;
        const recommendedStock = pred ? Number(pred.recommended_stock || Math.round(predictedDemand * 1.15)) : currentStock;
        const deficit = pred ? Math.max(0, recommendedStock - currentStock) : 0;

        return {
          flower_id: fl.flower_id,
          name: fl.name,
          category: fl.category || 'Cut Flower',
          color: fl.color || 'Mixed',
          unit_price: Number(fl.unit_price || 0),
          current_stock: currentStock,
          predicted_demand: predictedDemand,
          recommended_stock: recommendedStock,
          deficit,
          has_deficit: deficit > 0,
          supplier_id: fl.supplier_id,
          supplier_name: fl.supplier_name,
          growth_rate: pred?.growthRate || mlRes.data?.growthRate || '',
          accuracy: pred?.accuracy || mlRes.data?.accuracy || 'N/A',
          normalized_flower: pred?.normalized_flower || fl.name,
          is_cold_start: Boolean(pred?.is_cold_start),
          prediction_source: pred?.prediction_source || 'trained_model',
          forecastBreakdown: pred?.forecastBreakdown || []
        };
      });
    }

    return res.json({
      success: true,
      data: mlRes.data,
      items
    });
  } catch (error) {
    console.error('ML Predict Proxy Error:', error.message);
    return res.status(503).json({
      success: false,
      message: 'ML Forecasting Service is unreachable on port 5002. Please ensure ml_service/app.py is running.',
      error: error.message
    });
  }
});

// Get saved forecasts from MySQL demand_forecasts table
app.get('/api/forecasts', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        df.forecast_id,
        df.flower_id,
        df.season_event,
        df.predicted_demand,
        df.unit_price,
        df.forecast_date,
        df.created_at,
        f.name AS flower_name,
        f.category,
        f.color,
        COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0) AS current_stock,
        COALESCE(NULLIF(sf_sup.all_suppliers, ''), s.supplier_name, u.name, 'Partner Farm') AS supplier_name
      FROM demand_forecasts df
      JOIN flowers f ON f.flower_id = df.flower_id
      LEFT JOIN (
        SELECT flower_id, MAX(stock_quantity) AS stock_quantity
        FROM inventory
        GROUP BY flower_id
      ) inv ON inv.flower_id = f.flower_id
      LEFT JOIN (
        SELECT
          sf.flower_id,
          GROUP_CONCAT(DISTINCT COALESCE(NULLIF(TRIM(s2.supplier_name), ''), u2.name) ORDER BY sf.supplier_flower_id ASC SEPARATOR ', ') AS all_suppliers
        FROM supplier_flowers sf
        LEFT JOIN suppliers s2 ON s2.supplier_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        LEFT JOIN users u2 ON u2.user_id = COALESCE(sf.supplier_id, sf.supplier_user_id)
        GROUP BY sf.flower_id
      ) sf_sup ON sf_sup.flower_id = f.flower_id
      LEFT JOIN suppliers s ON s.supplier_id = f.supplier_id
      LEFT JOIN users u ON u.user_id = f.supplier_id
      ORDER BY df.forecast_date DESC, df.forecast_id DESC
    `);

    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Forecasts Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load saved forecasts', error: error.message });
  }
});

// Save & publish ML forecasts to MySQL demand_forecasts (and notify suppliers of shortfalls)
app.post('/api/forecasts/save', async (req, res) => {
  const { season_event = 'Normal', items, flower_id, predicted_demand, unit_price, forecast_date } = req.body || {};

  const rowsToSave = Array.isArray(items) && items.length > 0
    ? items
    : (flower_id ? [{ flower_id, season_event, predicted_demand, unit_price, forecast_date }] : []);

  if (rowsToSave.length === 0) {
    return res.status(400).json({ success: false, message: 'No forecast items provided to save.' });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  let savedCount = 0;
  const notifiedSuppliers = new Set();

  try {
    for (const item of rowsToSave) {
      const fId = parseInt(item.flower_id, 10);
      const predQty = Math.max(1, parseInt(item.predicted_demand, 10) || 1);
      const season = String(item.season_event || season_event || 'Normal').slice(0, 50);
      const price = Number(item.unit_price || 300);
      const fDate = item.forecast_date || todayStr;

      if (isNaN(fId) || fId <= 0) continue;

      const [existing] = await pool.query(
        'SELECT forecast_id FROM demand_forecasts WHERE flower_id = ? AND season_event = ? LIMIT 1',
        [fId, season]
      );

      if (existing.length > 0) {
        await pool.query('DELETE FROM demand_forecasts WHERE forecast_id = ?', [existing[0].forecast_id]);
      }
      await pool.query(
        'INSERT INTO demand_forecasts (flower_id, season_event, predicted_demand, unit_price, forecast_date) VALUES (?, ?, ?, ?, ?)',
        [fId, season, predQty, price, fDate]
      );
      savedCount++;

      // Notify ALL suppliers who supply this flower (from supplier_flowers + owning supplier)
      const recStock = Number(item.recommended_stock || Math.ceil(predQty * 1.15));
      const deficit = Number(item.deficit || 0);
      if (rowsToSave.length === 1 || deficit > 0) {
        const targetSupplierIds = new Set();
        const rawSupId = parseInt(item.supplier_id, 10);
        if (!isNaN(rawSupId) && rawSupId > 0) targetSupplierIds.add(rawSupId);
        try {
          const [sfSups] = await pool.query(
            'SELECT DISTINCT COALESCE(supplier_id, supplier_user_id) AS sid FROM supplier_flowers WHERE flower_id = ?',
            [fId]
          );
          for (const r of sfSups) {
            const s = parseInt(r.sid, 10);
            if (!isNaN(s) && s > 0) targetSupplierIds.add(s);
          }
          const [flSup] = await pool.query('SELECT supplier_id FROM flowers WHERE flower_id = ? LIMIT 1', [fId]);
          if (flSup.length > 0 && flSup[0].supplier_id) {
            const s = parseInt(flSup[0].supplier_id, 10);
            if (!isNaN(s) && s > 0) targetSupplierIds.add(s);
          }
        } catch (_) { }

        const msg = `ML Forecast (${season} | ${fDate}): Your ${item.name || 'Flower'} expected business is ${predQty} stems. Recommended stock: ${recStock} stems (${deficit > 0 ? `${deficit} more stems needed` : 'current stock sufficient'}).`;
        for (const supId of targetSupplierIds) {
          if (notifiedSuppliers.has(`${supId}-${fId}`)) continue;
          notifiedSuppliers.add(`${supId}-${fId}`);
          try {
            const [nIns] = await pool.query(
              "INSERT INTO notifications (flower_id, user_id, role, title, message, type, status, is_read) VALUES (?, ?, 'SUPPLIER', 'ML Demand Alert', ?, 'FORECAST', 'UNREAD', 0)",
              [fId, supId, msg]
            );
            if (nIns && nIns.insertId) {
              await pool.query('UPDATE notifications SET id = ? WHERE notification_id = ?', [nIns.insertId, nIns.insertId]).catch(() => { });
            }
          } catch (_) {
            try {
              await pool.query("INSERT INTO notifications (user_id, message, status) VALUES (?, ?, 'UNREAD')", [supId, msg]);
            } catch (__) { }
          }
        }
      }
    }

    return res.status(201).json({
      success: true,
      message: `Saved ${savedCount} ML forecast(s) to database and notified ${notifiedSuppliers.size} supplier(s).`,
      saved_count: savedCount,
      notified_count: notifiedSuppliers.size
    });
  } catch (error) {
    console.error('Save Forecast Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save forecasts', error: error.message });
  }
});

// ============================================================
// WAREHOUSE INVENTORY ENDPOINTS (Business Officer Dashboard & Inventory)
// ============================================================
app.get('/api/inventory', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COALESCE(inv.inventory_id, f.flower_id) AS inventory_id,
        f.flower_id,
        f.name,
        f.name AS flower_name,
        f.category,
        f.color,
        f.unit_price,
        COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0) AS stock_quantity,
        COALESCE(inv.reorder_level, 50) AS reorder_level,
        inv.last_restocked,
        f.supplier_id,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS supplier_name
      FROM flowers f
      LEFT JOIN (
        SELECT flower_id, MAX(inventory_id) AS inventory_id, MAX(stock_quantity) AS stock_quantity,
               MAX(reorder_level) AS reorder_level, MAX(last_restocked) AS last_restocked
        FROM inventory
        GROUP BY flower_id
      ) inv ON inv.flower_id = f.flower_id
      LEFT JOIN suppliers s ON s.supplier_id = f.supplier_id
      LEFT JOIN users u ON u.user_id = f.supplier_id
      ORDER BY f.flower_id ASC
    `);
    return res.json({ success: true, count: rows.length, inventory: rows, data: rows });
  } catch (error) {
    console.error('Get Inventory Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch inventory', error: error.message });
  }
});

app.put(['/api/inventory/:flowerId', '/api/inventory/:flowerId/update'], async (req, res) => {
  const fId = parseInt(req.params.flowerId, 10);
  const stockQty = Math.max(0, parseInt(req.body?.stock_quantity ?? 0, 10) || 0);
  const reorderLvl = Math.max(1, parseInt(req.body?.reorder_level ?? 50, 10) || 50);

  if (isNaN(fId) || fId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid flowerId is required.' });
  }

  try {
    await pool.query(
      'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE stock_quantity = VALUES(stock_quantity), reorder_level = VALUES(reorder_level), last_restocked = CURRENT_TIMESTAMP',
      [fId, stockQty, reorderLvl]
    );
    await pool.query('UPDATE flowers SET stock_quantity = ?, stock = ? WHERE flower_id = ?', [stockQty, stockQty, fId]);

    return res.json({
      success: true,
      message: 'Inventory updated successfully.',
      flower_id: fId,
      stock_quantity: stockQty,
      reorder_level: reorderLvl
    });
  } catch (error) {
    console.error('Update Inventory Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update inventory', error: error.message });
  }
});

// ============================================================
// ML RETRAINING & AUTOMATED PROCUREMENT ORDER ENDPOINTS
// ============================================================
app.post('/api/forecasts/retrain', async (req, res) => {
  try {
    const [orderRows] = await pool.query(`
      SELECT
        DATE_FORMAT(o.order_date, '%Y-%m-%d') AS order_date,
        f.name AS flower_type,
        COALESCE(f.category, 'Standard') AS flower_variety,
        COALESCE(f.color, 'White') AS flower_color,
        oi.quantity AS quantity,
        COALESCE(oi.price, f.unit_price, 320) AS unit_price
      FROM order_items oi
      JOIN orders o ON o.order_id = oi.order_id
      JOIN flowers f ON f.flower_id = oi.flower_id
      WHERE UPPER(COALESCE(o.status, '')) != 'CANCELLED'
      ORDER BY o.order_date DESC
      LIMIT 2000
    `);

    const mlRes = await axios.post(`${ML_SERVICE_URL}/api/retrain`, {
      records: orderRows
    }, { timeout: 30000 });

    return res.json({
      success: true,
      message: mlRes.data?.message || 'ML model retrained with live database orders.',
      data: mlRes.data
    });
  } catch (error) {
    console.error('ML Retrain Error:', error.message);
    return res.status(502).json({
      success: false,
      message: 'Failed to retrain ML model. Ensure ml_service/app.py is running on port 5002.',
      error: error.message
    });
  }
});

app.post('/api/forecasts/create-purchase-order', async (req, res) => {
  const { flower_id, supplier_id, quantity, unit_price, season_event, flower_name } = req.body || {};
  const fId = parseInt(flower_id, 10);
  const sId = parseInt(supplier_id, 10);
  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const price = Math.max(0, Number(unit_price) || 0);

  if (isNaN(fId) || fId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid flower_id is required.' });
  }
  if (isNaN(sId) || sId <= 0) {
    return res.status(400).json({ success: false, message: 'Valid supplier_id is required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let [invRows] = await conn.query('SELECT inventory_id FROM inventory WHERE flower_id = ? LIMIT 1', [fId]);
    let inventoryId = invRows.length > 0 ? invRows[0].inventory_id : null;
    if (!inventoryId) {
      const [invIns] = await conn.query(
        'INSERT INTO inventory (flower_id, stock_quantity, reorder_level) VALUES (?, 0, 50)',
        [fId]
      );
      inventoryId = invIns.insertId;
    }

    const [poIns] = await conn.query(
      "INSERT INTO place_orders (inventory_id, quantity, unit_price, status) VALUES (?, ?, ?, 'PENDING')",
      [inventoryId, qty, price]
    );
    const placeOrderId = poIns.insertId;

    await conn.query(
      "INSERT INTO supplier_place_orders (supplier_id, place_order_id, status) VALUES (?, ?, 'PENDING')",
      [sId, placeOrderId]
    );

    const msg = `Procurement Purchase Order #PO-${placeOrderId}: Please supply ${qty} stems of ${flower_name || 'Flower #' + fId} for ${season_event || 'Upcoming Demand'}.`;
    try {
      await conn.query(
        "INSERT INTO notifications (user_id, role, title, message, type, status, is_read) VALUES (?, 'SUPPLIER', 'New Procurement Order', ?, 'PROCUREMENT', 'UNREAD', 0)",
        [sId, msg]
      );
    } catch (_) { }

    await conn.commit();
    return res.status(201).json({
      success: true,
      message: `Procurement Order #PO-${placeOrderId} created and dispatched to supplier.`,
      place_order_id: placeOrderId,
      supplier_id: sId,
      flower_id: fId,
      quantity: qty
    });
  } catch (error) {
    await conn.rollback();
    console.error('Create Purchase Order Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create purchase order', error: error.message });
  } finally {
    conn.release();
  }
});

// ============================================================
// BUSINESS OFFICER EXTENDED ENDPOINTS (9 Officer Screens)
// ============================================================
app.get('/api/officer/supplier-capacity', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        sf.id,
        sf.supplier_user_id AS supplier_id,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS supplier_name,
        COALESCE(s.supplier_code, CONCAT('SUP-2026-', LPAD(sf.supplier_user_id, 4, '0'))) AS supplier_code,
        COALESCE(s.farm_location, s.city, 'Nuwara Eliya') AS farm_location,
        COALESCE(s.monthly_capacity, 15000) AS monthly_capacity,
        COALESCE(s.is_approved, 0) AS is_approved,
        sf.flower_id,
        COALESCE(NULLIF(TRIM(sf.flower_name), ''), f.name, 'Cut Flower') AS flower_name,
        COALESCE(f.category, 'Cut Flower') AS category,
        COALESCE(f.color, 'Mixed') AS color,
        sf.supply_capacity,
        COALESCE(f.stock_quantity, f.stock, 0) AS current_warehouse_stock,
        sf.updated_at
      FROM supplier_flowers sf
      LEFT JOIN suppliers s ON s.supplier_id = sf.supplier_user_id
      LEFT JOIN users u ON u.user_id = sf.supplier_user_id
      LEFT JOIN flowers f ON f.flower_id = sf.flower_id
      ORDER BY sf.updated_at DESC, sf.supply_capacity DESC
    `);
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Supplier Capacity Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load supplier capacity', error: error.message });
  }
});

app.get('/api/officer/stock-history', async (req, res) => {
  try {
    const [inbound] = await pool.query(`
      SELECT
        CONCAT('PO-', po.place_order_id) AS ref_code,
        'INBOUND' AS movement_type,
        COALESCE(f.name, 'Flower Batch') AS flower_name,
        COALESCE(f.category, 'Cut Flower') AS category,
        po.quantity AS quantity,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS party_name,
        po.status AS status,
        po.order_date AS movement_date
      FROM place_orders po
      JOIN inventory inv ON inv.inventory_id = po.inventory_id
      JOIN flowers f ON f.flower_id = inv.flower_id
      LEFT JOIN supplier_place_orders spo ON spo.place_order_id = po.place_order_id
      LEFT JOIN suppliers s ON s.supplier_id = spo.supplier_id
      LEFT JOIN users u ON u.user_id = spo.supplier_id
      ORDER BY po.order_date DESC
      LIMIT 100
    `);

    const [outbound] = await pool.query(`
      SELECT
        COALESCE(o.order_code, CONCAT('ORD-', o.order_id)) AS ref_code,
        'OUTBOUND' AS movement_type,
        COALESCE(f.name, 'Flower Batch') AS flower_name,
        COALESCE(f.category, 'Cut Flower') AS category,
        oi.quantity AS quantity,
        COALESCE(c.customer_name, u.name, 'Wholesale Customer') AS party_name,
        o.status AS status,
        o.order_date AS movement_date
      FROM order_items oi
      JOIN orders o ON o.order_id = oi.order_id
      JOIN flowers f ON f.flower_id = oi.flower_id
      LEFT JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN users u ON u.user_id = o.customer_id
      ORDER BY o.order_date DESC
      LIMIT 150
    `);

    const combined = [...inbound, ...outbound].sort(
      (a, b) => new Date(b.movement_date || 0) - new Date(a.movement_date || 0)
    );
    return res.json({ success: true, count: combined.length, data: combined });
  } catch (error) {
    console.error('Stock History Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load stock movement history', error: error.message });
  }
});

app.get('/api/officer/supplier-matching', async (req, res) => {
  try {
    const [flowers] = await pool.query(`
      SELECT
        f.flower_id,
        f.name AS flower_name,
        COALESCE(f.category, 'Cut Flower') AS category,
        COALESCE(f.color, 'Mixed') AS color,
        COALESCE(f.unit_price, 300) AS unit_price,
        COALESCE(f.stock_quantity, inv.stock_quantity, f.stock, 0) AS current_stock,
        COALESCE(inv.reorder_level, 50) AS reorder_level,
        COALESCE(df.predicted_demand, 0) AS predicted_demand
      FROM flowers f
      LEFT JOIN (
        SELECT flower_id, MAX(stock_quantity) AS stock_quantity, MAX(reorder_level) AS reorder_level
        FROM inventory GROUP BY flower_id
      ) inv ON inv.flower_id = f.flower_id
      LEFT JOIN (
        SELECT flower_id, MAX(predicted_demand) AS predicted_demand
        FROM demand_forecasts GROUP BY flower_id
      ) df ON df.flower_id = f.flower_id
      ORDER BY f.flower_id ASC
    `);

    const [suppliers] = await pool.query(`
      SELECT
        sf.supplier_user_id AS supplier_id,
        sf.flower_id,
        sf.supply_capacity,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS supplier_name,
        COALESCE(s.farm_location, s.city, 'Nuwara Eliya') AS farm_location,
        COALESCE(s.is_approved, 0) AS is_approved
      FROM supplier_flowers sf
      LEFT JOIN suppliers s ON s.supplier_id = sf.supplier_user_id
      LEFT JOIN users u ON u.user_id = sf.supplier_user_id
      ORDER BY sf.supply_capacity DESC
    `);

    const [fallbackSuppliers] = await pool.query(`
      SELECT
        s.supplier_id,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS supplier_name,
        COALESCE(s.farm_location, s.city, 'Nuwara Eliya') AS farm_location,
        COALESCE(s.monthly_capacity, 1000) AS supply_capacity,
        COALESCE(s.is_approved, 0) AS is_approved
      FROM suppliers s
      LEFT JOIN users u ON u.user_id = s.supplier_id
      WHERE s.is_approved = 1
      ORDER BY s.monthly_capacity DESC
    `);

    const matched = flowers.map((fl) => {
      const targetNeed = Math.max(Number(fl.predicted_demand || 0), Number(fl.reorder_level || 50));
      const shortage = Math.max(0, targetNeed - Number(fl.current_stock || 0));
      const candidates = suppliers.filter((s) => Number(s.flower_id) === Number(fl.flower_id));
      const best = candidates[0] || fallbackSuppliers[0] || null;
      return {
        ...fl,
        target_need: targetNeed,
        shortage,
        recommended_supplier_id: best ? best.supplier_id : null,
        recommended_supplier_name: best ? best.supplier_name : 'No Approved Supplier',
        farm_location: best ? best.farm_location : '-',
        supplier_capacity: best ? Number(best.supply_capacity || 0) : 0,
        candidates: candidates.length > 0 ? candidates : fallbackSuppliers.slice(0, 3)
      };
    });

    return res.json({ success: true, count: matched.length, data: matched });
  } catch (error) {
    console.error('Supplier Matching Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to run supplier matching', error: error.message });
  }
});

app.get('/api/officer/sales-analytics', async (req, res) => {
  try {
    const [byCategory] = await pool.query(`
      SELECT
        COALESCE(f.category, 'Cut Flower') AS category,
        SUM(oi.quantity) AS stems_sold,
        SUM(oi.quantity * COALESCE(oi.price, f.unit_price, 0)) AS revenue
      FROM order_items oi
      JOIN orders o ON o.order_id = oi.order_id
      JOIN flowers f ON f.flower_id = oi.flower_id
      WHERE UPPER(COALESCE(o.status, '')) != 'CANCELLED'
      GROUP BY COALESCE(f.category, 'Cut Flower')
      ORDER BY revenue DESC
    `);

    const [byMonth] = await pool.query(`
      SELECT
        DATE_FORMAT(o.order_date, '%Y-%m') AS month_key,
        DATE_FORMAT(o.order_date, '%b %Y') AS month_label,
        COUNT(DISTINCT o.order_id) AS order_count,
        COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.order_id
      WHERE UPPER(COALESCE(o.status, '')) != 'CANCELLED'
      GROUP BY DATE_FORMAT(o.order_date, '%Y-%m'), DATE_FORMAT(o.order_date, '%b %Y')
      ORDER BY month_key ASC
      LIMIT 12
    `);

    const [topFlowers] = await pool.query(`
      SELECT
        f.flower_id,
        f.name AS flower_name,
        COALESCE(f.category, 'Cut Flower') AS category,
        SUM(oi.quantity) AS total_qty,
        SUM(oi.quantity * COALESCE(oi.price, f.unit_price, 0)) AS total_revenue
      FROM order_items oi
      JOIN orders o ON o.order_id = oi.order_id
      JOIN flowers f ON f.flower_id = oi.flower_id
      WHERE UPPER(COALESCE(o.status, '')) != 'CANCELLED'
      GROUP BY f.flower_id, f.name, f.category
      ORDER BY total_revenue DESC
      LIMIT 10
    `);

    return res.json({
      success: true,
      data: { byCategory, byMonth, topFlowers }
    });
  } catch (error) {
    console.error('Sales Analytics Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load sales analytics', error: error.message });
  }
});

app.get('/api/expenses', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        e.expense_id,
        e.officer_id,
        COALESCE(u.name, 'Business Officer') AS officer_name,
        e.description,
        e.amount,
        e.expense_date
      FROM expenses e
      LEFT JOIN users u ON u.user_id = e.officer_id
      ORDER BY e.expense_date DESC, e.expense_id DESC
    `);
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Expenses Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch expenses', error: error.message });
  }
});

app.post('/api/expenses', async (req, res) => {
  const { officer_id = 2, description, amount } = req.body || {};
  const cleanDesc = String(description || '').trim();
  const cleanAmt = parseFloat(amount);
  const offId = parseInt(officer_id, 10) || 2;

  if (!cleanDesc) {
    return res.status(400).json({ success: false, message: 'Description is required.' });
  }
  if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) {
    return res.status(400).json({ success: false, message: 'Valid positive amount is required.' });
  }

  try {
    const [ins] = await pool.query(
      'INSERT INTO expenses (officer_id, description, amount) VALUES (?, ?, ?)',
      [offId, cleanDesc, cleanAmt]
    );
    return res.status(201).json({
      success: true,
      message: 'Operational expense recorded.',
      data: { expense_id: ins.insertId, officer_id: offId, description: cleanDesc, amount: cleanAmt }
    });
  } catch (error) {
    console.error('Create Expense Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create expense', error: error.message });
  }
});

app.delete('/api/expenses/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid expense ID.' });
  }
  try {
    await pool.query('DELETE FROM expenses WHERE expense_id = ?', [id]);
    return res.json({ success: true, message: 'Expense deleted.' });
  } catch (error) {
    console.error('Delete Expense Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete expense', error: error.message });
  }
});

app.get('/api/supplier-payments', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        sp.supplier_payment_id,
        sp.place_order_id,
        sp.order_id,
        o.order_code,
        sp.supplier_id,
        COALESCE(s.supplier_name, u.name, 'Partner Farm') AS supplier_name,
        COALESCE(s.supplier_code, CONCAT('SUP-2026-', LPAD(sp.supplier_id, 4, '0'))) AS supplier_code,
        sp.amount,
        sp.payment_method,
        sp.reference_note,
        sp.payment_date,
        sp.status
      FROM supplier_payments sp
      LEFT JOIN suppliers s ON s.supplier_id = sp.supplier_id
      LEFT JOIN users u ON u.user_id = sp.supplier_id
      LEFT JOIN orders o ON o.order_id = sp.order_id
      ORDER BY sp.payment_date DESC, sp.supplier_payment_id DESC
    `);
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Get Supplier Payments Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch supplier payments', error: error.message });
  }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
  }
  try {
    await pool.query(
      "UPDATE notifications SET is_read = 1, status = 'READ' WHERE notification_id = ? OR id = ?",
      [id, id]
    );
    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update notification', error: error.message });
  }
});

app.patch(['/api/notifications/user/:userId/read-all', '/api/notifications/:userId/read-all'], async (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  if (isNaN(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }
  try {
    const resolvedSid = await resolveSupplierIdFlexible(userId).catch(() => null);
    if (resolvedSid && resolvedSid > 0 && resolvedSid !== userId) {
      await pool.query(
        "UPDATE notifications SET is_read = 1, status = 'READ' WHERE user_id IN (?, ?)",
        [userId, resolvedSid]
      );
    } else {
      await pool.query(
        "UPDATE notifications SET is_read = 1, status = 'READ' WHERE user_id = ?",
        [userId]
      );
    }
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to mark notifications as read', error: error.message });
  }
});

// Start Server on all network interfaces (0.0.0.0) so physical Android phone can connect
app.listen(PORT, '0.0.0.0', () => {
  const ifaces = os.networkInterfaces();
  const lanUrls = [];
  for (const name of Object.keys(ifaces)) {
    for (const addr of ifaces[name] || []) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254.')) {
        lanUrls.push(`http://${addr.address}:${PORT} (${name})`);
      }
    }
  }
  console.log(`===================================================`);
  console.log(`🌸 Petalio Blossom REST API Server is running!`);
  console.log(`🌐 Local:   http://localhost:${PORT}`);
  if (lanUrls.length > 0) {
    lanUrls.forEach((u) => console.log(`📱 Android: ${u}`));
  }
  console.log(`===================================================`);
});

