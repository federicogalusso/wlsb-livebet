-- WLSB Core Database Initialization Script
-- This script creates all necessary tables for the World Live Soccer Bets system
-- Execute this script after creating the wlsb_core database

USE wlsb_core;

-- ============================================================================
-- IDENTITY PROVIDER TABLES (REQ1 & ADR 05: Local OAuth Server)
-- ============================================================================

-- IdP Users table (stores passwords for local IdP)
CREATE TABLE IF NOT EXISTS idp_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Authorization codes table
CREATE TABLE IF NOT EXISTS idp_authorization_codes (
    code VARCHAR(255) PRIMARY KEY,
    user_id INT NOT NULL,
    client_id VARCHAR(255) NOT NULL,
    redirect_uri TEXT NOT NULL,
    scope TEXT,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES idp_users (id) ON DELETE CASCADE,
    INDEX idx_expires (expires_at),
    INDEX idx_used (used),
    INDEX idx_user_id (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS idp_refresh_tokens (
    token VARCHAR(255) PRIMARY KEY,
    user_id INT NOT NULL,
    client_id VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES idp_users (id) ON DELETE CASCADE,
    INDEX idx_expires (expires_at),
    INDEX idx_revoked (revoked),
    INDEX idx_user_id (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- CORE INTERNAL USERS TABLE (REQ6: Core Staff Authentication)
-- This table stores internal staff (admin, fiscal) for Core service
-- Separate from idp_users which is for Web OAuth users (bettors)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'fiscal') NOT NULL,
    balance DECIMAL(10, 2) DEFAULT 0.00,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_is_active (is_active)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- USER BALANCES TABLE (REQ1 & ADR 05: Only balance, NO user data)
-- User data is stored ONLY in Identity Provider
-- This table only tracks balance for each user_id from IdP
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_balances (
    user_id INT NOT NULL PRIMARY KEY COMMENT 'User ID from Identity Provider',
    balance DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_balance (balance)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- EVENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS events (
    id VARCHAR(100) PRIMARY KEY,
    home_team VARCHAR(255) NOT NULL,
    away_team VARCHAR(255) NOT NULL,
    league VARCHAR(255) NOT NULL,
    status ENUM(
        'upcoming',
        'live',
        'finished',
        'cancelled'
    ) DEFAULT 'upcoming',
    start_time DATETIME NOT NULL,
    home_odds DECIMAL(10, 2) NULL,
    draw_odds DECIMAL(10, 2) NULL,
    away_odds DECIMAL(10, 2) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_start_time (start_time),
    INDEX idx_league (league)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- BETS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS bets (
    id VARCHAR(50) PRIMARY KEY,
    user_id INT NOT NULL COMMENT 'User ID from Identity Provider',
    event_id VARCHAR(100) NOT NULL,
    bet_type ENUM('home', 'draw', 'away') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    odds DECIMAL(10, 2) NOT NULL,
    potential_payout DECIMAL(10, 2) NOT NULL,
    status ENUM(
        'pending',
        'won',
        'lost',
        'cancelled'
    ) DEFAULT 'pending',
    placed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    settled_at TIMESTAMP NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_event_id (event_id),
    INDEX idx_status (status),
    FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- PAYMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    user_id INT NOT NULL COMMENT 'User ID from Identity Provider',
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    method ENUM('credit_card', 'debit_card') NOT NULL,
    status ENUM(
        'pending',
        'completed',
        'failed',
        'cancelled'
    ) DEFAULT 'pending',
    external_transaction_id VARCHAR(255) NULL,
    card_last4 VARCHAR(4) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    failure_reason VARCHAR(500) NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- EVENT CRITERIA TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS event_criteria (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    config JSON NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_type (type),
    INDEX idx_is_active (is_active)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- EVENT RESULTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS event_results (
    event_id VARCHAR(100) PRIMARY KEY,
    home_goals INT NOT NULL,
    away_goals INT NOT NULL,
    result ENUM('home', 'draw', 'away') NOT NULL,
    submitted_by VARCHAR(50) NOT NULL COMMENT 'Core internal user ID (admin, fiscal)',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_submitted_at (submitted_at),
    INDEX idx_submitted_by (submitted_by),
    FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA (REQ1 & ADR 05: Federated Authentication)
-- ============================================================================

-- ============================================================================
-- CORE INTERNAL USERS SEED DATA (REQ6: Core Staff)
-- ============================================================================
-- Create test internal staff users with roles
-- Password for all seed users: "test123" (stored as bcrypt hash)

INSERT INTO
    users (
        id,
        email,
        password,
        name,
        role,
        balance,
        is_active,
        created_at,
        updated_at
    )
VALUES (
        'admin-1',
        'admin@wlsb.com',
        '$2a$10$nxxYtxKmR.MXSw4qb8Cs3u./sQ0s9RCyKHUa2GVT1hII7oj72p05G',
        'Admin User',
        'admin',
        5000.00,
        1,
        NOW(),
        NOW()
    ),
    (
        'fiscal-1',
        'fiscal@wlsb.com',
        '$2a$10$nxxYtxKmR.MXSw4qb8Cs3u./sQ0s9RCyKHUa2GVT1hII7oj72p05G',
        'Fiscal User',
        'fiscal',
        1000.00,
        1,
        NOW(),
        NOW()
    )
ON DUPLICATE KEY UPDATE
    email = email;

-- ============================================================================
-- IDENTITY PROVIDER SEED DATA (Web OAuth Users - Bettors)
-- ============================================================================
-- Create test users in IdP (password: "test123" for all, stored as bcrypt hash)

INSERT INTO
    idp_users (
        email,
        password,
        full_name,
        created_at,
        updated_at
    )
VALUES (
        'fedegalusso@wlsb.com',
        '$2a$10$nxxYtxKmR.MXSw4qb8Cs3u./sQ0s9RCyKHUa2GVT1hII7oj72p05G',
        'Federico Galusso',
        NOW(),
        NOW()
    ),
    (
        'jkalicha@wlsb.com',
        '$2a$10$nxxYtxKmR.MXSw4qb8Cs3u./sQ0s9RCyKHUa2GVT1hII7oj72p05G',
        'Joaquin Kalichman',
        NOW(),
        NOW()
    ),
    (
        'bettor@wlsb.com',
        '$2a$10$nxxYtxKmR.MXSw4qb8Cs3u./sQ0s9RCyKHUa2GVT1hII7oj72p05G',
        'Test Bettor',
        NOW(),
        NOW()
    )
ON DUPLICATE KEY UPDATE
    email = email;

-- Create initial balances for test Web users (user_id from IdP)
INSERT INTO
    user_balances (
        user_id,
        balance,
        created_at,
        updated_at
    )
VALUES (1, 2500.00, NOW(), NOW()),
    (2, 1500.00, NOW(), NOW()),
    (3, 1000.00, NOW(), NOW())
ON DUPLICATE KEY UPDATE
    balance = balance;

-- ============================================================================
-- EVENT CRITERIA SEED DATA
-- ============================================================================
-- INSERT INTO
--     event_criteria (
--         id,
--         name,
--         type,
--         config,
--         is_active,
--         created_at,
--         updated_at
--     )
-- VALUES (
--         'criteria-1',
--         'Top Leagues Filter',
--         'league',
--         '{"allowedLeagues": ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Champions League"], "mode": "whitelist"}',
--         1,
--         NOW(),
--         NOW()
--     ),
--     (
--         'criteria-2',
--         'High Odds Filter',
--         'odds',
--         '{"minOdds": 2.0, "maxOdds": 5.0}',
--         1,
--         NOW(),
--         NOW()
--     ),
--     (
--         'criteria-3',
--         'La Liga Filter',
--         'league',
--         '{"league": "La Liga"}',
--         1,
--         NOW(),
--         NOW()
--     ),
--     (
--         'criteria-4',
--         'Low Risk Bets',
--         'odds',
--         '{"minOdds": 1.2, "maxOdds": 2.0}',
--         1,
--         NOW(),
--         NOW()
--     )
-- ON DUPLICATE KEY UPDATE
--     name = name;

-- ============================================================================
-- SUCCESS MESSAGES
-- ============================================================================
SELECT '✅ Database initialization completed successfully!' as message;

SELECT '🔐 Core Internal Staff Users (REQ6):' as info;

SELECT '   - admin@wlsb.com (password: test123, role: admin, balance: $5000)' as credentials
UNION ALL
SELECT '   - fiscal@wlsb.com (password: test123, role: fiscal, balance: $1000)' as credentials;

SELECT '🌐 IdP Web Users (OAuth Bettors):' as info;

SELECT '   - user1@wlsb.com (password: test123, balance: $2500)' as credentials
UNION ALL
SELECT '   - user2@wlsb.com (password: test123, balance: $1500)' as credentials
UNION ALL
SELECT '   - bettor@wlsb.com (password: test123, balance: $1000)' as credentials;

SELECT '📊 Seed data summary:' as summary;

SELECT CONCAT(
        COUNT(*), ' Core internal staff created'
    ) as detail
FROM users
UNION ALL
SELECT CONCAT(
        COUNT(*), ' IdP Web users created'
    )
FROM idp_users
UNION ALL
SELECT CONCAT(
        COUNT(*), ' user balances initialized'
    )
FROM user_balances
UNION ALL
SELECT CONCAT(COUNT(*), ' events created')
FROM events
UNION ALL
SELECT CONCAT(COUNT(*), ' bets placed')
FROM bets
UNION ALL
SELECT CONCAT(
        COUNT(*), ' event criteria configured'
    )
FROM event_criteria;
