<?php
$balance = (float)$_SESSION['aivest']['balance'];
$phone = $_SESSION['aivest']['phone'];
$acct = $_SESSION['aivest']['withdrawalAccount'];
$hasPurchasedPlan = count($_SESSION['aivest']['ownedProducts']) > 0;
$editingAccount = isset($_GET['edit_account']) && $_GET['edit_account'] === '1';
$checkedIn = (bool)$_SESSION['aivest']['checkedInToday'];
$transactions = $_SESSION['aivest']['transactions'];
?>
<section class="blue-card mb-5">
  <p class="balance-label">NARRA WALLET BALANCE</p>
  <p class="balance-amount mono"><?= money($balance) ?></p>
  <p class="notice-line mono"><?= h($phone) ?></p>
</section>

<div class="grid-2 mb-5">
  <form id="deposit" method="post" action="index.php?page=wallet" class="card card-pad stack-sm">
    <input type="hidden" name="action" value="deposit" />
    <h2>Deposit</h2>
    <select name="method" class="input">
      <option value="GCash">GCash</option>
      <option value="Maya">Maya</option>
    </select>
    <input type="number" name="amount" min="200" step="any" value="500" class="input mono" placeholder="Min ₱200" required />
    <button type="submit" class="btn btn-primary">Confirm Deposit</button>
  </form>

  <?php if (!$acct || $editingAccount): ?>
    <form id="withdraw" method="post" action="index.php?page=wallet" class="card card-pad stack-sm">
      <input type="hidden" name="action" value="save_account" />
      <h2><?= $acct ? 'Edit Withdrawal Info' : 'Setup Withdrawal Info' ?></h2>
      <p class="row-sub">Select GCash or Maya and enter your number and full name.</p>
      <select name="provider" class="input">
        <option value="GCash" <?= ($acct['provider'] ?? 'GCash') === 'GCash' ? 'selected' : '' ?>>GCash</option>
        <option value="Maya" <?= ($acct['provider'] ?? '') === 'Maya' ? 'selected' : '' ?>>Maya</option>
      </select>
      <input type="tel" name="accountNumber" value="<?= h($acct['accountNumber'] ?? '') ?>" placeholder="09XXXXXXXXX" class="input mono" required />
      <input type="text" name="accountName" value="<?= h($acct['accountName'] ?? '') ?>" placeholder="Account full name" class="input" required />
      <div class="form-row">
        <?php if ($acct): ?>
          <a href="index.php?page=wallet#withdraw" class="btn btn-outline" style="flex:1">Cancel</a>
        <?php endif; ?>
        <button type="submit" class="btn btn-primary" style="flex:1">Okay</button>
      </div>
    </form>
  <?php else: ?>
    <form id="withdraw" method="post" action="index.php?page=wallet" class="card card-pad stack-sm">
      <input type="hidden" name="action" value="withdraw" />
      <div class="flex-between">
        <h2>Withdraw</h2>
        <a href="index.php?page=wallet&amp;edit_account=1#withdraw" class="btn btn-outline" style="padding:5px 10px">Edit</a>
      </div>
      <p class="row-sub">To: <?= h($acct['provider']) ?> · <?= h($acct['accountName']) ?> (<?= h($acct['accountNumber']) ?>) · Min ₱150 · 5% fee · 1/day</p>
      <p class="row-sub">Withdrawal Hours: 24 Hours Daily (Processing Review)</p>
      <?php if (!$hasPurchasedPlan): ?>
        <p class="row-sub" style="color:var(--amber);font-weight:600">You need to buy a plan on Home first before withdrawing.</p>
        <a href="index.php?page=home" class="btn btn-primary">Buy a Plan First</a>
      <?php else: ?>
        <input type="number" name="amount" min="150" step="any" value="200" class="input mono" required />
        <button type="submit" class="btn btn-outline">Submit Withdrawal</button>
      <?php endif; ?>
    </form>
  <?php endif; ?>
</div>

<div class="grid-3 mb-5">
  <form method="post" action="index.php?page=wallet" class="card card-pad stack-sm">
    <input type="hidden" name="action" value="checkin" />
    <h2>Daily Check-in</h2>
    <p class="row-sub">Claim +₱2 daily reward</p>
    <button type="submit" class="btn <?= $checkedIn ? 'btn-outline' : 'btn-primary' ?>" <?= $checkedIn ? 'disabled' : '' ?>>
      <?= $checkedIn ? 'Claimed Today' : 'Check In (+₱2)' ?>
    </button>
  </form>

  <form method="post" action="index.php?page=wallet" class="card card-pad stack-sm">
    <input type="hidden" name="action" value="gift_code" />
    <h2>Gift Code</h2>
    <input type="text" name="code" placeholder="Enter channel gift code" class="input mono" required />
    <button type="submit" class="btn btn-primary">Redeem Code</button>
  </form>

  <div class="card card-pad stack-sm">
    <h2>Withdrawal Account</h2>
    <?php if ($acct): ?>
      <p class="row-sub"><?= h($acct['provider']) ?> · <?= h($acct['accountName']) ?></p>
      <p class="mono fw-600" style="font-size:13px"><?= h($acct['accountNumber']) ?></p>
      <a href="index.php?page=wallet&amp;edit_account=1#withdraw" class="btn btn-outline">Edit Info</a>
    <?php else: ?>
      <p class="row-sub">Not set up yet</p>
      <a href="index.php?page=wallet#withdraw" class="btn btn-primary">Setup Now</a>
    <?php endif; ?>
  </div>
</div>

<section class="card">
  <div class="card-head">
    <h2>Wallet History</h2>
  </div>
  <div class="list-divide">
    <?php foreach ($transactions as $tx):
      $isOut = $tx['type'] === 'Withdraw' || $tx['type'] === 'Purchase';
    ?>
      <div class="list-row">
        <div>
          <p class="row-title"><?= h($tx['title']) ?></p>
          <p class="row-sub"><?= h($tx['timestamp']) ?> · <?= h($tx['status']) ?></p>
        </div>
        <span class="mono fw-700 <?= $isOut ? '' : 'text-blue' ?>">
          <?= $isOut ? '-' : '+' ?><?= money((float)$tx['amount']) ?>
        </span>
      </div>
    <?php endforeach; ?>
  </div>
</section>

<form method="post" action="index.php?page=wallet" style="margin-top:16px">
  <input type="hidden" name="action" value="logout" />
  <button type="submit" class="btn btn-outline" style="width:100%;color:var(--red);border-color:#fecaca">Log Out</button>
</form>
