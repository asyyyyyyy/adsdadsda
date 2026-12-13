<?php
declare(strict_types=1);

session_start();

require_once __DIR__ . '/includes/data.php';

init_aivest_session();

$inviteParam = strtoupper(trim((string)($_GET['i'] ?? $_GET['invite'] ?? '')));
$currentUser = get_current_user_account();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'register') {
        $phone = trim((string)($_POST['phone'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        $confirm = (string)($_POST['confirm_password'] ?? '');
        $refCode = strtoupper(trim((string)($_POST['invite_code'] ?? '')));

        if (strlen($phone) < 7) {
            set_flash('Enter a valid mobile number.', true);
            header('Location: index.php?page=register' . ($refCode !== '' ? '&invite=' . urlencode($refCode) : ''));
            exit;
        }
        if (strlen($password) < 6) {
            set_flash('Password must be at least 6 characters.', true);
            header('Location: index.php?page=register' . ($refCode !== '' ? '&invite=' . urlencode($refCode) : ''));
            exit;
        }
        if ($password !== $confirm) {
            set_flash('Passwords do not match.', true);
            header('Location: index.php?page=register' . ($refCode !== '' ? '&invite=' . urlencode($refCode) : ''));
            exit;
        }

        if ($refCode === '') {
            set_flash('Invite code is required to register.', true);
            header('Location: index.php?page=register');
            exit;
        }

        $normalized = preg_replace('/\s+/', '', $phone);
        $existingCodes = [];
        $inviterFound = false;
        foreach ($_SESSION['narra_accounts'] as $acc) {
            $existingCodes[] = $acc['inviteCode'];
            if ($acc['inviteCode'] === $refCode) {
                $inviterFound = true;
            }
            if (preg_replace('/\s+/', '', $acc['phone']) === $normalized) {
                set_flash('This mobile number is already registered. Please log in.', true);
                header('Location: index.php?page=login');
                exit;
            }
        }
        if (!$inviterFound) {
            set_flash('Invalid invite code. Please use a valid invite link.', true);
            header('Location: index.php?page=register');
            exit;
        }

        $newCode = generate_random_invite_code($existingCodes);
        $userId = 'USR-' . strtoupper(bin2hex(random_bytes(3)));
        $_SESSION['narra_accounts'][$userId] = [
            'id' => $userId,
            'phone' => $phone,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'inviteCode' => $newCode,
            'referredByCode' => $refCode,
            'balance' => 20.0,
            'checkedInToday' => false,
            'lastWithdrawDate' => '',
            'redeemedCodes' => [],
            'ownedProducts' => [],
            'teamMembers' => [],
            'transactions' => [
                ['id' => 'TX-1001', 'timestamp' => 'New Account', 'type' => 'Bonus', 'title' => 'New Account Welcome Bonus', 'amount' => 20, 'status' => 'Completed'],
            ],
            'withdrawalAccount' => null,
        ];

        $codeToId = [];
        foreach ($_SESSION['narra_accounts'] as $uid => $acc) {
            $codeToId[$acc['inviteCode']] = $uid;
        }
        $hopCode = $refCode;
        for ($lvl = 1; $lvl <= 3 && $hopCode !== ''; $lvl++) {
            if (!isset($codeToId[$hopCode])) {
                break;
            }
            $uplineId = $codeToId[$hopCode];
            if ($uplineId !== $userId) {
                array_unshift($_SESSION['narra_accounts'][$uplineId]['teamMembers'], [
                    'id' => 'TM-' . random_int(200, 999),
                    'name' => $phone,
                    'level' => $lvl,
                    'joinedAt' => 'Today',
                    'investedAmount' => 0,
                    'commissionEarned' => 0,
                ]);
            }
            $hopCode = (string)($_SESSION['narra_accounts'][$uplineId]['referredByCode'] ?? '');
        }

        $_SESSION['narra_current_user_id'] = $userId;
        $_SESSION['aivest'] = &$_SESSION['narra_accounts'][$userId];
        set_flash('Account registered! You received a ₱20 welcome bonus.');
        header('Location: index.php?page=home');
        exit;
    }

    if ($action === 'login') {
        $phone = preg_replace('/\s+/', '', trim((string)($_POST['phone'] ?? '')));
        $password = (string)($_POST['password'] ?? '');
        foreach ($_SESSION['narra_accounts'] as $uid => $acc) {
            if (preg_replace('/\s+/', '', $acc['phone']) === $phone && password_verify($password, $acc['passwordHash'])) {
                $_SESSION['narra_current_user_id'] = $uid;
                $_SESSION['aivest'] = &$_SESSION['narra_accounts'][$uid];
                if ($uid === 'USR-OWNER') {
                    set_flash('Signed in to Owner Portal.');
                    header('Location: owner.php');
                    exit;
                }
                set_flash('Logged in successfully.');
                header('Location: index.php?page=home');
                exit;
            }
        }
        set_flash('Invalid mobile number or password.', true);
        header('Location: index.php?page=login');
        exit;
    }

    if ($action === 'logout') {
        $_SESSION['narra_current_user_id'] = null;
        unset($_SESSION['aivest']);
        set_flash('You have logged out.');
        header('Location: index.php?page=login');
        exit;
    }

    if (!$currentUser) {
        header('Location: index.php?page=login');
        exit;
    }

    if ($action === 'buy_product') {
        $productId = (string)($_POST['product_id'] ?? '');
        $products = get_products();
        $product = $products[$productId] ?? null;

        if (!$product) {
            set_flash('Product not found.', true);
        } elseif ($_SESSION['aivest']['balance'] < $product['price']) {
            $need = $product['price'] - $_SESSION['aivest']['balance'];
            set_flash('Insufficient balance. Deposit ₱' . number_format((float)$need, 0) . ' more to buy ' . $product['tierLabel'] . '.', true);
        } else {
            $now = time();
            $_SESSION['aivest']['balance'] -= $product['price'];
            array_unshift($_SESSION['aivest']['ownedProducts'], [
                'instanceId' => 'OWN-' . random_int(10000, 99999),
                'productId' => $product['id'],
                'purchasedAt' => date('M d · g:i A', $now),
                'purchasedAtTs' => $now,
                'nextPayoutAt' => $now + PAYOUT_INTERVAL_SEC,
                'daysElapsed' => 0,
                'totalDays' => $product['durationDays'],
                'dailyIncome' => $product['dailyIncome'],
                'earnedSoFar' => 0,
            ]);
            array_unshift($_SESSION['aivest']['transactions'], [
                'id' => 'TX-' . random_int(4200, 9999),
                'timestamp' => date('M d · g:i A', $now),
                'type' => 'Purchase',
                'title' => 'Purchased ' . $product['tierLabel'] . ' · ' . $product['name'],
                'amount' => $product['price'],
                'status' => 'Completed',
            ]);

            $codeToId = [];
            foreach ($_SESSION['narra_accounts'] as $uid => $acc) {
                $codeToId[$acc['inviteCode']] = $uid;
            }
            $rates = [1 => 5, 2 => 2, 3 => 1];
            $hopCode = (string)($_SESSION['aivest']['referredByCode'] ?? '');
            for ($lvl = 1; $lvl <= 3 && $hopCode !== ''; $lvl++) {
                if (!isset($codeToId[$hopCode])) {
                    break;
                }
                $uplineId = $codeToId[$hopCode];
                $comm = round($product['price'] * ($rates[$lvl] / 100));
                $_SESSION['narra_accounts'][$uplineId]['balance'] += $comm;
                array_unshift($_SESSION['narra_accounts'][$uplineId]['transactions'], [
                    'id' => 'TX-' . random_int(4200, 9999),
                    'timestamp' => date('M d · g:i A', $now),
                    'type' => 'Bonus',
                    'title' => 'Level ' . $lvl . ' Commission (' . $_SESSION['aivest']['phone'] . ')',
                    'amount' => $comm,
                    'status' => 'Completed',
                ]);
                $updatedMember = false;
                foreach ($_SESSION['narra_accounts'][$uplineId]['teamMembers'] as &$tm) {
                    if ($tm['name'] === $_SESSION['aivest']['phone']) {
                        $tm['investedAmount'] += $product['price'];
                        $tm['commissionEarned'] += $comm;
                        $updatedMember = true;
                        break;
                    }
                }
                unset($tm);
                if (!$updatedMember) {
                    array_unshift($_SESSION['narra_accounts'][$uplineId]['teamMembers'], [
                        'id' => 'TM-' . random_int(200, 999),
                        'name' => $_SESSION['aivest']['phone'],
                        'level' => $lvl,
                        'joinedAt' => 'Today',
                        'investedAmount' => $product['price'],
                        'commissionEarned' => $comm,
                    ]);
                }
                $hopCode = (string)($_SESSION['narra_accounts'][$uplineId]['referredByCode'] ?? '');
            }

            set_flash($product['tierLabel'] . ' activated! First ₱' . number_format((float)$product['dailyIncome'], 0) . ' auto-collects in 24 hours.');
        }
        header('Location: index.php?page=products');
        exit;
    }

    if ($action === 'deposit') {
        $amount = (float)($_POST['amount'] ?? 0);
        $method = (string)($_POST['method'] ?? 'GCash');
        if ($amount < 200) {
            set_flash('Minimum deposit is ₱200.', true);
        } else {
            $_SESSION['aivest']['balance'] += $amount;
            array_unshift($_SESSION['aivest']['transactions'], [
                'id' => 'TX-' . random_int(4200, 9999),
                'timestamp' => date('M d · g:i A'),
                'type' => 'Deposit',
                'title' => 'Deposit via ' . $method,
                'amount' => $amount,
                'status' => 'Completed',
            ]);
            set_flash('Deposited ₱' . number_format($amount, 0) . ' into your Wallet.');
        }
        header('Location: index.php?page=wallet');
        exit;
    }

    if ($action === 'withdraw') {
        $acct = $_SESSION['aivest']['withdrawalAccount'];
        $amount = (float)($_POST['amount'] ?? 0);
        $todayKey = date('Y-m-d');
        if (count($_SESSION['aivest']['ownedProducts']) === 0) {
            set_flash('Please buy a plan first before withdrawing.', true);
        } elseif (!$acct) {
            set_flash('Please fill up your GCash or Maya withdrawal info first.', true);
        } elseif (($_SESSION['aivest']['lastWithdrawDate'] ?? '') === $todayKey) {
            set_flash('You can only submit one withdrawal per day. Please try again tomorrow.', true);
        } elseif ($amount < 150) {
            set_flash('Minimum withdrawal is ₱150.', true);
        } elseif ($amount > $_SESSION['aivest']['balance']) {
            set_flash('Withdrawal amount exceeds your available balance.', true);
        } else {
            $fee = round($amount * 0.05);
            $net = max(0, $amount - $fee);
            $_SESSION['aivest']['balance'] -= $amount;
            $_SESSION['aivest']['lastWithdrawDate'] = $todayKey;
            array_unshift($_SESSION['aivest']['transactions'], [
                'id' => 'TX-' . random_int(4200, 9999),
                'timestamp' => date('M d · g:i A'),
                'type' => 'Withdraw',
                'title' => 'Withdraw to ' . $acct['provider'] . ' · ' . substr($acct['accountNumber'], -4) . ' (Net ₱' . number_format($net, 0) . ', 5% fee)',
                'amount' => $amount,
                'feeAmount' => $fee,
                'netAmount' => $net,
                'payoutTo' => $acct,
                'status' => 'Processing',
            ]);
            set_flash('Withdrawal submitted (Processing): ₱' . number_format($amount, 0) . ' (₱' . number_format($net, 0) . ' net) to ' . $acct['provider'] . '.');
        }
        header('Location: index.php?page=wallet');
        exit;
    }

    if ($action === 'checkin') {
        if ($_SESSION['aivest']['checkedInToday']) {
            set_flash('You already checked in today.', true);
        } else {
            $_SESSION['aivest']['checkedInToday'] = true;
            $_SESSION['aivest']['balance'] += 2;
            array_unshift($_SESSION['aivest']['transactions'], [
                'id' => 'TX-' . random_int(4200, 9999),
                'timestamp' => date('M d · g:i A'),
                'type' => 'Bonus',
                'title' => 'Daily Check-in Reward',
                'amount' => 2,
                'status' => 'Completed',
            ]);
            set_flash('Daily check-in claimed: +₱2 added!');
        }
        header('Location: index.php?page=wallet');
        exit;
    }

    if ($action === 'gift_code') {
        $code = strtoupper(trim((string)($_POST['code'] ?? '')));
        $codes = ['NARRA20' => 20, 'WELCOME25' => 25, 'BONUS10' => 10];
        if (!isset($codes[$code])) {
            set_flash('Invalid or expired gift code.', true);
        } elseif (in_array($code, $_SESSION['aivest']['redeemedCodes'], true)) {
            set_flash('Code ' . $code . ' already redeemed.', true);
        } else {
            $amt = $codes[$code];
            $_SESSION['aivest']['redeemedCodes'][] = $code;
            $_SESSION['aivest']['balance'] += $amt;
            array_unshift($_SESSION['aivest']['transactions'], [
                'id' => 'TX-' . random_int(4200, 9999),
                'timestamp' => date('M d · g:i A'),
                'type' => 'Bonus',
                'title' => 'Gift Code Redeemed (' . $code . ')',
                'amount' => $amt,
                'status' => 'Completed',
            ]);
            set_flash('Code ' . $code . ' redeemed: +₱' . $amt . ' added!');
        }
        header('Location: index.php?page=wallet');
        exit;
    }

    if ($action === 'save_account') {
        $provider = (string)($_POST['provider'] ?? 'GCash');
        if (!in_array($provider, ['GCash', 'Maya'], true)) {
            $provider = 'GCash';
        }
        $name = trim((string)($_POST['accountName'] ?? ''));
        $number = trim((string)($_POST['accountNumber'] ?? ''));
        if ($name === '' || $number === '') {
            set_flash('Please enter both your account name and number.', true);
        } else {
            $_SESSION['aivest']['withdrawalAccount'] = [
                'provider' => $provider,
                'accountName' => $name,
                'accountNumber' => $number,
            ];
            set_flash('Withdrawal info saved.');
        }
        header('Location: index.php?page=wallet');
        exit;
    }

    if ($action === 'simulate_invite') {
        $name = trim((string)($_POST['friend_name'] ?? 'New Friend'));
        $tierPrice = (float)($_POST['tier_price'] ?? 200);
        $comm = round($tierPrice * 0.05);
        $_SESSION['aivest']['balance'] += $comm;
        array_unshift($_SESSION['aivest']['teamMembers'], [
            'id' => 'TM-' . random_int(200, 999),
            'name' => $name ?: 'New Friend',
            'level' => 1,
            'joinedAt' => 'Today',
            'investedAmount' => $tierPrice,
            'commissionEarned' => $comm,
        ]);
        array_unshift($_SESSION['aivest']['transactions'], [
            'id' => 'TX-' . random_int(4200, 9999),
            'timestamp' => date('M d · g:i A'),
            'type' => 'Bonus',
            'title' => 'Level 1 Commission (' . ($name ?: 'New Friend') . ')',
            'amount' => $comm,
            'status' => 'Completed',
        ]);
        set_flash(($name ?: 'New Friend') . ' joined! Earned +₱' . number_format($comm, 0) . ' commission.');
        header('Location: index.php?page=invites');
        exit;
    }
}

$requestedPage = (string)($_GET['page'] ?? '');
if ($inviteParam !== '' || $requestedPage === 'register') {
    $page = 'register';
} elseif (!$currentUser) {
    $page = 'login';
} else {
    $allowedPages = ['home', 'products', 'invites', 'wallet'];
    $page = in_array($requestedPage, $allowedPages, true) ? $requestedPage : 'home';
}

$flash = pop_flash();

require __DIR__ . '/includes/header.php';
require __DIR__ . '/pages/' . $page . '.php';
require __DIR__ . '/includes/footer.php';
