<?php
declare(strict_types=1);

session_start();

require_once __DIR__ . '/includes/data.php';

init_aivest_session();

$isOwner = (($_SESSION['narra_current_user_id'] ?? '') === 'USR-OWNER');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'owner_login') {
        $phone = preg_replace('/\s+/', '', trim((string)($_POST['phone'] ?? '')));
        $password = (string)($_POST['password'] ?? '');
        $owner = $_SESSION['narra_accounts']['USR-OWNER'] ?? null;
        if ($owner && preg_replace('/\s+/', '', $owner['phone']) === $phone && password_verify($password, $owner['passwordHash'])) {
            $_SESSION['narra_current_user_id'] = 'USR-OWNER';
            $_SESSION['aivest'] = &$_SESSION['narra_accounts']['USR-OWNER'];
            set_flash('Signed in to Owner Portal.');
        } else {
            set_flash('Invalid owner mobile number or password.', true);
        }
        header('Location: owner.php');
        exit;
    }

    if ($action === 'owner_logout') {
        $_SESSION['narra_current_user_id'] = null;
        unset($_SESSION['aivest']);
        set_flash('Signed out of Owner Portal.');
        header('Location: owner.php');
        exit;
    }

    if (!$isOwner) {
        set_flash('Owner access required.', true);
        header('Location: owner.php');
        exit;
    }

    if ($action === 'review_withdrawal') {
        $targetUid = (string)($_POST['target_user_id'] ?? '');
        $txId = (string)($_POST['tx_id'] ?? '');
        $decision = (string)($_POST['decision'] ?? '');
        $handled = false;
        if (isset($_SESSION['narra_accounts'][$targetUid])) {
            foreach ($_SESSION['narra_accounts'][$targetUid]['transactions'] as &$tx) {
                if ($tx['id'] === $txId && $tx['type'] === 'Withdraw' && $tx['status'] === 'Processing') {
                    if ($decision === 'approve') {
                        $tx['status'] = 'Completed';
                        set_flash('Withdrawal marked as Completed.');
                    } else {
                        $tx['status'] = 'Rejected';
                        $_SESSION['narra_accounts'][$targetUid]['balance'] += (float)$tx['amount'];
                        $_SESSION['narra_accounts'][$targetUid]['lastWithdrawDate'] = '';
                        set_flash('Withdrawal rejected and refunded to promoter wallet.');
                    }
                    $handled = true;
                    break;
                }
            }
            unset($tx);
        }
        if (!$handled) {
            set_flash('Withdrawal request not found or already reviewed.', true);
        }
        header('Location: owner.php');
        exit;
    }
}

