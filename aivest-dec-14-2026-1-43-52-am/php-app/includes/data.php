<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Manila');

const PAYOUT_INTERVAL_SEC = 86400; // 24 hours

function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function money(float $value, bool $showSign = false): string
{
    $sign = '';
    if ($value < 0) {
        $sign = '-';
    } elseif ($showSign && $value > 0) {
        $sign = '+';
    }
    return $sign . '₱' . number_format(abs($value), 0);
}

function get_products(): array
{
    return [
        'plan-tier-1' => [
            'id' => 'plan-tier-1',
            'tierLabel' => 'Plan 1',
            'name' => 'Seed Vault',
            'price' => 200,
            'dailyIncome' => 3,
            'durationDays' => 100,
            'incomeCap' => 300,
        ],
        'plan-tier-2' => [
            'id' => 'plan-tier-2',
            'tierLabel' => 'Plan 2',
            'name' => 'Grove Reserve',
            'price' => 500,
            'dailyIncome' => 7,
            'durationDays' => 100,
            'incomeCap' => 700,
        ],
        'plan-tier-3' => [
            'id' => 'plan-tier-3',
            'tierLabel' => 'Plan 3',
            'name' => 'Canopy Core',
            'price' => 1000,
            'dailyIncome' => 13,
            'durationDays' => 100,
            'incomeCap' => 1300,
        ],
        'plan-tier-4' => [
            'id' => 'plan-tier-4',
            'tierLabel' => 'Plan 4',
            'name' => 'Sovereign Crest',
            'price' => 1500,
            'dailyIncome' => 20,
            'durationDays' => 100,
            'incomeCap' => 2000,
        ],
        'plan-tier-5' => [
            'id' => 'plan-tier-5',
            'tierLabel' => 'Plan 5',
            'name' => 'Timber Crown',
            'price' => 5000,
            'dailyIncome' => 65,
            'durationDays' => 100,
            'incomeCap' => 6500,
        ],
        'plan-tier-6' => [
            'id' => 'plan-tier-6',
            'tierLabel' => 'Plan 6',
            'name' => 'Emerald Summit',
            'price' => 10000,
            'dailyIncome' => 135,
            'durationDays' => 100,
            'incomeCap' => 13500,
        ],
        'plan-tier-7' => [
            'id' => 'plan-tier-7',
            'tierLabel' => 'Plan 7',
            'name' => 'Jade Horizon',
            'price' => 15000,
            'dailyIncome' => 205,
            'durationDays' => 100,
            'incomeCap' => 20500,
        ],
        'plan-tier-8' => [
            'id' => 'plan-tier-8',
            'tierLabel' => 'Plan 8',
            'name' => 'Narra Apex',
            'price' => 20000,
            'dailyIncome' => 280,
            'durationDays' => 100,
            'incomeCap' => 28000,
        ],
    ];
}

function generate_random_invite_code(array $existingCodes): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $maxIdx = strlen($alphabet) - 1;
    for ($attempt = 0; $attempt < 50; $attempt++) {
        $code = '';
        for ($i = 0; $i < 6; $i++) {
            $code .= $alphabet[random_int(0, $maxIdx)];
        }
        if (!in_array($code, $existingCodes, true)) {
            return $code;
        }
    }
    return 'N' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
}

function init_aivest_session(): void
{
    if (!isset($_SESSION['narra_auth_v7'])) {
        $_SESSION['narra_auth_v7'] = true;
        $_SESSION['narra_accounts'] = [
            'USR-OWNER' => [
                'id' => 'USR-OWNER',
                'phone' => '09166855411',
                'passwordHash' => password_hash('Aihsy2005', PASSWORD_DEFAULT),
                'inviteCode' => 'NR8K4M',
                'referredByCode' => '',
                'balance' => 20.0,
                'checkedInToday' => false,
                'lastWithdrawDate' => '',
                'redeemedCodes' => [],
                'ownedProducts' => [],
                'teamMembers' => [],
                'transactions' => [
                    ['id' => 'TX-1001', 'timestamp' => 'Owner Account', 'type' => 'Bonus', 'title' => 'New Account Welcome Bonus', 'amount' => 20, 'status' => 'Completed'],
                ],
                'withdrawalAccount' => null,
            ],
        ];
        $_SESSION['narra_current_user_id'] = null;
    }

    if ($_SESSION['narra_current_user_id'] !== null) {
        $uid = (string)$_SESSION['narra_current_user_id'];
        if (isset($_SESSION['narra_accounts'][$uid])) {
            $_SESSION['aivest'] = &$_SESSION['narra_accounts'][$uid];
            process_due_payouts();
        } else {
            $_SESSION['narra_current_user_id'] = null;
        }
    }
}

function get_current_user_account(): ?array
{
    $uid = $_SESSION['narra_current_user_id'] ?? null;
    if ($uid === null || !isset($_SESSION['narra_accounts'][$uid])) {
        return null;
    }
    return $_SESSION['narra_accounts'][$uid];
}

function process_due_payouts(): void
{
    if (!isset($_SESSION['aivest']) || !is_array($_SESSION['aivest'])) {
        return;
    }
    $now = time();
    $products = get_products();
    foreach ($_SESSION['aivest']['ownedProducts'] as &$owned) {
        if ($owned['daysElapsed'] >= $owned['totalDays']) {
            continue;
        }
        $nextAt = (int)($owned['nextPayoutAt'] ?? ($now + PAYOUT_INTERVAL_SEC));
        if ($now < $nextAt) {
            continue;
        }
        $remaining = (int)$owned['totalDays'] - (int)$owned['daysElapsed'];
        $dueCycles = min($remaining, (int)floor(($now - $nextAt) / PAYOUT_INTERVAL_SEC) + 1);
        if ($dueCycles <= 0) {
            continue;
        }
        $payout = $dueCycles * (float)$owned['dailyIncome'];
        $owned['daysElapsed'] += $dueCycles;
        $owned['earnedSoFar'] += $payout;
        $owned['nextPayoutAt'] = $nextAt + ($dueCycles * PAYOUT_INTERVAL_SEC);
        $_SESSION['aivest']['balance'] += $payout;

        $tierLabel = $products[$owned['productId']]['tierLabel'] ?? 'Plan';
        array_unshift($_SESSION['aivest']['transactions'], [
            'id' => 'TX-' . random_int(4200, 9999),
            'timestamp' => date('M d · g:i A'),
            'type' => 'Income',
            'title' => 'Auto 24h Income · ' . $tierLabel,
            'amount' => $payout,
            'status' => 'Completed',
        ]);
    }
    unset($owned);
}

function set_flash(string $message, bool $isError = false): void
{
    $_SESSION['aivest_flash'] = ['message' => $message, 'isError' => $isError];
}

function pop_flash(): ?array
{
    if (!isset($_SESSION['aivest_flash'])) {
        return null;
    }
    $flash = $_SESSION['aivest_flash'];
    unset($_SESSION['aivest_flash']);
    return $flash;
}
