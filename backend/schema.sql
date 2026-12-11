
-- Smart Metrics Display
-- Database initialization script

CREATE DATABASE IF NOT EXISTS smart_metrics;

USE smart_metrics;

-- Table 1: Business metrics

CREATE TABLE IF NOT EXISTS metrics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    metric_name VARCHAR(100) UNIQUE NOT NULL,
    metric_value DECIMAL(15, 2) NOT NULL,
    unit VARCHAR(20),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_active ENUM('Y', 'N') NOT NULL DEFAULT 'Y'
);

-- Table 2: Authorized users

CREATE TABLE IF NOT EXISTS authorized_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table 3: Email OTP records

CREATE TABLE IF NOT EXISTS email_otps (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample business metrics without overwriting
-- existing metric values

INSERT IGNORE INTO metrics
(metric_name, metric_value, unit)
VALUES
    ('Revenue', 250000, 'INR'),
    ('Customers', 1250, 'Count'),
    ('Orders', 840, 'Count'),
    ('Profit', 65000, 'INR'),
    ('Growth', 12.5, '%');

-- Register authorized users manually.
-- Example:
-- INSERT INTO authorized_users (email, full_name)
-- VALUES ('your_email@gmail.com', 'Your Name');