$flash = pop_flash();
$owner = $_SESSION['narra_accounts']['USR-OWNER'];
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$basePath = rtrim(dirname($_SERVER['PHP_SELF'] ?? '/owner.php'), '/\\');
$ownerInviteShort = '/?i=' . $owner['inviteCode'];
$ownerInviteFull = $scheme . '://' . $host . $basePath . $ownerInviteShort;
$giftCodes = ['NARRA20' => 20, 'WELCOME25' => 25, 'BONUS10' => 10];
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Narra — Owner Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Outfit:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/style.css" />
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="owner.php" class="brand">
        <span class="brand-mark" aria-hidden="true">O</span>
        <span class="brand-name">Narra · Owner Portal</span>
      </a>
      <div class="form-row" style="gap:8px;align-items:center">
        <?php if ($isOwner): ?>
          <form method="post" action="owner.php">
            <input type="hidden" name="action" value="owner_logout" />
            <button type="submit" class="btn btn-outline" style="color:var(--red)">Log Out</button>
          </form>
        <?php else: ?>
          <a href="index.php?page=login" class="btn btn-outline">Promoters Site</a>
        <?php endif; ?>
      </div>
    </div>
  </header>

  <main class="container main-content">
    <?php if ($flash): ?>
      <div class="flash <?= $flash['isError'] ? 'flash-error' : 'flash-ok' ?>" role="status">
        <?= h($flash['message']) ?>
      </div>
    <?php endif; ?>

    <?php if (!$isOwner): ?>
      <div style="max-width:440px;margin:16px auto" class="stack-sm">
        <section class="blue-card">
          <p class="eyebrow-light">OWNER ADMINISTRATION</p>
          <h1 class="text-white mt-1">Sign in to Owner Portal</h1>
          <p class="eyebrow-light mt-1">Review promoter withdrawals, track accounts, and manage invite links.</p>
        </section>

        <form method="post" action="owner.php" class="card card-pad stack-sm">
          <input type="hidden" name="action" value="owner_login" />
          <div>
            <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Owner Mobile Number</label>
            <input type="tel" name="phone" placeholder="09XXXXXXXXX" class="input mono" required />
          </div>
          <div>
            <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Owner Password</label>
            <input type="password" name="password" placeholder="Enter owner password" class="input" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">Open Owner Dashboard</button>
        </form>
      </div>
    <?php else:
      $promoters = [];
      $queue = [];
      $pendingCount = 0;
      $pendingNet = 0.0;
      $completedNet = 0.0;
      $totalBalances = 0.0;
      foreach ($_SESSION['narra_accounts'] as $uid => $acc) {
          if ($uid !== 'USR-OWNER') {
              $promoters[] = $acc;
              $totalBalances += (float)$acc['balance'];
          }
          foreach ($acc['transactions'] as $tx) {
              if ($tx['type'] !== 'Withdraw') continue;
              $net = (float)($tx['netAmount'] ?? round((float)$tx['amount'] * 0.95));
              if ($tx['status'] === 'Processing') {
                  $pendingCount++;
                  $pendingNet += $net;
              } elseif ($tx['status'] === 'Completed') {
                  $completedNet += $net;
              }
              $queue[] = ['uid' => $uid, 'phone' => $acc['phone'], 'acct' => $acc['withdrawalAccount'], 'tx' => $tx, 'net' => $net];
          }
      }
    ?>
      <section class="blue-card mb-5">
        <p class="eyebrow-light">OWNER CONSOLE · <?= h($owner['phone']) ?></p>
        <h1 class="text-white mt-1">Payouts &amp; Promoter Network</h1>
        <p class="notice-line mono">
          Owner Invite Link: <a href="<?= h($ownerInviteFull) ?>" style="color:#fde68a"><?= h($ownerInviteShort) ?></a>
        </p>
      </section>

      <div class="grid-3 mb-5">
        <div class="card card-pad">
          <p class="row-sub">PENDING PAYOUTS</p>
          <p class="stat-lg mono"><?= $pendingCount ?></p>
          <p class="row-sub mono">Net <?= money($pendingNet) ?></p>
        </div>
        <div class="card card-pad">
          <p class="row-sub">COMPLETED PAYOUTS</p>
          <p class="stat-lg mono text-blue"><?= money($completedNet) ?></p>
        </div>
        <div class="card card-pad">
          <p class="row-sub">PROMOTERS (BALANCES)</p>
          <p class="stat-lg mono"><?= count($promoters) ?> (<?= money($totalBalances) ?>)</p>
        </div>
      </div>

      <section class="card mb-5">
        <div class="card-head">
          <h2>Payout Queue</h2>
        </div>
        <div class="list-divide">
          <?php if (count($queue) === 0): ?>
            <p class="card-pad row-sub">No promoter withdrawal requests yet.</p>
          <?php else: ?>
            <?php foreach ($queue as $item):
              $tx = $item['tx'];
              $payout = $tx['payoutTo'] ?? $item['acct'];
            ?>
              <div class="list-row" style="align-items:flex-start;gap:12px">
                <div>
                  <p class="row-title mono"><?= h($item['phone']) ?> · <?= h($tx['status']) ?></p>
                  <p class="row-sub">
                    <?= $payout ? h($payout['provider'] . ' · ' . $payout['accountName'] . ' (' . $payout['accountNumber'] . ')') : '' ?>
                  </p>
                  <p class="row-sub mono">Gross <?= money((float)$tx['amount']) ?> · Send <?= money($item['net']) ?></p>
                </div>
                <?php if ($tx['status'] === 'Processing'): ?>
                  <div class="form-row" style="gap:6px">
                    <form method="post" action="owner.php">
                      <input type="hidden" name="action" value="review_withdrawal" />
                      <input type="hidden" name="target_user_id" value="<?= h($item['uid']) ?>" />
                      <input type="hidden" name="tx_id" value="<?= h($tx['id']) ?>" />
                      <input type="hidden" name="decision" value="approve" />
                      <button type="submit" class="btn btn-primary" style="padding:6px 10px">Approve</button>
                    </form>
                    <form method="post" action="owner.php">
                      <input type="hidden" name="action" value="review_withdrawal" />
                      <input type="hidden" name="target_user_id" value="<?= h($item['uid']) ?>" />
                      <input type="hidden" name="tx_id" value="<?= h($tx['id']) ?>" />
                      <input type="hidden" name="decision" value="reject" />
                      <button type="submit" class="btn btn-outline" style="padding:6px 10px;color:var(--red)">Reject</button>
                    </form>
                  </div>
                <?php endif; ?>
              </div>
            <?php endforeach; ?>
          <?php endif; ?>
        </div>
      </section>

      <section class="card mb-5">
        <div class="card-head">
          <h2>Promoters Directory</h2>
        </div>
        <div class="list-divide">
          <?php if (count($promoters) === 0): ?>
            <p class="card-pad row-sub">No promoters registered yet. Share <?= h($ownerInviteShort) ?> to invite promoters.</p>
          <?php else: ?>
            <?php foreach ($promoters as $p): ?>
              <div class="list-row">
                <div>
                  <p class="row-title mono"><?= h($p['phone']) ?></p>
                  <p class="row-sub mono">Code: <?= h($p['inviteCode']) ?> · Upline: <?= h($p['referredByCode'] ?: '—') ?></p>
                </div>
                <div class="row-right mono">
                  <p class="fw-700 text-blue"><?= money((float)$p['balance']) ?></p>
                  <p class="row-sub"><?= count($p['ownedProducts']) ?> plans · <?= count($p['teamMembers']) ?> team</p>
                </div>
              </div>
            <?php endforeach; ?>
          <?php endif; ?>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <h2>Active Channel Gift Codes</h2>
        </div>
        <div class="list-divide">
          <?php foreach ($giftCodes as $gCode => $gReward): ?>
            <div class="list-row">
              <span class="mono fw-700"><?= h($gCode) ?></span>
              <span class="mono text-blue fw-700"><?= money((float)$gReward) ?></span>
            </div>
          <?php endforeach; ?>
        </div>
      </section>
    <?php endif; ?>
  </main>
</body>
</html>
